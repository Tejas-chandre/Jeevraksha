import React from 'react';

const FarmInfoCard = ({ farm = {}, onOpenEditFarm }) => {
  return (
    <div className="health-card-container" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="flex-between" style={{ marginBottom: '16px' }}>
        <h3 className="dash-section-title" style={{ fontSize: '18px', fontWeight: 700 }}>Farm Information</h3>
        <span className="rtype-badge rtype-blue">🏡 Registered Sector</span>
      </div>

      <div className="farm-info-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '1.25rem', flex: 1 }}>
        <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9', gridColumn: 'span 2' }}>
          <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>Farm Name</span>
          <strong style={{ fontSize: '15px', color: '#102A43' }}>{farm.farmName || 'Not added yet'}</strong>
        </div>

        <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>Village</span>
          <strong style={{ fontSize: '14px', color: '#102A43' }}>{farm.village || 'Not set'}</strong>
        </div>

        <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>Taluka</span>
          <strong style={{ fontSize: '14px', color: '#102A43' }}>{farm.taluka || 'Not set'}</strong>
        </div>

        <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>District</span>
          <strong style={{ fontSize: '14px', color: '#102A43' }}>{farm.district || 'Not set'}</strong>
        </div>

        <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
          <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>State</span>
          <strong style={{ fontSize: '14px', color: '#102A43' }}>{farm.state || 'Not set'}</strong>
        </div>

        <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f1f5f9', gridColumn: 'span 2' }}>
          <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>Farm Location</span>
          <strong style={{ fontSize: '13px', color: '#00A83B' }}>
            {farm.location ? `📍 ${farm.location}` : 'Location pending'}
          </strong>
        </div>
      </div>

      <button
        type="button"
        className="btn-secondary-white-auto"
        style={{ width: '100%', height: '40px' }}
        onClick={onOpenEditFarm}
      >
        🏠 Edit Farm Info
      </button>
    </div>
  );
};

export default FarmInfoCard;
