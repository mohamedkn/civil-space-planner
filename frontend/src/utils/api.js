// Dynamic URL discovery to connect directly to the local PC server
const getBaseUrl = () => {
  const hostname = window.location.hostname;
  const protocol = window.location.protocol;
  // If running in development (typically port 5173), route to port 5000
  // Otherwise, if served by express, use the current origin
  if (window.location.port === '5173') {
    return `${protocol}//${hostname}:5000`;
  }
  return window.location.origin;
};

export const API_BASE = getBaseUrl();

export const api = {
  getProjects: async () => {
    const res = await fetch(`${API_BASE}/api/projects`);
    return res.json();
  },

  getProject: async (id) => {
    const res = await fetch(`${API_BASE}/api/projects/${id}`);
    return res.json();
  },

  deleteProject: async (id) => {
    const res = await fetch(`${API_BASE}/api/projects/${id}`, {
      method: 'DELETE'
    });
    return res.json();
  },

  createProject: async (name, croquisImageData) => {
    const res = await fetch(`${API_BASE}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, croquis_image_data: croquisImageData })
    });
    return res.json();
  },

  createRoom: async (roomData) => {
    const res = await fetch(`${API_BASE}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(roomData)
    });
    return res.json();
  },

  uploadPhotos: async (roomId, files) => {
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('photos', files[i]);
    }
    const res = await fetch(`${API_BASE}/api/rooms/${roomId}/photos`, {
      method: 'POST',
      body: formData
    });
    return res.json();
  },

  generateDesign: async (roomId) => {
    const res = await fetch(`${API_BASE}/api/rooms/${roomId}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    return res.json();
  },

  editDesign: async (roomId, command) => {
    const res = await fetch(`${API_BASE}/api/rooms/${roomId}/edit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command })
    });
    return res.json();
  },

  getBOQ: async (projectId) => {
    const res = await fetch(`${API_BASE}/api/projects/${projectId}/boq`);
    return res.json();
  }
};
