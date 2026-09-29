import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { farmerDataService } from '../../../services/farmerDataService';
import {
  fetchStates,
  fetchDistricts,
  fetchTalukas,
  fetchVillages,
} from '../../../services/locationService';

const RequestAssistanceForm = ({
  onSubmitNewRequest,
  initialAssistanceType = 'Farm Visit',
  selectedProfessional = null
}) => {
  const { user } = useAuth();

  const [userLivestock, setUserLivestock] = useState([]);
  const [selectedAnimal, setSelectedAnimal] = useState('');
  const [livestockLoading, setLivestockLoading] = useState(true);
  const getAnimalBilla = (animal) =>
    animal?.billaNumber ||
    animal?.tagNumber ||
    animal?.tagId ||
    '';

  const [healthIssue, setHealthIssue] = useState('Fever');
  const [description, setDescription] = useState('');
  const [assistanceType, setAssistanceType] = useState(initialAssistanceType);
  const [location, setLocation] = useState('');
  const [locationError, setLocationError] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedTaluka, setSelectedTaluka] = useState('');
  const [selectedVillage, setSelectedVillage] = useState('');
  const [landmark, setLandmark] = useState('');
  const [veterinarians, setVeterinarians] = useState([]);
  const [selectedVeterinarian, setSelectedVeterinarian] = useState('');
  const [loadingVeterinarians, setLoadingVeterinarians] = useState(false);

  // Location data arrays
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [talukas, setTalukas] = useState([]);
  const [villages, setVillages] = useState([]);

  // Loading flags
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingTalukas, setLoadingTalukas] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);


  // Load states on component mount
  useEffect(() => {
    let cancelled = false;

    const loadStates = async () => {
      setLoadingStates(true);

      try {
        const data = await fetchStates();

        if (cancelled) return;

        const stateList = Array.isArray(data)
          ? data
            .map((state) =>
              typeof state === 'string'
                ? state
                : state?.name ||
                state?.state ||
                state?.stateName ||
                ''
            )
            .filter(Boolean)
          : [];

        if (
          !stateList.some(
            (state) =>
              String(state).trim().toLowerCase() === 'maharashtra'
          )
        ) {
          stateList.unshift('Maharashtra');
        }

        setStates(stateList);
      } catch (err) {
        console.error('Failed to load states:', err);

        if (!cancelled) {
          setStates(['Maharashtra']);
        }
      } finally {
        if (!cancelled) {
          setLoadingStates(false);
        }
      }
    };

    loadStates();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load districts when state changes
  useEffect(() => {
    let cancelled = false;

    if (!selectedState) {
      setDistricts([]);
      return;
    }

    const loadDistricts = async () => {
      setLoadingDistricts(true);

      try {
        const data = await fetchDistricts(selectedState);

        if (cancelled) return;

        const districtList = Array.isArray(data)
          ? data
            .map((district) =>
              typeof district === 'string'
                ? district
                : district?.name ||
                district?.district ||
                district?.districtName ||
                ''
            )
            .filter(Boolean)
          : [];

        setDistricts(districtList);
      } catch (err) {
        console.error(
          `Failed to load districts for ${selectedState}:`,
          err
        );

        if (!cancelled) {
          setDistricts([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingDistricts(false);
        }
      }
    };

    loadDistricts();

    setSelectedDistrict('');
    setSelectedTaluka('');
    setSelectedVillage('');
    setSelectedVeterinarian('');

    return () => {
      cancelled = true;
    };
  }, [selectedState]);

  // Load talukas when district changes
  useEffect(() => {
    if (!selectedDistrict) {
      setTalukas([]);
      return;
    }
    const loadTalukas = async () => {
      setLoadingTalukas(true);
      try {
        const data = await fetchTalukas(selectedState, selectedDistrict);
        setTalukas(data);
      } catch (err) {
        console.error('Failed to load talukas', err);
        setTalukas([]);
      } finally {
        setLoadingTalukas(false);
      }
    };
    loadTalukas();
    setSelectedTaluka('');
    setSelectedVillage('');
    setSelectedVeterinarian('');
  }, [selectedDistrict]);

  // Load villages when taluka changes
  useEffect(() => {
    if (!selectedTaluka) {
      setVillages([]);
      return;
    }
    const loadVillages = async () => {
      setLoadingVillages(true);
      try {
        const data = await fetchVillages(selectedState, selectedDistrict, selectedTaluka);
        setVillages(data);
      } catch (err) {
        console.error('Failed to load villages', err);
        setVillages([]);
      } finally {
        setLoadingVillages(false);
      }
    };
    loadVillages();
    setSelectedVillage('');
    setSelectedVeterinarian('');
  }, [selectedTaluka]);
  // Load veterinarians when Taluka / Block changes.
  // IMPORTANT:
  // - Filtering is ONLY by selected Taluka / Block.
  // - Village is NEVER used for veterinarian filtering.
  // - State and District are NOT used for the final veterinarian filter.
  useEffect(() => {
    let cancelled = false;

    const loadVeterinarians = async () => {
      if (!selectedTaluka || !user?.id) {
        setVeterinarians([]);
        setSelectedVeterinarian('');
        setLoadingVeterinarians(false);
        return;
      }

      setLoadingVeterinarians(true);
      setSelectedVeterinarian('');

      try {
        const professionals =
          await farmerDataService.fetchAssignedProfessionals(user.id, {
            state: selectedState,
            district: selectedDistrict,
            taluka: selectedTaluka,
          });
        if (cancelled) return;

        const list = Array.isArray(professionals)
          ? professionals
          : [];

        const normalize = (value) =>
          String(value ?? '')
            .trim()
            .toLowerCase()
            .replace(/[._-]+/g, ' ')
            .replace(/\s+/g, ' ');

        const normalizeTaluka = (value) => {
          const normalized = normalize(value);

          const aliases = {
            kopargaon: 'kopargaon',
            kopergaon: 'kopargaon',
            yeola: 'yeola',
            yevla: 'yeola'
          };

          return aliases[normalized] || normalized;
        };

        const normalizeRole = (value) => {
          const normalized = normalize(value);

          if (
            normalized === 'veterinarian' ||
            normalized === 'veterinary doctor' ||
            normalized === 'veterinary officer' ||
            normalized === 'veterinary doctor officer' ||
            normalized === 'vet'
          ) {
            return 'veterinarian';
          }

          return normalized;
        };

        const selectedTalukaNormalized =
          normalizeTaluka(selectedTaluka);

        const filteredVeterinarians = list.filter((professional) => {
          const role = normalizeRole(
            professional?.role ??
            professional?.professionalRole ??
            professional?.profile?.role ??
            professional?.profile?.professionalRole
          );

          const professionalTaluka =
            professional?.taluka ??
            professional?.tehsil ??
            professional?.block ??
            professional?.profile?.taluka ??
            professional?.profile?.tehsil ??
            professional?.profile?.block ??
            professional?.profile?.subDistrict ??
            '';

          return (
            role === 'veterinarian' &&
            normalizeTaluka(professionalTaluka) ===
            selectedTalukaNormalized
          );
        });

        console.log(
          '[Veterinarian Filter] Selected Taluka:',
          selectedTaluka
        );
        console.log(
          '[Veterinarian Filter] Professionals from backend:',
          list
        );
        console.log(
          '[Veterinarian Filter] Matching veterinarians:',
          filteredVeterinarians
        );

        setVeterinarians(filteredVeterinarians);
      } catch (error) {
        console.error(
          'Failed to load veterinarians for selected Taluka / Block:',
          error
        );

        if (!cancelled) {
          setVeterinarians([]);
          setSelectedVeterinarian('');
        }
      } finally {
        if (!cancelled) {
          setLoadingVeterinarians(false);
        }
      }
    };

    loadVeterinarians();

    return () => {
      cancelled = true;
    };
  }, [selectedTaluka, user?.id]);

  const locationValue = [
    selectedVillage,
    selectedTaluka,
    selectedDistrict,
    selectedState,
    landmark
  ].filter(Boolean).join(', ');
  const [preferredDate, setPreferredDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const [preferredTime, setPreferredTime] = useState(
    'Morning (08:00 AM - 12:00 PM)'
  );

  const [additionalNotes, setAdditionalNotes] = useState('');
  const [successResult, setSuccessResult] = useState(null);

  /*
   * Load only the logged-in farmer's livestock when
   * the Veterinary Assistance form is opened.
   *
   * IMPORTANT:
   * Do NOT use farmerDataService.hydrate() here because
   * it loads multiple unrelated farmer collections.
   */
  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      if (!user?.id) return;

      try {
        // 1. Get cached animals immediately if available
        const cachedAnimals = farmerDataService.getLivestock(user.id);
        if (cachedAnimals && cachedAnimals.length > 0) {
          setUserLivestock(cachedAnimals);
          setLivestockLoading(false);
        } else {
          setLivestockLoading(true);
        }

        // 2. Fetch only the logged-in farmer's latest livestock from server in the background
        const animals = await farmerDataService.refreshLivestock(user.id);

        if (cancelled) return;

        const farmerAnimals = Array.isArray(animals)
          ? animals
          : [];

        setUserLivestock(farmerAnimals);
        setSelectedAnimal('');

        // Load existing farmer location
        const storedFarm = farmerDataService.getFarm(user.id);

        const locParts = [
          storedFarm?.farmName || user?.profile?.farmName,
          storedFarm?.village ||
          user?.profile?.village ||
          user?.profile?.villageArea,
          storedFarm?.district || user?.profile?.district,
          storedFarm?.state || user?.profile?.state,
        ].filter(Boolean);

        const defaultLoc = locParts.length
          ? locParts.join(', ')
          : storedFarm?.address ||
          user?.profile?.address ||
          '';

        if (!cancelled && defaultLoc) {
          setLocation((prev) => prev || defaultLoc);
        }
      } catch (error) {
        console.error(
          'Failed to load farmer livestock:',
          error
        );

        if (!cancelled && userLivestock.length === 0) {
          setUserLivestock([]);
          setSelectedAnimal(
            'General Herd / Unregistered'
          );
        }
      } finally {
        if (!cancelled) {
          setLivestockLoading(false);
        }
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!description.trim()) return;

    if (!locationValue.trim()) {
      setLocationError(
        'Location is required. Please specify where assistance is needed.'
      );
      return;
    }

    setLocationError('');

    if (!selectedVeterinarian) {
      setLocationError(
        'Please select a veterinarian from the selected Taluka / Block.'
      );
      return;
    }

    const selectedAnimalKey =
      String(selectedAnimal).split(' - ')[0];

    const selectedAnimalRecord = userLivestock.find(
      (item) =>
        String(item.id || item._recordId) === selectedAnimalKey ||
        String(item._recordId || item.id) === selectedAnimalKey
    );

    const newReqId =
      `VA-${Math.floor(1000 + Math.random() * 9000)}`;

    const newRecord = {
      id: newReqId,

      animalRecordId:
        selectedAnimalRecord?.id ||
        selectedAnimalRecord?._recordId ||
        '',

      animalId:
        selectedAnimalRecord?.animalId ||
        selectedAnimalRecord?.id ||
        selectedAnimal ||
        'General Herd',

      tagNumber:
        selectedAnimalRecord?.billaNumber ||
        selectedAnimalRecord?.tagNumber ||
        selectedAnimalRecord?.tagId ||
        '',

      animalName:
        selectedAnimalRecord?.name || '',

      species:
        selectedAnimalRecord?.category ||
        selectedAnimalRecord?.species ||
        'Livestock',

      healthIssue,
      description,
      assistanceType,
      location: locationValue.trim(),
      requestedDate: preferredDate,
      preferredTime,

      requestedProfessionalId:
        selectedVeterinarian,

      assignedProfessional:
        (() => {
          const veterinarian = veterinarians.find(
            (professional) =>
              String(professional?.id || professional?._id) ===
              String(selectedVeterinarian)
          );

          return (
            veterinarian?.name ||
            veterinarian?.fullName ||
            veterinarian?.profile?.fullName ||
            'Pending Assignment'
          );
        })(),

      professionalRole: 'Veterinarian',

      locationPreference:
        (() => {
          const veterinarian = veterinarians.find(
            (professional) =>
              String(professional?.id || professional?._id) ===
              String(selectedVeterinarian)
          );

          return veterinarian
            ? {
              state:
                veterinarian?.state ||
                veterinarian?.profile?.state ||
                '',
              district:
                veterinarian?.district ||
                veterinarian?.profile?.district ||
                '',
              taluka:
                veterinarian?.taluka ||
                veterinarian?.tehsil ||
                veterinarian?.block ||
                veterinarian?.profile?.taluka ||
                veterinarian?.profile?.tehsil ||
                veterinarian?.profile?.block ||
                '',
            }
            : undefined;
        })(),

      status: 'Pending',

      notes:
        additionalNotes ||
        'Standard request submitted.',
    };

    try {
      const saved =
        await onSubmitNewRequest(newRecord);

      setSuccessResult(saved || newRecord);

    } catch (error) {
      console.error(error);

      window.alert(
        error?.message ||
        'Unable to submit veterinary assistance request.'
      );
    }
  };

  const handleResetForm = () => {
    setSuccessResult(null);
    setDescription('');
    setAdditionalNotes('');
    setLocationError('');

    // Reset animal selection.
    setSelectedAnimal('');
    setSelectedVeterinarian('');

    if (user?.id) {
      const storedFarm =
        farmerDataService.getFarm(user.id);

      const locParts = [
        storedFarm?.farmName ||
        user?.profile?.farmName,

        storedFarm?.village ||
        user?.profile?.village ||
        user?.profile?.villageArea,

        storedFarm?.district ||
        user?.profile?.district,

        storedFarm?.state ||
        user?.profile?.state,
      ].filter(Boolean);

      const defaultLoc =
        locParts.length > 0
          ? locParts.join(', ')
          : (
            storedFarm?.address ||
            user?.profile?.address ||
            ''
          );

      setLocation(defaultLoc);
    }
  };

  return (
    <div
      className="health-card-container"
      style={{ height: '100%' }}
    >
      <div
        className="section-title-block"
        style={{ marginBottom: '16px' }}
      >
        <h3
          className="dash-section-title"
          style={{
            fontSize: '20px',
            fontWeight: 700
          }}
        >
          Request Veterinary Assistance
        </h3>

        <p
          className="dash-section-subtitle"
          style={{
            fontSize: '14px',
            color: '#64748B'
          }}
        >
          Tell us about the animal and the problem
          so an assigned professional can assist you.
        </p>
      </div>

      {selectedProfessional && !successResult && (
        <div
          style={{
            background: '#ecfdf5',
            border: '1px solid #bbf7d0',
            borderRadius: '12px',
            padding: '10px 14px',
            marginBottom: '16px',
            color: '#166534'
          }}
        >
          <strong>
            Selected professional:
          </strong>{' '}
          {selectedProfessional.name}{' '}
          ({selectedProfessional.role})

          <span
            style={{
              display: 'block',
              fontSize: '12px',
              marginTop: 2
            }}
          >
            {[
              selectedProfessional.villageArea ||
              selectedProfessional.village,

              selectedProfessional.district,

              selectedProfessional.state
            ]
              .filter(Boolean)
              .join(', ')}
          </span>
        </div>
      )}

      {successResult ? (
        <div
          className="success-request-banner"
          style={{
            background: '#f0fdf4',
            border: '1.5px solid #bbf7d0',
            padding: '1.5rem',
            borderRadius: '16px'
          }}
        >
          <div
            className="flex-between"
            style={{ marginBottom: '1rem' }}
          >
            <div
              className="flex-align"
              style={{ gap: '0.75rem' }}
            >
              <span style={{ fontSize: '2rem' }}>
                🎉
              </span>

              <div>
                <h4
                  style={{
                    fontSize: '1.15rem',
                    fontWeight: 800,
                    color: '#15803d'
                  }}
                >
                  Veterinary assistance request
                  submitted successfully!
                </h4>

                <p
                  style={{
                    fontSize: '0.85rem',
                    color: '#166534'
                  }}
                >
                  Our team has notified assigned
                  veterinary officers in your region.
                </p>
              </div>
            </div>

            <span className="rtype-badge rtype-orange">
              🟡 Status: Pending
            </span>

          </div>

          <div
            className="req-summary-pill-box flex-between"
            style={{
              background: '#ffffff',
              padding: '1rem',
              borderRadius: '12px',
              border: '1px solid #dcfce7',
              marginBottom: '1.25rem',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}
          >
            <div>
              <span
                style={{
                  fontSize: '0.76rem',
                  color: '#64748b',
                  textTransform: 'uppercase',
                  fontWeight: 800
                }}
              >
                GENERATED REQUEST ID
              </span>

              <strong
                style={{
                  display: 'block',
                  fontSize: '1.4rem',
                  color: '#102A43'
                }}
              >
                {successResult.id}
              </strong>
            </div>

            <div>
              <span
                style={{
                  fontSize: '0.76rem',
                  color: '#64748b',
                  textTransform: 'uppercase',
                  fontWeight: 800
                }}
              >
                ANIMAL
              </span>

              <strong
                style={{
                  display: 'block',
                  fontSize: '1rem',
                  color: '#102A43'
                }}
              >
                {successResult.animalId}
              </strong>
            </div>

            <div>
              <span
                style={{
                  fontSize: '0.76rem',
                  color: '#64748b',
                  textTransform: 'uppercase',
                  fontWeight: 800
                }}
              >
                LOCATION
              </span>

              <strong
                style={{
                  display: 'block',
                  fontSize: '1rem',
                  color: '#102A43'
                }}
              >
                {successResult.location ||
                  'Registered Farm'}
              </strong>
            </div>

            <div>
              <span
                style={{
                  fontSize: '0.76rem',
                  color: '#64748b',
                  textTransform: 'uppercase',
                  fontWeight: 800
                }}
              >
                ASSISTANCE TYPE
              </span>

              <strong
                style={{
                  display: 'block',
                  fontSize: '1rem',
                  color: '#00A83B'
                }}
              >
                {successResult.assistanceType}
              </strong>
            </div>
          </div>

          <button
            type="button"
            className="btn-primary-green-auto"
            onClick={handleResetForm}
          >
            + Submit Another Request
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="vet-request-form"
        >
          {/* 1. SELECT ANIMAL */}
          <div
            className="form-grid-2"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1rem',
              marginBottom: '1rem'
            }}
          >
            <div className="hfilter-item-group">
              <label className="hfilter-label">
                Select Animal *
              </label>

              <select
                className="hfilter-select"
                value={selectedAnimal}
                onChange={(e) =>
                  setSelectedAnimal(e.target.value)
                }
                required
              >
                {livestockLoading && userLivestock.length === 0 ? (
                  <option value="">
                    Loading animals...
                  </option>
                ) : userLivestock.length > 0 ? (
                  <>
                    <option value="">
                      Select an animal
                    </option>
                    {userLivestock.map((item) => {
                      const billa = getAnimalBilla(item);

                      return (
                        <option
                          key={
                            item.id ||
                            item._recordId ||
                            item._id
                          }
                          value={
                            item.id ||
                            item._recordId ||
                            item._id
                          }
                        >
                          {billa || 'Billa not available'}
                        </option>
                      );
                    })}
                  </>
                ) : (
                  <option value="General Herd / Unregistered">
                    General Herd / Unregistered
                  </option>
                )}
              </select>
            </div>

            {/* 2. HEALTH ISSUE */}
            <div className="hfilter-item-group">
              <label className="hfilter-label">
                Health Issue *
              </label>

              <select
                className="hfilter-select"
                value={healthIssue}
                onChange={(e) =>
                  setHealthIssue(e.target.value)
                }
                required
              >
                <option value="Fever">
                  Fever
                </option>

                <option value="Loss of appetite">
                  Loss of appetite
                </option>

                <option value="Injury">
                  Injury
                </option>

                <option value="Respiratory problem">
                  Respiratory problem
                </option>

                <option value="Diarrhea">
                  Diarrhea
                </option>

                <option value="Lameness">
                  Lameness
                </option>

                <option value="Vaccination assistance">
                  Vaccination assistance
                </option>

                <option value="Pregnancy / reproductive issue">
                  Pregnancy / reproductive issue
                </option>

                <option value="Other">
                  Other
                </option>
              </select>
            </div>
          </div>

          {/* 3. DESCRIBE PROBLEM */}
          <div
            className="hfilter-item-group"
            style={{ marginBottom: '1rem' }}
          >
            <label className="hfilter-label">
              Problem Description *
            </label>

            <textarea
              className="hsearch-field-input"
              style={{
                height: '80px',
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                resize: 'vertical'
              }}
              placeholder="Describe symptoms or problem..."
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
              required
            />
          </div>
          {/* 5. LOCATION */}
          <div className="hfilter-item-group" style={{ marginBottom: '1rem' }}>
            <label className="hfilter-label">Location *</label>

            <div
              className="form-grid-2"
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '1rem',
                marginTop: '0.35rem'
              }}
            >
              {/* State */}
              <select
                className="hfilter-select"
                value={selectedState}
                onChange={(e) => {
                  setSelectedState(e.target.value);
                  setSelectedDistrict('');
                  setSelectedTaluka('');
                  setSelectedVillage('');
                  setSelectedVeterinarian('');
                }}
                required
              >
                <option value="">Select State</option>

                {loadingStates ? (
                  <option disabled>Loading...</option>
                ) : (
                  states.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))
                )}
              </select>
              {/* District */}
              <select
                className="hfilter-select"
                value={selectedDistrict}
                onChange={(e) => {
                  setSelectedDistrict(e.target.value);
                  setSelectedTaluka('');
                  setSelectedVillage('');
                  setSelectedVeterinarian('');
                }}
                disabled={!selectedState}
                required
              >
                <option value="">Select District</option>

                {loadingDistricts ? (
                  <option disabled>Loading...</option>
                ) : (
                  districts.map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))
                )}
              </select>

              {/* Taluka */}
              <select
                className="hfilter-select"
                value={selectedTaluka}
                onChange={(e) => {
                  setSelectedTaluka(e.target.value);
                  setSelectedVillage('');
                  setSelectedVeterinarian('');
                }}
                disabled={!selectedDistrict}
                required
              >
                <option value="">Select Taluka</option>
                {loadingTalukas ? <option disabled>Loading...</option> : null}

                {talukas.map((taluka) => (
                  <option key={taluka} value={taluka}>
                    {taluka}
                  </option>
                ))}
              </select>

              {/* Village */}
              <select
                className="hfilter-select"
                value={selectedVillage}
                onChange={(e) => setSelectedVillage(e.target.value)}
                disabled={!selectedTaluka}
                required
              >
                <option value="">Select Village</option>

                {villages.map((village) => (
                  <option key={village} value={village}>
                    {village}
                  </option>
                ))}
              </select>
            </div>

            {/* Landmark */}
            <input
              type="text"
              className="hsearch-field-input"
              style={{
                marginTop: '1rem',
                padding: '0.65rem 1rem',
                borderRadius: '10px',
                width: '100%'
              }}
              placeholder="Enter landmark"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              required
            />

            {/* Select Veterinarian - filtered ONLY by selected Taluka / Block */}
            <div
              className="hfilter-item-group"
              style={{ marginTop: '1rem' }}
            >
              <label className="hfilter-label">
                Select Veterinarian *
              </label>

              <select
                className="hfilter-select"
                value={selectedVeterinarian}
                onChange={(e) =>
                  setSelectedVeterinarian(e.target.value)
                }
                disabled={!selectedTaluka || loadingVeterinarians}
                required
              >
                <option value="">
                  {loadingVeterinarians
                    ? 'Loading veterinarians...'
                    : !selectedTaluka
                      ? 'Select Taluka / Block first'
                      : veterinarians.length === 0
                        ? 'No veterinarian registered in this Taluka / Block'
                        : 'Select Veterinarian'}
                </option>

                {!loadingVeterinarians &&
                  veterinarians.map((veterinarian) => {
                    const veterinarianId =
                      veterinarian?.id || veterinarian?._id;

                    const veterinarianName =
                      veterinarian?.name ||
                      veterinarian?.fullName ||
                      veterinarian?.profile?.fullName ||
                      'Veterinarian';

                    return (
                      <option
                        key={veterinarianId}
                        value={veterinarianId}
                      >
                        {veterinarianName}
                      </option>
                    );
                  })}
              </select>

              <span
                style={{
                  display: 'block',
                  fontSize: '12px',
                  color: '#64748B',
                  marginTop: '5px'
                }}
              >
                Showing veterinarians from the selected Taluka / Block only.
                Village is not used for filtering.
              </span>
            </div>

            {locationError && (
              <span
                style={{
                  color: '#dc2626',
                  fontSize: '12px',
                  marginTop: '4px',
                  display: 'block'
                }}
              >
                {locationError}
              </span>
            )}
          </div>

          {/* 6. DATE & 7. TIME */}
          <div
            className="form-grid-2"
            style={{
              display: 'grid',
              gridTemplateColumns:
                '1fr 1fr',
              gap: '1rem',
              marginBottom: '1rem'
            }}
          >
            <div className="hfilter-item-group">
              <label className="hfilter-label">
                Preferred Date
              </label>

              <input
                type="date"
                className="hfilter-select"
                value={preferredDate}
                onChange={(e) =>
                  setPreferredDate(
                    e.target.value
                  )
                }
              />
            </div>

            <div className="hfilter-item-group">
              <label className="hfilter-label">
                Preferred Time
              </label>

              <select
                className="hfilter-select"
                value={preferredTime}
                onChange={(e) =>
                  setPreferredTime(
                    e.target.value
                  )
                }
              >
                <option value="Morning (08:00 AM - 12:00 PM)">
                  Morning (08:00 AM - 12:00 PM)
                </option>

                <option value="Afternoon (12:00 PM - 04:00 PM)">
                  Afternoon (12:00 PM - 04:00 PM)
                </option>

                <option value="Evening (04:00 PM - 08:00 PM)">
                  Evening (04:00 PM - 08:00 PM)
                </option>

                <option value="Immediate / Emergency">
                  Immediate / Emergency
                </option>
              </select>
            </div>
          </div>

          {/* 8. ADDITIONAL NOTES */}
          <div
            className="hfilter-item-group"
            style={{
              marginBottom: '1.25rem'
            }}
          >
            <label className="hfilter-label">
              Additional Notes (Optional)
            </label>

            <textarea
              className="hsearch-field-input"
              style={{
                height: '60px',
                padding: '0.65rem 1rem',
                borderRadius: '10px',
                resize: 'vertical'
              }}
              placeholder="Optional notes..."
              value={additionalNotes}
              onChange={(e) =>
                setAdditionalNotes(
                  e.target.value
                )
              }
            />
          </div>

          <button
            type="submit"
            className="btn-primary-green-auto"
            style={{
              width: '100%',
              height: '46px',
              fontSize: '15px'
            }}
          >
            Submit Assistance Request →
          </button>
        </form>
      )}
    </div>
  );
};

export default RequestAssistanceForm;