import { useState } from 'react';
import { Download,LoaderCircle } from 'lucide-react';
import { exportReportFile } from '../utils/reportExport';
export default function ReportExport({data}){
 const [format,setFormat]=useState('xlsx'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 async function exportReport(){if(busy)return;setBusy(true);setError('');setNotice('');try{if(format==='pdf')setNotice('In the print dialog, select Save as PDF, then Save.');await exportReportFile(data,format);}catch{setError('Could not export the report. Please try again.');}finally{setBusy(false);}}
 return <div className="report-export"><label htmlFor="report-export-format">Export format</label><div className="report-export-controls"><select id="report-export-format" value={format} disabled={busy} onChange={e=>{setFormat(e.target.value);setNotice('');setError('');}}><option value="xlsx">Excel (.xlsx)</option><option value="docx">Word / Docs (.docx)</option><option value="pdf">PDF (.pdf)</option></select><button className="button primary" disabled={busy} onClick={exportReport}>{busy?<LoaderCircle className="spin" size={17}/>:<Download size={17}/>} {busy?'Preparing…':'Export report'}</button></div>{notice&&<small role="status">{notice}</small>}{error&&<small className="error" role="alert">{error}</small>}</div>;
}
