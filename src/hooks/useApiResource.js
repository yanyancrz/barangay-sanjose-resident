import { useCallback, useEffect, useState } from 'react';
import { api, apiError } from '../services/api';
export function useApiResource(url,pollInterval=0) {
  const [data,setData]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[revision,setRevision]=useState(0);
  useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');setData(null);
    api.get(url,{signal:controller.signal}).then(response=>{if(!controller.signal.aborted)setData(previous=>previous?.id&&previous.id===response.data?.id&&Number(previous.version)>Number(response.data.version)?previous:response.data);}).catch(failure=>{if(!controller.signal.aborted)setError(apiError(failure));}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    const timer=pollInterval>0?setInterval(()=>{api.get(url,{signal:controller.signal}).then(response=>{if(!controller.signal.aborted){setData(previous=>previous?.id&&previous.id===response.data?.id&&Number(previous.version)>Number(response.data.version)?previous:response.data);setError('');}}).catch(()=>{});},pollInterval):null;
    return()=>{controller.abort();if(timer)clearInterval(timer);};
  },[url,revision,pollInterval]);
  const reload=useCallback(()=>setRevision(value=>value+1),[]);
  return {data,loading,error,replaceData:value=>{setData(value);setError('');setLoading(false);},reload};
}
