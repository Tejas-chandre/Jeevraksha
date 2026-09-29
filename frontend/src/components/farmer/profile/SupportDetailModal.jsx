import React from 'react';

const SupportDetailModal = ({ title, content, onClose }) => {
  if (!title) return null;

  return (
    <div className="modal-backdrop-overlay">
      <div className="modal-content-card" style={{ maxWidth: '520px' }}>
        <div className="modal-header-block flex-between" style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>
          <div>
            <h3 className="modal-title">{title}</h3>
            <p className="modal-sub">JeevRaksha Information Center</p>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        <div className="modal-form-body" style={{ marginTop: '1rem' }}>
          <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1.5rem', whiteSpace: 'pre-line', fontSize: '14px', color: '#334155', lineHeight: 1.6 }}>
            {content}
          </div>

          <div className="modal-footer-actions flex-between" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn-modal-cancel" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupportDetailModal;
