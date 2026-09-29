import React, { useState, useEffect } from 'react';
import {
  ClipboardList,
  Clock3,
  CheckCircle2,
  TriangleAlert,
  ArrowRight,
} from 'lucide-react';

import ParaveterinarySidebar from '../../components/paraveterinary/ParaveterinarySidebar';
import { useAuth } from '../../context/AuthContext';
import { paravetDataService } from '../../services/paravetDataService';

const Followups = () => {
  const { user } = useAuth();

  const [followups, setFollowups] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [activeCard, setActiveCard] = useState('All');
  const [isNewFollowupOpen, setIsNewFollowupOpen] = useState(false);

  const [form, setForm] = useState({
    caseId: '',
    farmerName: '',
    village: '',
    animalId: '',
    followupType: 'Treatment follow-up',
    dueDate: new Date().toISOString().split('T')[0],
    recoveryStatus: 'Improving',
    notes: '',
  });

  // ============================================================
  // LOAD FOLLOW-UPS
  // ============================================================

  useEffect(() => {
    if (user?.id) {
      setFollowups(
        paravetDataService.getFollowups(user.id) || []
      );
    }
  }, [user]);

  // ============================================================
  // SAVE FOLLOW-UP
  // ============================================================

  const handleSaveFollowup = (e) => {
    e.preventDefault();

    if (!form.farmerName.trim() || !form.animalId.trim()) {
      return;
    }

    const newRecord = {
      id: `FLP-${Math.floor(1000 + Math.random() * 9000)}`,
      ...form,
      status: 'Due today',
      priority:
        form.recoveryStatus === 'Condition worsening'
          ? 'High'
          : 'Medium',
    };

    const updated = [newRecord, ...followups];

    setFollowups(updated);

    if (user?.id) {
      paravetDataService.saveFollowups(
        user.id,
        updated
      );
    }

    setIsNewFollowupOpen(false);

    setForm({
      caseId: '',
      farmerName: '',
      village: '',
      animalId: '',
      followupType: 'Treatment follow-up',
      dueDate: new Date().toISOString().split('T')[0],
      recoveryStatus: 'Improving',
      notes: '',
    });
  };

  // ============================================================
  // COMPLETE FOLLOW-UP
  // ============================================================

  const handleComplete = (id) => {
    const updated = followups.map((followup) =>
      followup.id === id
        ? {
            ...followup,
            status: 'Completed',
          }
        : followup
    );

    setFollowups(updated);

    if (user?.id) {
      paravetDataService.saveFollowups(
        user.id,
        updated
      );
    }
  };

  // ============================================================
  // SUMMARY CARD FILTER
  // ============================================================

  const handleCardClick = (card) => {
    setActiveCard(card);

    if (card === 'All') {
      setStatusFilter('All');
      return;
    }

    if (card === 'Due') {
      setStatusFilter('Due today');
      return;
    }

    if (card === 'Completed') {
      setStatusFilter('Completed');
      return;
    }

    if (card === 'Worsening') {
      setStatusFilter('All');
      return;
    }
  };

  // ============================================================
  // RESET FILTERS
  // ============================================================

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
    setActiveCard('All');
  };

  // ============================================================
  // FILTER FOLLOW-UPS
  // ============================================================

  const filteredFollowups = followups.filter((item) => {
    const status = String(item.status || '').toLowerCase();
    const recoveryStatus = String(
      item.recoveryStatus || ''
    ).toLowerCase();

    // Card filtering
    if (activeCard === 'Due') {
      if (
        status !== 'due today' &&
        status !== 'upcoming' &&
        status !== 'pending'
      ) {
        return false;
      }
    }

    if (activeCard === 'Completed') {
      if (status !== 'completed') {
        return false;
      }
    }

    if (activeCard === 'Worsening') {
      if (recoveryStatus !== 'condition worsening') {
        return false;
      }
    }

    // Normal status filter
    if (statusFilter !== 'All') {
      if (statusFilter === 'Due today') {
        if (
          status !== 'due today' &&
          status !== 'upcoming' &&
          status !== 'pending'
        ) {
          return false;
        }
      } else if (status !== statusFilter.toLowerCase()) {
        return false;
      }
    }

    // Search
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase();

      const mId = String(item.id || '')
        .toLowerCase()
        .includes(q);

      const mCaseId = String(item.caseId || '')
        .toLowerCase()
        .includes(q);

      const mFarmer = String(item.farmerName || '')
        .toLowerCase()
        .includes(q);

      const mVillage = String(item.village || '')
        .toLowerCase()
        .includes(q);

      const mAnimal = String(item.animalId || '')
        .toLowerCase()
        .includes(q);

      if (
        !mId &&
        !mCaseId &&
        !mFarmer &&
        !mVillage &&
        !mAnimal
      ) {
        return false;
      }
    }

    return true;
  });

  // ============================================================
  // METRICS
  // ============================================================

  const total = followups.length;

  const dueToday = followups.filter((followup) => {
    const status = String(
      followup.status || ''
    ).toLowerCase();

    return (
      status === 'due today' ||
      status === 'upcoming' ||
      status === 'pending'
    );
  }).length;

  const completedCount = followups.filter(
    (followup) =>
      String(followup.status || '').toLowerCase() ===
      'completed'
  ).length;

  const worseningCount = followups.filter(
    (followup) =>
      String(
        followup.recoveryStatus || ''
      ).toLowerCase() === 'condition worsening'
  ).length;

  // ============================================================
  // CARD STYLE
  // ============================================================

  const getCardStyle = (isActive) => ({
    position: 'relative',
    width: '100%',
    height: '140px',
    minHeight: '140px',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '20px',
    overflow: 'hidden',
    cursor: 'pointer',
    border: isActive
      ? '1.5px solid #00A651'
      : '1px solid #DCE7E2',
    boxShadow: isActive
      ? '0 8px 22px rgba(0, 166, 81, 0.12)'
      : '0 4px 12px rgba(15, 23, 42, 0.04)',
    transition:
      'border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease',
  });

  // ============================================================
  // CARD ICON STYLE
  // ============================================================

  const getIconStyle = (background, color) => ({
    width: '48px',
    height: '48px',
    minWidth: '48px',
    minHeight: '48px',
    flexShrink: 0,
    borderRadius: '14px',
    background,
    color,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'static',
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

        {/* =====================================================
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
              🔄 Case Follow-ups & Recovery Check
            </h1>

            <p className="farmer-header-sub">
              Track animals and farmer cases requiring
              continued attention post-treatment or
              vaccination.
            </p>
          </div>

          <button
            type="button"
            className="btn-primary-green-auto"
            onClick={() =>
              setIsNewFollowupOpen(true)
            }
          >
            + Add Case Follow-up
          </button>
        </header>

        {/* =====================================================
            SUMMARY CARDS
        ====================================================== */}

        <div
          className="farmer-summary-cards-grid"
          style={{
            gridTemplateColumns:
              'repeat(4, minmax(0, 1fr))',
            marginBottom: '24px',
          }}
        >

          {/* ===================================================
              TOTAL FOLLOW-UPS
          ==================================================== */}

          <div
            className={`summary-card-item card-green ${
              activeCard === 'All'
                ? 'summary-card-active'
                : ''
            }`}
            style={getCardStyle(
              activeCard === 'All'
            )}
            onClick={() =>
              handleCardClick('All')
            }
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' ||
                e.key === ' '
              ) {
                handleCardClick('All');
              }
            }}
          >
            <span
              style={getIconStyle(
                '#E8F7EF',
                '#00A651'
              )}
            >
              <ClipboardList
                size={21}
                strokeWidth={2.2}
              />
            </span>

            <div
              className="card-body"
              style={{
                minWidth: 0,
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'flex-start',
                paddingTop: 0,
                paddingRight: '28px',
                boxSizing: 'border-box',
              }}
            >
              <span className="card-value">
                {total}
              </span>

              <span className="card-title">
                Total Follow-ups
              </span>
            </div>

            <span
              className="summary-card-arrow"
              style={{
                position: 'absolute',
                right: '20px',
                bottom: '16px',
                fontSize: '20px',
                color: '#00A651',
                fontWeight: 700,
              }}
            >
              →
            </span>
          </div>

          {/* ===================================================
              DUE TODAY / PENDING
          ==================================================== */}

          <div
            className={`summary-card-item card-amber ${
              activeCard === 'Due'
                ? 'summary-card-active'
                : ''
            }`}
            style={getCardStyle(
              activeCard === 'Due'
            )}
            onClick={() =>
              handleCardClick('Due')
            }
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' ||
                e.key === ' '
              ) {
                handleCardClick('Due');
              }
            }}
          >
            <span
              style={getIconStyle(
                '#FFF5E6',
                '#F59E0B'
              )}
            >
              <Clock3
                size={21}
                strokeWidth={2.2}
              />
            </span>

            <div
              className="card-body"
              style={{
                minWidth: 0,
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'flex-start',
                paddingTop: 0,
                paddingRight: '28px',
                boxSizing: 'border-box',
              }}
            >
              <span className="card-value">
                {dueToday}
              </span>

              <span className="card-title">
                Due Today / Pending
              </span>
            </div>

            <span
              className="summary-card-arrow"
              style={{
                position: 'absolute',
                right: '20px',
                bottom: '16px',
                fontSize: '20px',
                color: '#F59E0B',
                fontWeight: 700,
              }}
            >
              →
            </span>
          </div>

          {/* ===================================================
              COMPLETED
          ==================================================== */}

          <div
            className={`summary-card-item card-blue ${
              activeCard === 'Completed'
                ? 'summary-card-active'
                : ''
            }`}
            style={getCardStyle(
              activeCard === 'Completed'
            )}
            onClick={() =>
              handleCardClick('Completed')
            }
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' ||
                e.key === ' '
              ) {
                handleCardClick('Completed');
              }
            }}
          >
            <span
              style={getIconStyle(
                '#EAF4FF',
                '#2563EB'
              )}
            >
              <CheckCircle2
                size={21}
                strokeWidth={2.2}
              />
            </span>

            <div
              className="card-body"
              style={{
                minWidth: 0,
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'flex-start',
                paddingTop: 0,
                paddingRight: '28px',
                boxSizing: 'border-box',
              }}
            >
              <span className="card-value">
                {completedCount}
              </span>

              <span className="card-title">
                Completed
              </span>
            </div>

            <span
              className="summary-card-arrow"
              style={{
                position: 'absolute',
                right: '20px',
                bottom: '16px',
                fontSize: '20px',
                color: '#2563EB',
                fontWeight: 700,
              }}
            >
              →
            </span>
          </div>

          {/* ===================================================
              CONDITION WORSENING
          ==================================================== */}

          <div
            className={`summary-card-item card-red ${
              activeCard === 'Worsening'
                ? 'summary-card-active'
                : ''
            }`}
            style={getCardStyle(
              activeCard === 'Worsening'
            )}
            onClick={() =>
              handleCardClick('Worsening')
            }
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' ||
                e.key === ' '
              ) {
                handleCardClick('Worsening');
              }
            }}
          >
            <span
              style={getIconStyle(
                '#FFF0F0',
                '#DC2626'
              )}
            >
              <TriangleAlert
                size={21}
                strokeWidth={2.2}
              />
            </span>

            <div
              className="card-body"
              style={{
                minWidth: 0,
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'flex-start',
                paddingTop: 0,
                paddingRight: '28px',
                boxSizing: 'border-box',
              }}
            >
              <span className="card-value">
                {worseningCount}
              </span>

              <span className="card-title">
                Condition Worsening
              </span>
            </div>

            <span
              className="summary-card-arrow"
              style={{
                position: 'absolute',
                right: '20px',
                bottom: '16px',
                fontSize: '20px',
                color: '#DC2626',
                fontWeight: 700,
              }}
            >
              →
            </span>
          </div>

        </div>

        {/* =====================================================
            FILTERS
        ====================================================== */}

        <div
          className="health-card-container"
          style={{
            marginBottom: '24px',
          }}
        >
          <div
            className="search-filters-combined-grid"
            style={{
              display: 'grid',
              gridTemplateColumns:
                '2fr 1fr 1fr',
              gap: '16px',
            }}
          >

            <input
              type="text"
              className="form-input"
              placeholder="Search follow-up by ID, Case ID, Farmer, Village..."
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
              onChange={(e) => {
                setStatusFilter(
                  e.target.value
                );

                if (
                  e.target.value ===
                  'All'
                ) {
                  setActiveCard('All');
                } else if (
                  e.target.value ===
                  'Completed'
                ) {
                  setActiveCard(
                    'Completed'
                  );
                } else {
                  setActiveCard('Due');
                }
              }}
            >
              <option value="All">
                All Statuses
              </option>

              <option value="Due today">
                Due today / Upcoming
              </option>

              <option value="Completed">
                Completed
              </option>

              <option value="Overdue">
                Overdue
              </option>
            </select>

            <button
              type="button"
              className="btn-secondary-white-auto"
              onClick={resetFilters}
            >
              Reset Filters
            </button>

          </div>
        </div>

        {/* =====================================================
            TABLE OR EMPTY STATE
        ====================================================== */}

        {filteredFollowups.length === 0 ? (
          <div
            className="health-card-container"
            style={{
              textAlign: 'center',
              padding: '48px 24px',
            }}
          >
            <span
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '18px',
                background: '#EAF4FF',
                color: '#2563EB',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin:
                  '0 auto 16px auto',
              }}
            >
              <ArrowRight
                size={30}
                style={{
                  transform:
                    'rotate(-45deg)',
                }}
              />
            </span>

            <h3
              style={{
                fontSize: '20px',
                fontWeight: 800,
                color: '#102A43',
                marginBottom: '6px',
              }}
            >
              No follow-ups due
            </h3>

            <p
              style={{
                fontSize: '14px',
                color: '#64748b',
                marginBottom: '20px',
              }}
            >
              No treatment recovery or
              post-vaccination follow-ups
              currently scheduled.
            </p>

            <button
              type="button"
              className="btn-primary-green-auto"
              onClick={() =>
                setIsNewFollowupOpen(true)
              }
            >
              + Add Case Follow-up
            </button>
          </div>
        ) : (
          <div className="health-table-card-container">
            <div className="desktop-table-container">
              <table className="farmer-data-table">

                <thead>
                  <tr>
                    <th>
                      FOLLOW-UP ID
                    </th>

                    <th>
                      CASE ID
                    </th>

                    <th>
                      FARMER & VILLAGE
                    </th>

                    <th>
                      ANIMAL / HERD
                    </th>

                    <th>
                      TYPE
                    </th>

                    <th>
                      RECOVERY STATUS
                    </th>

                    <th>
                      DUE DATE
                    </th>

                    <th>
                      STATUS
                    </th>

                    <th>
                      PRIORITY
                    </th>

                    <th
                      style={{
                        textAlign:
                          'right',
                      }}
                    >
                      ACTION
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredFollowups.map(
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
                              color:
                                '#102A43',
                            }}
                          >
                            {item.caseId ||
                              '—'}
                          </strong>
                        </td>

                        <td>
                          <strong
                            style={{
                              color:
                                '#102A43',
                              display:
                                'block',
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
                            {item.animalId ||
                              'Herd'}
                          </strong>
                        </td>

                        <td>
                          <span className="hrec-by-pill">
                            {item.followupType}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`rtype-badge ${
                              item.recoveryStatus ===
                                'Recovered' ||
                              item.recoveryStatus ===
                                'Improving'
                                ? 'rtype-green'
                                : 'rtype-red'
                            }`}
                          >
                            {item.recoveryStatus}
                          </span>
                        </td>

                        <td>
                          {item.dueDate}
                        </td>

                        <td>
                          <span
                            className={`rtype-badge ${
                              item.status ===
                              'Completed'
                                ? 'rtype-green'
                                : item.status ===
                                    'Overdue'
                                  ? 'rtype-red'
                                  : 'rtype-orange'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`rtype-badge ${
                              item.priority ===
                              'High'
                                ? 'rtype-red'
                                : item.priority ===
                                    'Low'
                                  ? 'rtype-green'
                                  : 'rtype-orange'
                            }`}
                          >
                            {item.priority ||
                              'Medium'}
                          </span>
                        </td>

                        <td
                          style={{
                            textAlign:
                              'right',
                          }}
                        >
                          {item.status !==
                            'Completed' && (
                            <button
                              type="button"
                              className="btn-primary-green-auto"
                              style={{
                                height:
                                  '32px',
                                fontSize:
                                  '12px',
                              }}
                              onClick={() =>
                                handleComplete(
                                  item.id
                                )
                              }
                            >
                              Mark Completed
                            </button>
                          )}
                        </td>

                      </tr>
                    )
                  )}
                </tbody>

              </table>
            </div>
          </div>
        )}

        {/* =====================================================
            MODAL
        ====================================================== */}

        {isNewFollowupOpen && (
          <div
            className="modal-backdrop-overlay flex-align"
            style={{
              position: 'fixed',
              inset: 0,
              background:
                'rgba(15,23,42,0.6)',
              zIndex: 9999,
              justifyContent:
                'center',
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
                style={{
                  marginBottom: '18px',
                }}
              >

                <h3
                  style={{
                    fontSize: '20px',
                    fontWeight: 800,
                    color: '#102A43',
                  }}
                >
                  Add Case Follow-up
                </h3>

                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '20px',
                    cursor: 'pointer',
                  }}
                  onClick={() =>
                    setIsNewFollowupOpen(
                      false
                    )
                  }
                >
                  ✕
                </button>

              </div>

              <form
                onSubmit={
                  handleSaveFollowup
                }
              >

                <div
                  className="form-grid-2"
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: '12px',
                    marginBottom:
                      '12px',
                  }}
                >

                  <div>
                    <label className="form-label">
                      Case ID
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      value={form.caseId}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          caseId:
                            e.target.value,
                        })
                      }
                      placeholder="e.g. JR-2026-000123"
                    />
                  </div>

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
                      onChange={(e) =>
                        setForm({
                          ...form,
                          farmerName:
                            e.target.value,
                        })
                      }
                      placeholder="e.g. Ramesh Patil"
                    />
                  </div>

                </div>

                <div
                  className="form-grid-2"
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: '12px',
                    marginBottom:
                      '12px',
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
                      value={
                        form.village
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          village:
                            e.target.value,
                        })
                      }
                      placeholder="e.g. Sinnar"
                    />
                  </div>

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
                      onChange={(e) =>
                        setForm({
                          ...form,
                          animalId:
                            e.target.value,
                        })
                      }
                      placeholder="e.g. TAG-301"
                    />
                  </div>

                </div>

                <div
                  className="form-grid-2"
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: '12px',
                    marginBottom:
                      '12px',
                  }}
                >

                  <div>
                    <label className="form-label">
                      Follow-up Type
                    </label>

                    <select
                      className="form-input"
                      value={
                        form.followupType
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          followupType:
                            e.target.value,
                        })
                      }
                    >
                      <option value="Treatment follow-up">
                        Treatment follow-up
                      </option>

                      <option value="Recovery check">
                        Recovery check
                      </option>

                      <option value="Post-vaccination follow-up">
                        Post-vaccination follow-up
                      </option>

                      <option value="Sample-result follow-up">
                        Sample-result follow-up
                      </option>

                      <option value="Other case follow-up">
                        Other case follow-up
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">
                      Due Date
                    </label>

                    <input
                      type="date"
                      className="form-input"
                      value={
                        form.dueDate
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          dueDate:
                            e.target.value,
                        })
                      }
                    />
                  </div>

                </div>

                <div
                  className="form-group"
                  style={{
                    marginBottom:
                      '12px',
                  }}
                >
                  <label className="form-label">
                    Recovery Status
                  </label>

                  <select
                    className="form-input"
                    value={
                      form.recoveryStatus
                    }
                    onChange={(e) =>
                      setForm({
                        ...form,
                        recoveryStatus:
                          e.target.value,
                      })
                    }
                  >
                    <option value="Improving">
                      Improving
                    </option>

                    <option value="Recovered">
                      Recovered
                    </option>

                    <option value="No improvement">
                      No improvement
                    </option>

                    <option value="Condition worsening">
                      Condition worsening
                    </option>

                    <option value="Requires further treatment">
                      Requires further treatment
                    </option>

                    <option value="Requires Veterinarian attention">
                      Requires Veterinarian attention
                    </option>
                  </select>
                </div>

                <div
                  className="form-group"
                  style={{
                    marginBottom:
                      '18px',
                  }}
                >
                  <label className="form-label">
                    Follow-up Notes
                  </label>

                  <textarea
                    className="form-input"
                    style={{
                      height: '70px',
                      resize: 'vertical',
                    }}
                    value={form.notes}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        notes:
                          e.target.value,
                      })
                    }
                    placeholder="Record current symptoms, observations and recovery notes..."
                  />
                </div>

                <div
                  className="flex-align"
                  style={{
                    justifyContent:
                      'flex-end',
                    gap: '12px',
                  }}
                >

                  <button
                    type="button"
                    className="btn-secondary-white-auto"
                    onClick={() =>
                      setIsNewFollowupOpen(
                        false
                      )
                    }
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn-primary-green-auto"
                  >
                    Save Follow-up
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

export default Followups;