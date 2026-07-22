import { http, toQueryString } from './client.js';

export const mismatchesApi = {
  list: (params) => http.get(`/mismatches${toQueryString(params)}`),
  detail: (id) => http.get(`/mismatches/${id}`),
  resolve: (id, action, notes) => http.post(`/mismatches/${id}/resolve`, { action, notes }),
  comments: (id) => http.get(`/mismatches/${id}/comments`),
  addComment: (id, body) => http.post(`/mismatches/${id}/comments`, { body }),
};
