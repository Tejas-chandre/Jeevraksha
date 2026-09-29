import React from 'react';
import { AlertTriangle, Bell, CheckCircle2, Clock3, FileText, FlaskConical, Microscope, MapPin, TestTube2 } from 'lucide-react';

const icons = { samples: FlaskConical, testing: Microscope, reports: FileText, alerts: Bell, tracking: MapPin, urgent: AlertTriangle, clock: Clock3, check: CheckCircle2, test: TestTube2 };

export const MetricCard = ({ value, label, icon = 'samples', iconBackground = '#E9F8EF', iconColor = '#00A651', active = false, onClick }) => {
  const Icon = icons[icon] || FlaskConical;
  const content = <>
    <span className="jr-lab-metric-icon" style={{ background: iconBackground, color: iconColor }}><Icon size={26} strokeWidth={1.9} /></span>
    <span className="jr-lab-metric-body"><strong>{value}</strong><span>{label}</span></span>
    <span className="jr-lab-metric-arrow" aria-hidden="true">→</span>
  </>;
  return <button type="button" className={`jr-lab-metric-card ${active ? 'active' : ''}`} onClick={onClick}>{content}</button>;
};

export const EmptyState = ({ icon = '🧪', title, text, action }) => <div className="jr-lab-empty"><div className="jr-lab-empty-icon">{icon}</div><h3>{title}</h3><p>{text}</p>{action}</div>;

export const statusClass = (value = '') => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const DetailRow = ({ label, value }) => <div className="jr-lab-detail-row"><span>{label}</span><strong>{value || '—'}</strong></div>;

export const Modal = ({ title, subtitle, children, onClose, wide = false }) => <div className="jr-lab-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className={`jr-lab-modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true"><div className="jr-lab-modal-header"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button type="button" className="jr-lab-modal-close" onClick={onClose} aria-label="Close">×</button></div><div className="jr-lab-modal-body">{children}</div></div></div>;
