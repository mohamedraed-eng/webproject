// JavaScript source code
export const state = {
  tasks: [],
  role: 'viewer',
  filters: {
    q: '',
    status: '',
    priority: ''
  },
  banner: {
    visible: false,
    type: 'success',
    message: ''
  }
};

export function setTasks(tasks) {
  state.tasks = Array.isArray(tasks) ? tasks : [];
}

export function setRole(role) {
  state.role = role;
}

export function setFilter(key, value) {
  state.filters[key] = value;
}

export function setBanner(type, message) {
  state.banner = { visible: true, type, message };
}

export function getSummaryText() {
  const total = state.tasks.length;
  const open = state.tasks.filter((t) => t.status === 'Open').length;
  const inProgress = state.tasks.filter((t) => t.status === 'In Progress').length;
  const done = state.tasks.filter((t) => t.status === 'Done').length;
  return `${total} shown (${open} Open, ${inProgress} In Progress, ${done} Done)`;
}