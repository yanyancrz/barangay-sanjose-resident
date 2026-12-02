import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { documentService } from '../services/documentService';
import { apiError } from '../services/api';
const RequestContext=createContext(null);
export function RequestProvider({children}) {
 const {account,isWorkspace}=useAuth();const [requests,setRequests]=useState([]),[summary,setSummary]=useState({}),[error,setError]=useState('');
 async function refresh(){try{const [list,counts]=await Promise.all([documentService.list(),documentService.summary()]);setRequests(list.items);setSummary(counts);setError('');}catch(failure){setError(apiError(failure));}}
 useEffect(()=>{let active=true;setRequests([]);setSummary({});setError('');if(account&&!isWorkspace)Promise.all([documentService.list(),documentService.summary()]).then(([list,counts])=>{if(active){setRequests(list.items);setSummary(counts);}}).catch(failure=>{if(active)setError(apiError(failure));});return()=>{active=false;};},[account?.id,isWorkspace]);
 const submit=async payload=>{const saved=await documentService.submitRequest(payload);await refresh();return saved;};
 return <RequestContext.Provider value={{requests,summary,error,submit,refresh}}>{children}</RequestContext.Provider>;
}
export const useRequests=()=>useContext(RequestContext);
