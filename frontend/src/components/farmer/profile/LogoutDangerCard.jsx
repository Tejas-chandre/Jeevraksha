import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';

const LogoutDangerCard = () => {
  const { logout } = useAuth();
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const handleConfirmLogout = () => {
    setShowConfirmModal(false);
    if (logout) {
      logout();
    } else {
      window.location.href = '/login';
    }
  };

  return (
    <div className="health-card-container emergency-banner-container" style={{ height: '100%', background: '#fff7f7', border: '1.5px solid #fecaca', display: 'flex', flexDirection: 'column' }}>
      <div className="flex-between" style={{ marginBottom: '10px' }}>
        <div>
          <h4 style={{ fontSize: '18px', fontWeight: 800, color: '#991b1b' }}>Logout</h4>
          <p style={{ fontSize: '13px', color: '#b91c1c' }}>Securely log out of your account.</p>
        </div>
        <span style={{ fontSize: '1.8rem' }}>🚪</span>
      </div>

      <div style={{ background: '#ffffff', padding: '10px 12px', borderRadius: '10px', border: '1px solid #fee2e2', marginBottom: '14px', flex: 1 }}>
        <p style={{ fontSize: '12px', color: '#991b1b', fontStyle: 'italic', fontWeight: 600 }}>
          ⚠️ "Logging out will end your current session."
        </p>
      </div>

      <button
        type="button"
        className="btn-danger-red-auto"
        style={{ width: '100%', height: '40px' }}
        onClick={() => setShowConfirmModal(true)}
      >
        🚪 Logout Now
      </button>

      {/* CONFIRMATION MODAL */}
      {showConfirmModal && (
        <div className="modal-backdrop-overlay">
          <div className="modal-content-card" style={{ maxWidth: '420px', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🚪</div>
            <h3 className="modal-title" style={{ fontSize: '20px', color: '#102A43', marginBottom: '0.5rem' }}>
              Are you sure you want to logout?
            </h3>
            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '1.5rem' }}>
              You will need to sign in again to access your livestock health records and alerts.
            </p>

            <div className="modal-footer-actions flex-between" style={{ gap: '1rem' }}>
              <button
                type="button"
                className="btn-modal-cancel"
                style={{ width: '100%' }}
                onClick={() => setShowConfirmModal(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="btn-danger-red-auto"
                style={{ width: '100%', height: '42px' }}
                onClick={handleConfirmLogout}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LogoutDangerCard;
