import React, { useState, useEffect } from 'react';
import ParaveterinarySidebar from '../../components/paraveterinary/ParaveterinarySidebar';
import { useAuth } from '../../context/AuthContext';
import { paravetDataService } from '../../services/paravetDataService';

const MortalityReports = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isNewReportOpen, setIsNewReportOpen] = useState(false);

  // Selected metric card
  const [selectedMetric, setSelectedMetric] = useState('total');

  const [form, setForm] = useState({
    farmerName: '',
    village: '',
    animalId: '',
    species: 'Cattle',
    deathCount: 1,
    dateOfDeath: new Date().toISOString().split('T')[0],
    suspectedCause: '',
    observedSymptoms: '',
    isMultipleDeath: false,
  });

  useEffect(() => {
    if (user?.id) {
      setReports(paravetDataService.getMortalityReports(user.id));
    }
  }, [user]);

  const handleSaveReport = (e) => {
    e.preventDefault();
    if (!form.farmerName || !form.suspectedCause) return;

    const newRecord = {
      id: `MOR-${Math.floor(1000 + Math.random() * 9000)}`,
      ...form,
      reportedDate: new Date().toISOString().split('T')[0],
      status: 'Pending verification',
      priority: form.deathCount > 1 || form.isMultipleDeath ? 'High' : 'Medium',
    };

    const updated = [newRecord, ...reports];
    setReports(updated);

    if (user?.id) {
      paravetDataService.saveMortalityReports(user.id, updated);
    }

    setIsNewReportOpen(false);
  };

  const handleVerify = (id, newStatus) => {
    const updated = reports.map(r =>
      r.id === id ? { ...r, status: newStatus } : r
    );

    setReports(updated);

    if (user?.id) {
      paravetDataService.saveMortalityReports(user.id, updated);
    }
  };

  const total = reports.length;

  const multipleCount = reports.filter(
    r => r.isMultipleDeath || r.deathCount > 1
  ).length;

  const pendingCount = reports.filter(
    r => r.status === 'Pending verification'
  ).length;

  const verifiedCount = reports.filter(
    r => r.status === 'Verified'
  ).length;

  /*
   * Metric card click handling.
   * The selected card gets a green border and the related
   * records are shown in the table.
   */
  const handleMetricClick = (metric) => {
    setSelectedMetric(metric);

    if (metric === 'total') {
      setStatusFilter('All');
    }

    if (metric === 'pending') {
      setStatusFilter('Pending verification');
    }

    if (metric === 'verified') {
      setStatusFilter('Verified');
    }

    if (metric === 'multiple') {
      setStatusFilter('All');
    }
  };

  const filteredReports = reports.filter(item => {
    /*
     * Multiple deaths metric filter
     */
    if (
      selectedMetric === 'multiple' &&
      !(item.isMultipleDeath || item.deathCount > 1)
    ) {
      return false;
    }

    /*
     * Status filter
     */
    if (statusFilter !== 'All' && item.status !== statusFilter) {
      return false;
    }

    /*
     * Search filter
     */
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase();

      const mId = item.id.toLowerCase().includes(q);

      const mFarmer = item.farmerName
        ? item.farmerName.toLowerCase().includes(q)
        : false;

      const mVillage = item.village
        ? item.village.toLowerCase().includes(q)
        : false;

      if (!mId && !mFarmer && !mVillage) {
        return false;
      }
    }

    return true;
  });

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

        {/* HEADER */}
        <header
          className="farmer-top-header flex-between"
          style={{ marginBottom: '24px' }}
        >
          <div>
            <h1 className="farmer-header-title">
              🕊️ Mortality Reports & Verification
            </h1>

            <p className="farmer-header-sub">
              Verify livestock deaths, identify multiple-death clusters and
              escalate suspected disease outbreaks.
            </p>
          </div>

          <button
            type="button"
            className="btn-primary-green-auto"
            onClick={() => setIsNewReportOpen(true)}
          >
            + Log Mortality Verification
          </button>
        </header>

        {/* ============================================================
            METRIC CARDS
            Same JeevRaksha card pattern:
            Icon → Number/Title → Top-right arrow → Green selected border
        ============================================================ */}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: '24px',
            marginBottom: '24px',
          }}
        >

          {/* TOTAL REPORTS */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleMetricClick('total')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                handleMetricClick('total');
              }
            }}
            style={{
              position: 'relative',
              minHeight: '140px',
              background: '#FFFFFF',
              borderRadius: '18px',
              border:
                selectedMetric === 'total'
                  ? '1.5px solid #00A651'
                  : '1px solid #D9E5E0',
              boxShadow:
                selectedMetric === 'total'
                  ? '0 12px 28px rgba(0, 166, 81, 0.10)'
                  : '0 4px 14px rgba(15, 23, 42, 0.04)',
              padding: '24px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              outline: 'none',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {/* ICON */}
            <div
              style={{
                width: '58px',
                height: '58px',
                minWidth: '58px',
                borderRadius: '18px',
                background: '#E8F7F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '27px',
                marginRight: '18px',
              }}
            >
              📋
            </div>

            {/* CONTENT */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <span
                style={{
                  fontSize: '32px',
                  lineHeight: '1',
                  fontWeight: 800,
                  color: '#102A43',
                }}
              >
                {total}
              </span>

              <span
                style={{
                  fontSize: '15px',
                  lineHeight: '1.25',
                  fontWeight: 500,
                  color: '#49657F',
                }}
              >
                Total Reports
              </span>
            </div>

            {/* ARROW */}
            <span
              style={{
                position: 'absolute',
                top: '22px',
                right: '22px',
                color:
                  selectedMetric === 'total'
                    ? '#00A651'
                    : '#8AA0B5',
                fontSize: '22px',
                fontWeight: 600,
              }}
            >
              →
            </span>
          </div>

          {/* MULTIPLE DEATHS */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleMetricClick('multiple')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                handleMetricClick('multiple');
              }
            }}
            style={{
              position: 'relative',
              minHeight: '146px',
              background: '#FFFFFF',
              borderRadius: '18px',
              border:
                selectedMetric === 'multiple'
                  ? '1.5px solid #00A651'
                  : '1px solid #D9E5E0',
              boxShadow:
                selectedMetric === 'multiple'
                  ? '0 12px 28px rgba(0, 166, 81, 0.10)'
                  : '0 4px 14px rgba(15, 23, 42, 0.04)',
              padding: '24px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              outline: 'none',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {/* ICON */}
            <div
              style={{
                width: '58px',
                height: '58px',
                minWidth: '58px',
                borderRadius: '18px',
                background: '#FFF0F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '27px',
                marginRight: '18px',
              }}
            >
              ⚠️
            </div>

            {/* CONTENT */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <span
                style={{
                  fontSize: '32px',
                  lineHeight: '1',
                  fontWeight: 800,
                  color: '#102A43',
                }}
              >
                {multipleCount}
              </span>

              <span
                style={{
                  fontSize: '15px',
                  lineHeight: '1.25',
                  fontWeight: 500,
                  color: '#49657F',
                }}
              >
                Multiple Deaths
              </span>
            </div>

            {/* ARROW */}
            <span
              style={{
                position: 'absolute',
                top: '22px',
                right: '22px',
                color:
                  selectedMetric === 'multiple'
                    ? '#00A651'
                    : '#8AA0B5',
                fontSize: '22px',
                fontWeight: 600,
              }}
            >
              →
            </span>
          </div>

          {/* PENDING VERIFICATION */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleMetricClick('pending')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                handleMetricClick('pending');
              }
            }}
            style={{
              position: 'relative',
              minHeight: '146px',
              background: '#FFFFFF',
              borderRadius: '18px',
              border:
                selectedMetric === 'pending'
                  ? '1.5px solid #00A651'
                  : '1px solid #D9E5E0',
              boxShadow:
                selectedMetric === 'pending'
                  ? '0 12px 28px rgba(0, 166, 81, 0.10)'
                  : '0 4px 14px rgba(15, 23, 42, 0.04)',
              padding: '24px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              outline: 'none',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {/* ICON */}
            <div
              style={{
                width: '58px',
                height: '58px',
                minWidth: '58px',
                borderRadius: '18px',
                background: '#FFF6E5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '27px',
                marginRight: '18px',
              }}
            >
              ⏳
            </div>

            {/* CONTENT */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <span
                style={{
                  fontSize: '32px',
                  lineHeight: '1',
                  fontWeight: 800,
                  color: '#102A43',
                }}
              >
                {pendingCount}
              </span>

              <span
                style={{
                  fontSize: '15px',
                  lineHeight: '1.25',
                  fontWeight: 500,
                  color: '#49657F',
                }}
              >
                Pending Verification
              </span>
            </div>

            {/* ARROW */}
            <span
              style={{
                position: 'absolute',
                top: '22px',
                right: '22px',
                color:
                  selectedMetric === 'pending'
                    ? '#00A651'
                    : '#8AA0B5',
                fontSize: '22px',
                fontWeight: 600,
              }}
            >
              →
            </span>
          </div>

          {/* VERIFIED DEATHS */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleMetricClick('verified')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                handleMetricClick('verified');
              }
            }}
            style={{
              position: 'relative',
              minHeight: '146px',
              background: '#FFFFFF',
              borderRadius: '18px',
              border:
                selectedMetric === 'verified'
                  ? '1.5px solid #00A651'
                  : '1px solid #D9E5E0',
              boxShadow:
                selectedMetric === 'verified'
                  ? '0 12px 28px rgba(0, 166, 81, 0.10)'
                  : '0 4px 14px rgba(15, 23, 42, 0.04)',
              padding: '24px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              outline: 'none',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {/* ICON */}
            <div
              style={{
                width: '58px',
                height: '58px',
                minWidth: '58px',
                borderRadius: '18px',
                background: '#EAF2FF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '27px',
                marginRight: '18px',
              }}
            >
              ✓
            </div>

            {/* CONTENT */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <span
                style={{
                  fontSize: '32px',
                  lineHeight: '1',
                  fontWeight: 800,
                  color: '#102A43',
                }}
              >
                {verifiedCount}
              </span>

              <span
                style={{
                  fontSize: '15px',
                  lineHeight: '1.25',
                  fontWeight: 500,
                  color: '#49657F',
                }}
              >
                Verified Deaths
              </span>
            </div>

            {/* ARROW */}
            <span
              style={{
                position: 'absolute',
                top: '22px',
                right: '22px',
                color:
                  selectedMetric === 'verified'
                    ? '#00A651'
                    : '#8AA0B5',
                fontSize: '22px',
                fontWeight: 600,
              }}
            >
              →
            </span>
          </div>
        </div>

        {/* FILTERS */}
        <div
          className="health-card-container"
          style={{ marginBottom: '24px' }}
        >
          <div
            className="search-filters-combined-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: '2fr 1fr 1fr',
              gap: '16px',
            }}
          >
            <input
              type="text"
              className="form-input"
              placeholder="Search by Report ID, Farmer, or Village..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <select
              className="form-input"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);

                if (e.target.value === 'Pending verification') {
                  setSelectedMetric('pending');
                } else if (e.target.value === 'Verified') {
                  setSelectedMetric('verified');
                } else {
                  setSelectedMetric('total');
                }
              }}
            >
              <option value="All">All Statuses</option>
              <option value="Pending verification">
                Pending verification
              </option>
              <option value="Verified">Verified</option>
              <option value="Under investigation">
                Under investigation
              </option>
            </select>

            <button
              type="button"
              className="btn-secondary-white-auto"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('All');
                setSelectedMetric('total');
              }}
            >
              Reset Filters
            </button>
          </div>
        </div>

        {/* TABLE OR EMPTY STATE */}
        {filteredReports.length === 0 ? (
          <div
            className="health-card-container"
            style={{
              textAlign: 'center',
              padding: '48px 24px',
            }}
          >
            <span
              style={{
                fontSize: '48px',
                display: 'block',
                marginBottom: '12px',
              }}
            >
              🕊️
            </span>

            <h3
              style={{
                fontSize: '20px',
                fontWeight: 800,
                color: '#102A43',
                marginBottom: '6px',
              }}
            >
              No mortality reports available
            </h3>

            <p
              style={{
                fontSize: '14px',
                color: '#64748b',
                marginBottom: '20px',
              }}
            >
              No livestock mortality verification reports logged for your
              field sector.
            </p>

            <button
              type="button"
              className="btn-primary-green-auto"
              onClick={() => setIsNewReportOpen(true)}
            >
              + Log Mortality Verification
            </button>
          </div>
        ) : (
          <div className="health-table-card-container">
            <div className="desktop-table-container">
              <table className="farmer-data-table">
                <thead>
                  <tr>
                    <th>REPORT ID</th>
                    <th>FARMER & VILLAGE</th>
                    <th>SPECIES / ANIMAL</th>
                    <th>DEATH COUNT</th>
                    <th>SUSPECTED CAUSE</th>
                    <th>STATUS</th>
                    <th style={{ textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredReports.map((item) => (
                    <tr
                      key={item.id}
                      className="table-data-row"
                    >
                      <td>
                        <strong style={{ color: '#102A43' }}>
                          {item.id}
                        </strong>
                      </td>

                      <td>
                        <strong
                          style={{
                            color: '#102A43',
                            display: 'block',
                          }}
                        >
                          {item.farmerName}
                        </strong>

                        <span
                          style={{
                            fontSize: '12px',
                            color: '#64748b',
                          }}
                        >
                          {item.village}
                        </span>
                      </td>

                      <td>
                        {item.species} ({item.animalId || 'Herd'})
                      </td>

                      <td>
                        <span
                          className={`rtype-badge ${
                            item.deathCount > 1
                              ? 'rtype-red'
                              : 'rtype-orange'
                          }`}
                        >
                          {item.deathCount} Animal
                          {item.deathCount > 1 ? 's' : ''}
                        </span>
                      </td>

                      <td>{item.suspectedCause}</td>

                      <td>
                        <span
                          className={`rtype-badge ${
                            item.status === 'Verified'
                              ? 'rtype-green'
                              : 'rtype-orange'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td style={{ textAlign: 'right' }}>
                        {item.status !== 'Verified' && (
                          <button
                            type="button"
                            className="btn-primary-green-auto"
                            style={{
                              height: '32px',
                              fontSize: '12px',
                            }}
                            onClick={() =>
                              handleVerify(item.id, 'Verified')
                            }
                          >
                            Verify Report
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODAL */}
        {isNewReportOpen && (
          <div
            className="modal-backdrop-overlay flex-align"
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15,23,42,0.6)',
              zIndex: 9999,
              justifyContent: 'center',
            }}
          >
            <div
              className="modal-content-card"
              style={{
                background: '#ffffff',
                borderRadius: '18px',
                width: '90%',
                maxWidth: '520px',
                padding: '28px',
              }}
            >
              <div
                className="flex-between"
                style={{ marginBottom: '18px' }}
              >
                <h3
                  style={{
                    fontSize: '20px',
                    fontWeight: 800,
                    color: '#102A43',
                  }}
                >
                  Log Mortality Verification
                </h3>

                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '20px',
                    cursor: 'pointer',
                  }}
                  onClick={() => setIsNewReportOpen(false)}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveReport}>
                <div
                  className="form-grid-2"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '12px',
                    marginBottom: '12px',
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
                      value={form.farmerName}
                      onChange={e =>
                        setForm({
                          ...form,
                          farmerName: e.target.value,
                        })
                      }
                      placeholder="e.g. Ramesh Patil"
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
                      value={form.village}
                      onChange={e =>
                        setForm({
                          ...form,
                          village: e.target.value,
                        })
                      }
                      placeholder="e.g. Sinnar"
                    />
                  </div>
                </div>

                <div
                  className="form-grid-3"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    gap: '12px',
                    marginBottom: '12px',
                  }}
                >
                  <div>
                    <label className="form-label">
                      Species *
                    </label>

                    <select
                      className="form-input"
                      value={form.species}
                      onChange={e =>
                        setForm({
                          ...form,
                          species: e.target.value,
                        })
                      }
                    >
                      <option value="Cattle">Cattle</option>
                      <option value="Buffalo">Buffalo</option>
                      <option value="Goat">Goat</option>
                      <option value="Sheep">Sheep</option>
                      <option value="Poultry">Poultry</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">
                      Animal ID
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      value={form.animalId}
                      onChange={e =>
                        setForm({
                          ...form,
                          animalId: e.target.value,
                        })
                      }
                      placeholder="TAG-101"
                    />
                  </div>

                  <div>
                    <label className="form-label">
                      Number of Deaths *
                    </label>

                    <input
                      type="number"
                      className="form-input"
                      min="1"
                      required
                      value={form.deathCount}
                      onChange={e =>
                        setForm({
                          ...form,
                          deathCount:
                            parseInt(e.target.value) || 1,
                          isMultipleDeath:
                            parseInt(e.target.value) > 1,
                        })
                      }
                    />
                  </div>
                </div>

                <div
                  className="form-group"
                  style={{ marginBottom: '12px' }}
                >
                  <label className="form-label">
                    Suspected Cause of Death *
                  </label>

                  <input
                    type="text"
                    className="form-input"
                    required
                    value={form.suspectedCause}
                    onChange={e =>
                      setForm({
                        ...form,
                        suspectedCause: e.target.value,
                      })
                    }
                    placeholder="e.g. Sudden high fever / suspected bloat"
                  />
                </div>

                <div
                  className="form-group"
                  style={{ marginBottom: '18px' }}
                >
                  <label className="form-label">
                    Observed Symptoms / Field Evidence
                  </label>

                  <textarea
                    className="form-input"
                    style={{ height: '60px' }}
                    value={form.observedSymptoms}
                    onChange={e =>
                      setForm({
                        ...form,
                        observedSymptoms: e.target.value,
                      })
                    }
                    placeholder="Record symptoms prior to death..."
                  />
                </div>

                <div
                  className="flex-align"
                  style={{
                    justifyContent: 'flex-end',
                    gap: '12px',
                  }}
                >
                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    onClick={() => setIsNewReportOpen(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn-primary-green-auto"
                  >
                    Save & Verify Report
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

export default MortalityReports;