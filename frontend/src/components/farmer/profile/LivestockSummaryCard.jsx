import React, { useMemo } from 'react';

const isAnimalActive = (animal) => {
  if (!animal) return false;
  const status = String(animal.status || '').trim().toLowerCase();
  const healthStatus = String(animal.healthStatus || '').trim().toLowerCase();
  return !['deceased', 'dead', 'inactive'].includes(status) && !['deceased', 'dead'].includes(healthStatus);
};

const normalizeSpecies = (animal) => {
  if (!animal) return 'Cattle';
  const cat = String(animal.category || '').trim();
  if (['Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'].includes(cat)) {
    return cat;
  }

  const raw = String(
    animal.species || animal.category || animal.animalType || ''
  ).trim().toLowerCase();

  if (raw.includes('buffalo')) return 'Buffalo';
  if (raw.includes('goat') || raw.includes('kid')) return 'Goat';
  if (raw.includes('sheep') || raw.includes('lamb') || raw.includes('ewe') || raw.includes('ram')) return 'Sheep';
  if (
    raw.includes('poultry') ||
    raw.includes('chicken') ||
    raw.includes('hen') ||
    raw.includes('bird') ||
    raw.includes('duck') ||
    raw.includes('chick') ||
    raw.includes('flock')
  ) {
    return 'Poultry';
  }
  if (
    raw.includes('cattle') ||
    raw.includes('cow') ||
    raw.includes('bull') ||
    raw.includes('calf') ||
    raw.includes('calves') ||
    raw.includes('ox') ||
    raw.includes('heifer')
  ) {
    return 'Cattle';
  }

  return 'Cattle';
};

const LivestockSummaryCard = ({ summary = {}, livestockList }) => {
  const counts = useMemo(() => {
    if (Array.isArray(livestockList)) {
      const activeList = livestockList.filter(isAnimalActive);
      const res = { Cattle: 0, Buffalo: 0, Goat: 0, Sheep: 0, Poultry: 0 };
      activeList.forEach((animal) => {
        const cat = normalizeSpecies(animal);
        if (res[cat] !== undefined) {
          if (cat === 'Poultry') {
            const qty = Number(
              animal.quantity ??
              animal.numberOfBirds ??
              animal.flockCount ??
              animal.count ??
              1
            );
            res.Poultry += Number.isFinite(qty) && qty > 0 ? qty : 1;
          } else {
            res[cat] += 1;
          }
        } else {
          res.Cattle += 1;
        }
      });
      const total = res.Cattle + res.Buffalo + res.Goat + res.Sheep + res.Poultry;
      return {
        total,
        cattle: res.Cattle,
        buffalo: res.Buffalo,
        goat: res.Goat,
        sheep: res.Sheep,
        poultry: res.Poultry,
      };
    }

    const cattle = typeof summary.cattle === 'number' ? summary.cattle : (Number(summary.cattle) || 0);
    const buffalo = typeof summary.buffalo === 'number' ? summary.buffalo : (Number(summary.buffalo) || 0);
    const goat = typeof summary.goat === 'number' ? summary.goat : (Number(summary.goat) || 0);
    const sheep = typeof summary.sheep === 'number' ? summary.sheep : (Number(summary.sheep) || 0);
    const poultry = typeof summary.poultry === 'number' ? summary.poultry : (Number(summary.poultry) || 0);
    const calculatedTotal = cattle + buffalo + goat + sheep + poultry;
    const total = typeof summary.total === 'number' ? summary.total : (summary.total !== undefined ? Number(summary.total) || calculatedTotal : calculatedTotal);

    return {
      total,
      cattle,
      buffalo,
      goat,
      sheep,
      poultry,
    };
  }, [summary, livestockList]);

  const speciesList = [
    { icon: '🐄', name: 'Cattle', count: counts.cattle, colorBg: '#eaf8ef', borderClr: '#bbf7d0' },
    { icon: '🦬', name: 'Buffalo', count: counts.buffalo, colorBg: '#eff6ff', borderClr: '#bfdbfe' },
    { icon: '🐐', name: 'Goat', count: counts.goat, colorBg: '#fff7ed', borderClr: '#fed7aa' },
    { icon: '🐑', name: 'Sheep', count: counts.sheep, colorBg: '#fef2f2', borderClr: '#fecaca' },
    { icon: '🐔', name: 'Poultry', count: counts.poultry, colorBg: '#f1f5f9', borderClr: '#cbd5e1' },
  ];

  return (
    <div className="health-card-container" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="flex-between" style={{ marginBottom: '14px' }}>
        <div>
          <h3 className="dash-section-title" style={{ fontSize: '18px', fontWeight: 700 }}>Livestock Summary</h3>
          <span style={{ fontSize: '12px', color: '#64748b' }}>Active registered animals</span>
        </div>
        <div className="total-livestock-badge" style={{ background: '#00A83B', color: 'white', padding: '6px 14px', borderRadius: '12px', textAlign: 'center' }}>
          <span style={{ display: 'block', fontSize: '10px', textTransform: 'uppercase', opacity: 0.9 }}>TOTAL</span>
          <strong style={{ fontSize: '18px', lineHeight: 1 }}>{counts.total}</strong>
        </div>
      </div>

      <div className="species-stat-5grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px', flex: 1, alignItems: 'center' }}>
        {speciesList.map((sp) => (
          <div key={sp.name} className="species-mini-stat-card" style={{ background: '#ffffff', border: `1.5px solid ${sp.borderClr}`, borderRadius: '12px', padding: '10px 6px', textAlign: 'center' }}>
            <span style={{ fontSize: '20px', display: 'block', marginBottom: '2px' }}>{sp.icon}</span>
            <strong style={{ fontSize: '15px', color: '#102A43', display: 'block', lineHeight: 1 }}>{sp.count}</strong>
            <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>{sp.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LivestockSummaryCard;
