import { useState } from 'react';
import { Check, Clock3, Save, SlidersHorizontal } from 'lucide-react';
import './DailyDocumentLimits.css';
import { useApiResource } from '../hooks/useApiResource';
import { api,apiError } from '../services/api';
const limitText=value=>value==null?'Unlimited':Number(value)===0?'Paused':`${value} / day`;
export default function AdminSettings(){const resource=useApiResource('/admin/settings');return <><div className="admin-heading"><div><span className="eyebrow">BARANGAY ADMINISTRATION</span><h1>Settings</h1><p>Manage pickup instructions and daily request limits.</p></div></div>{resource.loading?<p role="status">Loading settings…</p>:resource.error?<section className="panel"><p className="error">{resource.error}</p><button className="button secondary" onClick={resource.reload}>Try again</button></section>:resource.data&&<SettingsEditor key={resource.data.version} initial={resource.data}/>}</>;}
function SettingsEditor({initial}){
 const [version,setVersion]=useState(initial.version),[savedPickup,setSavedPickup]=useState({releaseSchedule:initial.releaseSchedule,claimWindowDays:initial.claimWindowDays??45});
 const [schedule,setSchedule]=useState(initial.releaseSchedule),[days,setDays]=useState(initial.claimWindowDays??45),[limits,setLimits]=useState(initial.limits),[selected,setSelected]=useState([]),[mode,setMode]=useState('limit'),[amount,setAmount]=useState('');
 const [busy,setBusy]=useState(''),[pickupError,setPickupError]=useState(''),[limitError,setLimitError]=useState(''),[pickupNotice,setPickupNotice]=useState(''),[limitNotice,setLimitNotice]=useState('');
  const pickupChanged=schedule!==savedPickup.releaseSchedule||Number(days)!==savedPickup.claimWindowDays;

 const proposed=mode==='unlimited'?null:mode==='pause'?0:Number(amount);
 function toggle(id){setSelected(old=>old.includes(id)?old.filter(value=>value!==id):[...old,id]);setLimitError('');setLimitNotice('');}
 async function savePickup(e){e.preventDefault();if(busy)return;setBusy('pickup');setPickupError('');setPickupNotice('');try{const pickup={releaseSchedule:schedule,claimWindowDays:Number(days)};await api.post('/admin/settings',{...pickup,version,limits:[],updatePickupSettings:true});setVersion(old=>old+1);setSavedPickup(pickup);setPickupNotice('Pickup settings saved.');}catch(e){setPickupError(apiError(e));}finally{setBusy('');}}
 async function saveLimits(e){e.preventDefault();if(busy||!selected.length)return;setLimitError('');setLimitNotice('');if(mode==='limit'&&(amount===''||!Number.isInteger(proposed)||proposed<0||proposed>100000)){setLimitError('Enter a whole number from 0 to 100000.');return;}const updates=limits.filter(row=>selected.includes(row.documentId)&&row.dailyLimit!==proposed).map(row=>({documentId:row.documentId,dailyLimit:proposed}));if(!updates.length){setLimitNotice('Selected documents already have this limit.');return;}setBusy('limits');try{await api.post('/admin/settings',{...savedPickup,version,limits:updates,updatePickupSettings:false});setLimits(old=>old.map(row=>selected.includes(row.documentId)?{...row,dailyLimit:proposed}:row));setVersion(old=>old+1);setSelected([]);setLimitNotice(`${updates.length} document limit${updates.length===1?'':'s'} updated.`);}catch(e){setLimitError(apiError(e));}finally{setBusy('');}}
  return <div className="compact-settings">

  <form className="panel compact-settings-section" onSubmit={savePickup}><fieldset disabled={!!busy}><div className="compact-settings-heading"><h2>Pickup settings</h2><span>For future pickup confirmations</span></div><div className="compact-pickup-fields"><div className="field"><label htmlFor="default-release-schedule">Pickup days, hours &amp; instructions</label><textarea id="default-release-schedule" rows={2} maxLength={1000} required value={schedule} onChange={e=>{setSchedule(e.target.value);setPickupNotice('');}} placeholder="Enter the barangay's release days and hours."/></div><div className="field"><label htmlFor="claim-window-days">Days to claim</label><input id="claim-window-days" type="number" min={1} max={365} required value={days} onChange={e=>{setDays(e.target.value);setPickupNotice('');}}/><small>Starts when marked ready for pickup.</small></div></div><div className="compact-settings-footer"><small>Saves pickup instructions and claim days only.</small><button className="button secondary" disabled={!pickupChanged||!!busy}><Save size={16}/>{busy==='pickup'?'Saving…':'Save pickup settings'}</button></div>{pickupError&&<p className="error" role="alert">{pickupError}</p>}{pickupNotice&&<p className="compact-settings-success" role="status"><Check size={16}/>{pickupNotice}</p>}</fieldset></form>
  <form className="panel compact-settings-section daily-limits" onSubmit={saveLimits}>
    <fieldset disabled={Boolean(busy)}>
      <header className="daily-limits-header">
        <span className="daily-limits-icon"><SlidersHorizontal size={22} aria-hidden="true"/></span>
        <div><h2>Daily document limits</h2><p>Manage how many requests each document accepts per day.</p></div>
      </header>
      <div className="daily-limits-layout">
        <section aria-labelledby="daily-limit-list-title">
          <div className="daily-limits-list-heading">
            <h3 id="daily-limit-list-title">Documents</h3>
            <span className="daily-limits-count" aria-live="polite">{selected.length} of {limits.length} selected</span>
          </div>
          <div className="compact-selection-tools">
            <button type="button" id="select-all-limits" disabled={!limits.length || selected.length === limits.length} onClick={() => {
              setSelected(limits.map(row => row.documentId)); setLimitError(''); setLimitNotice('');
            }}>Select all</button>
            <button type="button" id="clear-limit-selection" disabled={!selected.length} onClick={() => {
              setSelected([]); setLimitError(''); setLimitNotice('');
            }}>Clear selection</button>
          </div>
          <div className="compact-document-list">
            {limits.map(row => {
              const checked = selected.includes(row.documentId);
              const state = row.dailyLimit == null ? 'unlimited' : Number(row.dailyLimit) === 0 ? 'paused' : 'limited';
              return <label className={'compact-limit-row' + (checked ? ' selected' : '')} key={row.documentId}>
                <input type="checkbox" id={'select-limit-' + row.documentId} checked={checked} onChange={() => toggle(row.documentId)}/>
                <span>{row.name}</span>
                <small className={'daily-limit-badge daily-limit-' + state}>{limitText(row.dailyLimit)}</small>
              </label>;
            })}
          </div>
        </section>
        <section className="daily-limits-editor" aria-labelledby="daily-limit-editor-title">
          <h3 id="daily-limit-editor-title">Update selected documents</h3>
          <div className="compact-limit-controls">
            <div className="field"><label htmlFor="bulk-limit-mode">Request availability</label>
              <select id="bulk-limit-mode" value={mode} onChange={event => {setMode(event.target.value);setLimitNotice('');}}>
                <option value="limit">Set daily limit</option><option value="unlimited">Unlimited</option><option value="pause">Pause requests</option>
              </select>
            </div>
            {mode === 'limit' && <div className="field compact-limit-amount">
              <label htmlFor="bulk-daily-limit">Requests per day</label>
              <input id="bulk-daily-limit" type="number" min={0} max={100000} step={1} required value={amount} onChange={event => {
                setAmount(event.target.value);setLimitNotice('');
              }} placeholder="e.g. 25"/>
            </div>}
          </div>
          <p className="daily-limits-reset"><Clock3 size={16} aria-hidden="true"/> Limits reset at midnight, Philippine time.</p>
          <button className="button primary compact-update-limits" disabled={!selected.length || Boolean(busy)}>
            <Save size={16} aria-hidden="true"/> {busy === 'limits' ? 'Updating…' : selected.length ? 'Update ' + selected.length + (selected.length === 1 ? ' document' : ' documents') : 'Update limits'}
          </button>
          {limitError && <p className="error" role="alert">{limitError}</p>}
          {limitNotice && <p className="compact-settings-success" role="status"><Check size={16} aria-hidden="true"/>{limitNotice}</p>}
        </section>
      </div>
    </fieldset>
  </form>

 </div>;
}
