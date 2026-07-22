import { http, toQueryString } from './client.js';

export const dashboardApi = {
  summary: () => http.get('/dashboard/summary'),
  trend: (days = 30) => http.get(`/dashboard/trend${toQueryString({ days })}`),
  severityBreakdown: () => http.get('/dashboard/severity-breakdown'),
  aging: () => http.get('/dashboard/aging'),
  customerSummary: () => http.get('/dashboard/customers'),
};

export const exportApi = {
  jsonUrl: '/api/export/reconciliation.json',
  csvUrl: '/api/export/reconciliation.csv',
};
