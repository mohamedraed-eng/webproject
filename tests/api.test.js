// JavaScript source code
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const os = require('os');

const tmpFile = path.join(os.tmpdir(), `tasks-test-${Date.now()}.json`);
process.env.DATA_FILE = tmpFile;

const app = require('../server');

let server;
let baseUrl;

test.before(async () => {
  fs.writeFileSync(tmpFile, '[]', 'utf8');
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
});

test('Positive + Persistence: Create and retrieve task', async () => {
  const createRes = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Verify restart persistence',
      description: 'Ensure tasks remain stored in JSON file after restart.',
      category: 'QA',
      priority: 'High',
      assignee: 'Mohamed Raed',
      dueDate: '2026-12-25'
    })
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.equal(created.status, 'Open');

  const stored = JSON.parse(fs.readFileSync(tmpFile, 'utf8'));
  assert.equal(stored.length, 1);
  assert.equal(stored[0].id, created.id);
});

test('Negative: Reject short title with 400', async () => {
  const res = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Hi',
      description: 'Valid description text.',
      category: 'Bug',
      priority: 'Low',
      assignee: 'Ali',
      dueDate: '2026-12-25'
    })
  });
  assert.equal(res.status, 400);
});

test('Security: Reject unauthorized PATCH with 403', async () => {
  const listRes = await fetch(`${baseUrl}/api/tasks`);
  const { tasks } = await listRes.json();
  const id = tasks[0].id;

  const res = await fetch(`${baseUrl}/api/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'viewer' },
    body: JSON.stringify({ status: 'In Progress' })
  });
  assert.equal(res.status, 403);
});

test('Business Rule: Cannot jump directly from Open to Done (409)', async () => {
  const listRes = await fetch(`${baseUrl}/api/tasks`);
  const { tasks } = await listRes.json();
  const id = tasks[0].id;

  const res = await fetch(`${baseUrl}/api/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'manager' },
    body: JSON.stringify({ status: 'Done' })
  });
  assert.equal(res.status, 409);

  // Valid transition: Open -> In Progress -> Done
  const step1 = await fetch(`${baseUrl}/api/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'manager' },
    body: JSON.stringify({ status: 'In Progress' })
  });
  assert.equal(step1.status, 200);

  const step2 = await fetch(`${baseUrl}/api/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'manager' },
    body: JSON.stringify({ status: 'Done' })
  });
  assert.equal(step2.status, 200);
});