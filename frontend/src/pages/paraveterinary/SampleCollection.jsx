import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import ParaveterinarySidebar from '../../components/paraveterinary/ParaveterinarySidebar';
import { useAuth } from '../../context/AuthContext';
import intelligenceService from '../../services/intelligenceService';

const SAMPLE_TYPES = [
  'Blood',
  'Nasal / oral swab',
  'Fecal sample',
  'Milk sample',
  'Tissue sample',
];

const SampleCollection = () => {
  const { user } = useAuth();
  const location = useLocation();

  const [samples, setSamples] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState('');

  const initialForm = {
    caseId: '',
    farmerName: '',
    village: '',
    animalId: '',
    species: 'Cattle',
    sampleType: 'Blood',
    suspectedCondition: '',
    destinationLab: 'Regional Diagnostic Laboratory',
    testRequested: '',
    notes: '',
  };

  const [form, setForm] = useState(initialForm);

  // ============================================================
  // LOAD DATA
  // ============================================================

  const normalizeSample = (item, caseLookup = cases) => {
    const linkedCase = caseLookup.find((c) => c.caseId === item.caseId) || {};
    return {
      ...item,
      id: item.sampleId || item.id,
      farmerName: linkedCase.data?.farmerName || linkedCase.data?.ownerName || 'Farmer',
      village: linkedCase.location?.village || linkedCase.data?.village || '—',
      destinationLab: item.laboratoryId || 'Pending laboratory assignment',
      testRequested: item.testRequired || item.testRequested || '',
    };
  };

  useEffect(() => {
    let cancelled = false;
    if (!user?.id) return undefined;
    setLoading(true);
    setPageError('');
    Promise.all([intelligenceService.cases({ limit: 100 }), intelligenceService.samples({ limit: 100 })])
      .then(([caseData, sampleData]) => {
        if (cancelled) return;
        const nextCases = Array.isArray(caseData?.items) ? caseData.items : [];
        setCases(nextCases);
        setSamples((Array.isArray(sampleData?.items) ? sampleData.items : []).map((item) => normalizeSample(item, nextCases)));
      })
      .catch((error) => { if (!cancelled) setPageError(error?.message || 'Could not load canonical cases and samples.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [user?.id]);

  // ============================================================
  // OPEN FROM HEALTH ASSESSMENT
  // ============================================================

  useEffect(() => {
    const state = location.state;

    if (state?.fromAssessment && state?.farmerName) {
      setForm({
        ...initialForm,
        caseId: state.caseId || '',
        farmerName: state.farmerName || '',
        village: state.village || '',
        animalId: state.animalId || '',
        species: state.species || 'Cattle',
        suspectedCondition:
          state.suspectedCondition || '',
      });

      setIsModalOpen(true);

      window.history.replaceState(
        {},
        document.title
      );
    }
  }, [location.state]);

  // ============================================================
  // FORM
  // ============================================================

  const updateForm = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const openModal = () => {
    setForm(initialForm);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setForm(initialForm);
  };

  // ============================================================
  // SAVE SAMPLE
  // ============================================================

  const applyCaseToForm = (caseId) => {
    const linked = cases.find((item) => item.caseId === caseId);
    setForm((prev) => ({
      ...prev,
      caseId,
      farmerName: linked?.data?.farmerName || linked?.data?.ownerName || '',
      village: linked?.location?.village || linked?.data?.village || '',
      animalId: linked?.animalIds?.[0] || '',
      species: linked?.species || prev.species || 'Cattle',
      suspectedCondition: linked?.symptoms?.join(', ') || prev.suspectedCondition || '',
    }));
  };

  const handleSaveSample = async (e) => {
    e.preventDefault();
    setPageError('');
    const linkedCase = cases.find((item) => item.caseId === form.caseId);
    if (!linkedCase) {
      setPageError('Select an assigned canonical JR case before collecting a sample.');
      return;
    }
    if (!form.animalId.trim() || !form.sampleType) {
      setPageError('Animal ID and sample type are required.');
      return;
    }
    setSaving(true);
    try {
      const created = await intelligenceService.createSample(form.caseId, {
        animalId: form.animalId,
        species: form.species,
        sampleType: form.sampleType,
        destinationLab: form.destinationLab,
        testRequired: form.testRequested,
        notes: [form.suspectedCondition, form.notes].filter(Boolean).join(' | '),
        locationText: form.village,
      });
      setSamples((prev) => [normalizeSample(created, cases), ...prev.filter((item) => item.id !== created.sampleId)]);
      closeModal();
    } catch (error) {
      setPageError(error?.message || 'Could not create the canonical diagnostic sample.');
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // FILTER
  // ============================================================

  const filteredSamples = useMemo(() => {
    return samples.filter((item) => {
      if (
        statusFilter !== 'All' &&
        item.status !== statusFilter
      ) {
        return false;
      }

      if (
        typeFilter !== 'All' &&
        item.sampleType !== typeFilter
      ) {
        return false;
      }

      if (searchTerm.trim()) {
        const query =
          searchTerm.toLowerCase();

        const matchesId =
          item.id
            ?.toLowerCase()
            .includes(query);

        const matchesFarmer =
          item.farmerName
            ?.toLowerCase()
            .includes(query);

        const matchesAnimal =
          item.animalId
            ?.toLowerCase()
            .includes(query);

        if (
          !matchesId &&
          !matchesFarmer &&
          !matchesAnimal
        ) {
          return false;
        }
      }

      return true;
    });
  }, [
    samples,
    searchTerm,
    statusFilter,
    typeFilter,
  ]);

  // ============================================================
  // METRICS
  // ============================================================

  const total = samples.length;

  const collectedCount =
    samples.filter(
      (s) => s.status === 'COLLECTED'
    ).length;

  const awaitingReferral =
    samples.filter(
      (s) =>
        s.status ===
        'REQUESTED'
    ).length;

  const laboratoryCount =
    samples.filter(
      (s) =>
        ['IN_TRANSIT', 'RECEIVED', 'PROCESSING'].includes(s.status)
    ).length;

  const resultCount =
    samples.filter(
      (s) =>
        s.status ===
        'REPORTED'
    ).length;

  // ============================================================
  // STATUS COLORS
  // ============================================================

  const getStatusClass = (status) => {
    if (
      status === 'REPORTED'
    ) {
      return 'status-green';
    }

    if (
      status ===
      'IN_TRANSIT'
    ) {
      return 'status-blue';
    }

    if (
      status === 'PROCESSING'
    ) {
      return 'status-purple';
    }

    if (
      status ===
      'REQUESTED'
    ) {
      return 'status-orange';
    }

    return 'status-gray';
  };

  // ============================================================
  // EMPTY MESSAGE
  // ============================================================

  const emptyMessage =
    statusFilter === 'All' &&
    typeFilter === 'All' &&
    !searchTerm
      ? 'No samples collected yet'
      : 'No samples match your filters';

  // ============================================================
  // METRIC CARD
  // ============================================================

  const MetricCard = ({
    icon,
    value,
    title,
    iconBackground,
    iconColor,
    cardClass,
  }) => (
    <div
      className={`summary-card-item ${cardClass}`}
      style={{
        position: 'relative',
        height: '140px',
        minHeight: '140px',
        padding: '24px 22px',
        borderRadius: '20px',
        background: '#ffffff',
        border: cardClass === 'card-green'
          ? '1.5px solid #00B85A'
          : '1px solid #d8e7df',
        boxShadow: '0 8px 22px rgba(20, 70, 50, 0.06)',
        overflow: 'hidden',
        cursor: 'pointer',
        boxSizing: 'border-box',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = '0 10px 24px rgba(20, 70, 50, 0.09)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 8px 22px rgba(20, 70, 50, 0.06)';
      }}
    >
      {/* Arrow - top right */}
      <span
        style={{
          position: 'absolute',
          top: '28px',
          right: '24px',
          fontSize: '21px',
          lineHeight: 1,
          color: cardClass === 'card-green' ? '#00A859' : '#8DA5BC',
          fontWeight: 500,
        }}
      >
        →
      </span>

      {/* ICON + NUMBER/TITLE BLOCK
          Icon is vertically centered on the left, exactly like
          the Health Assessment metric cards. */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          height: '100%',
          paddingRight: '24px',
          boxSizing: 'border-box',
        }}
      >
        {/* Left-middle icon */}
        <div
          style={{
            width: '60px',
            height: '60px',
            minWidth: '60px',
            borderRadius: '16px',
            background: iconBackground,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: icon === '🧪' ? '29px' : '30px',
            color: iconColor,
            marginRight: '18px',
          }}
        >
          {icon}
        </div>

        {/* Number + title */}
        <div
          style={{
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
          }}
        >
          <div
            style={{
              fontSize: '44px',
              lineHeight: '0.95',
              fontWeight: 800,
              color: '#102A43',
              letterSpacing: '-1px',
            }}
          >
            {value}
          </div>

          <div
            style={{
              marginTop: '12px',
              fontSize: '18px',
              lineHeight: '1.15',
              fontWeight: 500,
              color: '#244B70',
              maxWidth: '125px',
            }}
          >
            {title}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="farmer-dashboard-layout"
      style={{
        background: '#F5FAF7',
        minHeight: '100vh',
      }}
    >
      <ParaveterinarySidebar />

      <main className="farmer-main-content">

        {/* ======================================================
            HEADER
        ====================================================== */}

        <header
          className="farmer-top-header flex-between"
          style={{
            marginBottom: '24px',
          }}
        >
          <div>
            <h1 className="farmer-header-title">
              🧪 Sample Collection
            </h1>

            <p className="farmer-header-sub">
              Collect biological samples and refer them to diagnostic laboratories.
            </p>
          </div>

          <button
            type="button"
            className="btn-primary-green-auto"
            onClick={openModal}
          >
            + Collect Sample
          </button>
        </header>
        {pageError && <div className="api-error-state" style={{ marginBottom: 16 }}>{pageError}</div>}
        {loading && <div style={{ marginBottom: 16, color: '#64748B' }}>Loading canonical cases and samples…</div>}

        {/* ======================================================
            METRIC CARDS
        ====================================================== */}

        <div
          className="farmer-summary-cards-grid"
          style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(5, minmax(0, 1fr))',
            gap: '18px',
            marginBottom: '24px',
          }}
        >
          <MetricCard
            icon="🧪"
            value={total}
            title="Total Samples"
            iconBackground="#E8F7EF"
            iconColor="#00A651"
            cardClass="card-green"
          />

          <MetricCard
            icon="✓"
            value={collectedCount}
            title="Collected"
            iconBackground="#E8F7EF"
            iconColor="#059669"
            cardClass="card-emerald"
          />

          <MetricCard
            icon="⏱"
            value={awaitingReferral}
            title="Awaiting Referral"
            iconBackground="#FFF6E5"
            iconColor="#D97706"
            cardClass="card-orange"
          />

          <MetricCard
            icon="⚗"
            value={laboratoryCount}
            title="In Laboratory"
            iconBackground="#EEF5FF"
            iconColor="#2563EB"
            cardClass="card-blue"
          />

          <MetricCard
            icon="✓"
            value={resultCount}
            title="Results Received"
            iconBackground="#F2ECFF"
            iconColor="#7C3AED"
            cardClass="card-purple"
          />
        </div>

        {/* ======================================================
            FILTERS
        ====================================================== */}

        <div
          className="health-card-container"
          style={{
            marginBottom: '24px',
            padding: '18px 22px',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                '2fr 1fr 1fr auto',
              gap: '14px',
              alignItems: 'center',
            }}
          >
            <input
              type="text"
              className="form-input"
              placeholder="Search by sample ID, farmer or animal ID..."
              value={searchTerm}
              onChange={(e) =>
                setSearchTerm(
                  e.target.value
                )
              }
            />

            <select
              className="form-input"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value
                )
              }
            >
              <option value="All">
                All Statuses
              </option>

              <option value="COLLECTED">
                Collected
              </option>

              <option value="REQUESTED">
                Awaiting referral
              </option>

              <option value="IN_TRANSIT">
                Sent to laboratory
              </option>

              <option value="PROCESSING">
                Under testing
              </option>

              <option value="REPORTED">
                Result received
              </option>
            </select>

            <select
              className="form-input"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(
                  e.target.value
                )
              }
            >
              <option value="All">
                All Sample Types
              </option>

              {SAMPLE_TYPES.map(
                (type) => (
                  <option
                    key={type}
                    value={type}
                  >
                    {type}
                  </option>
                )
              )}
            </select>

            <button
              type="button"
              className="btn-secondary-white-auto"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('All');
                setTypeFilter('All');
              }}
            >
              Reset
            </button>
          </div>
        </div>

        {/* ======================================================
            TABLE / EMPTY STATE
        ====================================================== */}

        {filteredSamples.length === 0 ? (
          <div
            className="health-card-container"
            style={{
              textAlign: 'center',
              padding: '64px 24px',
              minHeight: '360px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: '70px',
                height: '70px',
                borderRadius: '20px',
                background: '#EAF8F1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '36px',
                marginBottom: '18px',
              }}
            >
              🧪
            </div>

            <h3
              style={{
                fontSize: '20px',
                fontWeight: 800,
                color: '#102A43',
                marginBottom: '8px',
              }}
            >
              {emptyMessage}
            </h3>

            <p
              style={{
                fontSize: '14px',
                color: '#64748b',
                marginBottom: '22px',
                maxWidth: '520px',
              }}
            >
              Record a biological sample when required
              during a field assessment.
            </p>

            <button
              type="button"
              className="btn-primary-green-auto"
              onClick={openModal}
            >
              + Collect Sample
            </button>
          </div>
        ) : (
          <div className="health-table-card-container">
            <div className="desktop-table-container">
              <table className="farmer-data-table">
                <thead>
                  <tr>
                    <th>SAMPLE ID</th>
                    <th>FARMER / VILLAGE</th>
                    <th>ANIMAL</th>
                    <th>SAMPLE</th>
                    <th>LABORATORY</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredSamples.map(
                    (item) => (
                      <tr
                        key={item.id}
                        className="table-data-row"
                      >
                        <td>
                          <strong
                            style={{
                              color:
                                '#102A43',
                            }}
                          >
                            {item.id}
                          </strong>
                        </td>

                        <td>
                          <strong
                            style={{
                              display:
                                'block',
                              color:
                                '#102A43',
                            }}
                          >
                            {item.farmerName}
                          </strong>

                          <span
                            style={{
                              fontSize:
                                '12px',
                              color:
                                '#64748b',
                            }}
                          >
                            {item.village}
                          </span>
                        </td>

                        <td>
                          <strong
                            style={{
                              color:
                                '#102A43',
                            }}
                          >
                            {item.animalId}
                          </strong>

                          <span
                            style={{
                              display:
                                'block',
                              fontSize:
                                '12px',
                              color:
                                '#64748b',
                            }}
                          >
                            {item.species}
                          </span>
                        </td>

                        <td>
                          <span className="hrec-by-pill">
                            {item.sampleType}
                          </span>
                        </td>

                        <td>
                          {item.destinationLab}
                        </td>

                        <td>
                          <span
                            className={`rtype-badge ${getStatusClass(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        </td>

                        <td
                          style={{
                            textAlign:
                              'right',
                          }}
                        >
                          <span style={{ fontSize: '12px', color: '#64748B' }}>Lab processing is performed by the Laboratory role.</span>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ======================================================
            COLLECT SAMPLE MODAL
        ====================================================== */}

        {isModalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background:
                'rgba(15,23,42,0.60)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
            }}
          >
            <div
              style={{
                background: '#fff',
                borderRadius: '18px',
                width: '100%',
                maxWidth: '600px',
                maxHeight: '92vh',
                overflowY: 'auto',
                padding: '28px',
                boxShadow:
                  '0 24px 70px rgba(15,23,42,0.20)',
              }}
            >
              <div
                className="flex-between"
                style={{
                  marginBottom: '22px',
                }}
              >
                <div>
                  <h3
                    style={{
                      margin: 0,
                      color: '#102A43',
                      fontSize: '21px',
                      fontWeight: 800,
                    }}
                  >
                    Collect Biological Sample
                  </h3>

                  <p
                    style={{
                      margin:
                        '5px 0 0',
                      color: '#64748b',
                      fontSize: '13px',
                    }}
                  >
                    Record the sample and laboratory requirement.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  style={{
                    border: 'none',
                    background:
                      '#f1f5f9',
                    borderRadius:
                      '50%',
                    width: '34px',
                    height: '34px',
                    cursor:
                      'pointer',
                    fontSize: '17px',
                  }}
                >
                  ✕
                </button>
              </div>

              <form
                onSubmit={
                  handleSaveSample
                }
              >
                <div style={{ marginBottom: '14px' }}>
                  <label className="form-label">Canonical Case ID *</label>
                  <select className="form-input" required value={form.caseId} onChange={(e) => applyCaseToForm(e.target.value)}>
                    <option value="">Select assigned JR case</option>
                    {cases.filter((item) => item.status !== 'CLOSED').map((item) => <option key={item.caseId} value={item.caseId}>{item.caseId} — {item.status} — {item.species || 'Livestock'}</option>)}
                  </select>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: '14px',
                    marginBottom:
                      '14px',
                  }}
                >
                  <div>
                    <label className="form-label">
                      Farmer Name *
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      required
                      value={
                        form.farmerName
                      }
                      readOnly
                      placeholder="Ramesh Patil"
                    />
                  </div>

                  <div>
                    <label className="form-label">
                      Village *
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      required
                      value={
                        form.village
                      }
                      readOnly
                      placeholder="Sinnar"
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: '14px',
                    marginBottom:
                      '14px',
                  }}
                >
                  <div>
                    <label className="form-label">
                      Animal ID *
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      required
                      value={
                        form.animalId
                      }
                      readOnly
                      placeholder="TAG-001"
                    />
                  </div>

                  <div>
                    <label className="form-label">
                      Species
                    </label>

                    <select
                      className="form-input"
                      value={
                        form.species
                      }
                      onChange={(e) =>
                        updateForm(
                          'species',
                          e.target.value
                        )
                      }
                    >
                      <option>Cattle</option>
                      <option>Buffalo</option>
                      <option>Goat</option>
                      <option>Sheep</option>
                      <option>Poultry</option>
                      <option>Pig</option>
                      <option>Fish</option>
                      <option>Other</option>
                    </select>
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: '14px',
                    marginBottom:
                      '14px',
                  }}
                >
                  <div>
                    <label className="form-label">
                      Sample Type *
                    </label>

                    <select
                      className="form-input"
                      value={
                        form.sampleType
                      }
                      onChange={(e) =>
                        updateForm(
                          'sampleType',
                          e.target.value
                        )
                      }
                    >
                      {SAMPLE_TYPES.map(
                        (type) => (
                          <option
                            key={type}
                            value={type}
                          >
                            {type}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="form-label">
                      Destination Laboratory
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      value={
                        form.destinationLab
                      }
                      onChange={(e) =>
                        updateForm(
                          'destinationLab',
                          e.target.value
                        )
                      }
                    />
                  </div>
                </div>

                <div
                  style={{
                    marginBottom:
                      '14px',
                  }}
                >
                  <label className="form-label">
                    Suspected Condition
                  </label>

                  <input
                    type="text"
                    className="form-input"
                    value={
                      form.suspectedCondition
                    }
                    onChange={(e) =>
                      updateForm(
                        'suspectedCondition',
                        e.target.value
                      )
                    }
                    placeholder="e.g. FMD, mastitis, respiratory infection"
                  />
                </div>

                <div
                  style={{
                    marginBottom:
                      '14px',
                  }}
                >
                  <label className="form-label">
                    Test Requested
                  </label>

                  <input
                    type="text"
                    className="form-input"
                    value={
                      form.testRequested
                    }
                    onChange={(e) =>
                      updateForm(
                        'testRequested',
                        e.target.value
                      )
                    }
                    placeholder="e.g. PCR / Serology"
                  />
                </div>

                <div
                  style={{
                    marginBottom:
                      '22px',
                  }}
                >
                  <label className="form-label">
                    Notes
                  </label>

                  <textarea
                    className="form-input"
                    value={form.notes}
                    onChange={(e) =>
                      updateForm(
                        'notes',
                        e.target.value
                      )
                    }
                    placeholder="Sample condition or collection notes..."
                    style={{
                      minHeight:
                        '65px',
                      resize:
                        'vertical',
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent:
                      'flex-end',
                    gap: '10px',
                  }}
                >
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    onClick={
                      closeModal
                    }
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn-primary-green-auto"
                    disabled={saving}
                  >
                    Save Sample
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default SampleCollection;