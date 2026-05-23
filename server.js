const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// In-memory data store (persisted to files)
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir);
}

function loadData(table) {
  const filePath = path.join(dataDir, `${table}.json`);
  if (fs.existsSync(filePath)) {
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (e) {
      console.error(`Error parsing ${table}.json, returning empty array:`, e.message);
      return [];
    }
  }
  return [];
}

function saveData(table, data) {
  const filePath = path.join(dataDir, `${table}.json`);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// Trickle-like API
app.get('/api/objects/:table', (req, res) => {
  const { table } = req.params;
  const limit = parseInt(req.query.limit) || 100;
  const includeData = req.query.includeData === 'true';

  const data = loadData(table);
  const items = data.slice(0, limit).map((item, index) => ({
    objectId: item.id || `obj_${index}`,
    objectData: includeData ? item : undefined
  }));

  res.json({ items });
});

app.post('/api/objects/:table', (req, res) => {
  const { table } = req.params;
  const newData = req.body;

  const data = loadData(table);
  const newId = newData.id || `obj_${Date.now()}`;
  const newItem = { ...newData, id: newId, createdAt: new Date().toISOString() };
  data.push(newItem);
  saveData(table, data);

  res.json({
    objectId: newId,
    objectData: newItem
  });
});

app.put('/api/objects/:table/:id', (req, res) => {
  const { table, id } = req.params;
  const updateData = req.body;

  const data = loadData(table);
  const index = data.findIndex(item => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Object not found' });
  }

  data[index] = { ...data[index], ...updateData, updatedAt: new Date().toISOString() };
  saveData(table, data);

  res.json({
    objectId: id,
    objectData: data[index]
  });
});

// Initialize with some mock data
const mockUsers = [
  { id: 'user_1', email: 'student@example.com', password: 'pass', name: 'Demo Student', role: 'student', university: 'Demo University', major: 'Computer Science' },
  { id: 'user_2', email: 'professor@example.com', password: 'pass', name: 'Demo Professor', role: 'professor', university: 'Demo University', major: 'Computer Science' },
  { id: 'user_3', email: 'alumni@example.com', password: 'pass', name: 'Demo Alumni', role: 'alumni', university: 'Demo University', major: 'Computer Science' }
];

const mockProjects = [
  { id: 'proj_1', title: 'AI Chatbot', description: 'Build an AI-powered chatbot for customer service', skills: ['Python', 'NLP'], teamSize: '3-5', authorName: 'Demo Student', requests: [], team: [] }
];

const mockInternships = [
  { id: 'int_1', role: 'Frontend Developer', company: 'Tech Corp', domain: 'web', location: 'remote', stipend: '$2000/month', poster: 'Demo Alumni', description: 'Build responsive landing pages and UI components for a modern web product.', skills: ['React', 'HTML', 'CSS'], applications: [] },
  { id: 'int_2', role: 'Data Analyst Intern', company: 'InsightWorks', domain: 'data', location: 'onsite', stipend: '$1800/month', poster: 'Demo Professor', description: 'Analyze sales and user metrics to generate actionable business insights.', skills: ['Excel', 'SQL', 'Tableau'], applications: [] },
  { id: 'int_3', role: 'UI/UX Intern', company: 'DesignHub', domain: 'design', location: 'remote', stipend: '$1200/month', poster: 'Demo Alumni', description: 'Support product design work with wireframes, prototypes, and usability testing.', skills: ['Figma', 'Adobe XD', 'User Research'], applications: [] },
  { id: 'int_4', role: 'Cloud Support Intern', company: 'SkyNet', domain: 'web', location: 'remote', stipend: '$1400/month', poster: 'Demo Alumni', description: 'Assist with cloud infrastructure monitoring and automation for our platform.', skills: ['AWS', 'Linux', 'Scripting'], applications: [] }
];

const mockMentorships = [];

if (loadData('user').length === 0) {
  saveData('user', mockUsers);
}
if (loadData('project').length === 0) {
  saveData('project', mockProjects);
}
if (loadData('internship').length === 0) {
  saveData('internship', mockInternships);
}
if (loadData('mentorship').length === 0) {
  saveData('mentorship', mockMentorships);
}

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});