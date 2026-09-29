import React, { useEffect, useMemo, useState } from 'react';
import ParaveterinarySidebar from '../../components/paraveterinary/ParaveterinarySidebar';
import { useAuth } from '../../context/AuthContext';
import { paravetDataService } from '../../services/paravetDataService';

/* ============================================================
   VACCINATION METRIC ICONS
============================================================ */

const MetricIcon = ({ type }) => {
  const common = {
    width: 28,
    height: 28,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  if (type === 'vaccine') {
    return (
      <svg {...common}>
        <path d="M14 4l6 6" />
        <path d="M12.5 5.5l6 6" />
        <path d="M16 2l6 6" />
        <path d="M13 7L4.5 15.5a2.1 2.1 0 000 3l1 1a2.1 2.1 0 003 0L17 11" />
        <path d="M5 16l3 3" />
        <path d="M3 21l3-3" />
      </svg>
    );
  }

  if (type === 'pending') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7v5l3 2" />
      </svg>
    );
  }

  if (type === 'completed') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M8.5 12l2.3 2.3 4.8-5" />
      </svg>
    );
  }

  if (type === 'coverage') {
    return (
      <svg {...common}>
        <path d="M4 19V5" />
        <path d="M4 19h16" />
        <path d="M7 15l3-4 3 2 5-7" />
        <path d="M15 6h3v3" />
      </svg>
    );
  }

  return null;
};

/* ============================================================
   METRIC CARD
   Same JeevRaksha pattern:
   Icon left | Number + Label | Arrow top-right
============================================================ */

const MetricCard = ({
  metricKey,
  value,
  label,
  iconType,
  iconBackground,
  iconColor,
  selectedMetric,
  onSelect,
}) => {
  const isSelected = selectedMetric === metricKey;

  return (
    <button
      type="button"
      aria-label={`Select ${label}`}
      aria-pressed={isSelected}
      onClick={() => onSelect(metricKey)}
      style={{
        position: 'relative',
        width: '100%',
        height: '140px',
        minWidth: 0,
        padding: '24px 22px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: '18px',
        background: '#FFFFFF',
        border: isSelected
          ? '1.5px solid #00A651'
          : '1px solid #DBE7E1',
        borderRadius: '20px',
        boxSizing: 'border-box',
        cursor: 'pointer',
        appearance: 'none',
        WebkitAppearance: 'none',
        outline: 'none',
        textAlign: 'left',
        fontFamily: 'inherit',
        boxShadow: isSelected
          ? '0 10px 25px rgba(0, 166, 81, 0.08)'
          : '0 8px 22px rgba(20, 70, 50, 0.06)',
        transition:
          'transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow =
          '0 10px 25px rgba(16, 42, 67, 0.08)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = isSelected
          ? '0 10px 25px rgba(0, 166, 81, 0.08)'
          : '0 8px 22px rgba(20, 70, 50, 0.06)';
      }}
    >
      {/* LEFT ICON */}
      <span
        aria-hidden="true"
        style={{
          width: '58px',
          height: '58px',
          minWidth: '58px',
          minHeight: '58px',
          borderRadius: '16px',
          background: iconBackground,
          color: iconColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <MetricIcon type={iconType} />
      </span>

      {/* NUMBER + LABEL */}
      <span
        style={{
          minWidth: 0,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingTop: '2px',
        }}
      >
        <span
          style={{
            display: 'block',
            fontSize: '42px',
            lineHeight: '0.95',
            fontWeight: 800,
            color: '#082B49',
            marginBottom: '9px',
            whiteSpace: 'nowrap',
          }}
        >
          {value}
        </span>

        <span
          style={{
            display: 'block',
            fontSize: '16px',
            lineHeight: '1.2',
            fontWeight: 500,
            color: '#536B86',
            whiteSpace: 'normal',
          }}
        >
          {label}
        </span>
      </span>

      {/* TOP-RIGHT ARROW */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          width: '24px',
          height: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '24px',
          lineHeight: 1,
          color: isSelected ? '#00A651' : '#8DA5BC',
          fontWeight: 500,
          pointerEvents: 'none',
        }}
      >
        →
      </span>
    </button>
  );
};

/* ============================================================
   MAIN PAGE
============================================================ */

const VaccinationActivities = () => {
  const { user } = useAuth();

  const [vaccinations, setVaccinations] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [completionModal, setCompletionModal] = useState(null);
  const [selectedMetric, setSelectedMetric] = useState('total');
  const [vaccinatedCount, setVaccinatedCount] = useState('');

  const today = new Date().toISOString().split('T')[0];

  const initialForm = {
    driveName: '',
    village: '',
    species: 'Cattle',
    vaccineName: 'FMD Vaccine',
    targetAnimals: 50,
    scheduledDate: today,
    batchNumber: '',
  };

  const [form, setForm] = useState(initialForm);

  /* ============================================================
     LOAD DATA
  ============================================================ */

  useEffect(() => {
    if (user?.id) {
      setVaccinations(
        paravetDataService.getVaccinations(user.id) || []
      );
    }
  }, [user]);

  /* ============================================================
     FORM
  ============================================================ */

  const updateForm = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const openModal = () => {
    setForm({
      ...initialForm,
      scheduledDate: new Date().toISOString().split('T')[0],
    });

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setForm(initialForm);
  };

  /* ============================================================
     SAVE
  ============================================================ */

  const saveVaccinations = (updated) => {
    setVaccinations(updated);

    if (user?.id) {
      paravetDataService.saveVaccinations(user.id, updated);
    }
  };

  const handleSaveVaccination = (e) => {
    e.preventDefault();

    if (
      !form.driveName.trim() ||
      !form.village.trim() ||
      !form.vaccineName.trim()
    ) {
      return;
    }

    const target = Number(form.targetAnimals) || 0;

    const newRecord = {
      id: `VAC-${Math.floor(1000 + Math.random() * 9000)}`,
      ...form,
      targetAnimals: target,
      vaccinatedCount: 0,
      status:
        form.scheduledDate > today ? 'Scheduled' : 'In Progress',
      createdDate: today,
    };

    saveVaccinations([newRecord, ...vaccinations]);
    closeModal();
  };

  /* ============================================================
     COMPLETION
  ============================================================ */

  const openCompletionModal = (item) => {
    setVaccinatedCount(item.vaccinatedCount || '');
    setCompletionModal(item);
  };

  const closeCompletionModal = () => {
    setCompletionModal(null);
    setVaccinatedCount('');
  };

  const handleCompleteDrive = (e) => {
    e.preventDefault();

    if (!completionModal) {
      return;
    }

    const count = Number(vaccinatedCount);

    if (
      Number.isNaN(count) ||
      count < 0 ||
      count > Number(completionModal.targetAnimals)
    ) {
      return;
    }

    const updated = vaccinations.map((item) =>
      item.id === completionModal.id
        ? {
            ...item,
            vaccinatedCount: count,
            status: 'Completed',
            completedDate: today,
          }
        : item
    );

    saveVaccinations(updated);
    closeCompletionModal();
  };

  const markInProgress = (id) => {
    const updated = vaccinations.map((item) =>
      item.id === id
        ? {
            ...item,
            status: 'In Progress',
          }
        : item
    );

    saveVaccinations(updated);
  };

  /* ============================================================
     FILTER
  ============================================================ */

  const filteredVaccinations = useMemo(() => {
    return vaccinations.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false;
      }

      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();

        const matchesName = item.driveName
          ?.toLowerCase()
          .includes(query);

        const matchesVillage = item.village
          ?.toLowerCase()
          .includes(query);

        if (!matchesName && !matchesVillage) {
          return false;
        }
      }

      return true;
    });
  }, [vaccinations, searchTerm, statusFilter]);

  /* ============================================================
     METRICS
  ============================================================ */

  const total = vaccinations.length;

  const pendingCount = vaccinations.filter(
    (item) =>
      item.status === 'Scheduled' ||
      item.status === 'In Progress'
  ).length;

  const completedCount = vaccinations.filter(
    (item) => item.status === 'Completed'
  ).length;

  const totalTarget = vaccinations.reduce(
    (sum, item) => sum + Number(item.targetAnimals || 0),
    0
  );

  const totalVaccinated = vaccinations.reduce(
    (sum, item) => sum + Number(item.vaccinatedCount || 0),
    0
  );

  const coverage =
    totalTarget > 0
      ? Math.round((totalVaccinated / totalTarget) * 100)
      : 0;

  const getStatusClass = (status) => {
    if (status === 'Completed') {
      return 'status-green';
    }

    if (status === 'In Progress') {
      return 'status-blue';
    }

    return 'status-orange';
  };

  /* ============================================================
     PAGE
  ============================================================ */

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
              💉 Vaccination Activities
            </h1>

            <p className="farmer-header-sub">
              Schedule vaccination drives and record herd immunization coverage.
            </p>
          </div>

          <button
            type="button"
            className="btn-primary-green-auto"
            onClick={openModal}
          >
            + New Vaccination Drive
          </button>
        </header>

        {/* ======================================================
            FOUR SUMMARY CARDS
        ====================================================== */}

        <div
          className="vaccination-summary-cards"
          style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(4, minmax(0, 1fr))',
            gap: '22px',
            marginBottom: '24px',
            width: '100%',
          }}
        >
          {/* CARD 1 */}
          <MetricCard
            metricKey="total"
            value={total}
            label="Total Drives"
            iconType="vaccine"
            iconBackground="#E8F7F0"
            iconColor="#00A651"
            selectedMetric={selectedMetric}
            onSelect={setSelectedMetric}
          />

          {/* CARD 2 */}
          <MetricCard
            metricKey="pending"
            value={pendingCount}
            label="Pending / Active"
            iconType="pending"
            iconBackground="#E8F7F0"
            iconColor="#00A651"
            selectedMetric={selectedMetric}
            onSelect={setSelectedMetric}
          />

          {/* CARD 3 */}
          <MetricCard
            metricKey="completed"
            value={completedCount}
            label="Completed"
            iconType="completed"
            iconBackground="#FFF5DF"
            iconColor="#F59E0B"
            selectedMetric={selectedMetric}
            onSelect={setSelectedMetric}
          />

          {/* CARD 4 */}
          <MetricCard
            metricKey="coverage"
            value={`${coverage}%`}
            label="Animal Coverage"
            iconType="coverage"
            iconBackground="#EEF5FF"
            iconColor="#2563EB"
            selectedMetric={selectedMetric}
            onSelect={setSelectedMetric}
          />
        </div>

        {/* ======================================================
            COVERAGE INFORMATION
        ====================================================== */}

        {total > 0 && (
          <div
            className="health-card-container"
            style={{
              marginBottom: '24px',
              padding: '18px 22px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '10px',
              }}
            >
              <div>
                <strong
                  style={{
                    color: '#102A43',
                    fontSize: '14px',
                  }}
                >
                  Overall Vaccination Coverage
                </strong>

                <span
                  style={{
                    display: 'block',
                    color: '#64748b',
                    fontSize: '12px',
                    marginTop: '3px',
                  }}
                >
                  {totalVaccinated} of {totalTarget} target animals vaccinated
                </span>
              </div>

              <strong
                style={{
                  color: '#059669',
                  fontSize: '18px',
                }}
              >
                {coverage}%
              </strong>
            </div>

            <div
              style={{
                width: '100%',
                height: '8px',
                background: '#e2e8f0',
                borderRadius: '20px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.min(coverage, 100)}%`,
                  height: '100%',
                  background: '#00A651',
                  borderRadius: '20px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        )}

        {/* ======================================================
            FILTERS
        ====================================================== */}

        <div
          className="health-card-container"
          style={{
            marginBottom: '24px',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '2fr 1fr auto',
              gap: '14px',
            }}
          >
            <input
              type="text"
              className="form-input"
              placeholder="Search by drive name or village..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <select
              className="form-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Scheduled">Scheduled</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>

            <button
              type="button"
              className="btn-secondary-white-auto"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('All');
              }}
            >
              Reset
            </button>
          </div>
        </div>

        {/* ======================================================
            EMPTY STATE / TABLE
        ====================================================== */}

        {filteredVaccinations.length === 0 ? (
          <div
            className="health-card-container"
            style={{
              textAlign: 'center',
              padding: '64px 24px',
            }}
          >
            <div
              style={{
                fontSize: '46px',
                marginBottom: '14px',
              }}
            >
              💉
            </div>

            <h3
              style={{
                fontSize: '20px',
                fontWeight: 800,
                color: '#102A43',
                marginBottom: '8px',
              }}
            >
              No vaccination drives
            </h3>

            <p
              style={{
                fontSize: '14px',
                color: '#64748b',
                marginBottom: '22px',
              }}
            >
              Create a vaccination drive to begin recording herd coverage.
            </p>

            <button
              type="button"
              className="btn-primary-green-auto"
              onClick={openModal}
            >
              + Create Vaccination Drive
            </button>
          </div>
        ) : (
          <div className="health-table-card-container">
            <div className="desktop-table-container">
              <table className="farmer-data-table">
                <thead>
                  <tr>
                    <th>DRIVE ID</th>
                    <th>DRIVE / VILLAGE</th>
                    <th>VACCINE</th>
                    <th>TARGET</th>
                    <th>VACCINATED</th>
                    <th>DATE</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredVaccinations.map((item) => {
                    const target = Number(
                      item.targetAnimals || 0
                    );

                    const vaccinated = Number(
                      item.vaccinatedCount || 0
                    );

                    const itemCoverage =
                      target > 0
                        ? Math.round(
                            (vaccinated / target) * 100
                          )
                        : 0;

                    return (
                      <tr
                        key={item.id}
                        className="table-data-row"
                      >
                        <td>
                          <strong
                            style={{
                              color: '#102A43',
                            }}
                          >
                            {item.id}
                          </strong>
                        </td>

                        <td>
                          <strong
                            style={{
                              display: 'block',
                              color: '#102A43',
                            }}
                          >
                            {item.driveName}
                          </strong>

                          <span
                            style={{
                              fontSize: '12px',
                              color: '#64748b',
                            }}
                          >
                            {item.village} • {item.species}
                          </span>
                        </td>

                        <td>
                          <span className="hrec-by-pill">
                            {item.vaccineName}
                          </span>
                        </td>

                        <td>{target}</td>

                        <td>
                          <strong>
                            {vaccinated}
                          </strong>

                          <span
                            style={{
                              display: 'block',
                              fontSize: '11px',
                              color: '#64748b',
                            }}
                          >
                            {itemCoverage}%
                          </span>
                        </td>

                        <td>
                          {item.scheduledDate}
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
                            textAlign: 'right',
                          }}
                        >
                          {item.status === 'Scheduled' && (
                            <button
                              type="button"
                              className="btn-secondary-white-auto"
                              style={{
                                height: '34px',
                                fontSize: '12px',
                                marginRight: '6px',
                              }}
                              onClick={() =>
                                markInProgress(item.id)
                              }
                            >
                              Start
                            </button>
                          )}

                          {item.status !== 'Completed' && (
                            <button
                              type="button"
                              className="btn-primary-green-auto"
                              style={{
                                height: '34px',
                                fontSize: '12px',
                              }}
                              onClick={() =>
                                openCompletionModal(item)
                              }
                            >
                              Record Vaccination
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ======================================================
            NEW VACCINATION DRIVE MODAL
        ====================================================== */}

        {isModalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15,23,42,0.60)',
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
                maxWidth: '570px',
                padding: '28px',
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
                    New Vaccination Drive
                  </h3>

                  <p
                    style={{
                      margin: '5px 0 0',
                      color: '#64748b',
                      fontSize: '13px',
                    }}
                  >
                    Schedule an immunization activity.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  style={{
                    border: 'none',
                    background: '#f1f5f9',
                    borderRadius: '50%',
                    width: '34px',
                    height: '34px',
                    cursor: 'pointer',
                    fontSize: '17px',
                  }}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveVaccination}>
                <div
                  style={{
                    marginBottom: '14px',
                  }}
                >
                  <label className="form-label">
                    Drive Name *
                  </label>

                  <input
                    type="text"
                    className="form-input"
                    required
                    value={form.driveName}
                    onChange={(e) =>
                      updateForm(
                        'driveName',
                        e.target.value
                      )
                    }
                    placeholder="FMD Vaccination Drive"
                  />
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '14px',
                    marginBottom: '14px',
                  }}
                >
                  <div>
                    <label className="form-label">
                      Village *
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.village}
                      onChange={(e) =>
                        updateForm(
                          'village',
                          e.target.value
                        )
                      }
                      placeholder="Sinnar"
                    />
                  </div>

                  <div>
                    <label className="form-label">
                      Species
                    </label>

                    <select
                      className="form-input"
                      value={form.species}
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
                    gridTemplateColumns: '1fr 1fr',
                    gap: '14px',
                    marginBottom: '14px',
                  }}
                >
                  <div>
                    <label className="form-label">
                      Vaccine *
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.vaccineName}
                      onChange={(e) =>
                        updateForm(
                          'vaccineName',
                          e.target.value
                        )
                      }
                      placeholder="FMD Vaccine"
                    />
                  </div>

                  <div>
                    <label className="form-label">
                      Target Animals *
                    </label>

                    <input
                      type="number"
                      min="1"
                      className="form-input"
                      required
                      value={form.targetAnimals}
                      onChange={(e) =>
                        updateForm(
                          'targetAnimals',
                          e.target.value
                        )
                      }
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '14px',
                    marginBottom: '22px',
                  }}
                >
                  <div>
                    <label className="form-label">
                      Batch Number
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      value={form.batchNumber}
                      onChange={(e) =>
                        updateForm(
                          'batchNumber',
                          e.target.value
                        )
                      }
                      placeholder="VAC-2026-001"
                    />
                  </div>

                  <div>
                    <label className="form-label">
                      Scheduled Date
                    </label>

                    <input
                      type="date"
                      className="form-input"
                      value={form.scheduledDate}
                      onChange={(e) =>
                        updateForm(
                          'scheduledDate',
                          e.target.value
                        )
                      }
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '10px',
                  }}
                >
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn-primary-green-auto"
                  >
                    Save Drive
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ======================================================
            COMPLETION MODAL
        ====================================================== */}

        {completionModal && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15,23,42,0.60)',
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
                maxWidth: '470px',
                padding: '28px',
              }}
            >
              <div
                className="flex-between"
                style={{
                  marginBottom: '20px',
                }}
              >
                <div>
                  <h3
                    style={{
                      margin: 0,
                      color: '#102A43',
                      fontSize: '20px',
                      fontWeight: 800,
                    }}
                  >
                    Complete Vaccination
                  </h3>

                  <p
                    style={{
                      margin: '5px 0 0',
                      color: '#64748b',
                      fontSize: '13px',
                    }}
                  >
                    Record how many animals were vaccinated.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeCompletionModal}
                  style={{
                    border: 'none',
                    background: '#f1f5f9',
                    borderRadius: '50%',
                    width: '34px',
                    height: '34px',
                    cursor: 'pointer',
                  }}
                >
                  ✕
                </button>
              </div>

              <div
                style={{
                  background: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  borderRadius: '12px',
                  padding: '14px',
                  marginBottom: '18px',
                }}
              >
                <strong
                  style={{
                    display: 'block',
                    color: '#166534',
                  }}
                >
                  {completionModal.driveName}
                </strong>

                <span
                  style={{
                    fontSize: '12px',
                    color: '#64748b',
                  }}
                >
                  Target: {completionModal.targetAnimals} animals
                </span>
              </div>

              <form onSubmit={handleCompleteDrive}>
                <label className="form-label">
                  Animals Vaccinated *
                </label>

                <input
                  type="number"
                  min="0"
                  max={completionModal.targetAnimals}
                  required
                  className="form-input"
                  value={vaccinatedCount}
                  onChange={(e) =>
                    setVaccinatedCount(e.target.value)
                  }
                  placeholder={`Maximum ${completionModal.targetAnimals}`}
                />

                <p
                  style={{
                    fontSize: '12px',
                    color: '#64748b',
                    marginTop: '7px',
                  }}
                >
                  Enter the actual number of animals vaccinated during this drive.
                </p>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '10px',
                    marginTop: '22px',
                  }}
                >
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    onClick={closeCompletionModal}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn-primary-green-auto"
                  >
                    Complete Drive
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

export default VaccinationActivities;