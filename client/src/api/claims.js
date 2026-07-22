import { http, toQueryString } from './client.js';

export const claimsApi = {
  list: (params) => http.get(`/claims${toQueryString(params)}`),
  detail: (claimNumber) => http.get(`/claims/${encodeURIComponent(claimNumber)}`),
  transitions: (claimNumber) => http.get(`/claims/${encodeURIComponent(claimNumber)}/transitions`),
  updateStatus: (claimNumber, status, approved_amount, notes) =>
    http.put(`/claims/${encodeURIComponent(claimNumber)}`, { status, approved_amount, notes }),
  comments: (claimNumber) => http.get(`/claims/${encodeURIComponent(claimNumber)}/comments`),
  addComment: (claimNumber, body) => http.post(`/claims/${encodeURIComponent(claimNumber)}/comments`, { body }),
  uploadAttachment: (claimNumber, file) => {
    const form = new FormData();
    form.append('file', file);
    return http.post(`/claims/${encodeURIComponent(claimNumber)}/attachments`, form);
  },
  attachmentDownloadUrl: (claimNumber, attachmentId) =>
    `/api/claims/${encodeURIComponent(claimNumber)}/attachments/${attachmentId}/download`,
};
