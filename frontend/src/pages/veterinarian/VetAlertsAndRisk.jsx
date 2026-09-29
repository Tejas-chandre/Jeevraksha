import React, { useState, useEffect } from 'react';
import VeterinarianSidebar from '../../components/veterinarian/VeterinarianSidebar';
import VeterinarianHeader from '../../components/veterinarian/VeterinarianHeader';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { vetDataService } from '../../services/vetDataService';

const VetAlertsAndRisk = () => {
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const [alerts, setAlerts] = useState([]);
  const [advisories, setAdvisories] = useState([]);
  const [activeTab, setActiveTab] = useState('alerts');
  const [searchTerm, setSearchTerm] = useState('');
  const [isNewAdvisoryOpen, setIsNewAdvisoryOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    message: '',
    targetArea: '',
    targetLivestock: '',
    priority: 'High',
    language: 'English / Hindi / Marathi',
  });

  // Load alerts and advisories
  useEffect(() => {
    if (user?.id) {
      const loadedAlerts = vetDataService.getAlerts(user.id);
      const loadedAdvisories = vetDataService.getAdvisories(user.id);

      setAlerts(Array.isArray(loadedAlerts) ? loadedAlerts : []);
      setAdvisories(Array.isArray(loadedAdvisories) ? loadedAdvisories : []);
    }
  }, [user]);

  // Save new advisory
  const handleSaveAdvisory = (e) => {
    e.preventDefault();

    if (!form.title.trim() || !form.message.trim()) {
      return;
    }

    const newRecord = {
      id: `ADV-${Math.floor(1000 + Math.random() * 9000)}`,
      ...form,
      publishedDate: new Date().toISOString().split('T')[0],
      author: `Dr. ${user?.fullName || user?.name || 'Veterinary Officer'
        }`,
      status: 'Published',
    };

    const updated = [newRecord, ...advisories];

    setAdvisories(updated);

    if (user?.id) {
      vetDataService.saveAdvisories(user.id, updated);
    }

    setForm({
      title: '',
      message: '',
      targetArea: '',
      targetLivestock: '',
      priority: 'High',
      language: 'English / Hindi / Marathi',
    });

    setIsNewAdvisoryOpen(false);
  };

  // Search alerts
  const filteredAlerts = alerts.filter((item) => {
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase();

      const mTitle = item.title
        ? item.title.toLowerCase().includes(q)
        : false;

      const mVillage = item.village
        ? item.village.toLowerCase().includes(q)
        : false;

      const mType = item.alertType
        ? item.alertType.toLowerCase().includes(q)
        : false;

      const mSeverity = item.severity
        ? item.severity.toLowerCase().includes(q)
        : false;

      if (!mTitle && !mVillage && !mType && !mSeverity) {
        return false;
      }
    }

    return true;
  });

  const highRiskCount = alerts.filter(
    (a) =>
      a.severity === 'High Risk' ||
      a.severity === 'High' ||
      a.severity === 'Critical'
  ).length;

  return (
    <div
      className="farmer-dashboard-layout"
      style={{
        background: '#F5FAF7',
        minHeight: '100vh',
      }}
    >
      <VeterinarianSidebar />

      <main className="farmer-main-content">
        <VeterinarianHeader
          pageTitle={t('vet.diseaseSurveillanceTitle', 'Disease Alerts & Advisories')}
          pageSub={t('vet.diseaseSurveillanceSub', 'Monitor animal-health risks, identify emerging outbreaks and issue preventive veterinary advisories.')}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
          <button
            type="button"
            className="btn-primary-green-auto"
            onClick={() => setIsNewAdvisoryOpen(true)}
          >
            + Issue Veterinary Advisory
          </button>
        </div>

        {/* ================= METRICS ================= */}
        <div
          className="farmer-summary-cards-grid"
          style={{
            gridTemplateColumns:
              'repeat(4, minmax(0, 1fr))',
            marginBottom: '24px',
            gap: '16px',
          }}
        >
          {/* Total Alerts */}
          <div className="summary-card-item card-green">
            <div className="card-body">
              <span className="card-value">
                {alerts.length}
              </span>

              <span className="card-title">
                Risk Alerts
              </span>
            </div>
          </div>

          {/* High Risk */}
          <div className="summary-card-item card-red">
            <div className="card-body">
              <span className="card-value">
                {highRiskCount}
              </span>

              <span className="card-title">
                Critical / High Risk
              </span>
            </div>
          </div>

          {/* Advisories */}
          <div className="summary-card-item card-blue">
            <div className="card-body">
              <span className="card-value">
                {advisories.length}
              </span>

              <span className="card-title">
                Issued Advisories
              </span>
            </div>
          </div>

          {/* Language */}
          <div className="summary-card-item card-emerald">
            <div className="card-body">
              <span
                className="card-value"
                style={{ fontSize: '20px' }}
              >
                Multilingual
              </span>

              <span className="card-title">
                Broadcasting Mode
              </span>
            </div>
          </div>
        </div>

        {/* ================= TABS + SEARCH ================= */}
        <div
          className="health-card-container"
          style={{
            padding: '14px 20px',
            marginBottom: '24px',
          }}
        >
          <div
            className="flex-between"
            style={{
              gap: '16px',
              flexWrap: 'wrap',
            }}
          >
            <div
              className="flex-align"
              style={{
                gap: '12px',
              }}
            >
              <button
                type="button"
                className={`btn-tab ${activeTab === 'alerts' ? 'active' : ''
                  }`}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  fontWeight: 600,
                }}
                onClick={() => setActiveTab('alerts')}
              >
                ⚠️ Risk Alerts ({alerts.length})
              </button>

              <button
                type="button"
                className={`btn-tab ${activeTab === 'advisories' ? 'active' : ''
                  }`}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  fontWeight: 600,
                }}
                onClick={() => setActiveTab('advisories')}
              >
                📣 Published Advisories ({advisories.length})
              </button>
            </div>

            <input
              type="text"
              className="form-input"
              style={{
                width: '260px',
              }}
              placeholder="Search alerts or advisories..."
              value={searchTerm}
              onChange={(e) =>
                setSearchTerm(e.target.value)
              }
            />
          </div>
        </div>

        {/* ================================================= */}
        {/*                       ALERTS                      */}
        {/* ================================================= */}

        {activeTab === 'alerts' ? (
          filteredAlerts.length === 0 ? (
            <div
              className="health-card-container"
              style={{
                textAlign: 'center',
                padding: '55px 24px',
              }}
            >
              <span
                style={{
                  fontSize: '48px',
                  display: 'block',
                  marginBottom: '12px',
                }}
              >
                🛡️
              </span>

              <h3
                style={{
                  fontSize: '20px',
                  fontWeight: 800,
                  color: '#102A43',
                  marginBottom: '6px',
                }}
              >
                No active risk alerts
              </h3>

              <p
                style={{
                  fontSize: '14px',
                  color: '#64748b',
                  marginBottom: '0',
                }}
              >
                No active disease risk alerts or mortality
                warnings are currently flagged in your
                veterinary sector.
              </p>
            </div>
          ) : (
            <div className="health-table-card-container">
              <div className="desktop-table-container">
                <table className="farmer-data-table">
                  <thead>
                    <tr>
                      <th>ALERT ID</th>
                      <th>TITLE & LOCATION</th>
                      <th>TYPE</th>
                      <th>RISK LEVEL</th>
                      <th>REPORTED DATE</th>
                      <th
                        style={{
                          textAlign: 'right',
                        }}
                      >
                        STATUS
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredAlerts.map((item) => (
                      <tr
                        key={item.id}
                        className="table-data-row"
                      >
                        {/* ID */}
                        <td>
                          <strong
                            style={{
                              color: '#102A43',
                            }}
                          >
                            {item.id || '—'}
                          </strong>
                        </td>

                        {/* Title */}
                        <td>
                          <strong
                            style={{
                              color: '#102A43',
                              display: 'block',
                            }}
                          >
                            {item.title ||
                              'Disease Risk Alert'}
                          </strong>

                          <span
                            style={{
                              fontSize: '12px',
                              color: '#64748b',
                            }}
                          >
                            {item.village ||
                              item.location ||
                              'Location not specified'}
                          </span>
                        </td>

                        {/* Type */}
                        <td>
                          <span className="hrec-by-pill">
                            {item.alertType ||
                              'Disease Alert'}
                          </span>
                        </td>

                        {/* Severity */}
                        <td>
                          <span
                            className={`rtype-badge ${item.severity === 'High Risk' ||
                                item.severity === 'High' ||
                                item.severity === 'Critical'
                                ? 'rtype-red'
                                : item.severity ===
                                  'Low'
                                  ? 'rtype-green'
                                  : 'rtype-orange'
                              }`}
                          >
                            {item.severity || 'Medium'}
                          </span>
                        </td>

                        {/* Date */}
                        <td>
                          {item.reportedDate || '—'}
                        </td>

                        {/* Status */}
                        <td
                          style={{
                            textAlign: 'right',
                          }}
                        >
                          <span className="rtype-badge rtype-green">
                            {item.status || 'Active'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : (
          /* ================================================= */
          /*                    ADVISORIES                     */
          /* ================================================= */

          advisories.length === 0 ? (
            <div
              className="health-card-container"
              style={{
                textAlign: 'center',
                padding: '55px 24px',
              }}
            >
              <span
                style={{
                  fontSize: '48px',
                  display: 'block',
                  marginBottom: '12px',
                }}
              >
                📣
              </span>

              <h3
                style={{
                  fontSize: '20px',
                  fontWeight: 800,
                  color: '#102A43',
                  marginBottom: '6px',
                }}
              >
                No advisories published
              </h3>

              <p
                style={{
                  fontSize: '14px',
                  color: '#64748b',
                  marginBottom: '20px',
                }}
              >
                You have not issued any veterinary
                advisories to livestock owners yet.
              </p>

              <button
                type="button"
                className="btn-primary-green-auto"
                onClick={() =>
                  setIsNewAdvisoryOpen(true)
                }
              >
                + Issue Veterinary Advisory
              </button>
            </div>
          ) : (
            <div
              className="dash-sections-grid"
              style={{
                gap: '16px',
              }}
            >
              {advisories.map((adv) => (
                <div
                  key={adv.id}
                  className="health-card-container"
                  style={{
                    padding: '20px',
                  }}
                >
                  <div
                    className="flex-between"
                    style={{
                      marginBottom: '8px',
                    }}
                  >
                    <h4
                      style={{
                        fontSize: '16px',
                        fontWeight: 700,
                        color: '#102A43',
                      }}
                    >
                      {adv.title}
                    </h4>

                    <span className="rtype-badge rtype-green">
                      {adv.status || 'Published'}
                    </span>
                  </div>

                  <p
                    style={{
                      fontSize: '14px',
                      color: '#475569',
                      lineHeight: 1.6,
                      marginBottom: '12px',
                    }}
                  >
                    {adv.message}
                  </p>

                  <div
                    className="flex-between"
                    style={{
                      fontSize: '12px',
                      color: '#64748b',
                      borderTop:
                        '1px solid #f1f5f9',
                      paddingTop: '10px',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span>
                      Target:{' '}
                      {adv.targetArea ||
                        'All areas'}{' '}
                      {adv.targetLivestock
                        ? `(${adv.targetLivestock})`
                        : ''}
                    </span>

                    <span>
                      Languages:{' '}
                      {adv.language ||
                        'English'}{' '}
                      • Date:{' '}
                      {adv.publishedDate || '—'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* ================================================= */}
        {/*                  NEW ADVISORY MODAL               */}
        {/* ================================================= */}

        {isNewAdvisoryOpen && (
          <div
            className="modal-backdrop-overlay flex-align"
            style={{
              position: 'fixed',
              inset: 0,
              background:
                'rgba(15,23,42,0.65)',
              zIndex: 9999,
              justifyContent: 'center',
              padding: '20px',
            }}
          >
            <div
              className="modal-content-card"
              style={{
                background: '#ffffff',
                borderRadius: '18px',
                width: '90%',
                maxWidth: '560px',
                padding: '28px',
                maxHeight: '90vh',
                overflowY: 'auto',
              }}
            >
              {/* Modal Header */}
              <div
                className="flex-between"
                style={{
                  marginBottom: '20px',
                }}
              >
                <div>
                  <h3
                    style={{
                      fontSize: '20px',
                      fontWeight: 800,
                      color: '#102A43',
                      marginBottom: '4px',
                    }}
                  >
                    📣 Issue Veterinary Advisory
                  </h3>

                  <p
                    style={{
                      fontSize: '13px',
                      color: '#64748b',
                      margin: 0,
                    }}
                  >
                    Send preventive guidance to
                    livestock owners.
                  </p>
                </div>

                <button
                  type="button"
                  style={{
                    background: '#f1f5f9',
                    border: 'none',
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    fontSize: '18px',
                    cursor: 'pointer',
                  }}
                  onClick={() =>
                    setIsNewAdvisoryOpen(false)
                  }
                >
                  ✕
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSaveAdvisory}>

                {/* Title */}
                <div
                  className="form-group"
                  style={{
                    marginBottom: '14px',
                  }}
                >
                  <label className="form-label">
                    Advisory Title *
                  </label>

                  <input
                    type="text"
                    className="form-input"
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        title: e.target.value,
                      })
                    }
                    placeholder="e.g. FMD Biosecurity Guidelines"
                  />
                </div>

                {/* Message */}
                <div
                  className="form-group"
                  style={{
                    marginBottom: '14px',
                  }}
                >
                  <label className="form-label">
                    Advisory Message / Guidance *
                  </label>

                  <textarea
                    className="form-input"
                    style={{
                      minHeight: '100px',
                      resize: 'vertical',
                    }}
                    required
                    value={form.message}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        message: e.target.value,
                      })
                    }
                    placeholder="Enter preventive advisory text for farmers..."
                  />
                </div>

                {/* Target Area + Livestock */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: '12px',
                    marginBottom: '14px',
                  }}
                >
                  <div>
                    <label className="form-label">
                      Target Area
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      value={form.targetArea}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          targetArea:
                            e.target.value,
                        })
                      }
                      placeholder="Village / Block / District"
                    />
                  </div>

                  <div>
                    <label className="form-label">
                      Target Livestock
                    </label>

                    <input
                      type="text"
                      className="form-input"
                      value={
                        form.targetLivestock
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          targetLivestock:
                            e.target.value,
                        })
                      }
                      placeholder="Cattle, Buffalo, Goat..."
                    />
                  </div>
                </div>

                {/* Priority + Language */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: '12px',
                    marginBottom: '20px',
                  }}
                >
                  <div>
                    <label className="form-label">
                      Priority
                    </label>

                    <select
                      className="form-input"
                      value={form.priority}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          priority:
                            e.target.value,
                        })
                      }
                    >
                      <option value="High">
                        High
                      </option>

                      <option value="Medium">
                        Medium
                      </option>

                      <option value="Low">
                        Low
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">
                      Language
                    </label>

                    <select
                      className="form-input"
                      value={form.language}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          language:
                            e.target.value,
                        })
                      }
                    >
                      <option value="English / Hindi / Marathi">
                        English / Hindi / Marathi
                      </option>

                      <option value="English">
                        English
                      </option>

                      <option value="Hindi">
                        Hindi
                      </option>

                      <option value="Marathi">
                        Marathi
                      </option>
                    </select>
                  </div>
                </div>

                {/* Buttons */}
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
                      setIsNewAdvisoryOpen(false)
                    }
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn-primary-green-auto"
                  >
                    Publish Advisory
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

export default VetAlertsAndRisk;