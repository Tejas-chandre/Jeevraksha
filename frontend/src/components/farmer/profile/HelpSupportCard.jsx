import React from 'react';

const HelpSupportCard = ({ onOpenSupportModal }) => {
  return (
    <div className="health-card-container" style={{ height: '100%' }}>
      <h4 className="health-card-section-heading" style={{ fontSize: '18px', marginBottom: '4px' }}>Help & Support</h4>
      <p className="health-card-section-sub" style={{ marginBottom: '14px' }}>Assistance and technical helpline.</p>

      <div className="help-rows flex-col" style={{ gap: '10px' }}>
        {/* ROW 1 */}
        <div
          className="clickable-setting-row flex-between"
          style={{ background: '#ffffff', border: '1px solid #e5e7eb', padding: '12px 14px', borderRadius: '12px', cursor: 'pointer', transition: '0.2s' }}
          onClick={() => onOpenSupportModal('Contact Support', 'Call JeevRaksha Help Desk at 1800-123-4567 or email support@jeevraksha.gov.in.')}
        >
          <div className="flex-align" style={{ gap: '0.85rem' }}>
            <span style={{ fontSize: '1.3rem' }}>🎧</span>
            <div>
              <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>Contact Support</strong>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Get help from JeevRaksha support.</span>
            </div>
          </div>
          <span style={{ color: '#00A83B', fontWeight: 800 }}>›</span>
        </div>

        {/* ROW 2 */}
        <div
          className="clickable-setting-row flex-between"
          style={{ background: '#ffffff', border: '1px solid #e5e7eb', padding: '12px 14px', borderRadius: '12px', cursor: 'pointer', transition: '0.2s' }}
          onClick={() => onOpenSupportModal('Frequently Asked Questions', '1. How do I register new cattle?\nGo to My Livestock -> Add Livestock.\n2. How to report disease?\nGo to Health Records or Alerts.')}
        >
          <div className="flex-align" style={{ gap: '0.85rem' }}>
            <span style={{ fontSize: '1.3rem' }}>❓</span>
            <div>
              <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>FAQs</strong>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Find answers to common questions.</span>
            </div>
          </div>
          <span style={{ color: '#00A83B', fontWeight: 800 }}>›</span>
        </div>

        {/* ROW 3 */}
        <div
          className="clickable-setting-row flex-between"
          style={{ background: '#ffffff', border: '1px solid #e5e7eb', padding: '12px 14px', borderRadius: '12px', cursor: 'pointer', transition: '0.2s' }}
          onClick={() => onOpenSupportModal('Report Technical Issue', 'Describe the issue you are facing in the application. Our technical team will review logs.')}
        >
          <div className="flex-align" style={{ gap: '0.85rem' }}>
            <span style={{ fontSize: '1.3rem' }}>⚠️</span>
            <div>
              <strong style={{ fontSize: '14px', color: '#102A43', display: 'block' }}>Report a Technical Problem</strong>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Report an issue with the application.</span>
            </div>
          </div>
          <span style={{ color: '#00A83B', fontWeight: 800 }}>›</span>
        </div>
      </div>
    </div>
  );
};

export default HelpSupportCard;
