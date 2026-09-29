import React from 'react';

const AccountActivityCard = ({ activity }) => {
  return (
    <div className="health-card-container" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <h4 className="health-card-section-heading" style={{ fontSize: '18px', marginBottom: '4px' }}>Account Activity Summary</h4>
      <p className="health-card-section-sub" style={{ marginBottom: '12px' }}>Security log & update timestamps.</p>

      <div className="activity-fields-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', flex: 1 }}>
        <div style={{ background: '#f8fafc', padding: '8px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>Last Login</span>
          <strong style={{ fontSize: '12px', color: '#102A43' }}>{activity.lastLogin}</strong>
        </div>

        <div style={{ background: '#f8fafc', padding: '8px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>Account Created</span>
          <strong style={{ fontSize: '12px', color: '#102A43' }}>{activity.accountCreated}</strong>
        </div>

        <div style={{ background: '#f8fafc', padding: '8px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>Profile Last Updated</span>
          <strong style={{ fontSize: '12px', color: '#00A83B' }}>{activity.profileLastUpdated}</strong>
        </div>

        <div style={{ background: '#f8fafc', padding: '8px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>Farm Last Updated</span>
          <strong style={{ fontSize: '12px', color: '#00A83B' }}>{activity.farmLastUpdated}</strong>
        </div>
      </div>
    </div>
  );
};

export default AccountActivityCard;
