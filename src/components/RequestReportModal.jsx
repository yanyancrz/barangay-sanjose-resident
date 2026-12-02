import { useEffect, useRef, useState } from 'react';
import { CalendarRange, Download, FileSpreadsheet, FileText, LoaderCircle, Printer, X } from 'lucide-react';
import { api, apiError } from '../services/api';
import { exportReportFile, manilaReportDay } from '../utils/reportExport';
import './RequestReportModal.css';

const ranges = [
  ['today', 'Today', 1],
  ['week', 'Last 7 days', 7],
  ['month', 'Last 30 days', 30],
  ['custom', 'Custom range'],
];

const formats = [
  ['xlsx', 'Excel', '.xlsx', FileSpreadsheet],
  ['docx', 'Word / Docs', '.docx', FileText],
  ['pdf', 'PDF', 'Save as PDF', Printer],
];

function datesFor(days) {
  const now = Date.now();
  return [manilaReportDay(new Date(now - (days - 1) * 86400000)), manilaReportDay(new Date(now))];
}

export default function RequestReportModal({ onClose }) {
  const dialog = useRef(null);
  const rangeField = useRef(null);
  const [range, setRange] = useState('month');
  const [[from, to], setDates] = useState(() => datesFor(30));
  const [format, setFormat] = useState('xlsx');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const panel = dialog.current;
    if (!panel.open) {
      panel.showModal();
      rangeField.current?.focus();
    }
  }, []);

  function close() {
    dialog.current?.close();
    onClose();
  }

  function changeRange(event) {
    const next = event.target.value;
    setRange(next);
    const days = ranges.find(([id]) => id === next)?.[2];
    if (days) setDates(datesFor(days));
    setError('');
    setNotice('');
  }

  function changeDate(start, end) {
    setDates([start, end]);
    setRange('custom');
    setError('');
    setNotice('');
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setNotice('');
    if (!from || !to || from > to) {
      setError('Enter a start date on or before the end date.');
      return;
    }

    setError('');
    setBusy(true);
    try {
      const query = new URLSearchParams({ period: 'daily', from, to });
      const { data } = await api.get('/admin/reports?' + query);
      if (format === 'pdf') setNotice('Choose Save as PDF in the print dialog.');
      await exportReportFile(data, format);
      if (format !== 'pdf') setNotice('Report downloaded.');
    } catch (failure) {
      setNotice('');
      setError(failure.response ? apiError(failure) : 'Could not export the report. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <dialog ref={dialog} className="request-report-dialog" aria-labelledby="request-report-title"
    onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <header className="request-report-header">
      <span className="request-report-icon"><CalendarRange size={22} aria-hidden="true"/></span>
      <div><h2 id="request-report-title">Generate report</h2><p>All document requests in the selected date range.</p></div>
      <button type="button" className="request-report-close" aria-label="Close report" disabled={busy} onClick={close}><X size={21} aria-hidden="true"/></button>
    </header>
    <form className="request-report-form" onSubmit={submit}>
      <fieldset disabled={busy}>
        <div className="field"><label htmlFor="request-report-range">Date range</label>
          <select id="request-report-range" ref={rangeField} value={range} onChange={changeRange}>
            {ranges.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </div>
        <div className="request-report-dates">
          <div className="field"><label htmlFor="request-report-from">From</label>
            <input id="request-report-from" required type="date" value={from} max={to || undefined} onChange={event => changeDate(event.target.value, to)}/>
          </div>
          <div className="field"><label htmlFor="request-report-to">Through</label>
            <input id="request-report-to" required type="date" value={to} min={from || undefined} onChange={event => changeDate(from, event.target.value)}/>
          </div>
        </div>
        <fieldset className="request-report-formats">
          <legend>Export format</legend>
          <div className="request-report-format-options">{formats.map(([id, label, extension, Icon]) =>
            <label className="request-report-format" key={id}>
              <input type="radio" name="request-report-format" value={id} checked={format === id} onChange={() => {setFormat(id);setError('');setNotice('');}}/>
              <Icon size={19} aria-hidden="true"/>
              <span><strong>{label}</strong><small>{extension}</small></span>
            </label>
          )}</div>
        </fieldset>
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="request-report-feedback" role="status">{notice}</p>}
      <footer className="request-report-actions">
        <button type="button" className="button secondary" disabled={busy} onClick={close}>Cancel</button>
        <button className="button primary" type="submit" disabled={busy}>
          {busy ? <LoaderCircle className="spin" size={16} aria-hidden="true"/> : <Download size={16} aria-hidden="true"/>}
          {busy ? 'Preparing…' : 'Export report'}
        </button>
      </footer>
    </form>
  </dialog>;
}
