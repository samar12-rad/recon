import { http, toQueryString } from './client.js';

export const customersApi = {
  list: (params) => http.get(`/customers${toQueryString(params)}`),
  detail: (code) => http.get(`/customers/${encodeURIComponent(code)}`),
};
