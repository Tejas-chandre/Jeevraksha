import React from 'react';
import { ArrowRight, Info } from 'lucide-react';

export function PageCard({ title, description, action, onAction, children, className = '' }) {
  return <section className={`sys-card ${className}`}>
    <div className="sys-card-head"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action && <button className="sys-outline-btn" type="button" onClick={onAction}>{action}<ArrowRight size={15}/></button>}</div>
    {children}
  </section>;
}

export function EmptyState({ icon: Icon = Info, title = 'No live data available', description = 'Connect the relevant backend service to populate this section.' }) {
  return <div className="sys-empty"><span><Icon size={22}/></span><strong>{title}</strong><p>{description}</p></div>;
}

export function MetricCard({ icon: Icon, value='—', label, description, onClick }) {
  return <button type="button" className="sys-metric" onClick={onClick}>
    <span className="sys-metric-icon"><Icon size={21}/></span><span className="sys-metric-copy"><strong>{value}</strong><b>{label}</b><small>{description}</small></span>
  </button>;
}

export function StatusRow({ icon: Icon, name, description, status='Awaiting live status', detail='' }) {
  const statusClass = String(status).toLowerCase().includes('operational') || String(status).toLowerCase().includes('available') ? 'ok' : String(status).toLowerCase().includes('degraded') || String(status).toLowerCase().includes('required') ? 'warn' : '';
  return <div className="sys-status-row"><span className="sys-status-icon"><Icon size={18}/></span><div><strong>{name}</strong><small>{description}{detail ? ` • ${detail}` : ''}</small></div><span className={`sys-status-pending ${statusClass}`}>{status}</span></div>;
}

export function TableEmpty({ columns = 1, message = 'No records available.' }) {
  return <div className="sys-table-empty" style={{ gridColumn: `span ${columns}` }}><Info size={17}/>{message}</div>;
}
