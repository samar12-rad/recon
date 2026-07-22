import { http } from './client.js';

export const settingsApi = {
  list: () => http.get('/settings'),
  update: (key, value) => http.put(`/settings/${key}`, { value }),
};
