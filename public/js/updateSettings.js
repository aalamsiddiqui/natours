/* eslint-disable */
import { showAlert } from './alerts';

// type is either 'password' or 'data'
export const updateSettings = async (data, type) => {
  try {
    const url =
      type === 'password'
        ? '/api/v1/users/updateMyPassword'
        : '/api/v1/users/updateMe';

    const body = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        body.append(key, value);
      }
    });

    const res = await fetch(url, {
      method: 'PATCH',
      headers:
        type === 'password' ? { 'Content-Type': 'application/json' } : undefined,
      body: type === 'password' ? JSON.stringify(data) : body
    });

    const resData = await res.json();
    if (!res.ok || resData.status !== 'success') {
      throw new Error(resData.message || 'Update failed');
    }

    showAlert('success', `${type.toUpperCase()} updated successfully!`);
    return resData;
  } catch (err) {
    showAlert('error', err.message || 'Update failed');
    return null;
  }
};
