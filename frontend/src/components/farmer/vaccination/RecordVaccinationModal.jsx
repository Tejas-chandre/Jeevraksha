import React, { useState, useEffect } from 'react';

const VACCINE_OPTIONS = [
  'FMD (Foot & Mouth Disease)',
  'Rabies Vaccine',
  'Brucellosis Vaccine',
  'Anthrax Spore Vaccine',
  'PPR (Peste des Petits Ruminants)',
  'HS (Hemorrhagic Septicemia)',
  'Blackleg / Black Quarter',
  'Marek\'s Disease Vaccine',
  'Newcastle Disease (Ranikhet)',
  'Other / Custom Vaccine',
];

const RecordVaccinationModal = ({
  isOpen,
  onClose,
  onSave,
  registeredLivestock = [],
  initialAnimal = null,
}) => {
  const [selectedAnimalId, setSelectedAnimalId] = useState('');
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [vaccineName, setVaccineName] = useState(VACCINE_OPTIONS[0]);
  const [customVaccine, setCustomVaccine] = useState('');
  const [vaccinationDate, setVaccinationDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [nextDueDate, setNextDueDate] = useState('');
  const [dose, setDose] = useState('2 ml');
  const [route, setRoute] = useState('Subcutaneous');
  const [batchNumber, setBatchNumber] = useState('');
  const [administeredBy, setAdministeredBy] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initialAnimal) {
      const match = registeredLivestock.find(
        (a) => (a._recordId || a.id) === (initialAnimal._recordId || initialAnimal.id)
      ) || initialAnimal;

      setSelectedAnimalId(match._recordId || match.id || '');
      setSelectedAnimal(match);
    } else if (registeredLivestock.length > 0 && !selectedAnimalId) {
      const first = registeredLivestock[0];
      setSelectedAnimalId(first._recordId || first.id || '');
      setSelectedAnimal(first);
    }
  }, [initialAnimal, registeredLivestock]);

  const handleAnimalChange = (e) => {
    const val = e.target.value;
    setSelectedAnimalId(val);
    const found = registeredLivestock.find(
      (a) => String(a._recordId || a.id) === String(val)
    );
    setSelectedAnimal(found || null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError(null);

    if (!selectedAnimal) {
      setError('Please select an animal from your registered livestock.');
      return;
    }

    const finalVaccine =
      vaccineName === 'Other / Custom Vaccine'
        ? customVaccine.trim() || 'Custom Vaccine'
        : vaccineName;

    if (!finalVaccine) {
      setError('Please select or specify a vaccine name.');
      return;
    }

    if (!vaccinationDate) {
      setError('Please specify the vaccination date.');
      return;
    }

    setIsSaving(true);

    try {
      const animalIdVal = selectedAnimal._recordId || selectedAnimal.id || 'N/A';
      const tagIdVal = selectedAnimal.billaNumber || selectedAnimal.tagNumber || selectedAnimal.tagId || 'N/A';

      const newRecord = {
        id: `VAX-${Date.now()}`,
        animalId: animalIdVal,
        tagNumber: tagIdVal,
        species: selectedAnimal.category || selectedAnimal.species || 'Cattle',
        breed: selectedAnimal.breed || '',
        age: selectedAnimal.age ? `${selectedAnimal.age} years` : '',
        gender: selectedAnimal.gender || 'Female',
        vaccineName: finalVaccine,
        date: vaccinationDate,
        nextDueDate: nextDueDate || '',
        dose,
        route,
        batchNumber,
        administeredBy,
        notes,
        status: nextDueDate && new Date(nextDueDate) < new Date() ? 'Overdue' : 'Up to Date',
        recordedAt: new Date().toISOString(),
      };

      await onSave(newRecord);
      onClose();
    } catch (err) {
      console.error(err);
      setError('Failed to record vaccination. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="vax-modal-backdrop" onClick={onClose}>
      <div
        className="vax-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', paddingBottom: '12px', borderBottom: '1px solid #F1F7F4' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              💉 Record Livestock Vaccination
            </h3>
            <p style={{ fontSize: '0.84rem', color: '#64748B', margin: '2px 0 0' }}>
              Add an immunization entry to your farm's health records.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', fontSize: '1.4rem', color: '#64748B', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        {error && (
          <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', padding: '10px 14px', borderRadius: '10px', fontSize: '0.84rem', marginBottom: '16px' }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSave}>
          {/* 1. ANIMAL SELECTION */}
          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A', display: 'block', marginBottom: '4px' }}>
              Select Registered Animal *
            </label>
            <select
              className="vax-filter-select"
              style={{ width: '100%' }}
              value={selectedAnimalId}
              onChange={handleAnimalChange}
              required
            >
              <option value="">-- Choose from Registered Livestock --</option>
              {registeredLivestock.map((item) => {
                const idVal = item._recordId || item.id;
                const tagVal = item.billaNumber || item.tagNumber || 'No Tag';
                const nameVal = item.name || item.species;
                return (
                  <option key={idVal} value={idVal}>
                    {nameVal} (Tag: {tagVal}) • {item.category} ({item.breed || 'Standard'})
                  </option>
                );
              })}
            </select>
          </div>

          {/* READONLY SEPARATED ID / TAG DISPLAY */}
          {selectedAnimal && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#F8FAFC', padding: '12px', borderRadius: '12px', marginBottom: '14px', border: '1px solid #E2E8F0' }}>
              <div>
                <label style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, display: 'block' }}>Animal ID</label>
                <strong style={{ fontSize: '0.86rem', color: '#0F172A', fontFamily: 'monospace' }}>
                  {selectedAnimal._recordId || selectedAnimal.id || 'N/A'}
                </strong>
              </div>
              <div>
                <label style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, display: 'block' }}>Tag ID</label>
                <strong style={{ fontSize: '0.86rem', color: '#047857' }}>
                  {selectedAnimal.billaNumber || selectedAnimal.tagNumber || selectedAnimal.tagId || 'N/A'}
                </strong>
              </div>
            </div>
          )}

          {/* VACCINE & DATE GRID */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A', display: 'block', marginBottom: '4px' }}>
                Vaccine Name *
              </label>
              <select
                className="vax-filter-select"
                style={{ width: '100%' }}
                value={vaccineName}
                onChange={(e) => setVaccineName(e.target.value)}
                required
              >
                {VACCINE_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A', display: 'block', marginBottom: '4px' }}>
                Vaccination Date *
              </label>
              <input
                type="date"
                className="vax-filter-select"
                style={{ width: '100%' }}
                value={vaccinationDate}
                onChange={(e) => setVaccinationDate(e.target.value)}
                required
              />
            </div>
          </div>

          {vaccineName === 'Other / Custom Vaccine' && (
            <div style={{ marginBottom: '14px' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#047857', display: 'block', marginBottom: '4px' }}>
                Custom Vaccine Name
              </label>
              <input
                type="text"
                className="vax-filter-select"
                style={{ width: '100%' }}
                placeholder="e.g. Specialized Deworming / Booster"
                value={customVaccine}
                onChange={(e) => setCustomVaccine(e.target.value)}
              />
            </div>
          )}

          {/* NEXT DUE DATE & DOSE */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '14px' }}>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A', display: 'block', marginBottom: '4px' }}>
                Next Due Date
              </label>
              <input
                type="date"
                className="vax-filter-select"
                style={{ width: '100%' }}
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A', display: 'block', marginBottom: '4px' }}>
                Dose Amount
              </label>
              <input
                type="text"
                className="vax-filter-select"
                style={{ width: '100%' }}
                placeholder="e.g. 2 ml"
                value={dose}
                onChange={(e) => setDose(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A', display: 'block', marginBottom: '4px' }}>
                Route
              </label>
              <select
                className="vax-filter-select"
                style={{ width: '100%' }}
                value={route}
                onChange={(e) => setRoute(e.target.value)}
              >
                <option value="Subcutaneous">Subcutaneous (SC)</option>
                <option value="Intramuscular">Intramuscular (IM)</option>
                <option value="Oral">Oral</option>
                <option value="Intranasal">Intranasal</option>
              </select>
            </div>
          </div>

          {/* BATCH NUMBER & ADMINISTERED BY */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A', display: 'block', marginBottom: '4px' }}>
                Batch / Lot Number
              </label>
              <input
                type="text"
                className="vax-filter-select"
                style={{ width: '100%' }}
                placeholder="e.g. BATCH-2026-X4"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A', display: 'block', marginBottom: '4px' }}>
                Administered By
              </label>
              <input
                type="text"
                className="vax-filter-select"
                style={{ width: '100%' }}
                placeholder="e.g. Dr. Sharma / Self"
                value={administeredBy}
                onChange={(e) => setAdministeredBy(e.target.value)}
              />
            </div>
          </div>

          {/* NOTES */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A', display: 'block', marginBottom: '4px' }}>
              Notes / Observations
            </label>
            <textarea
              className="vax-filter-select"
              style={{ width: '100%', minHeight: '70px', resize: 'vertical' }}
              rows="2"
              placeholder="Add any observations or booster schedule notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* BUTTONS */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', paddingTop: '14px', borderTop: '1px solid #F1F7F4' }}>
            <button
              type="button"
              className="btn-clear-vax-filters"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary-record-vax"
              disabled={isSaving}
            >
              {isSaving ? '⏳ Saving Vaccination...' : '💾 Save Vaccination'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RecordVaccinationModal;
