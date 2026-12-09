import { api } from './api';
export const residentService = {
  async updateProfile(profile,expectedVersion){return (await api.post('/residents/me/profile/update',{profile,expectedVersion})).data;},
  async updatePhoto(file,expectedVersion){const data=new FormData();data.append('photo',file);data.append('expectedVersion',expectedVersion);return (await api.post('/residents/me/photo',data,{timeout:30000})).data.profile;},
  async removePhoto(expectedVersion){return (await api.post('/residents/me/photo/remove',{expectedVersion})).data.profile;},
  async updateAccount(values){return (await api.post('/residents/me/account',values)).data;},
  async register(values, documents) {
    const data = new FormData();
    data.append('profile', JSON.stringify({ ...values, documentCombination: documents.option, idType: documents.idType, confirmed: documents.confirmed, idAddressDeclared: documents.idAddressDeclared }));
    data.append('validId', documents.validId);
    data.append('validIdBack', documents.validIdBack);
    data.append('selfieWithId', documents.selfieWithId);
    if (documents.option !== 'A') data.append('supportingFile', documents.supportingFile);
    const result = (await api.post('/residents/me/profile', data, { timeout: 60000 })).data;
    return { profile: result.profile, filesByDocumentId: {} };
  },
  async document(documentId) { return (await api.get('/residents/me/documents/' + encodeURIComponent(documentId), { responseType: 'blob' })).data; },
};
