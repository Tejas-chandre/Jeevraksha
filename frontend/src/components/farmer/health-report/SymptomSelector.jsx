import React, { useEffect } from 'react';
import {
  Activity,
  AlertCircle,
  CircleDot,
  Droplets,
  Footprints,
  HeartPulse,
  Milk,
  MoveRight,
  ShieldAlert,
  Thermometer,
  Utensils,
  Wind,
  Egg,
} from 'lucide-react';
import { SPECIES_SYMPTOMS } from '../../../data/healthReportData';

const ICONS = {
  'not-eating': Utensils,
  fever: Thermometer,
  diarrhea: Droplets,
  cough: Wind,
  breathing: Wind,
  nose: Activity,
  weak: HeartPulse,
  'not-walking': Footprints,
  swelling: CircleDot,
  wound: ShieldAlert,
  milk: Milk,
  reproductive: HeartPulse,
  drooling: Droplets,
  skin: CircleDot,
  'egg-production': Egg,
  'sudden-death': AlertCircle,
  other: AlertCircle,
};

const normalizeSpecies = (value) => {
  const v = String(value || '').trim().toLowerCase();

  if (v.includes('poultry') || v.includes('chicken') || v.includes('hen') || v.includes('bird')) {
    return 'Poultry';
  }
  if (v.includes('buffalo')) return 'Buffalo';
  if (v.includes('goat')) return 'Goat';
  if (v.includes('sheep')) return 'Sheep';
  if (v.includes('cattle') || v.includes('cow') || v.includes('bull') || v.includes('calf')) {
    return 'Cattle';
  }

  return 'Cattle';
};

const SymptomSelector = ({
  symptoms,
  setSymptoms,
  otherSymptomText,
  setOtherSymptomText,
  species,
}) => {
  const normalizedSpecies = normalizeSpecies(species);
  const availableSymptoms = SPECIES_SYMPTOMS[normalizedSpecies] || SPECIES_SYMPTOMS.Cattle;
  const validLabels = new Set(availableSymptoms.map((symptom) => symptom.label));

  console.log('[JeevRaksha] SymptomSelector species:', species, 'normalized:', normalizedSpecies);

  useEffect(() => {
    const cleanedSymptoms = Array.isArray(symptoms)
      ? symptoms.filter((item) => validLabels.has(item))
      : [];

    if (cleanedSymptoms.length !== symptoms.length) {
      setSymptoms(cleanedSymptoms);
    }
  }, [normalizedSpecies, symptoms, setSymptoms, validLabels]);

  const toggle = (label) => {
    setSymptoms(
      symptoms.includes(label)
        ? symptoms.filter((item) => item !== label)
        : [...symptoms, label]
    );
  };

  return (
    <div className="report-step-card farmer-report-friendly-card">
      <div className="farmer-report-title-row">
        <div>
          <span className="farmer-eyebrow">STEP 2</span>
          <h2 className="step-heading">What problem do you see?</h2>
          <p className="step-subheading">
            Tap every symptom you can see for this {normalizedSpecies.toLowerCase()}.
            You do not need to type a diagnosis.
          </p>
        </div>
        <span className="farmer-tap-hint"><MoveRight size={15} /> Select all that apply</span>
      </div>

      <div className="farmer-symptom-grid">
        {availableSymptoms.map((symptom) => {
          const selected = symptoms.includes(symptom.label);
          const Icon = ICONS[symptom.id] || AlertCircle;

          return (
            <button
              type="button"
              key={symptom.id}
              className={`farmer-symptom-card ${selected ? 'selected' : ''}`}
              onClick={() => toggle(symptom.label)}
              aria-pressed={selected}
            >
              <span className="farmer-symptom-icon" aria-hidden="true">
                <Icon size={23} strokeWidth={2.1} />
              </span>
              <strong>{symptom.label}</strong>
              <b>{selected ? '✓' : ''}</b>
            </button>
          );
        })}
      </div>

      {symptoms.includes('Other visible problem') && (
        <div className="farmer-optional-note">
          <strong>Optional:</strong> If someone is helping you, they may add a short note. Otherwise leave this blank.
          <input
            value={otherSymptomText}
            onChange={(e) => setOtherSymptomText(e.target.value)}
            placeholder="Optional note"
          />
        </div>
      )}

      <div className="farmer-info-banner">
        <HeartPulse size={18} />
        <span>
          You are only reporting what you can observe. The veterinary team will decide the diagnosis and treatment.
        </span>
      </div>
    </div>
  );
};

export default SymptomSelector;
