// JavaScript source code
import { fetchTasks, createTask, updateTask, deleteTask } from './api.js';
import { state, setTasks, setRole, setFilter, setBanner } from './state.js';
import { renderBanner, renderTasks } from './ui.js';

async function loadAndRender() {
  try {
    const data = await fetchTasks(state.filters);
    setTasks(data.tasks);
    renderTasks(state, handlers);
  } catch (err) {
    setBanner('error', err.message);
    renderBanner(state.banner);
  }
}

const handlers = {
  async onUpdateStatus(id, newStatus) {
    try {
      await updateTask(id, { status: newStatus }, state.role);
      setBanner('success', `Task ${id} updated to "${newStatus}".`);
      renderBanner(state.banner);
      await loadAndRender();
    } catch (err) {
      setBanner('error', err.message);
      renderBanner(state.banner);
    }
  },
  async onDelete(id) {
    try {
      await deleteTask(id, state.role);
      setBanner('success', `Task ${id} deleted.`);
      renderBanner(state.banner);
      await loadAndRender();
    } catch (err) {
      setBanner('error', err.message);
      renderBanner(state.banner);
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const roleSelect = document.getElementById('role-select');
  const createForm = document.getElementById('create-task-form');
  const searchInput = document.getElementById('search-input');
  const statusFilter = document.getElementById('filter-status');
  const priorityFilter = document.getElementById('filter-priority');

  roleSelect.addEventListener('change', (e) => {
    setRole(e.target.value);
    setBanner('success', `Switched active role to ${e.target.value}.`);
    renderBanner(state.banner);
  });

  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(createForm);
    const payload = {
      title: formData.get('title'),
      description: formData.get('description'),
      category: formData.get('category'),
      priority: formData.get('priority'),
      assignee: formData.get('assignee'),
      dueDate: formData.get('dueDate')
    };

    try {
      const created = await createTask(payload);
      createForm.reset();
      setBanner('success', `Created task ${created.id}: "${created.title}".`);
      renderBanner(state.banner);
      await loadAndRender();
    } catch (err) {
      setBanner('error', err.message);
      renderBanner(state.banner);
    }
  });

  searchInput.addEventListener('input', (e) => {
    setFilter('q', e.target.value);
    loadAndRender();
  });

  statusFilter.addEventListener('change', (e) => {
    setFilter('status', e.target.value);
    loadAndRender();
  });

  priorityFilter.addEventListener('change', (e) => {
    setFilter('priority', e.target.value);
    loadAndRender();
  });

  loadAndRender();
});