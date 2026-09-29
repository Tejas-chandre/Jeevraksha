import React from 'react';

const QuickEditLinksCard = ({ onOpenEditPersonal, onOpenEditContact, onOpenEditFarm }) => {
  return (
    <div className="health-card-container" style={{ height: '100%' }}>
      <h4 className="health-card-section-heading" style={{ fontSize: '18px', marginBottom: '4px' }}>Edit Profile Options</h4>
      <p className="health-card-section-sub" style={{ marginBottom: '14px' }}>Quick shortcuts to manage your account.</p>

      <div className="quick-link-rows flex-col" style={{ gap: '10px' }}>
        {/* ROW 1 */}
        <div
          className="clickable-setting-row flex-between"
          style={{ background: '#ffffff', border: '1px solid #e5e7eb', padding: '12px 14px', borderRadius: '12px', cursor: 'pointer', transition: '0.2s' }}
          onClick={onOpenEditPersonal}
        >
          <div className="flex-align" style={{ gap: '0.85rem' }}>
            <span style={{ fontSize: '1.4rem' }}>👤</span>
            <div>
              <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>Update Personal Information</strong>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Update your name and personal details.</span>
            </div>
          </div>
          <span style={{ color: '#00A83B', fontWeight: 800 }}>›</span>
        </div>

        {/* ROW 2 */}
        <div
          className="clickable-setting-row flex-between"
          style={{ background: '#ffffff', border: '1px solid #e5e7eb', padding: '12px 14px', borderRadius: '12px', cursor: 'pointer', transition: '0.2s' }}
          onClick={onOpenEditContact}
        >
          <div className="flex-align" style={{ gap: '0.85rem' }}>
            <span style={{ fontSize: '1.4rem' }}>📱</span>
            <div>
              <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>Update Contact Information</strong>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Update mobile number and email address.</span>
            </div>
          </div>
          <span style={{ color: '#00A83B', fontWeight: 800 }}>›</span>
        </div>

        {/* ROW 3 */}
        <div
          className="clickable-setting-row flex-between"
          style={{ background: '#ffffff', border: '1px solid #e5e7eb', padding: '12px 14px', borderRadius: '12px', cursor: 'pointer', transition: '0.2s' }}
          onClick={onOpenEditFarm}
        >
          <div className="flex-align" style={{ gap: '0.85rem' }}>
            <span style={{ fontSize: '1.4rem' }}>🏠</span>
            <div>
              <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>Update Farm Details</strong>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Update farm location and farm information.</span>
            </div>
          </div>
          <span style={{ color: '#00A83B', fontWeight: 800 }}>›</span>
        </div>
      </div>
    </div>
  );
};

export default QuickEditLinksCard;
