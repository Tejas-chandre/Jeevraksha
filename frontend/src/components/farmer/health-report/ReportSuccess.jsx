import React from 'react';
import { ArrowRight, CheckCircle2, ClipboardList, Home, PlusCircle, WifiOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ReportSuccess = ({ caseId, syncState = 'SYNCED', onReportAnother }) => {
  const navigate = useNavigate();
  const pendingSync = syncState === 'PENDING';
  return (
    <section className="jr-report-success" aria-live="polite">
      <div className={`jr-report-success-icon ${pendingSync ? 'pending' : ''}`}>{pendingSync ? <WifiOff size={31}/> : <CheckCircle2 size={34}/>}</div>
      <span className="jr-report-success-kicker">{pendingSync ? 'SAVED SAFELY' : 'REPORT SUBMITTED'}</span>
      <h2>{pendingSync ? 'Health report saved for synchronization' : 'Your health issue has been reported'}</h2>
      <p className="jr-report-success-lead">{pendingSync ? 'The report is stored locally and will receive its official case ID after the backend accepts it.' : 'The report is now part of the JeevRaksha case workflow and can be followed from Health Records.'}</p>
      <div className="jr-report-case-card">
        <span>{pendingSync ? 'Synchronization status' : 'Case ID'}</span>
        <strong>{pendingSync ? 'Pending network synchronization' : (caseId || 'Created successfully')}</strong>
        <small>{pendingSync ? 'Keep the application open when connectivity returns.' : 'Submitted for veterinary assessment'}</small>
      </div>
      <div className="jr-report-next"><strong>What happens next?</strong><span>Veterinary triage → assessment → treatment / investigation → follow-up.</span></div>
      <div className="jr-report-success-actions">
        <button type="button" className="jr-report-primary" onClick={() => navigate('/farmer/health-records')}><ClipboardList size={17}/> View health records <ArrowRight size={16}/></button>
        <button type="button" className="jr-report-secondary" onClick={() => navigate('/farmer/dashboard')}><Home size={17}/> Dashboard</button>
        <button type="button" className="jr-report-secondary" onClick={onReportAnother}><PlusCircle size={17}/> Report another issue</button>
      </div>
    </section>
  );
};
export default ReportSuccess;
