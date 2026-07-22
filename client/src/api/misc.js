import { http, toQueryString } from './client.js';

export const searchApi = {
  search: (q) => http.get(`/search${toQueryString({ q })}`),
};

export const auditApi = {
  list: (params) => http.get(`/audit-log${toQueryString(params)}`),
};
