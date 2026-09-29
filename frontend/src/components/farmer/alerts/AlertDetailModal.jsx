import React from 'react';
import { useNavigate } from 'react-router-dom';
import { getSeverityBadge } from './PriorityAlertsGrid';

const AlertDetailModal = ({ alert, onClose, onContactVet }) => {
  const navigate = useNavigate();
  if (!alert) return null;

  return (
    <div className="modal-backdrop-overlay">
      <div className="modal-content-card" style={{ maxWidth: '640px' }}>
        <div className="modal-header-block flex-between" style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>
          <div>
            <div className="flex-align" style={{ gap: '0.5rem', marginBottom: '6px' }}>
              {getSeverityBadge(alert.severity || 'HIGH')}
              <span style={{ fontSize: '12px', color: '#64748b' }}>📅 {alert.date || 'Date not provided'}</span>
            </div>
            <h3 className="modal-title">{alert.title || alert.disease}</h3>
            <p className="modal-sub">📍 Location: {alert.location || 'Location not provided'}</p>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        <div className="modal-form-body" style={{ marginTop: '1rem' }}>
          <div className="detail-section" style={{ marginBottom: '1.2rem' }}>
            <h5 style={{ fontSize: '13px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
              WHAT HAPPENED?
            </h5>
            <p style={{ fontSize: '14px', color: '#334155', lineHeight: 1.5 }}>
              {alert.description || 'Several suspected livestock disease reports have been recorded in the nearby area by district field officers.'}
            </p>
          </div>

          <div className="detail-section" style={{ marginBottom: '1.2rem' }}>
            <h5 style={{ fontSize: '13px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
              WHICH LIVESTOCK MAY BE AFFECTED?
            </h5>
            <div className="flex-align" style={{ gap: '0.85rem' }}>
              <span className="hrec-by-pill">🐄 Cattle</span>
              <span className="hrec-by-pill">🦬 Buffalo</span>
            </div>
          </div>

          <div className="detail-section" style={{ marginBottom: '1.2rem' }}>
            <h5 style={{ fontSize: '13px', fontWeight: 800, color: '#15803d', textTransform: 'uppercase', marginBottom: '6px' }}>
              WHAT SHOULD THE FARMER DO?
            </h5>
            <div className="flex-col" style={{ gap: '6px', fontSize: '13px', color: '#334155' }}>
              {alert.actionSteps ? alert.actionSteps.map((step, idx) => (
                <span key={idx}>✓ {step}</span>
              )) : (
                <>
                  <span>✓ Avoid contact with unknown animals</span>
                  <span>✓ Isolate sick livestock immediately</span>
                  <span>✓ Clean feeding and drinking areas</span>
                  <span>✓ Monitor body temperature & symptoms</span>
                </>
              )}
            </div>
          </div>

          <div className="detail-section" style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1.5rem' }}>
            <h5 style={{ fontSize: '12px', fontWeight: 800, color: '#991b1b', textTransform: 'uppercase', marginBottom: '2px' }}>
              WHEN TO CONTACT A VETERINARIAN?
            </h5>
            <p style={{ fontSize: '13px', color: '#7f1d1d' }}>
              Contact a veterinarian immediately if animals show severe symptoms, reduced feed intake, or if multiple animals become sick.
            </p>
          </div>

          <div className="modal-footer-actions flex-between">
            <button
              type="button"
              className="btn-primary-green-auto"
              onClick={() => {
                onClose();
                navigate('/farmer/veterinary-assistance');
              }}
            >
              📞 Contact Veterinarian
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

export default AlertDetailModal;
