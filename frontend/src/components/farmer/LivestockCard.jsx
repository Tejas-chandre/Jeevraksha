import React from 'react';

const getHealthStatusBadge = (status) => {
  switch (status) {
    case 'Healthy':
      return (
        <span
          style={{
            background: '#ECFDF5',
            color: '#059669',
            border: '1px solid #A7F3D0',
            padding: '3px 10px',
            borderRadius: '999px',
            fontSize: '0.78rem',
            fontWeight: 700,
          }}
        >
          ● Healthy
        </span>
      );
    case 'Under Observation':
    case 'Under Treatment':
      return (
        <span
          style={{
            background: '#FFFBEB',
            color: '#D97706',
            border: '1px solid #FDE68A',
            padding: '3px 10px',
            borderRadius: '999px',
            fontSize: '0.78rem',
            fontWeight: 700,
          }}
        >
          ● {status}
        </span>
      );
    case 'High Risk':
    case 'Needs Attention':
    case 'Critical':
      return (
        <span
          style={{
            background: '#FEF2F2',
            color: '#DC2626',
            border: '1px solid #FCA5A5',
            padding: '3px 10px',
            borderRadius: '999px',
            fontSize: '0.78rem',
            fontWeight: 700,
          }}
        >
          ● {status}
        </span>
      );
    default:
      return (
        <span
          style={{
            background: '#F1F5F9',
            color: '#475569',
            border: '1px solid #CBD5E1',
            padding: '3px 10px',
            borderRadius: '999px',
            fontSize: '0.78rem',
            fontWeight: 700,
          }}
        >
          ● {status || 'Unknown'}
        </span>
      );
  }
};

const LivestockCard = ({ item, onViewProfile }) => {
  const isBatch = item.registrationType === 'batch';
  const speciesIcon =
    item.category === 'Cattle' ? '🐄' :
    item.category === 'Buffalo' ? '🦬' :
    item.category === 'Goat' ? '🐐' :
    item.category === 'Sheep' ? '🐑' : '🐔';

  const animalName = isBatch
    ? item.batchName || item.species || 'Livestock Batch'
    : item.name || item.species || 'Unnamed Animal';

  return (
    <div
      className="livestock-mobile-card-redesigned"
      style={{
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '14px',
        padding: '16px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '1.6rem' }}>{speciesIcon}</span>
          <div>
            <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#102A43', margin: 0 }}>
              {animalName}
            </h4>
            <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
              {item.id} {!isBatch && item.tagNumber ? `• TAG: ${item.tagNumber}` : ''}
            </span>
          </div>
        </div>
        <div>{getHealthStatusBadge(item.healthStatus)}</div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.84rem', color: '#334155', margin: '12px 0', padding: '10px', background: '#F8FAFC', borderRadius: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#64748B' }}>Category & Breed:</span>
          <strong>{item.category || 'N/A'} • {item.breed || 'N/A'}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#64748B' }}>{isBatch ? 'Count:' : 'Gender & Age:'}</span>
          <strong>{isBatch ? `${item.numberOfBirds || 0} Birds` : `${item.gender || 'N/A'} • ${item.age || 'N/A'}`}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#64748B' }}>Updated:</span>
          <span>{item.lastUpdated || item.updatedAt || 'Not available'}</span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '6px' }}>
        <button
          type="button"
          onClick={() => onViewProfile ? onViewProfile(item) : null}
          style={{
            background: '#ECFDF5',
            color: '#059669',
            border: '1px solid #A7F3D0',
            borderRadius: '8px',
            padding: '6px 14px',
            fontSize: '0.84rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          View Profile →
        </button>
      </div>
    </div>
  );
};

export default LivestockCard;
