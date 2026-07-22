import { http, toQueryString } from './client.js';

export const invoicesApi = {
  list: (params) => http.get(`/invoices${toQueryString(params)}`),
  detail: (invoiceNumber) => http.get(`/invoices/${encodeURIComponent(invoiceNumber)}`),
  upload: (file, dryRun) => {
    const form = new FormData();
    form.append('file', file);
    return http.post(`/invoices/upload${toQueryString({ dryRun })}`, form);
  },
};

export const statementsApi = {
  list: (params) => http.get(`/statements${toQueryString(params)}`),
  upload: (file, dryRun) => {
    const form = new FormData();
    form.append('file', file);
    return http.post(`/statements/upload${toQueryString({ dryRun })}`, form);
  },
};
