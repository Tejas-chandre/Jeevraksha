import React from 'react';

const AboutJeevrakshaCard = ({ onOpenAboutModal }) => {
  return (
    <div className="health-card-container" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="flex-between" style={{ marginBottom: '12px' }}>
        <h4 className="health-card-section-heading" style={{ fontSize: '18px' }}>About JeevRaksha</h4>
        <span className="rtype-badge rtype-green">v2.4.1</span>
      </div>

      <div className="about-compact-rows flex-col" style={{ gap: '8px', flex: 1 }}>
        <div className="flex-between" style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <span style={{ fontSize: '13px', color: '#64748b' }}>Application Version</span>
          <strong style={{ fontSize: '13px', color: '#102A43' }}>v2.4.1 Production</strong>
        </div>

        <div
          className="flex-between"
          style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9', cursor: 'pointer' }}
          onClick={() => onOpenAboutModal('Terms & Conditions', 'JeevRaksha Platform Terms of Service for Livestock Owners and Veterinary Service Providers.')}
        >
          <span style={{ fontSize: '13px', color: '#102A43' }}>Terms & Conditions</span>
          <span style={{ color: '#00A83B', fontWeight: 800, fontSize: '13px' }}>View ›</span>
        </div>

        <div
          className="flex-between"
          style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9', cursor: 'pointer' }}
          onClick={() => onOpenAboutModal('Privacy Policy', 'Data protection and confidentiality policy in compliance with National Livestock Digital Mission regulations.')}
        >
          <span style={{ fontSize: '13px', color: '#102A43' }}>Privacy Policy</span>
          <span style={{ color: '#00A83B', fontWeight: 800, fontSize: '13px' }}>View ›</span>
        </div>

        <div
          className="flex-between"
          style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9', cursor: 'pointer' }}
          onClick={() => onOpenAboutModal('About JeevRaksha', 'JeevRaksha is an AI-powered livestock health surveillance & disease outbreak prevention system built for Indian farmers.')}
        >
          <span style={{ fontSize: '13px', color: '#102A43' }}>About JeevRaksha</span>
          <span style={{ color: '#00A83B', fontWeight: 800, fontSize: '13px' }}>View ›</span>
        </div>
      </div>
    </div>
  );
};

export default AboutJeevrakshaCard;
