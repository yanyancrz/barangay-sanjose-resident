import { api } from './api';
export const documentService = {
  async getDocumentTypes() { return(await api.get('/document-types')).data; },
  async submitRequest(payload) {
    const input={documentId:payload.documentId,values:payload.values,documentIds:payload.documentIds||[]};
    if(payload.attachments?.length){const body=new FormData();body.append('payload',JSON.stringify(input));for(const item of payload.attachments){body.append('files',item.file);body.append('documentTypes',item.documentType);}return(await api.post('/requests',body,{timeout:60000})).data;}
    return(await api.post('/requests',input)).data;
  },
  async list(){return(await api.get('/requests')).data;},
  async summary(){return(await api.get('/requests/summary')).data;},
  async resubmit(id,values,version){return(await api.post(`/requests/${encodeURIComponent(id)}/resubmit`,{values,version})).data;},
  async attachment(requestId,documentId){return(await api.get(`/requests/${encodeURIComponent(requestId)}/attachments/${encodeURIComponent(documentId)}`,{responseType:'blob'})).data;},
  async uploadAttachment(id,file,type,version){const body=new FormData();body.append('file',file);body.append('documentType',type);body.append('version',version);return(await api.post(`/requests/${encodeURIComponent(id)}/attachments`,body,{timeout:60000})).data;},
};
