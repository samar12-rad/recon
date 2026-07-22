import { http } from './client.js';

export const jobsApi = {
  list: () => http.get('/jobs'),
  get: (id) => http.get(`/jobs/${id}`),
};

export const opsApi = {
  seedSample: () => http.post('/ops/seed-sample'),
  generateDataset: (invoiceCount, customerCount) => http.post('/ops/generate-dataset', { invoiceCount, customerCount }),
};

export const reconciliationApi = {
  run: () => http.post('/reconcile/run'),
};
