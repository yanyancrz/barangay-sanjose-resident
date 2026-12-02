import { api, resetCsrfToken } from './api';
export const authService = {
  async requestPasswordReset(email){return (await api.post('/auth/password-reset/request',{email},{timeout:30000})).data;},
  async resendPasswordReset(verificationId){return (await api.post('/auth/password-reset/resend',{verificationId},{timeout:30000})).data;},
  async verifyPasswordReset(verificationId,code){return (await api.post('/auth/password-reset/verify',{verificationId,code})).data;},
  async completePasswordReset(verificationId,resetToken,newPassword){await api.post('/auth/password-reset/complete',{verificationId,resetToken,newPassword});resetCsrfToken();},
  async me() { return (await api.get('/auth/me')).data; },
  async signup(values) { return (await api.post('/auth/signup', values)).data; },
  async verifySignup(values) { return (await api.post('/auth/signup/verify', values)).data; },
  async resendSignup(verificationId) { return (await api.post('/auth/signup/resend', { verificationId })).data; },
  async cancelSignup(verificationId) { await api.post('/auth/signup/cancel', { verificationId }); },
  async login(values) { const result = (await api.post('/auth/login', values)).data; resetCsrfToken(); return result; },
  async logout() { await api.post('/auth/logout'); resetCsrfToken(); },
};
