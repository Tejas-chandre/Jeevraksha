import React from 'react';

const PrivacySecurityCard = ({ onOpenChangePassword, onToastNotice }) => {
  return (
    <div className="health-card-container" style={{ height: '100%' }}>
      <h4 className="health-card-section-heading" style={{ fontSize: '18px', marginBottom: '4px' }}>Privacy & Security</h4>
      <p className="health-card-section-sub" style={{ marginBottom: '14px' }}>Manage account security and credentials.</p>

      <div className="privacy-rows flex-col" style={{ gap: '10px' }}>
        {/* ITEM 1 */}
        <div
          className="clickable-setting-row flex-between"
          style={{ background: '#ffffff', border: '1px solid #e5e7eb', padding: '12px 14px', borderRadius: '12px', cursor: 'pointer', transition: '0.2s' }}
          onClick={onOpenChangePassword}
        >
          <div className="flex-align" style={{ gap: '0.85rem' }}>
            <span style={{ fontSize: '1.3rem' }}>🔐</span>
            <div>
              <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>Change Password</strong>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Update your account password.</span>
            </div>
          </div>
          <span style={{ color: '#00A83B', fontWeight: 800 }}>›</span>
        </div>

        {/* ITEM 2 */}
        <div
          className="clickable-setting-row flex-between"
          style={{ background: '#ffffff', border: '1px solid #e5e7eb', padding: '12px 14px', borderRadius: '12px', cursor: 'pointer', transition: '0.2s' }}
          onClick={() => onToastNotice && onToastNotice('Login & Security Settings: 2FA is active.')}
        >
          <div className="flex-align" style={{ gap: '0.85rem' }}>
            <span style={{ fontSize: '1.3rem' }}>🛡️</span>
            <div>
              <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>Login & Security Settings</strong>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Manage login devices & sessions.</span>
            </div>
          </div>
          <span style={{ color: '#00A83B', fontWeight: 800 }}>›</span>
        </div>

        {/* ITEM 3 */}
        <div
          className="clickable-setting-row flex-between"
          style={{ background: '#ffffff', border: '1px solid #e5e7eb', padding: '12px 14px', borderRadius: '12px', cursor: 'pointer', transition: '0.2s' }}
          onClick={() => onToastNotice && onToastNotice('Account Privacy: Data sharing set to Government Health Network only.')}
        >
          <div className="flex-align" style={{ gap: '0.85rem' }}>
            <span style={{ fontSize: '1.3rem' }}>🔒</span>
            <div>
              <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>Account Privacy</strong>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Manage your account privacy preferences.</span>
            </div>
          </div>
          <span style={{ color: '#00A83B', fontWeight: 800 }}>›</span>
        </div>
      </div>
    </div>
  );
};

export default PrivacySecurityCard;
