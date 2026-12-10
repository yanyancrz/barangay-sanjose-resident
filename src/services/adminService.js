import { api } from './api';
export const adminService={
  async residents(q, page) {
    return (await api.get('/admin/residents', { params: { q, page } })).data;
  },
  async updateRequest(id,values){return(await api.post(`/admin/requests/${encodeURIComponent(id)}/status`,values)).data;},
  async document(residentId,documentId){return(await api.get(`/admin/residents/${encodeURIComponent(residentId)}/documents/${encodeURIComponent(documentId)}`,{responseType:'blob'})).data;},
  async attachment(requestId,documentId){return(await api.get(`/admin/requests/${encodeURIComponent(requestId)}/attachments/${encodeURIComponent(documentId)}`,{responseType:'blob'})).data;},
};
