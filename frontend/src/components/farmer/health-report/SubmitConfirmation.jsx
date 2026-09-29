import React from 'react';
import { CheckCircle2, FileCheck2, Loader2, ShieldCheck, X } from 'lucide-react';

const SubmitConfirmation = ({ isOpen, onClose, onConfirm, isSubmitting = false }) => {
  if (!isOpen) return null;
  return (
    <div className="modal-backdrop-overlay" role="dialog" aria-modal="true" aria-labelledby="submit-report-title">
      <div className="modal-content-card jr-submit-confirmation">
        <div className="modal-header-bar">
          <div className="jr-submit-title-wrap">
            <span className="jr-submit-icon"><FileCheck2 size={22}/></span>
            <div><h3 id="submit-report-title" className="modal-title">Submit health report?</h3><p className="modal-sub">Final review before the case enters veterinary assessment.</p></div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} disabled={isSubmitting} aria-label="Close confirmation"><X size={18}/></button>
        </div>
        <div className="modal-form-body">
          <div className="jr-confirm-checklist">
            <div><CheckCircle2 size={18}/><span>Animal, symptoms and location details will be submitted.</span></div>
            <div><ShieldCheck size={18}/><span>A canonical case will be created and visible in Health Records.</span></div>
          </div>
          <p className="jr-confirm-help">You can continue tracking the case after submission. Clinical decisions remain with the assigned veterinary team.</p>
          <div className="modal-actions-footer">
            <button type="button" className="btn-cancel" onClick={onClose} disabled={isSubmitting}>Continue editing</button>
            <button type="button" className="auth-submit-btn jr-confirm-submit" onClick={onConfirm} disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 size={17} className="jr-spin"/> Submitting…</> : 'Submit report'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default SubmitConfirmation;
