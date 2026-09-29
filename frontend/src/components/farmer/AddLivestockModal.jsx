import React, { useMemo, useState } from 'react';
import { farmerDataService } from '../../services/farmerDataService';
import { useAuth } from '../../context/AuthContext';

const SPECIES = [
  { id: 'Cattle', label: 'Cattle', icon: '🐄', sub: 'Cow / Bull / Calf' },
  { id: 'Buffalo', label: 'Buffalo', icon: '🐃', sub: 'Buffalo / Calf' },
  { id: 'Goat', label: 'Goat', icon: '🐐', sub: 'Goat' },
  { id: 'Sheep', label: 'Sheep', icon: '🐑', sub: 'Sheep' },
  { id: 'Poultry', label: 'Poultry', icon: '🐔', sub: 'Block / Flock / Section' },
];

const BREEDS = {
  Cattle: ['Gir', 'Sahiwal', 'Jersey', 'HF', 'Tharparkar', 'Other'],
  Buffalo: ['Murrah', 'Jaffarabadi', 'Mehsana', 'Surti', 'Other'],
  Goat: ['Osmanabadi', 'Beetal', 'Sirohi', 'Jamunapari', 'Other'],
  Sheep: ['Deccani', 'Nellore', 'Marwari', 'Madanapalle', 'Other'],
  Poultry: ['Broiler', 'Layer', 'Desi', 'Kadaknath', 'Other'],
};

const DEFAULT_BLOCK_NAMES = ['Block A', 'Block B', 'Block C', 'Block D', 'Block E'];

const AGE_OPTIONS = ['Below 1 year', '1–2 years', '3–5 years', '6–10 years', 'Above 10 years'];
const STATUS_OPTIONS = [
  { value: 'Healthy', icon: '🟢', label: 'Healthy' },
  { value: 'Under Observation', icon: '🟡', label: 'Watch / Observe' },
  { value: 'Under Treatment', icon: '💊', label: 'Under Treatment' },
];

const makeId = (species) => {
  const prefix = { Cattle: 'CAT', Buffalo: 'BUF', Goat: 'GOA', Sheep: 'SHP', Poultry: 'POU' }[species] || 'ANM';
  return `${prefix}-${Date.now().toString().slice(-6)}`;
};

const initialForm = {
  billaNumber: '',
  breed: '',
  gender: 'Female',
  ageGroup: '1–2 years',
  healthStatus: 'Healthy',
  quantity: '',
};

const initialPoultryBlocks = [
  { id: 'pb-1', blockName: 'Block A', isCustom: false, customName: '', quantity: '' },
];

const AddLivestockModal = ({ isOpen, onClose, onAddSuccess }) => {
  const { user } = useAuth();
  const [species, setSpecies] = useState('Cattle');
  const [form, setForm] = useState(initialForm);
  const [poultryBlocks, setPoultryBlocks] = useState(initialPoultryBlocks);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const breedOptions = useMemo(() => BREEDS[species] || [], [species]);

  const totalPoultryBirds = useMemo(() => {
    return poultryBlocks.reduce((sum, b) => sum + (Number(b.quantity) || 0), 0);
  }, [poultryBlocks]);

  if (!isOpen) return null;

  const selectSpecies = (value) => {
    setSpecies(value);
    setForm((prev) => ({
      ...prev,
      billaNumber: '',
      breed: '',
      quantity: '',
    }));
    setErrors({});
  };

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const addPoultryBlock = () => {
    const existingNames = new Set(
      poultryBlocks.map((b) => (b.isCustom ? b.customName.trim().toLowerCase() : b.blockName.toLowerCase()))
    );
    const nextPreset = DEFAULT_BLOCK_NAMES.find((name) => !existingNames.has(name.toLowerCase())) ||
      `Block ${String.fromCharCode(65 + poultryBlocks.length)}`;

    setPoultryBlocks((prev) => [
      ...prev,
      {
        id: `pb-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        blockName: nextPreset,
        isCustom: false,
        customName: '',
        quantity: '',
      },
    ]);
  };

  const removePoultryBlock = (index) => {
    if (poultryBlocks.length <= 1) return;
    setPoultryBlocks((prev) => prev.filter((_, i) => i !== index));
  };

  const updatePoultryBlock = (index, updates) => {
    setPoultryBlocks((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], ...updates };
      return copy;
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};

    if (species !== 'Poultry' && !form.billaNumber.trim()) {
      nextErrors.billaNumber = 'Enter the Billa / Tag number.';
    }

    if (species === 'Poultry') {
      if (!poultryBlocks.length) {
        nextErrors.poultry = 'Please add at least one poultry block.';
      }
      const seenNames = new Set();
      poultryBlocks.forEach((b, idx) => {
        const name = (b.isCustom ? b.customName.trim() : b.blockName || '').trim();
        if (!name) {
          nextErrors[`block_${idx}`] = 'Block name is required.';
        } else if (seenNames.has(name.toLowerCase())) {
          nextErrors[`block_${idx}`] = `Duplicate block name "${name}". Each block must have a distinct name.`;
        } else {
          seenNames.add(name.toLowerCase());
        }

        const qty = Number(b.quantity);
        if (!b.quantity || !Number.isInteger(qty) || qty <= 0) {
          nextErrors[`block_${idx}`] = (nextErrors[`block_${idx}`] ? `${nextErrors[`block_${idx}`]} ` : '') + 'Quantity must be a positive integer.';
        }
      });
    }

    if (!form.breed) nextErrors.breed = 'Select a breed/type.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      if (species === 'Poultry') {
        const createdRecords = [];
        for (let i = 0; i < poultryBlocks.length; i++) {
          const b = poultryBlocks[i];
          const blockName = (b.isCustom ? b.customName.trim() : b.blockName || `Block ${String.fromCharCode(65 + i)}`).trim();
          const qty = Number(b.quantity);
          const recordId = makeId('Poultry');
          const record = {
            id: recordId,
            category: 'Poultry',
            species: 'Poultry',
            registrationType: 'batch',
            blockName: blockName,
            blockId: blockName.toUpperCase().replace(/\s+/g, '-'),
            billaNumber: blockName,
            tagNumber: blockName,
            tagId: blockName,
            breed: form.breed,
            gender: 'Group',
            ageGroup: form.ageGroup,
            age: form.ageGroup,
            healthStatus: form.healthStatus,
            quantity: qty,
            numberOfBirds: qty,
            flockCount: qty,
            flockName: `${blockName} (${qty} birds)`,
            batchName: `${blockName} — ${qty} birds`,
            name: `${blockName} (${form.breed})`,
            location: '',
            createdAt: new Date().toISOString(),
          };

          const saved = await farmerDataService.addAnimal(user?.id, record);
          createdRecords.push(saved || record);
        }

        onAddSuccess(createdRecords[0] || createdRecords);
        setForm(initialForm);
        setPoultryBlocks(initialPoultryBlocks);
        setSpecies('Cattle');
        onClose();
      } else {
        const record = {
          id: makeId(species),
          category: species,
          species: species === 'Cattle' ? 'Cow' : species,
          registrationType: 'individual',
          billaNumber: form.billaNumber.trim(),
          tagNumber: form.billaNumber.trim(),
          breed: form.breed,
          gender: form.gender,
          ageGroup: form.ageGroup,
          age: form.ageGroup,
          healthStatus: form.healthStatus,
          quantity: 1,
          numberOfBirds: 0,
          batchName: '',
          name: '',
          location: '',
          createdAt: new Date().toISOString(),
        };

        const saved = await farmerDataService.addAnimal(user?.id, record);
        onAddSuccess(saved || record);
        setForm(initialForm);
        setSpecies('Cattle');
        onClose();
      }
    } catch (error) {
      setErrors({ form: error?.message || 'Could not save the livestock. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="farmer-friendly-modal-backdrop" role="dialog" aria-modal="true" aria-label="Register livestock">
      <div className="farmer-friendly-modal">
        <div className="farmer-friendly-modal-header">
          <div>
            <span className="farmer-eyebrow">MY LIVESTOCK</span>
            <h2>Register livestock</h2>
            <p>Choose options below. No animal name is required.</p>
          </div>
          <button type="button" className="farmer-icon-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <form onSubmit={submit}>
          <section className="farmer-form-section">
            <div className="farmer-section-heading">
              <span className="farmer-step-number">1</span>
              <div><strong>First select the animal</strong><small>Tap one option</small></div>
            </div>
            <div className="farmer-choice-grid species-grid">
              {SPECIES.map((item) => (
                <button key={item.id} type="button" className={`farmer-choice-card ${species === item.id ? 'selected' : ''}`} onClick={() => selectSpecies(item.id)}>
                  <span className="farmer-choice-icon">{item.icon}</span>
                  <span><strong>{item.label}</strong><small>{item.sub}</small></span>
                  <span className="farmer-choice-check">{species === item.id ? '✓' : ''}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="farmer-form-section">
            <div className="farmer-section-heading">
              <span className="farmer-step-number">2</span>
              <div>
                <strong>
                  {species === 'Poultry'
                    ? 'Select / Enter Block & Bird Quantity'
                    : 'Identify the animal'}
                </strong>
                <small>
                  {species === 'Poultry'
                    ? 'Register poultry by block / section with bird quantities'
                    : 'Use the Billa / ear tag number'}
                </small>
              </div>
            </div>

            {species !== 'Poultry' ? (
              <div className="farmer-big-input-wrap">
                <label>Billa / Tag number *</label>
                <input
                  autoFocus
                  inputMode="numeric"
                  value={form.billaNumber}
                  onChange={(e) => update('billaNumber', e.target.value.replace(/[^a-zA-Z0-9-]/g, ''))}
                  placeholder="Example: 1025"
                />
                {errors.billaNumber && <span className="farmer-field-error">{errors.billaNumber}</span>}
              </div>
            ) : (
              <div className="poultry-blocks-container" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {poultryBlocks.map((block, idx) => {
                  const effectiveName = block.isCustom
                    ? block.customName
                    : block.blockName;
                  return (
                    <div
                      key={block.id}
                      style={{
                        background: '#FFFFFF',
                        border: '1.5px solid #E2E8F0',
                        borderRadius: '14px',
                        padding: '14px 16px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '10px',
                        }}
                      >
                        <strong style={{ fontSize: '0.88rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>🐔</span> Block {idx + 1}: {effectiveName || 'Unspecified'}
                          {block.quantity ? (
                            <span style={{ fontSize: '0.78rem', color: '#059669', background: '#ECFDF5', padding: '2px 8px', borderRadius: '6px', fontWeight: 700 }}>
                              {block.quantity} birds
                            </span>
                          ) : null}
                        </strong>

                        {poultryBlocks.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removePoultryBlock(idx)}
                            style={{
                              background: '#FEE2E2',
                              color: '#DC2626',
                              border: 'none',
                              borderRadius: '6px',
                              padding: '3px 8px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                            title="Remove this block"
                          >
                            ✕ Remove
                          </button>
                        )}
                      </div>

                      {/* 1. SELECT / ENTER BLOCK */}
                      <label className="farmer-option-label" style={{ fontSize: '0.82rem', marginBottom: '6px', display: 'block' }}>
                        Select / Enter Block *
                      </label>
                      <div className="farmer-pill-grid" style={{ marginBottom: '10px' }}>
                        {DEFAULT_BLOCK_NAMES.map((bName) => (
                          <button
                            type="button"
                            key={bName}
                            className={`farmer-pill ${!block.isCustom && block.blockName === bName ? 'selected' : ''}`}
                            onClick={() => updatePoultryBlock(idx, { isCustom: false, blockName: bName })}
                          >
                            {bName}
                          </button>
                        ))}
                        <button
                          type="button"
                          className={`farmer-pill ${block.isCustom ? 'selected' : ''}`}
                          onClick={() => updatePoultryBlock(idx, { isCustom: true, blockName: 'Custom' })}
                        >
                          ✏️ Enter Block
                        </button>
                      </div>

                      {block.isCustom && (
                        <div style={{ marginBottom: '10px' }}>
                          <input
                            type="text"
                            style={{
                              width: '100%',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: '1px solid #CBD5E1',
                              fontSize: '0.88rem',
                              outline: 'none',
                            }}
                            placeholder="Enter block name (e.g. Block F, Shed 1, North Section)"
                            value={block.customName}
                            onChange={(e) => updatePoultryBlock(idx, { customName: e.target.value })}
                          />
                        </div>
                      )}

                      {/* 2. NUMBER OF BIRDS IN THIS BLOCK */}
                      <label className="farmer-option-label" style={{ fontSize: '0.82rem', marginBottom: '6px', display: 'block' }}>
                        Number of birds in this block *
                      </label>
                      <div className="farmer-quantity-control">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          inputMode="numeric"
                          value={block.quantity}
                          onChange={(e) => updatePoultryBlock(idx, { quantity: e.target.value })}
                          placeholder="e.g. 100"
                          aria-label={`Number of birds in ${effectiveName}`}
                        />
                        <span>birds</span>
                      </div>
                      {errors[`block_${idx}`] && (
                        <span className="farmer-field-error" style={{ marginTop: '4px', display: 'block' }}>
                          {errors[`block_${idx}`]}
                        </span>
                      )}
                    </div>
                  );
                })}

                {/* ADD BLOCK BUTTON */}
                <button
                  type="button"
                  onClick={addPoultryBlock}
                  style={{
                    background: '#F0FDF4',
                    border: '1.5px dashed #86EFAC',
                    color: '#15803D',
                    borderRadius: '12px',
                    padding: '10px 16px',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  ➕ Add Another Block
                </button>

                {/* TOTAL SUMMARY PILL */}
                {totalPoultryBirds > 0 && (
                  <div
                    style={{
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '10px',
                      padding: '8px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.82rem',
                    }}
                  >
                    <span style={{ color: '#64748B', fontWeight: 600 }}>
                      Total to register ({poultryBlocks.length} {poultryBlocks.length === 1 ? 'block' : 'blocks'}):
                    </span>
                    <strong style={{ color: '#047857', fontSize: '0.94rem' }}>
                      {totalPoultryBirds} birds
                    </strong>
                  </div>
                )}

                {errors.poultry && (
                  <span className="farmer-field-error">{errors.poultry}</span>
                )}
              </div>
            )}
          </section>

          <section className="farmer-form-section">
            <div className="farmer-section-heading"><span className="farmer-step-number">3</span><div><strong>Basic details</strong><small>Tap the answers</small></div></div>

            <label className="farmer-option-label">Breed / type *</label>
            <div className="farmer-pill-grid">
              {breedOptions.map((breed) => <button type="button" key={breed} className={`farmer-pill ${form.breed === breed ? 'selected' : ''}`} onClick={() => update('breed', breed)}>{breed}</button>)}
            </div>
            {errors.breed && <span className="farmer-field-error">{errors.breed}</span>}

            {species !== 'Poultry' && <>
              <label className="farmer-option-label">Gender</label>
              <div className="farmer-pill-grid two">
                {['Female', 'Male'].map((gender) => <button type="button" key={gender} className={`farmer-pill ${form.gender === gender ? 'selected' : ''}`} onClick={() => update('gender', gender)}>{gender === 'Female' ? '♀ Female' : '♂ Male'}</button>)}
              </div>
            </>}

            <label className="farmer-option-label">Approximate age</label>
            <div className="farmer-pill-grid">
              {AGE_OPTIONS.map((age) => <button type="button" key={age} className={`farmer-pill ${form.ageGroup === age ? 'selected' : ''}`} onClick={() => update('ageGroup', age)}>{age}</button>)}
            </div>

            <label className="farmer-option-label">Current health</label>
            <div className="farmer-status-grid">
              {STATUS_OPTIONS.map((status) => <button type="button" key={status.value} className={`farmer-status-card ${form.healthStatus === status.value ? 'selected' : ''}`} onClick={() => update('healthStatus', status.value)}><span>{status.icon}</span><strong>{status.label}</strong></button>)}
            </div>
          </section>

          {errors.form && <div className="farmer-inline-error">⚠️ {errors.form}</div>}

          <div className="farmer-friendly-modal-footer">
            <button type="button" className="farmer-secondary-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="farmer-primary-button" disabled={saving}>
              {saving
                ? 'Saving…'
                : `✓ Register ${
                    species === 'Poultry'
                      ? totalPoultryBirds > 0
                        ? `Poultry (${totalPoultryBirds} birds)`
                        : 'Poultry'
                      : species
                  }`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddLivestockModal;
