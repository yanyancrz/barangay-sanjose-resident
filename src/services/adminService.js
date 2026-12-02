import { api } from './api';
export const adminService={
  async updateRequest(id,values){return(await api.post(`/admin/requests/${encodeURIComponent(id)}/status`,values)).data;},
  async document(residentId,documentId){return(await api.get(`/admin/residents/${encodeURIComponent(residentId)}/documents/${encodeURIComponent(documentId)}`,{responseType:'blob'})).data;},
  async attachment(requestId,documentId){return(await api.get(`/admin/requests/${encodeURIComponent(requestId)}/attachments/${encodeURIComponent(documentId)}`,{responseType:'blob'})).data;},
};
