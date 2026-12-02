import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import './WalkInAlert.css';

const icons = { error: AlertCircle, success: CheckCircle2, info: Info };
const titles = { error: 'Something needs attention', success: 'Completed', info: 'Information' };

export default function WalkInAlert({ variant = 'error', title, children, onDismiss, action }) {
  const Icon = icons[variant] || Info;
  return <div className={`walk-in-alert walk-in-alert-${variant}`} role={variant === 'error' ? 'alert' : 'status'}>
    <span className="walk-in-alert-icon"><Icon size={19} aria-hidden="true"/></span>
    <div className="walk-in-alert-content"><strong>{title || titles[variant] || titles.info}</strong><p>{children}</p>{action && <div className="walk-in-alert-action">{action}</div>}</div>
    {onDismiss && <button type="button" className="walk-in-alert-dismiss" onClick={onDismiss} aria-label="Dismiss message"><X size={17}/></button>}
  </div>;
}
