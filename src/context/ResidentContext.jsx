import { createContext, useContext, useEffect, useState } from 'react';
import { residentService } from '../services/residentService';
import { useAuth } from './AuthContext';
const ResidentContext = createContext(null);
export function ResidentProvider({ children }) {
  const { account } = useAuth();
  const [residents, setResidents] = useState([]);
  const [filesByDocumentId, setFilesByDocumentId] = useState({});
  useEffect(() => { setResidents([]); setFilesByDocumentId({}); }, [account?.id]);
  async function register(values, documents) {
    const result = await residentService.register(values, documents);
    setResidents(previous => [...previous, result.profile]);
    setFilesByDocumentId(previous => ({ ...previous, ...result.filesByDocumentId }));
    return result.profile;
  }
  return <ResidentContext.Provider value={{ residents, filesByDocumentId, register }}>{children}</ResidentContext.Provider>;
}
export const useResidents = () => useContext(ResidentContext);
