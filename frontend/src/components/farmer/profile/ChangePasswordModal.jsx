import React, { useState } from 'react';

const ChangePasswordModal = ({ onClose, onSave }) => {
  const [currPassword, setCurrPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match!');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    onSave();
    onClose();
  };

  return (
    <div className="modal-backdrop-overlay">
      <div className="modal-content-card" style={{ maxWidth: '480px' }}>
        <div className="modal-header-block flex-between" style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>
          <div>
            <h3 className="modal-title">🔐 Change Password</h3>
            <p className="modal-sub">Update your account security credentials</p>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form-body" style={{ marginTop: '1rem' }}>
          {error && (
            <div style={{ background: '#fef2f2', color: '#dc2626', padding: '8px 12px', borderRadius: '8px', fontSize: '13px', marginBottom: '1rem', fontWeight: 600 }}>
              {error}
            </div>
          )}

          <div className="hfilter-item-group" style={{ marginBottom: '1rem' }}>
            <label className="hfilter-label">Current Password *</label>
            <input
              type="password"
              className="hsearch-field-input"
              value={currPassword}
              onChange={(e) => setCurrPassword(e.target.value)}
              required
            />
          </div>

          <div className="hfilter-item-group" style={{ marginBottom: '1rem' }}>
            <label className="hfilter-label">New Password *</label>
            <input
              type="password"
              className="hsearch-field-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>

          <div className="hfilter-item-group" style={{ marginBottom: '1.5rem' }}>
            <label className="hfilter-label">Confirm New Password *</label>
            <input
              type="password"
              className="hsearch-field-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <div className="modal-footer-actions flex-between">
            <button type="button" className="btn-modal-cancel" onClick={onClose}>
              Cancel
            </button>

            <button type="submit" className="btn-primary-green-auto">
              Update Password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
