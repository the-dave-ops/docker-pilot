
// API base URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

// Helper function to make API calls
const apiCall = async (endpoint, options = {}) => {
  const token = localStorage.getItem('authToken');
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...options.headers
  };

  try {
    // Log the request details for debugging
    if (options.body) {
      const bodyObj = JSON.parse(options.body);
      console.log(`Making API call to ${endpoint}:`, {
        method: options.method || 'GET',
        endpoint,
        body: bodyObj
      });
    } else {
      console.log(`Making API call to ${endpoint}`, { method: options.method || 'GET' });
    }
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: response.statusText }));
      console.error(`API error response for ${endpoint}:`, {
        status: response.status,
        statusText: response.statusText,
        errorData
      });
      
      // Create an error object with detailed information
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      
      // Format validation errors for better display
      if (errorData.errors && Array.isArray(errorData.errors)) {
        const validationErrors = errorData.errors.map(e => `${e.param || e.path}: ${e.msg}`).join(', ');
        errorMessage = `Validation error: ${validationErrors}`;
      } else if (errorData.message) {
        errorMessage = errorData.message;
      }
      
      const error = new Error(errorMessage);
      error.status = response.status;
      error.statusText = response.statusText;
      error.data = errorData;
      throw error;
    }

    const data = await response.json();
    console.log(`API response from ${endpoint}:`, data);
    return data;
  } catch (error) {
    console.error(`API call failed for ${endpoint}:`, error.message || error);
    throw error;
  }
};


// Authentication APIs
export const login = async (email, password) => {
  const data = await apiCall('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  if (data && data.token && data.user) {
    localStorage.setItem('authToken', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
  }
  return data;
};

export const logout = async () => {
  try {
    await apiCall('/auth/logout', { method: 'POST' });
  } catch (error) {
    console.error("Backend logout failed, clearing local auth info anyway.", error);
  } finally {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
  }
};

// VM APIs
export const getVMs = async () => {
  return apiCall('/vms');
};

export const getVMById = async (id) => {
  return apiCall(`/vms/${id}`);
};

export const createVM = async (vmData) => {
  return apiCall('/vms', {
    method: 'POST',
    body: JSON.stringify(vmData)
  });
};

export const updateVM = async (id, vmData) => {
  return apiCall(`/vms/${id}`, {
    method: 'PUT',
    body: JSON.stringify(vmData)
  });
};

export const deleteVM = async (id) => {
  return apiCall(`/vms/${id}`, { method: 'DELETE' });
};

export const testVMConnection = async (id) => {
  return apiCall(`/vms/${id}/test-connection`, { method: 'POST' });
};

export const scanVMContainers = async (id) => {
  return apiCall(`/vms/${id}/scan-containers`, { method: 'POST' });
};

// Project APIs
export const getProjects = async (vmId = null) => {
  const endpoint = vmId && vmId !== "all" ? `/projects?vm_id=${vmId}` : '/projects';
  return apiCall(endpoint);
};

export const getProjectById = async (id) => {
  return apiCall(`/projects/${id}`);
};

export const createProject = async (projectData) => {
  return apiCall('/projects', {
    method: 'POST',
    body: JSON.stringify(projectData)
  });
};

export const updateProject = async (id, projectData) => {
  return apiCall(`/projects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(projectData)
  });
};

export const deleteProject = async (id) => {
  return apiCall(`/projects/${id}`, { method: 'DELETE' });
};

export const deployProject = async (id) => {
  return apiCall(`/projects/${id}/deploy`, { method: 'POST' });
};

export const stopProject = async (id) => {
  return apiCall(`/projects/${id}/stop`, { method: 'POST' });
};

export const syncProjectContainers = async (id) => {
  return apiCall(`/projects/${id}/sync-containers`, { method: 'POST' });
};

// Container APIs
export const getContainers = async (projectId = null) => {
  const endpoint = projectId && projectId !== "all" ? `/containers?project_id=${projectId}` : '/containers';
  return apiCall(endpoint);
};

export const getContainerById = async (id) => {
  return apiCall(`/containers/${id}`);
};

export const startContainer = async (id) => {
  return apiCall(`/containers/${id}/start`, { method: 'POST' });
};

export const stopContainer = async (id) => {
  return apiCall(`/containers/${id}/stop`, { method: 'POST' });
};

export const restartContainer = async (id) => {
  return apiCall(`/containers/${id}/restart`, { method: 'POST' });
};

export const getContainerLogs = async (id) => {
  return apiCall(`/containers/${id}/logs`);
};

export const getContainerStatus = async (id) => {
  return apiCall(`/containers/${id}/status`);
};

export const createShellSession = async (id) => {
  return apiCall(`/containers/${id}/shell`, {
    method: 'POST'
  });
};

export const executeCommandInContainer = async (id, command, isShellSession = false) => {
  return apiCall(`/containers/${id}/exec`, {
    method: 'POST',
    body: JSON.stringify({ 
      command,
      isShellCommand: isShellSession 
    })
  });
};

export const getCurrentUser = async () => {
    try {
        const user = await apiCall('/auth/me');
        localStorage.setItem('user', JSON.stringify(user));
        return user;
    } catch (error) {
        console.error("Failed to fetch current user from backend.", error);
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        return null;
    }
};
