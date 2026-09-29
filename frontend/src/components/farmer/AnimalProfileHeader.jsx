import React from 'react';

const getHealthStatusBadge = (status = 'Healthy') => {
  const s = String(status).toLowerCase();

  if (s.includes('healthy')) {
    return (
      <span
        style={{
          background: '#ECFDF5',
          color: '#047857',
          border: '1px solid #A7F3D0',
          padding: '6px 14px',
          borderRadius: '999px',
          fontSize: '0.84rem',
          fontWeight: 800,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        🟢 Healthy
      </span>
    );
  }

  if (
    s.includes('treatment') ||
    s.includes('observation') ||
    s.includes('care')
  ) {
    return (
      <span
        style={{
          background: '#FFFBEB',
          color: '#B45309',
          border: '1px solid #FDE68A',
          padding: '6px 14px',
          borderRadius: '999px',
          fontSize: '0.84rem',
          fontWeight: 800,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        🟠 Under Treatment
      </span>
    );
  }

  return (
    <span
      style={{
        background: '#FEF2F2',
        color: '#B91C1C',
        border: '1px solid #FCA5A5',
        padding: '6px 14px',
        borderRadius: '999px',
        fontSize: '0.84rem',
        fontWeight: 800,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
      }}
    >
      🔴 {status || 'Needs Attention'}
    </span>
  );
};

const AnimalProfileHeader = ({ item, onOpenEdit, onOpenDeactivate }) => {
  if (!item) return null;

  const isBatch = item.registrationType === 'batch' || item.category === 'Poultry';
  const species = item.category || item.species || 'Cattle';
  const speciesIcon =
    species === 'Cattle'
      ? '🐄'
      : species === 'Buffalo'
      ? '🐃'
      : species === 'Goat'
      ? '🐐'
      : species === 'Sheep'
      ? '🐑'
      : '🐔';

  const animalName = isBatch
    ? (item.blockName ? `${item.blockName} — ${item.quantity || item.count || item.numberOfBirds || 0} birds` : item.batchName || item.flockName || 'Poultry Batch')
    : item.name || `${species} • Billa ${item.billaNumber || item.tagNumber || '—'}`;

  const animalId = item._recordId || item.recordId || item._id || item.id || '—';
  const tagId = isBatch
    ? item.blockName || item.billaNumber || item.tagNumber || '—'
    : item.billaNumber || item.tagNumber || item.tagId || '—';
  const breed = item.breed || item.breedName || 'Not specified';

  return (
    <div
      style={{
        background: '#FFFFFF',
        border: '1px solid #DDE7E3',
        borderRadius: '18px',
        padding: '20px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        marginBottom: '24px',
        boxShadow: '0 2px 8px rgba(15,23,42,0.03)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          flex: 1,
          minWidth: '240px',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '16px',
            background: '#ECFDF5',
            border: '2px solid #A7F3D0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2.2rem',
            flexShrink: 0,
          }}
        >
          {speciesIcon}
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <h2
            style={{
              fontSize: '1.4rem',
              fontWeight: 800,
              color: '#0F172A',
              margin: '0 0 4px',
            }}
          >
            {animalName}
          </h2>

          <div
            style={{
              fontSize: '0.84rem',
              color: '#475569',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px 14px',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontFamily: 'monospace',
                fontWeight: 700,
                color: '#0F172A',
              }}
            >
              {animalId}
            </span>
            <span>•</span>
            <span style={{ color: '#047857', fontWeight: 700 }}>
              Tag ID: {tagId}
            </span>
            <span>•</span>
            <span style={{ fontWeight: 600, color: '#64748B' }}>
              {species} • {breed}
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {getHealthStatusBadge(item.healthStatus)}

        {onOpenEdit && (
          <button
            type="button"
            onClick={onOpenEdit}
            style={{
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: '10px',
              padding: '8px 14px',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            ✏️ Edit Info
          </button>
        )}

        {onOpenDeactivate && item.healthStatus !== 'Inactive' && (
          <button
            type="button"
            onClick={onOpenDeactivate}
            style={{
              background: '#FFF1F2',
              border: '1px solid #FECDD3',
              borderRadius: '10px',
              padding: '8px 14px',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#991B1B',
              cursor: 'pointer',
            }}
          >
            🚫 Deactivate
          </button>
        )}
      </div>
    </div>
  );
};

export default AnimalProfileHeader;
