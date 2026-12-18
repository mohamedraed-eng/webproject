// JavaScript source code
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'tasks.json');

const VALID_STATUSES = ['Open', 'In Progress', 'Done'];
const VALID_PRIORITIES = ['Low', 'Medium', 'High'];
const VALID_CATEGORIES = ['Planning', 'Bug', 'Feature', 'QA', 'Operations'];
const AUTHORIZED_ROLES = new Set(['manager', 'reviewer']);

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:;"
  );
  next();
});

app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Storage helpers
function readTasks() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, '[]', 'utf8');
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(raw);
}

function writeTasks(tasks) {
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(tasks, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function validateTaskPayload(body, isUpdate = false) {
  const errors = [];

  if (!isUpdate || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length < 3 || body.title.trim().length > 100) {
      errors.push('Title must be a string between 3 and 100 characters.');
    }
  }

  if (!isUpdate || body.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.trim().length < 5 || body.description.trim().length > 500) {
      errors.push('Description must be a string between 5 and 500 characters.');
    }
  }

  if (!isUpdate || body.category !== undefined) {
    if (!VALID_CATEGORIES.includes(body.category)) {
      errors.push(`Category must be one of: ${VALID_CATEGORIES.join(', ')}.`);
    }
  }

  if (!isUpdate || body.priority !== undefined) {
    if (!VALID_PRIORITIES.includes(body.priority)) {
      errors.push(`Priority must be one of: ${VALID_PRIORITIES.join(', ')}.`);
    }
  }

  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    errors.push(`Status must be one of: ${VALID_STATUSES.join(', ')}.`);
  }

  if (!isUpdate || body.assignee !== undefined) {
    if (typeof body.assignee !== 'string' || body.assignee.trim().length < 2 || body.assignee.trim().length > 60) {
      errors.push('Assignee must be between 2 and 60 characters.');
    }
  }

  if (!isUpdate || body.dueDate !== undefined) {
    if (typeof body.dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)) {
      errors.push('Due date must be in YYYY-MM-DD format.');
    }
  }

  return errors;
}

function requireAuthorizedRole(req, res, next) {
  const role = String(req.headers['x-user-role'] || '').toLowerCase();
  if (!AUTHORIZED_ROLES.has(role)) {
    return res.status(403).json({
      error: 'Forbidden: Only an authorized manager or reviewer can modify or delete tasks.'
    });
  }
  next();
}

// J1: Browse, search, filter tasks
app.get('/api/tasks', (req, res) => {
  try {
    let tasks = readTasks();
    const { q, status, priority, category } = req.query;

    if (q && typeof q === 'string') {
      const needle = q.trim().toLowerCase();
      tasks = tasks.filter(
        (t) =>
          t.title.toLowerCase().includes(needle) ||
          t.description.toLowerCase().includes(needle) ||
          t.assignee.toLowerCase().includes(needle) ||
          t.id.toLowerCase().includes(needle)
      );
    }
    if (status && VALID_STATUSES.includes(status)) {
      tasks = tasks.filter((t) => t.status === status);
    }
    if (priority && VALID_PRIORITIES.includes(priority)) {
      tasks = tasks.filter((t) => t.priority === priority);
    }
    if (category && VALID_CATEGORIES.includes(category)) {
      tasks = tasks.filter((t) => t.category === category);
    }

    res.status(200).json({ count: tasks.length, tasks });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error while reading tasks.' });
  }
});

// Inspect single task
app.get('/api/tasks/:id', (req, res) => {
  try {
    const tasks = readTasks();
    const task = tasks.find((t) => t.id === req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    res.status(200).json(task);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error while inspecting task.' });
  }
});

// J2: Create task with server-side validation
app.post('/api/tasks', (req, res) => {
  try {
    const errors = validateTaskPayload(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed.', details: errors });
    }

    const tasks = readTasks();
    const nextNum = tasks.reduce((max, t) => {
      const n = parseInt(String(t.id).replace('TSK-', ''), 10);
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, 1000) + 1;

    const now = new Date().toISOString();
    const newTask = {
      id: `TSK-${nextNum}`,
      title: req.body.title.trim(),
      description: req.body.description.trim(),
      category: req.body.category,
      priority: req.body.priority,
      status: 'Open', // Always starts as Open
      assignee: req.body.assignee.trim(),
      dueDate: req.body.dueDate,
      createdAt: now,
      updatedAt: now
    };

    tasks.unshift(newTask);
    writeTasks(tasks);

    res.status(201).json(newTask);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error while creating task.' });
  }
});

// J3: Authorized update with business-rule check
app.patch('/api/tasks/:id', requireAuthorizedRole, (req, res) => {
  try {
    const errors = validateTaskPayload(req.body, true);
    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed.', details: errors });
    }

    const tasks = readTasks();
    const index = tasks.findIndex((t) => t.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const existing = tasks[index];

    // Business rule: cannot jump straight from Open -> Done
    if (existing.status === 'Open' && req.body.status === 'Done') {
      return res.status(409).json({
        error: 'Business rule violation: A task cannot transition directly from Open to Done. Move it to In Progress first.'
      });
    }

    const updated = {
      ...existing,
      title: req.body.title !== undefined ? req.body.title.trim() : existing.title,
      description: req.body.description !== undefined ? req.body.description.trim() : existing.description,
      category: req.body.category !== undefined ? req.body.category : existing.category,
      priority: req.body.priority !== undefined ? req.body.priority : existing.priority,
      status: req.body.status !== undefined ? req.body.status : existing.status,
      assignee: req.body.assignee !== undefined ? req.body.assignee.trim() : existing.assignee,
      dueDate: req.body.dueDate !== undefined ? req.body.dueDate : existing.dueDate,
      updatedAt: new Date().toISOString()
    };

    tasks[index] = updated;
    writeTasks(tasks);

    res.status(200).json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error while updating task.' });
  }
});

// Delete task (authorized)
app.delete('/api/tasks/:id', requireAuthorizedRole, (req, res) => {
  try {
    const tasks = readTasks();
    const index = tasks.findIndex((t) => t.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const [removed] = tasks.splice(index, 1);
    writeTasks(tasks);

    res.status(200).json({ message: 'Task deleted.', id: removed.id });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error while deleting task.' });
  }
});

// Fallback for malformed JSON bodies
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  res.status(500).json({ error: 'Unexpected server error.' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`ServiceHub Task Management running at http://localhost:${PORT}`);
  });
}

module.exports = app;