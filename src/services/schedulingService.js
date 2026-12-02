import { api } from './api';
export const schedulingService={
  async assign(requestId,values){return(await api.post(`/admin/scheduling/requests/${encodeURIComponent(requestId)}/claim-date`,values)).data;},
  async cancel(requestId,version,reason){return(await api.post(`/admin/scheduling/bookings/${encodeURIComponent(requestId)}/cancel`,{version,reason})).data;},
};
