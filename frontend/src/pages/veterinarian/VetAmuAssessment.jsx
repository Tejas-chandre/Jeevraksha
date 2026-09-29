import React, { useState, useEffect, useMemo } from 'react';
import VeterinarianSidebar from '../../components/veterinarian/VeterinarianSidebar';
import VeterinarianHeader from '../../components/veterinarian/VeterinarianHeader';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiFetch } from '../../services/apiClient';

const DEFAULT_AMU_MASTER = [
  { Animal: 'Cattle', Drug: 'Oxytetracycline', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 2.0, Max_Treatment_Days: 7 },
  { Animal: 'Buffalo', Drug: 'Oxytetracycline', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 2.0, Max_Treatment_Days: 7 },
  { Animal: 'Goat', Drug: 'Oxytetracycline', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 2.0, Max_Treatment_Days: 5 },
  { Animal: 'Sheep', Drug: 'Oxytetracycline', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 2.0, Max_Treatment_Days: 5 },
  { Animal: 'Chicken', Drug: 'Oxytetracycline', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 },
  { Animal: 'Fish', Drug: 'Oxytetracycline', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 10 },
  { Animal: 'Cattle', Drug: 'Benzylpenicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Buffalo', Drug: 'Benzylpenicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Goat', Drug: 'Benzylpenicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Sheep', Drug: 'Benzylpenicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Chicken', Drug: 'Benzylpenicillin', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 },
  { Animal: 'Cattle', Drug: 'Enrofloxacin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Buffalo', Drug: 'Enrofloxacin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Goat', Drug: 'Enrofloxacin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 3 },
  { Animal: 'Sheep', Drug: 'Enrofloxacin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 3 },
  { Animal: 'Chicken', Drug: 'Enrofloxacin', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 },
  { Animal: 'Fish', Drug: 'Enrofloxacin', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.8, Max_Treatment_Days: 10 },
  { Animal: 'Cattle', Drug: 'Amoxicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Buffalo', Drug: 'Amoxicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Goat', Drug: 'Amoxicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Sheep', Drug: 'Amoxicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Chicken', Drug: 'Amoxicillin', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 },
  { Animal: 'Cattle', Drug: 'Florfenicol', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 7 },
  { Animal: 'Chicken', Drug: 'Florfenicol', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 },
  { Animal: 'Fish', Drug: 'Florfenicol', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 10 },
  { Animal: 'Cattle', Drug: 'Tylosin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 8 },
  { Animal: 'Chicken', Drug: 'Tylosin', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 },
  { Animal: 'Chicken', Drug: 'Tiamulin', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 }
];

// Normalize animal names from animal profiles to match AMU master dataset keys.
const normalizeAnimalType = (value) => {
  const normalized = String(value || '').trim().toLowerCase();

  const mapping = {
    cow: 'Cattle',
    cattle: 'Cattle',
    buffalo: 'Buffalo',
    goat: 'Goat',
    sheep: 'Sheep',
    chicken: 'Chicken',
    hen: 'Chicken',
    poultry: 'Chicken',
    fish: 'Fish',
  };

  return mapping[normalized] || value;
};

const VetAmuAssessment = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();

  // Dataset options
  const [amuMaster, setAmuMaster] = useState(DEFAULT_AMU_MASTER);
  const [supportedAnimals, setSupportedAnimals] = useState(['Buffalo', 'Cattle', 'Chicken', 'Fish', 'Goat', 'Sheep']);
  const [supportedDrugs, setSupportedDrugs] = useState(['Amoxicillin', 'Benzylpenicillin', 'Enrofloxacin', 'Florfenicol', 'Oxytetracycline', 'Tiamulin', 'Tylosin']);

  // State: Farmers & Animals
  const [farmers, setFarmers] = useState([]);
  const [selectedFarmerId, setSelectedFarmerId] = useState('');
  const [animals, setAnimals] = useState([]);
  const [selectedAnimalId, setSelectedAnimalId] = useState('');
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [animalSearch, setAnimalSearch] = useState('');
  const [animalSpeciesFilter, setAnimalSpeciesFilter] = useState('All');

  // Form Model Inputs (ONLY real model inputs)
  const [form, setForm] = useState({
    animalType: '',
    weightKg: '',
    drug: '',
    doseMl: '',
    treatmentDays: '',
    prescriptionDate: new Date().toISOString().split('T')[0],
  });

  // Available drugs for current animalType
  const availableDrugs = useMemo(() => {
    if (!form.animalType) return supportedDrugs;

    const animalType = normalizeAnimalType(form.animalType);

    const matches = amuMaster
      .filter(
        entry => normalizeAnimalType(entry.Animal) === animalType
      )
      .map(entry => entry.Drug);

    return Array.from(new Set(matches));
  }, [form.animalType, amuMaster, supportedDrugs]);

  // State: Execution & Results
  const [validationError, setValidationError] = useState('');
  const [isAssessing, setIsAssessing] = useState(false);
  const [serverError, setServerError] = useState('');
  const [amuResult, setAmuResult] = useState(null);
  const [mrlResult, setMrlResult] = useState(null);
  const [mrlStatus, setMrlStatus] = useState('idle'); // 'idle' | 'generating' | 'completed' | 'failed'

  // State: History
  const [history, setHistory] = useState([]);
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('All');

  // Fetch AMU Dataset Options & Assigned Data on mount
  useEffect(() => {
    fetchAmuOptions();
    fetchAssignedFarmers();
    fetchAmuHistory();
  }, [user]);

  const fetchAmuOptions = async () => {
    try {
      const data = await apiFetch('/ml/amu/options');
      if (data.success) {
        if (Array.isArray(data.animals)) setSupportedAnimals(data.animals);
        if (Array.isArray(data.drugs)) setSupportedDrugs(data.drugs);
        if (Array.isArray(data.amuMaster)) setAmuMaster(data.amuMaster);
      }
    } catch (err) {
      console.warn("Using default dataset options:", err);
    }
  };


  const fetchAssignedFarmers = async () => {
    try {
      const data = await apiFetch('/ml/vet/assigned-farmers');
      if (data.success && Array.isArray(data.farmers) && data.farmers.length > 0) {
        setFarmers(data.farmers);
        setSelectedFarmerId(data.farmers[0].farmerId || data.farmers[0].id);
      } else {
        setFarmers([]);
        setSelectedFarmerId('');
      }
    } catch (err) {
      console.error('Failed to load registered farmers from MongoDB:', err);
      setFarmers([]);
      setSelectedFarmerId('');
    }
  };

  const activeFarmerRef = React.useRef(selectedFarmerId);
  activeFarmerRef.current = selectedFarmerId;

  // Load Animals when Farmer changes
  useEffect(() => {
    setAnimals([]);
    setSelectedAnimalId('');
    setSelectedAnimal(null);
    setAnimalSearch('');
    setAnimalSpeciesFilter('All');

    if (!selectedFarmerId) return;

    fetchFarmerAnimals(selectedFarmerId);
  }, [selectedFarmerId]);

  const fetchFarmerAnimals = async (farmerId) => {
    try {
      const data = await apiFetch(`/ml/vet/farmer-animals/${farmerId}`);

      // Guard against race conditions when switching farmers quickly
      if (activeFarmerRef.current !== farmerId) return;

      if (data.success && Array.isArray(data.animals) && data.animals.length > 0) {
        // Discard any animal that belongs to a different farmer ID
        const currentFarmerObj = farmers.find(f => (f.farmerId || f.id) === farmerId);
        const validAnimals = data.animals.filter(a => {
          if (!a) return false;
          const aFarmerId = String(a.farmerId || a.ownerId || a.owner || '').trim();
          if (!aFarmerId) return true;
          if (aFarmerId === String(farmerId)) return true;
          if (currentFarmerObj && (aFarmerId === String(currentFarmerObj.farmerId) || aFarmerId === String(currentFarmerObj.id))) return true;
          return false;
        });

        if (validAnimals.length > 0) {
          setAnimals(validAnimals);
          setSelectedAnimalId('');
          setSelectedAnimal(null);
          setForm(prev => ({ ...prev, animalType: '', weightKg: '', drug: '' }));
        } else {
          setAnimals([]);
          setSelectedAnimalId('');
          setSelectedAnimal(null);
        }
      } else {
        setAnimals([]);
        setSelectedAnimalId('');
        setSelectedAnimal(null);
      }
    } catch (err) {
      console.error('Failed to load farmer animals:', err);
      if (activeFarmerRef.current === farmerId) {
        setAnimals([]);
        setSelectedAnimalId('');
        setSelectedAnimal(null);
      }
    }
  };

  const applySelectedAnimal = (anim) => {
    if (!anim) return;
    const aType = normalizeAnimalType(
      anim.species || anim.animalType || ''
    );
    setSelectedAnimalId(anim.animalId || anim.id);
    setSelectedAnimal(anim);

    // Filter drugs supported for this animal type using normalized names
    const validDrugs = amuMaster
      .filter(
        entry => normalizeAnimalType(entry.Animal) === aType
      )
      .map(entry => entry.Drug);
    const defaultDrug = validDrugs[0] || '';

    setForm(prev => ({
      ...prev,
      animalType: aType,
      weightKg: anim.weightKg ? String(anim.weightKg) : '',
      drug: defaultDrug,
    }));
  };

  const handleAnimalSelectChange = (animId) => {
    setSelectedAnimalId(animId);
    const found = animals.find(a => (a.animalId || a.id) === animId);
    if (found) applySelectedAnimal(found);
  };


  const fetchAmuHistory = async () => {
    try {
      const data = await apiFetch('/ml/amu/history');
      if (data.success && Array.isArray(data.records)) {
        setHistory(data.records);
      }
    } catch (err) {
      console.warn("Error fetching AMU history:", err);
    }
  };

  // Validation
  const animalSpecies = useMemo(() => Array.from(new Set(animals.map((a) => a.species || a.animalType).filter(Boolean))).sort(), [animals]);

  const filteredAnimals = useMemo(() => {
    const q = animalSearch.trim().toLowerCase();
    return animals.filter((animal) => {
      const species = String(animal.species || animal.animalType || '').trim();
      if (animalSpeciesFilter !== 'All' && species.toLowerCase() !== animalSpeciesFilter.toLowerCase()) return false;
      if (!q) return true;
      return [
        animal.animalId, animal.id, animal.tagNo, animal.tagNumber, animal.billaNumber,
        animal.name, animal.species, animal.animalType, animal.breed, animal.farmName,
      ].some((value) => String(value || '').toLowerCase().includes(q));
    });
  }, [animals, animalSearch, animalSpeciesFilter]);

  const validateForm = () => {
    setValidationError('');
    if (!selectedFarmerId) return 'Please select an assigned farmer.';
    if (!selectedAnimalId || !selectedAnimal) return 'Please select an animal.';
    if (!form.animalType) return 'Please select animal type.';
    if (!form.drug) return 'Please select a supported antimicrobial drug.';
    if (!form.weightKg || isNaN(form.weightKg) || Number(form.weightKg) <= 0) {
      return 'Please enter a valid animal weight (kg) greater than 0.';
    }
    if (!form.doseMl || isNaN(form.doseMl) || Number(form.doseMl) <= 0) {
      return 'Please enter a valid given dose (ml) greater than 0.';
    }
    if (!form.treatmentDays || isNaN(form.treatmentDays) || Number(form.treatmentDays) <= 0) {
      return 'Please enter valid treatment duration (days) greater than 0.';
    }
    return null;
  };

  // Run the REAL AMU model first, then pass only the AMU-derived tissue
  // plus the original MRL inputs to the independent MRL model.
  const handleRunAssessment = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    const err = validateForm();
    if (err) {
      setValidationError(err);
      return;
    }

    setIsAssessing(true);
    setServerError('');
    setAmuResult(null);
    setMrlResult(null);
    setMrlStatus('generating');

    const amuPayload = {
      animalType: form.animalType,
      weightKg: Number(form.weightKg),
      drug: form.drug,
      doseMl: Number(form.doseMl),
      treatmentDays: Number(form.treatmentDays),
    };

    try {
      // AMU model: only its original prediction inputs.
      const amuResponse = await apiFetch('/ml/amu/predict', {
        method: 'POST',
        body: JSON.stringify(amuPayload),
      });

      const amuPrediction = amuResponse.prediction;
      if (!amuResponse.success || !amuPrediction) {
        throw new Error(amuResponse.message || amuResponse.error || 'AMU model returned an invalid response.');
      }

      setAmuResult(amuPrediction);

      // MRL model: independent model inputs. Tissue is derived from the
      // official AMU reference returned by the AMU model; no case/animal ID
      // is sent to either model.
      if (!amuPrediction.tissue) {
        setMrlStatus('failed');
        throw new Error('AMU model did not return the tissue required for MRL assessment.');
      }

      const mrlResponse = await apiFetch('/ml/mrl/predict', {
        method: 'POST',
        body: JSON.stringify({
          animalType: form.animalType,
          productType: amuPrediction.tissue,
          weightKg: Number(form.weightKg),
          drug: form.drug,
          doseMl: Number(form.doseMl),
          prescriptionDate: form.prescriptionDate,
        }),
      });

      if (!mrlResponse.success || !mrlResponse.prediction) {
        setMrlStatus('failed');
        throw new Error(mrlResponse.message || mrlResponse.error || 'MRL model returned an invalid response.');
      }

      setMrlResult(mrlResponse.prediction);
      setMrlStatus('completed');
    } catch (error) {
      console.error('AMU/MRL API Failed:', error);
      setServerError(error.message || 'AMU/MRL model service returned an invalid response. Please retry.');
      if (!amuResult) setMrlStatus('failed');
    } finally {
      setIsAssessing(false);
    }
  };

  // Filter History Records
  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      if (historyStatusFilter !== 'All' && item.status !== historyStatusFilter) {
        return false;
      }
      if (historySearch.trim() !== '') {
        const q = historySearch.toLowerCase();
        const mFarmer = (item.farmerName || '').toLowerCase().includes(q);
        const mAnimal = (item.animalId || '').toLowerCase().includes(q);
        const mDrug = (item.drug || '').toLowerCase().includes(q);
        const mStatus = (item.status || '').toLowerCase().includes(q);
        if (!mFarmer && !mAnimal && !mDrug && !mStatus) return false;
      }
      return true;
    });
  }, [history, historySearch, historyStatusFilter]);

  return (
    <div className="farmer-dashboard-layout">
      <VeterinarianSidebar />

      <main className="farmer-main-content">
        <VeterinarianHeader
          pageTitle={t('vet.amuPageTitle', 'AMU Assessment')}
          pageSub={t('vet.amuPageSub', 'Assess antimicrobial usage, evaluate dosage risks, and verify FSSAI compliance for livestock prescriptions.')}
        />

        {/* WORKSPACE CONTAINER */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          {/* SECTION 1: FARMER & ANIMAL SELECTION CARD */}
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>👤</span> {t('vet.selectFarmer', 'Select Farmer & Livestock Animal')}
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 0.85fr) minmax(360px, 1.15fr)', gap: '18px', marginBottom: '20px' }}>
              {/* ASSIGNED FARMER */}
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>ASSIGNED FARMER *</label>
                <select
                  className="form-input"
                  style={{ width: '100%', fontWeight: 700, background: '#F8FAFC' }}
                  value={selectedFarmerId}
                  onChange={(e) => setSelectedFarmerId(e.target.value)}
                  disabled={!farmers.length}
                >
                  {!farmers.length && <option value="">No assigned/registered farmers found</option>}
                  {farmers.map((f) => (
                    <option key={f.farmerId || f.id} value={f.farmerId || f.id}>
                      {f.fullName} — {f.village || f.district || 'Location not set'} {f.farmName ? `(${f.farmName})` : ''}
                    </option>
                  ))}
                </select>
                {farmers.length > 0 && <div style={{ marginTop: 6, color: '#64748B', fontSize: '0.74rem' }}>{farmers.length} farmer(s) available from MongoDB • {farmers.filter((f) => f.assignedToVet).length} explicitly assigned</div>}
              </div>

              {/* SCALABLE ANIMAL TAG SEARCH */}
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>FARMER'S ANIMAL / TAG *</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                  <input
                    className="form-input"
                    value={animalSearch}
                    onChange={(e) => setAnimalSearch(e.target.value)}
                    placeholder="Search by tag / billa / animal name / breed..."
                    disabled={!animals.length}
                    style={{ flex: '1 1 260px', minWidth: 0 }}
                  />
                  <select className="form-input" value={animalSpeciesFilter} onChange={(e) => setAnimalSpeciesFilter(e.target.value)} disabled={!animals.length} style={{ flex: '0 1 160px' }}>
                    <option value="All">All animals</option>
                    {animalSpecies.map((species) => <option key={species} value={species}>{species}</option>)}
                  </select>
                </div>
                <div style={{ border: '1px solid #CBD5E1', borderRadius: 12, background: '#F8FAFC', maxHeight: 235, overflowY: 'auto', padding: 7 }}>
                  {!animals.length ? (
                    <div style={{ padding: '18px 12px', textAlign: 'center', color: '#64748B', fontSize: '0.82rem' }}>Select a farmer to load registered animals.</div>
                  ) : !filteredAnimals.length ? (
                    <div style={{ padding: '18px 12px', textAlign: 'center', color: '#64748B', fontSize: '0.82rem' }}>No animal/tag matches your search.</div>
                  ) : filteredAnimals.map((animal) => {
                    const id = animal.animalId || animal.id;
                    const selected = String(selectedAnimalId) === String(id);
                    return (
                      <button
                        type="button"
                        key={id}
                        onClick={() => handleAnimalSelectChange(id)}
                        style={{ width: '100%', textAlign: 'left', border: selected ? '2px solid #059669' : '1px solid #E2E8F0', background: selected ? '#ECFDF5' : '#FFFFFF', borderRadius: 10, padding: '10px 12px', marginBottom: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
                      >
                        <span style={{ minWidth: 0 }}><strong style={{ color: '#0F172A', display: 'block', fontSize: '0.86rem' }}>🏷️ {id}{animal.tagNo ? ` • ${animal.tagNo}` : ''}</strong><span style={{ color: '#64748B', fontSize: '0.74rem' }}>{animal.name || 'Unnamed'} • {animal.species || animal.animalType || 'Livestock'} • {animal.breed || 'Breed not set'}</span></span>
                        <span style={{ color: '#2563EB', fontWeight: 800, fontSize: '0.76rem', whiteSpace: 'nowrap' }}>{animal.weightKg ? `${animal.weightKg} kg` : 'Weight —'}</span>
                      </button>
                    );
                  })}
                </div>
                <div style={{ marginTop: 6, color: '#64748B', fontSize: '0.74rem' }}>{animals.length} registered animal(s) • search/filter is designed for large herds</div>
              </div>
            </div>

            {/* ANIMAL INFORMATION DISPLAY CARD */}
            {selectedAnimal && (
              <div style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', borderRadius: '12px', padding: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
                <div>
                  <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', display: 'block' }}>ANIMAL ID</span>
                  <strong style={{ fontSize: '0.92rem', color: '#0F172A' }}>🏷️ {selectedAnimal.animalId || selectedAnimal.id}</strong>
                </div>
                <div>
                  <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', display: 'block' }}>ANIMAL TYPE</span>
                  <strong style={{ fontSize: '0.92rem', color: '#059669' }}>🐄 {selectedAnimal.species || selectedAnimal.animalType}</strong>
                </div>
                <div>
                  <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', display: 'block' }}>BREED</span>
                  <strong style={{ fontSize: '0.92rem', color: '#0F172A' }}>{selectedAnimal.breed || 'Standard'}</strong>
                </div>
                <div>
                  <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', display: 'block' }}>DATABASE WEIGHT</span>
                  <strong style={{ fontSize: '0.92rem', color: '#2563EB' }}>⚖️ {selectedAnimal.weightKg} kg</strong>
                </div>
                <div>
                  <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', display: 'block' }}>AGE & SEX</span>
                  <strong style={{ fontSize: '0.92rem', color: '#0F172A' }}>{selectedAnimal.age || 'Adult'} • {selectedAnimal.sex || 'Female'}</strong>
                </div>
                <div>
                  <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', display: 'block' }}>FARM LOCATION</span>
                  <strong style={{ fontSize: '0.88rem', color: '#475569' }}>🏡 {selectedAnimal.farmName || 'Farm not specified'}</strong>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 2: PRESCRIPTION & AMU MODEL INPUT DETAILS */}
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0 0 6px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>💊</span> {t('vet.prescriptionDetails', 'Prescription & Antimicrobial Model Inputs')}
            </h2>
            <p style={{ fontSize: '0.84rem', color: '#64748B', margin: '0 0 20px 0' }}>
              Enter the exact inputs required by the REAL trained AMU Random Forest Model (`amu_model.pkl`). MRL is evaluated separately using its own model inputs; the AMU result supplies the official tissue/product type.
            </p>

            {validationError && (
              <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', padding: '12px 16px', borderRadius: '10px', fontSize: '0.88rem', fontWeight: 700, marginBottom: '20px' }}>
                ⚠️ {validationError}
              </div>
            )}

            <form onSubmit={handleRunAssessment}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px', marginBottom: '20px' }}>

                {/* ANIMAL TYPE (INPUT FEATURE 1) */}
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>
                    ANIMAL TYPE (MODEL INPUT) *
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    style={{ width: '100%', fontWeight: 700, background: '#F8FAFC' }}
                    value={form.animalType}
                    readOnly
                    placeholder="Select an animal first"
                  />
                </div>

                {/* ANIMAL WEIGHT (INPUT FEATURE 2) */}
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>
                    WEIGHT (KG) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="Auto-filled from animal record"
                    style={{ width: '100%', fontWeight: 700 }}
                    value={form.weightKg}
                    onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                  />
                </div>

                {/* ANTIMICROBIAL DRUG (INPUT FEATURE 3) */}
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>
                    ANTIMICROBIAL DRUG *
                  </label>
                  <select
                    className="form-input"
                    style={{ width: '100%', fontWeight: 700 }}
                    value={form.drug}
                    onChange={(e) => setForm({ ...form, drug: e.target.value })}
                  >
                    {availableDrugs.length === 0 ? (
                      <option value="">No supported drugs for {form.animalType}</option>
                    ) : (
                      availableDrugs.map(d => (
                        <option key={d} value={d}>💊 {d}</option>
                      ))
                    )}
                  </select>
                </div>

                {/* GIVEN DOSE (INPUT FEATURE 4) */}
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>
                    GIVEN DOSE (ML) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="e.g. 25"
                    style={{ width: '100%', fontWeight: 700 }}
                    value={form.doseMl}
                    onChange={(e) => setForm({ ...form, doseMl: e.target.value })}
                  />
                </div>

                {/* TREATMENT DURATION (INPUT FEATURE 5) */}
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>
                    TREATMENT DURATION (DAYS) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    className="form-input"
                    placeholder="e.g. 5"
                    style={{ width: '100%', fontWeight: 700 }}
                    value={form.treatmentDays}
                    onChange={(e) => setForm({ ...form, treatmentDays: e.target.value })}
                  />
                </div>

                {/* PRESCRIPTION DATE */}
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>
                    PRESCRIPTION DATE *
                  </label>
                  <input
                    type="date"
                    className="form-input"
                    style={{ width: '100%', fontWeight: 700 }}
                    value={form.prescriptionDate}
                    onChange={(e) => setForm({ ...form, prescriptionDate: e.target.value })}
                  />
                </div>

              </div>

              {/* ACTION BUTTON */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid #F1F5F9', paddingTop: '16px' }}>
                <button
                  type="submit"
                  disabled={isAssessing}
                  className="btn-primary-green-auto"
                  style={{
                    padding: '12px 28px',
                    fontSize: '1rem',
                    fontWeight: 800,
                    borderRadius: '12px',
                    background: isAssessing ? '#94A3B8' : '#059669',
                    cursor: isAssessing ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  {isAssessing ? (
                    <>
                      <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                      {t('vet.runningAmu', 'Running AMU Assessment...')}
                    </>
                  ) : (
                    <>
                      <span>💊</span> {t('vet.runAmu', 'Run AMU Assessment')}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* SERVER ERROR ALERT CARD */}
          {serverError && (
            <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 14px rgba(239, 68, 68, 0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                <span style={{ fontSize: '2rem' }}>⚠️</span>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#991B1B', margin: '0 0 6px 0' }}>
                    {t('vet.assessmentFailed', 'AMU assessment could not be completed.')}
                  </h3>
                  <p style={{ fontSize: '0.86rem', color: '#7F1D1D', margin: '0 0 16px 0' }}>
                    {serverError}
                  </p>
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    style={{ fontWeight: 800, color: '#991B1B', border: '1px solid #FCA5A5' }}
                    onClick={handleRunAssessment}
                  >
                    Retry Assessment 🔄
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: REAL AMU MODEL RESULT DISPLAY CARD */}
          {amuResult && (
            <div style={{ background: '#FFFFFF', border: '2px solid #10B981', borderRadius: '16px', padding: '24px', boxShadow: '0 8px 24px rgba(16, 185, 129, 0.12)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid #E2E8F0', paddingBottom: '16px', marginBottom: '20px' }}>
                <div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    REAL ML PREDICTION OUTPUT (`amu_model.pkl`)
                  </span>
                  <h2 style={{ fontSize: '1.3rem', fontWeight: 900, color: '#0F172A', margin: '2px 0 0 0' }}>
                    🧪 {t('vet.amuResult', 'AMU Assessment Result')}
                  </h2>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span
                    style={{
                      padding: '6px 16px',
                      borderRadius: '999px',
                      fontSize: '0.9rem',
                      fontWeight: 900,
                      background: amuResult.status === 'Normal' ? '#DCFCE7' : amuResult.status === 'Overuse' ? '#FEF3C7' : '#FEE2E2',
                      color: amuResult.status === 'Normal' ? '#166534' : amuResult.status === 'Overuse' ? '#92400E' : '#991B1B',
                      border: `1px solid ${amuResult.status === 'Normal' ? '#86EFAC' : amuResult.status === 'Overuse' ? '#FDE68A' : '#FCA5A5'}`,
                    }}
                  >
                    ● AMU Status: {amuResult.status}
                  </span>

                  <span
                    style={{
                      padding: '6px 14px',
                      borderRadius: '999px',
                      fontSize: '0.85rem',
                      fontWeight: 800,
                      background: '#F1F5F9',
                      color: '#334155',
                      border: '1px solid #CBD5E1',
                    }}
                  >
                    FSSAI: {amuResult.fssaiCompliance || 'Compliant'}
                  </span>
                </div>
              </div>

              {/* REAL MODEL OUTPUT METRICS */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px' }}>
                  <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 800, textTransform: 'uppercase', display: 'block' }}>CLASSIFICATION STATUS</span>
                  <strong style={{ fontSize: '1.25rem', fontWeight: 900, color: amuResult.status === 'Normal' ? '#059669' : amuResult.status === 'Overuse' ? '#D97706' : '#DC2626', display: 'block', marginTop: '4px' }}>
                    {amuResult.status}
                  </strong>
                </div>

                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px' }}>
                  <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 800, textTransform: 'uppercase', display: 'block' }}>AMU RISK SCORE</span>
                  <strong style={{ fontSize: '1.25rem', fontWeight: 900, color: '#7C3AED', display: 'block', marginTop: '4px' }}>
                    {amuResult.riskScore} / 100
                  </strong>
                </div>

                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px' }}>
                  <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 800, textTransform: 'uppercase', display: 'block' }}>DERIVED TISSUE</span>
                  <strong style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', display: 'block', marginTop: '4px' }}>
                    🎯 {amuResult.tissue}
                  </strong>
                </div>

                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px' }}>
                  <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 800, textTransform: 'uppercase', display: 'block' }}>RECOMMENDED DOSE & MAX DAYS</span>
                  <strong style={{ fontSize: '0.88rem', fontWeight: 800, color: '#475569', display: 'block', marginTop: '4px' }}>
                    Rec: {amuResult.recommendedDose} ml/100kg • Max: {amuResult.maxTreatmentDays} Days
                  </strong>
                </div>
              </div>

              {/* REASON & FSSAI RULE DETAIL */}
              <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
                <strong style={{ fontSize: '0.88rem', color: '#065F46', display: 'block', marginBottom: '4px' }}>
                  💡 Model Evaluation Notes & Rationale:
                </strong>
                <p style={{ fontSize: '0.85rem', color: '#047857', margin: 0 }}>
                  {amuResult.reason}
                </p>
                {amuResult.fssaiRule && (
                  <span style={{ fontSize: '0.78rem', color: '#065F46', display: 'block', marginTop: '6px', fontWeight: 700 }}>
                    📜 FSSAI Rule: {amuResult.fssaiRule}
                  </span>
                )}
              </div>

              {/* MODEL ASSESSMENT FOOTER NOTE */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem', color: '#64748B' }}>
                <span>🤖 Generated by AMU ML Model (`predict_runner.py` / `amu_model.pkl`)</span>
                <span>Timestamp: {new Date().toLocaleString()}</span>
              </div>
            </div>
          )}

          {/* SECTION 4: NEXT-STAGE MRL STATUS CARD */}
          {amuResult && (
            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>🔗</span> Next Stage: MRL Residue Assessment
              </h3>

              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                {/* AMU STEP */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '10px', padding: '10px 16px' }}>
                  <span style={{ color: '#059669', fontWeight: 900 }}>✓</span>
                  <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#065F46' }}>AMU Assessment: Completed</span>
                </div>

                <span style={{ color: '#94A3B8', fontWeight: 900 }}>➔</span>

                {/* MRL STEP */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: mrlStatus === 'completed' ? '#ECFDF5' : mrlStatus === 'generating' ? '#EFF6FF' : '#FEF2F2',
                  border: `1px solid ${mrlStatus === 'completed' ? '#A7F3D0' : mrlStatus === 'generating' ? '#BFDBFE' : '#FCA5A5'}`,
                  borderRadius: '10px',
                  padding: '10px 16px'
                }}>
                  {mrlStatus === 'generating' ? (
                    <span className="spinner-border spinner-border-sm text-primary" role="status"></span>
                  ) : mrlStatus === 'completed' ? (
                    <span style={{ color: '#059669', fontWeight: 900 }}>✓</span>
                  ) : (
                    <span style={{ color: '#DC2626', fontWeight: 900 }}>✕</span>
                  )}
                  <span style={{ fontSize: '0.88rem', fontWeight: 800, color: mrlStatus === 'completed' ? '#065F46' : mrlStatus === 'generating' ? '#1E40AF' : '#991B1B' }}>
                    {mrlStatus === 'completed' ? `MRL Assessment: Completed (Status: ${mrlResult?.status || 'Safe'}, Withdrawal: ${mrlResult?.withdrawalPeriod || '—'} Days)` : mrlStatus === 'generating' ? 'MRL Assessment: Generating...' : 'AMU result available. MRL assessment unavailable.'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 5: AMU ASSESSMENT HISTORY TABLE */}
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  📜 {t('vet.historyTitle', 'AMU Assessment History')}
                </h3>
                <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                  Recorded antimicrobial usage predictions for authorized farmers.
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search farmer, animal, drug..."
                  style={{ fontSize: '0.82rem', padding: '8px 12px', width: '220px' }}
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                />
                <select
                  className="form-input"
                  style={{ fontSize: '0.82rem', padding: '8px 12px' }}
                  value={historyStatusFilter}
                  onChange={(e) => setHistoryStatusFilter(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Normal">Normal</option>
                  <option value="Overuse">Overuse</option>
                  <option value="Overdose">Overdose</option>
                </select>
              </div>
            </div>

            {filteredHistory.length === 0 ? (
              <div style={{ padding: '32px 16px', textAlign: 'center', color: '#64748B', background: '#F8FAFC', borderRadius: '12px', border: '1px dashed #CBD5E1' }}>
                <span style={{ fontSize: '2rem', display: 'block', marginBottom: '8px' }}>💊</span>
                <strong style={{ fontSize: '0.95rem', color: '#0F172A', display: 'block' }}>{t('vet.noHistory', 'No AMU assessments available.')}</strong>
                <span style={{ fontSize: '0.8rem' }}>Run a new antimicrobial usage evaluation above to populate history records.</span>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="vet-case-table">
                  <thead>
                    <tr>
                      <th>FARMER</th>
                      <th>ANIMAL ID</th>
                      <th>DRUG & DOSE</th>
                      <th>TREATMENT DURATION</th>
                      <th>DATE</th>
                      <th>AMU STATUS</th>
                      <th>RISK SCORE</th>
                      <th>MRL STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHistory.map((item, idx) => (
                      <tr key={item.id || idx}>
                        <td><strong style={{ color: '#0F172A', fontWeight: 800 }}>👤 {item.farmerName || '—'}</strong></td>
                        <td><strong style={{ color: '#059669', fontSize: '0.84rem' }}>🏷️ {item.animalId || '—'}</strong></td>
                        <td>
                          <strong style={{ color: '#0F172A', display: 'block', fontSize: '0.84rem' }}>💊 {item.drug}</strong>
                          <span style={{ fontSize: '0.76rem', color: '#64748B' }}>Dose: {item.doseMl} ml</span>
                        </td>
                        <td><span style={{ fontSize: '0.82rem', color: '#334155' }}>⏱️ {item.treatmentDays} Days</span></td>
                        <td><span style={{ fontSize: '0.8rem', color: '#64748B' }}>{item.prescriptionDate || 'Today'}</span></td>
                        <td>
                          <span className={`vet-status-badge ${item.status === 'Normal' ? 'vet-status-resolved' : 'vet-status-review'}`}>
                            ● {item.status || 'Normal'}
                          </span>
                        </td>
                        <td>
                          <strong style={{ color: '#7C3AED', fontSize: '0.85rem' }}>{item.riskScore ?? '—'} / 100</strong>
                        </td>
                        <td>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: item.mrlStatus === 'Safe' ? '#059669' : '#D97706' }}>
                            {item.mrlStatus || '—'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
};

export default VetAmuAssessment;
