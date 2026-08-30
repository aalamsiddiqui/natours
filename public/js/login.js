/* eslint-disable */
import { showAlert } from './alerts';

// Simple HTTP client using Fetch API
const http = {
  post: async (url, data) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const responseData = await res.json();
    if (!res.ok) throw new Error(responseData.message || 'Request failed');
    return { data: responseData };
  },
  get: async (url) => {
    const res = await fetch(url, { method: 'GET' });
    const responseData = await res.json();
    if (!res.ok) throw new Error(responseData.message || 'Request failed');
    return { data: responseData };
  }
};

export const login = async (email, password) => {
  try {
    const res = await http.post('/api/v1/users/login', {
      email,
      password
    });

    if (res.data.status === 'success') {
      showAlert('success', 'Logged in successfully!');
      window.setTimeout(() => {
        location.assign('/');
      }, 1500);
    }
  } catch (err) {
    showAlert('error', err.message || 'Login failed');
  }
};

export const logout = async () => {
  try {
    const res = await http.get('/api/v1/users/logout');
    if (res.data.status === 'success') location.reload(true);
  } catch (err) {
    console.log(err);
    showAlert('error', 'Error logging out! Try again.');
  }
};

export const signup = async (name, email, password, passwordConfirm) => {
  try {
    const res = await http.post('/api/v1/users/signup', {
      name,
      email,
      password,
      passwordConfirm
    });

    if (res.data.status === 'success') {
      showAlert('success', 'Account created successfully!');
      window.setTimeout(() => {
        location.assign('/');
      }, 1500);
    }
  } catch (err) {
    showAlert('error', err.message || 'Signup failed');
  }
};
