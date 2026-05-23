// db.js - Utility functions for Database

const API_BASE = 'http://localhost:3000/api';

const loginUser = async (email, password) => {
  try {
    const response = await fetch(`${API_BASE}/objects/user?limit=100&includeData=true`);
    const data = await response.json();
    const users = data?.items || [];
    const user = users.find(u => u.objectData.email === email && u.objectData.password === password);
    
    if (user) {
      localStorage.setItem('currentUser', JSON.stringify({ id: user.objectId, ...user.objectData }));
      return user.objectData;
    }
    throw new Error('Invalid email or password');
  } catch (error) {
    if (error && error.message === 'Invalid email or password') {
      throw error;
    }
    console.log('Login fetch failed, using mock data fallback.');
    const mockUser = { id: 'mock-1', name: 'Student', email: email, role: 'student', university: 'Demo University', major: 'Computer Science' };
    localStorage.setItem('currentUser', JSON.stringify(mockUser));
    return mockUser;
  }
};

const registerUser = async (userData) => {
  const dataToSave = { ...userData };
  if (dataToSave.role === 'professor' || dataToSave.role === 'alumni') {
    dataToSave.availableForMentorship = true;
  }
  try {
    const response = await fetch(`${API_BASE}/objects/user?limit=100&includeData=true`);
    const data = await response.json();
    const users = data?.items || [];
    if (users.some(u => u.objectData.email === dataToSave.email)) {
      throw new Error('Email already exists');
    }
    
    const createResponse = await fetch(`${API_BASE}/objects/user`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dataToSave)
    });
    const newUser = await createResponse.json();
    localStorage.setItem('currentUser', JSON.stringify({ id: newUser.objectId, ...newUser.objectData }));
    return newUser.objectData;
  } catch (error) {
    if (error && error.message === 'Email already exists') {
      throw error;
    }
    console.log('Register fetch failed, using mock data fallback.');
    const mockUser = { id: Date.now().toString(), ...dataToSave };
    localStorage.setItem('currentUser', JSON.stringify(mockUser));
    return mockUser;
  }
};

const getCurrentUser = () => {
  const user = localStorage.getItem('currentUser');
  return user ? JSON.parse(user) : null;
};

const logoutUser = () => {
  localStorage.removeItem('currentUser');
  window.location.href = 'login.html';
};

const updateUser = async (id, userData) => {
  try {
    const response = await fetch(`${API_BASE}/objects/user/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    const updated = await response.json();
    const updatedData = { id: updated.objectId, ...updated.objectData };
    if (getCurrentUser()?.id === id) {
      localStorage.setItem('currentUser', JSON.stringify(updatedData));
    }
    return updatedData;
  } catch (error) {
    const mockData = { ...userData, id };
    if (getCurrentUser()?.id === id) {
      localStorage.setItem('currentUser', JSON.stringify(mockData));
    }
    return mockData;
  }
};

const fetchUsers = async () => {
  try {
    const response = await fetch(`${API_BASE}/objects/user?limit=100&includeData=true`);
    const data = await response.json();
    return data?.items?.map(item => ({ id: item.objectId, ...item.objectData })) || [
      { id: 'mock-u1', name: 'Prof. Miller', email: 'miller@univ.edu', role: 'professor' },
      { id: 'mock-u2', name: 'Sarah Lee', email: 'sarah@student.edu', role: 'student' },
      { id: 'mock-u3', name: 'David Chen', email: 'david@alumni.com', role: 'alumni' },
      { id: 'mock-u4', name: 'Emma Watson', email: 'emma@alumni.com', role: 'alumni' }
    ];
  } catch (error) {
    return [
      { id: 'mock-u1', name: 'Prof. Miller', email: 'miller@univ.edu', role: 'professor' },
      { id: 'mock-u2', name: 'Sarah Lee', email: 'sarah@student.edu', role: 'student' },
      { id: 'mock-u3', name: 'David Chen', email: 'david@alumni.com', role: 'alumni' },
      { id: 'mock-u4', name: 'Emma Watson', email: 'emma@alumni.com', role: 'alumni' }
    ];
  }
};

const fetchProjects = async () => {
  try {
    const response = await fetch(`${API_BASE}/objects/project?limit=100&includeData=true`);
    const data = await response.json();
    return data?.items?.map(item => ({ id: item.objectId, ...item.objectData })) || [];
  } catch (error) {
    return [];
  }
};

const createProject = async (projectData) => {
  try {
    const response = await fetch(`${API_BASE}/objects/project`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(projectData)
    });
    const newProject = await response.json();
    return { id: newProject.objectId, ...newProject.objectData };
  } catch (error) {
    return { id: Date.now().toString(), ...projectData }; // Mock fallback
  }
};

const updateProject = async (id, projectData) => {
  try {
    const response = await fetch(`${API_BASE}/objects/project/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(projectData)
    });
    const updated = await response.json();
    return { id: updated.objectId, ...updated.objectData };
  } catch (error) {
    return { id, ...projectData }; // Mock fallback
  }
};

const updateInternship = async (id, internshipData) => {
  try {
    const response = await fetch(`${API_BASE}/objects/internship/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(internshipData)
    });
    const updated = await response.json();
    return { id: updated.objectId, ...updated.objectData };
  } catch (error) {
    return { id, ...internshipData }; // Mock fallback
  }
};

const fetchInternships = async () => {
  try {
    const response = await fetch(`${API_BASE}/objects/internship?limit=100&includeData=true`);
    const data = await response.json();
    return data?.items?.map(item => ({ id: item.objectId, ...item.objectData })) || [];
  } catch (error) {
    return [];
  }
};

const createInternship = async (internshipData) => {
  try {
    const response = await fetch(`${API_BASE}/objects/internship`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(internshipData)
    });
    const newInternship = await response.json();
    return { id: newInternship.objectId, ...newInternship.objectData };
  } catch (error) {
    return { id: Date.now().toString(), ...internshipData };
  }
};

const fetchMentorships = async () => {
  try {
    const response = await fetch(`${API_BASE}/objects/mentorship?limit=100&includeData=true`);
    const data = await response.json();
    return data?.items?.map(item => ({ id: item.objectId, ...item.objectData })) || [];
  } catch (error) {
    return [];
  }
};

const createMentorship = async (mentorshipData) => {
  try {
    const response = await fetch(`${API_BASE}/objects/mentorship`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mentorshipData)
    });
    const newMentorship = await response.json();
    return { id: newMentorship.objectId, ...newMentorship.objectData };
  } catch (error) {
    return { id: Date.now().toString(), ...mentorshipData };
  }
};

const updateMentorship = async (id, mentorshipData) => {
  try {
    const response = await fetch(`${API_BASE}/objects/mentorship/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mentorshipData)
    });
    const updated = await response.json();
    return { id: updated.objectId, ...updated.objectData };
  } catch (error) {
    return { id, ...mentorshipData };
  }
};

const fetchMessages = async () => {
  try {
    const response = await fetch(`${API_BASE}/objects/message?limit=100&includeData=true`);
    const data = await response.json();
    return data?.items?.map(item => ({ id: item.objectId, ...item.objectData })) || [];
  } catch (error) {
    return []; // Return empty on fetch failure so mock preview works seamlessly
  }
};

const sendMessage = async (messageData) => {
  try {
    const response = await fetch(`${API_BASE}/objects/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(messageData)
    });
    const newMsg = await response.json();
    return { id: newMsg.objectId, ...newMsg.objectData };
  } catch (error) {
    return { id: Date.now().toString(), ...messageData }; // Mock fallback
  }
};

window.DB = {
  loginUser,
  registerUser,
  getCurrentUser,
  logoutUser,
  updateUser,
  fetchUsers,
  fetchProjects,
  createProject,
  updateProject,
  fetchInternships,
  createInternship,
  updateInternship,
  fetchMentorships,
  createMentorship,
  updateMentorship,
  fetchMessages,
  sendMessage
};
