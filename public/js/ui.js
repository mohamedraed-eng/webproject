// JavaScript source code
import { getSummaryText } from './state.js';

function statusClass(status) {
  if (status === 'In Progress') return 'status-in-progress';
  if (status === 'Done') return 'status-done';
  return 'status-open';
}

export function renderBanner(banner) {
  const el = document.getElementById('live-banner');
  if (!banner.visible) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.className = `banner ${banner.type}`;
  el.textContent = banner.message;
}

export function renderTasks(state, handlers) {
  const listEl = document.getElementById('task-list');
  const summaryEl = document.getElementById('task-summary');

  summaryEl.textContent = getSummaryText();
  listEl.innerHTML = '';

  if (state.tasks.length === 0) {
    const empty = document.createElement('p');
    empty.textContent = 'No tasks match your current filters.';
    listEl.appendChild(empty);
    return;
  }

  for (const task of state.tasks) {
    const article = document.createElement('article');
    article.className = 'task-item';

    const top = document.createElement('div');
    top.className = 'task-top';

    const idEl = document.createElement('span');
    idEl.className = 'task-id';
    idEl.textContent = task.id;

    const badge = document.createElement('span');
    badge.className = `badge ${statusClass(task.status)}`;
    badge.textContent = task.status;

    top.append(idEl, badge);

    const title = document.createElement('h3');
    title.className = 'task-title';
    title.textContent = task.title;

    const desc = document.createElement('p');
    desc.className = 'task-desc';
    desc.textContent = task.description;

    const meta = document.createElement('div');
    meta.className = 'meta-row';
    meta.textContent = `Category: ${task.category} | Priority: ${task.priority} | Assignee: ${task.assignee} | Due: ${task.dueDate}`;

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const statusSelect = document.createElement('select');
    statusSelect.setAttribute('aria-label', `Change status for ${task.id}`);
    ['Open', 'In Progress', 'Done'].forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = s;
      if (s === task.status) opt.selected = true;
      statusSelect.appendChild(opt);
    });

    const updateBtn = document.createElement('button');
    updateBtn.type = 'button';
    updateBtn.className = 'btn btn-secondary btn-sm';
    updateBtn.textContent = 'Update Status';
    updateBtn.addEventListener('click', () => handlers.onUpdateStatus(task.id, statusSelect.value));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger btn-sm';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => handlers.onDelete(task.id));

    actions.append(statusSelect, updateBtn, deleteBtn);
    article.append(top, title, desc, meta, actions);
    listEl.appendChild(article);
  }
}