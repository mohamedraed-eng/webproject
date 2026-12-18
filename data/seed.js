// JavaScript source code
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'tasks.json');

const seedTasks = [
  {
    id: 'TSK-1001',
    title: 'Prepare sprint backlog',
    description: 'Prioritize user stories for Sprint 4 and estimate effort.',
    category: 'Planning',
    priority: 'High',
    status: 'In Progress',
    assignee: 'Mohamed Raed',
    dueDate: '2026-12-22',
    createdAt: '2026-12-15T10:00:00.000Z',
    updatedAt: '2026-12-16T14:30:00.000Z'
  },
  {
    id: 'TSK-1002',
    title: 'Fix mobile navbar overflow',
    description: 'Resolve horizontal scroll observed on 360px viewports.',
    category: 'Bug',
    priority: 'Medium',
    status: 'Open',
    assignee: 'Abdulrahman',
    dueDate: '2026-12-20',
    createdAt: '2026-12-16T09:15:00.000Z',
    updatedAt: '2026-12-16T09:15:00.000Z'
  },
  {
    id: 'TSK-1003',
    title: 'Write API regression tests',
    description: 'Cover create, invalid input, status transition, and authorization rules.',
    category: 'QA',
    priority: 'High',
    status: 'Done',
    assignee: 'Bilal',
    dueDate: '2026-12-18',
    createdAt: '2026-12-14T11:00:00.000Z',
    updatedAt: '2026-12-17T16:45:00.000Z'
  }
];

fs.writeFileSync(DATA_FILE, JSON.stringify(seedTasks, null, 2), 'utf8');
console.log(`Seeded ${seedTasks.length} tasks into ${DATA_FILE}`);