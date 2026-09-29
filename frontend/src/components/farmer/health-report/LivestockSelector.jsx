import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { farmerDataService } from '../../../services/farmerDataService';

const SPECIES = [
  { id: 'Cattle', label: 'Cattle', icon: '🐄' },
  { id: 'Buffalo', label: 'Buffalo', icon: '🐃' },
  { id: 'Goat', label: 'Goat', icon: '🐐' },
  { id: 'Sheep', label: 'Sheep', icon: '🐑' },
  { id: 'Poultry', label: 'Poultry', icon: '🐔' },
];

const matchesSpecies = (animal, spec) => {
  if (!animal) return false;
  const cat = String(animal.category || '').trim();
  if (cat === spec) return true;
  const speciesAttr = String(
    animal.species || animal.category || animal.animalType || ''
  ).toLowerCase();
  if (
    spec === 'Cattle' &&
    (speciesAttr.includes('cow') ||
      speciesAttr.includes('cattle') ||
      speciesAttr.includes('bull') ||
      speciesAttr.includes('calf'))
  )
    return true;
  if (spec === 'Buffalo' && speciesAttr.includes('buffalo')) return true;
  if (spec === 'Goat' && speciesAttr.includes('goat')) return true;
  if (spec === 'Sheep' && speciesAttr.includes('sheep')) return true;
  if (
    spec === 'Poultry' &&
    (speciesAttr.includes('poultry') ||
      speciesAttr.includes('chicken') ||
      speciesAttr.includes('hen') ||
      speciesAttr.includes('bird'))
  )
    return true;
  return cat === spec;
};

const LivestockSelector = ({
  selectedAnimalIds = [],
  setSelectedAnimalIds,
  groupCategory,
  setGroupCategory,
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [species, setSpecies] = useState(
    groupCategory && groupCategory !== 'Entire Farm' ? groupCategory : 'Cattle'
  );

  useEffect(() => {
    const nextCategory = groupCategory && groupCategory !== 'Entire Farm' ? groupCategory : 'Cattle';
    setSpecies((current) => (current === nextCategory ? current : nextCategory));
  }, [groupCategory]);

  const livestockList = farmerDataService.getLivestock(user?.id) || [];

  const filteredAnimals = useMemo(() => {
    return livestockList.filter((item) => {
      const status = String(item?.status || '').trim().toLowerCase();
      const healthStatus = String(item?.healthStatus || '').trim().toLowerCase();

      // A deceased animal remains in the database for history, but cannot
      // be selected for a new health-issue report.
      if (status === 'deceased' || healthStatus === 'deceased') {
        return false;
      }

      return matchesSpecies(item, species);
    });
  }, [livestockList, species]);

  const chooseSpecies = (value) => {
    console.log('[JeevRaksha] Step 1 species selected:', value);
    setSpecies(value);
    setGroupCategory(value);
    if (typeof setSelectedAnimalIds === 'function') {
      setSelectedAnimalIds([]);
    }
  };

  const handleSelectAnimal = (animal) => {
    const animalId =
      animal._recordId || animal.id || animal.billaNumber || animal.tagNumber;
    if (typeof setSelectedAnimalIds === 'function') {
      setSelectedAnimalIds([animalId]);
    }
  };

  return (
    <div className="livestock-selector-container">
      {/* 1. Species Category Cards */}
      <label
        className="farmer-option-label"
        style={{ marginBottom: '10px', display: 'block' }}
      >
        Select species category
      </label>
      <div className="farmer-species-select-grid">
        {SPECIES.map((item) => (
          <button
            type="button"
            key={item.id}
            className={`farmer-species-select-card ${
              species === item.id ? 'selected' : ''
            }`}
            onClick={() => chooseSpecies(item.id)}
          >
            <span>{item.icon}</span>
            <strong>{item.label}</strong>
            {species === item.id && <b>✓</b>}
          </button>
        ))}
      </div>

      <div className="step-divider" style={{ margin: '24px 0' }} />

      {/* 2. Select Affected Animal Section */}
      <div
        className="farmer-selector-heading"
        style={{
          marginBottom: '14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <h3
            style={{
              fontSize: '1.05rem',
              fontWeight: 800,
              color: '#0F172A',
              margin: '0 0 3px',
            }}
          >
            Select affected animal
          </h3>
          <p
            style={{
              fontSize: '0.84rem',
              color: '#64748B',
              margin: 0,
            }}
          >
            Choose the animal from your registered livestock.
          </p>
        </div>

        {selectedAnimalIds.length > 0 && (
          <span
            style={{
              background: '#ECFDF5',
              color: '#047857',
              border: '1px solid #A7F3D0',
              borderRadius: '999px',
              padding: '4px 12px',
              fontSize: '0.78rem',
              fontWeight: 800,
            }}
          >
            {selectedAnimalIds.length} selected ✓
          </span>
        )}
      </div>

      {filteredAnimals.length === 0 ? (
        /* Empty State */
        <div
          style={{
            background: '#FFFFFF',
            border: '1px dashed #CBD5E1',
            borderRadius: '16px',
            padding: '36px 20px',
            textAlign: 'center',
          }}
        >
          <span
            style={{
              fontSize: '2.5rem',
              display: 'block',
              marginBottom: '8px',
            }}
          >
            🐾
          </span>
          <strong
            style={{
              fontSize: '1.05rem',
              fontWeight: 800,
              color: '#0F172A',
              display: 'block',
              marginBottom: '4px',
            }}
          >
            No registered animals found
          </strong>
          <p
            style={{
              fontSize: '0.84rem',
              color: '#64748B',
              margin: '0 0 16px',
            }}
          >
            Register an animal in My Livestock before reporting a health issue.
          </p>
          <button
            type="button"
            className="farmer-primary-button small"
            onClick={() => navigate('/farmer/livestock')}
            style={{
              background: '#059669',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              padding: '8px 18px',
              fontSize: '0.84rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            + Register Livestock
          </button>
        </div>
      ) : (
        /* Selectable Animal Cards Grid */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '12px',
          }}
        >
          {filteredAnimals.map((animal) => {
            const animalId =
              animal._recordId ||
              animal.id ||
              animal.billaNumber ||
              animal.tagNumber;

            const isSelected = selectedAnimalIds.includes(animalId);
            const isPoultry =
              species === 'Poultry' || animal.registrationType === 'batch';

            const displayName = isPoultry
              ? animal.batchName || animal.flockName || 'Poultry Flock'
              : animal.name ||
                `Billa ${animal.billaNumber || animal.tagNumber || '—'}`;

            const tagId =
              animal.billaNumber || animal.tagNumber || animal.tagId || '—';

            const recordId = animal._recordId || animal.id || '—';

            const breed = animal.breed || animal.breedName || 'Not specified';

            const gender = isPoultry ? '—' : animal.gender || 'Not specified';

            const ageOrCount = isPoultry
              ? `${animal.quantity || animal.count || 0} birds`
              : animal.age !== undefined && animal.age !== null
              ? `${animal.age} ${animal.ageUnit || 'years'}`
              : 'Not specified';

            return (
              <button
                key={animalId}
                type="button"
                onClick={() => handleSelectAnimal(animal)}
                style={{
                  background: isSelected ? '#EFFBF5' : '#FFFFFF',
                  border: `2px solid ${isSelected ? '#059669' : '#DDE7E3'}`,
                  borderRadius: '14px',
                  padding: '14px 16px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  boxShadow: isSelected
                    ? '0 4px 14px rgba(5,150,105,0.12)'
                    : '0 2px 6px rgba(15,23,42,0.02)',
                  transition: 'all 0.15s ease',
                }}
              >
                {/* Header Row */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span style={{ fontSize: '1.3rem' }}>
                      {isPoultry
                        ? '🐔'
                        : species === 'Buffalo'
                        ? '🐃'
                        : species === 'Goat'
                        ? '🐐'
                        : species === 'Sheep'
                        ? '🐑'
                        : '🐄'}
                    </span>
                    <strong style={{ fontSize: '0.92rem', color: '#0F172A' }}>
                      {displayName}
                    </strong>
                  </div>

                  <span
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      background: isSelected ? '#059669' : '#F1F5F9',
                      color: isSelected ? '#FFFFFF' : '#94A3B8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.8rem',
                      fontWeight: 800,
                    }}
                  >
                    {isSelected ? '✓' : '○'}
                  </span>
                </div>

                {/* Grid Details */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '6px 10px',
                    fontSize: '0.76rem',
                    color: '#475569',
                  }}
                >
                  <div>
                    <span style={{ color: '#64748B' }}>Animal ID: </span>
                    <strong style={{ color: '#0F172A' }}>{recordId}</strong>
                  </div>

                  <div>
                    <span style={{ color: '#64748B' }}>Tag ID: </span>
                    <strong style={{ color: '#0F172A' }}>{tagId}</strong>
                  </div>

                  <div>
                    <span style={{ color: '#64748B' }}>Breed: </span>
                    <strong style={{ color: '#0F172A' }}>{breed}</strong>
                  </div>

                  <div>
                    <span style={{ color: '#64748B' }}>Gender: </span>
                    <strong style={{ color: '#0F172A' }}>{gender}</strong>
                  </div>

                  <div style={{ gridColumn: 'span 2' }}>
                    <span style={{ color: '#64748B' }}>
                      {isPoultry ? 'Quantity: ' : 'Age: '}
                    </span>
                    <strong style={{ color: '#0F172A' }}>{ageOrCount}</strong>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LivestockSelector;
