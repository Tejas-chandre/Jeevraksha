import React from 'react';
import { getAssistanceStatusBadge } from './MyAssistanceRequestsTable';

const RequestDetailModal = ({ request, onClose, onContactProf }) => {
  if (!request) return null;

  return (
    <div className="modal-backdrop-overlay">
      <div className="modal-content-card" style={{ maxWidth: '640px' }}>
        <div className="modal-header-block flex-between" style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>
          <div>
            <span className="farm-id-badge" style={{ marginBottom: '0.4rem', display: 'inline-block' }}>
              Request ID: {request.id}
            </span>
            <h3 className="modal-title">Assistance Request Details</h3>
            <p className="modal-sub">{request.assistanceType} • {request.requestedDate}</p>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        <div className="modal-form-body" style={{ marginTop: '1rem' }}>
          <div className="modal-detail-fields-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="detail-field">
              <span className="detail-field-lbl">Animal ID</span>
              <strong className="detail-field-val" style={{ color: '#102A43' }}>{request.animalId}</strong>
            </div>

            <div className="detail-field">
              <span className="detail-field-lbl">Status</span>
              <div>{getAssistanceStatusBadge(request.status)}</div>
            </div>

            <div className="detail-field">
              <span className="detail-field-lbl">Health Issue</span>
              <strong className="detail-field-val" style={{ color: '#00A83B' }}>{request.healthIssue}</strong>
            </div>

            <div className="detail-field">
              <span className="detail-field-lbl">Assistance Type</span>
              <span className="detail-field-val">{request.assistanceType}</span>
            </div>

            <div className="detail-field" style={{ gridColumn: 'span 2' }}>
              <span className="detail-field-lbl">Problem Description</span>
              <p style={{ fontSize: '0.9rem', color: '#334155', marginTop: '0.2rem' }}>{request.description}</p>
            </div>

            <div className="detail-field">
              <span className="detail-field-lbl">Requested Date & Time</span>
              <span className="detail-field-val">{request.requestedDate} ({request.preferredTime})</span>
            </div>

            <div className="detail-field">
              <span className="detail-field-lbl">Location</span>
              <strong className="detail-field-val" style={{ color: '#102A43' }}>{request.location || 'Registered Farm'}</strong>
            </div>

            <div className="detail-field" style={{ gridColumn: 'span 2' }}>
              <span className="detail-field-lbl">Assigned Professional</span>
              <strong className="detail-field-val">{request.assignedProfessional} ({request.professionalRole})</strong>
            </div>

            {request.notes && (
              <div className="detail-field" style={{ gridColumn: 'span 2' }}>
                <span className="detail-field-lbl">Additional Notes</span>
                <p style={{ fontSize: '0.88rem', color: '#475569', marginTop: '0.2rem' }}>{request.notes}</p>
              </div>
            )}
          </div>

          <div className="modal-footer-actions flex-between" style={{ marginTop: '1.5rem' }}>
            <button
              type="button"
              className="btn-hfilter-clear"
              onClick={() => onContactProf(request.assignedProfessional)}
            >
              📞 Contact Professional
            </button>

            <button type="button" className="btn-modal-cancel" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RequestDetailModal;
