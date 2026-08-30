/* Simple auth functions using fetch - no bundler needed */

// Simple HTTP client using Fetch API
const http = {
  post: async (url, data) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return { data: await res.json() };
  },
  get: async (url) => {
    const res = await fetch(url, { method: 'GET' });
    return { data: await res.json() };
  }
};

window.authFunctions = {
  login: async (email, password) => {
    try {
      const res = await http.post('/api/v1/users/login', { email, password });
      if (res.data.status === 'success') {
        showAlert('success', 'Logged in successfully\!');
        window.setTimeout(() => { location.assign('/'); }, 1500);
      } else {
        showAlert('error', res.data.message || 'Login failed');
      }
    } catch (err) {
      showAlert('error', err.message || 'Login failed');
    }
  },
  
  logout: async () => {
    try {
      const res = await http.get('/api/v1/users/logout');
      if (res.data.status === 'success') location.reload(true);
    } catch (err) {
      showAlert('error', 'Error logging out\! Try again.');
    }
  },
  
  signup: async (name, email, password, passwordConfirm) => {
    try {
      const res = await http.post('/api/v1/users/signup', { name, email, password, passwordConfirm });
      if (res.data.status === 'success') {
        showAlert('success', 'Account created successfully\!');
        window.setTimeout(() => { location.assign('/'); }, 1500);
      } else {
        showAlert('error', res.data.message || 'Signup failed');
      }
    } catch (err) {
      showAlert('error', err.message || 'Signup failed');
    }
  }
};
