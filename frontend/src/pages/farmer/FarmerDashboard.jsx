import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import SummaryCard from '../../components/farmer/SummaryCard';
import DashboardHeader from '../../components/farmer/DashboardHeader';

import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { farmerDataService } from '../../services/farmerDataService';

const FarmerDashboard = () => {
  const navigate = useNavigate();

  const { user } = useAuth();
  const { t } = useLanguage();

  const [, setDataVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    if (!user?.id) return undefined;

    const syncFarmerData = async () => {
      try {
        // Refresh all farmer-owned collections from the backend in one request.
        // This prevents the dashboard from relying only on stale client cache.
        await farmerDataService.hydrate(user.id);
      } catch (error) {
        if (!cancelled) {
          console.error(
            '[Farmer Dashboard] Failed to refresh farmer data:',
            error
          );
        }
      }
    };

    syncFarmerData();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  /* ============================================================
     GLOBAL FARMER DATA SYNC
     ============================================================ */

  useEffect(() => {
    const handler = (event) => {
      if (
        !user?.id ||
        !event.detail?.userId ||
        event.detail.userId === user.id
      ) {
        setDataVersion((version) => version + 1);
      }
    };

    window.addEventListener(
      'jeevraksha:data-sync',
      handler
    );

    return () => {
      window.removeEventListener(
        'jeevraksha:data-sync',
        handler
      );
    };
  }, [user?.id]);

  /* ============================================================
     DATA SOURCE
     ============================================================ */

  const farmInfo = farmerDataService.getFarm(
    user?.id
  );

  const livestockList = (
    farmerDataService.getLivestock(user?.id) || []
  ).filter((animal) => {
    const status = String(animal?.status || '').trim().toLowerCase();
    const healthStatus = String(animal?.healthStatus || '').trim().toLowerCase();
    return !['deceased', 'dead'].includes(status) && !['deceased', 'dead'].includes(healthStatus);
  });

  const vaccinations =
    farmerDataService.getVaccinations(
      user?.id
    ) || [];

  const alerts =
    farmerDataService.getAlerts(
      user?.id
    ) || [];

  const healthReports =
    farmerDataService.getHealthReports
      ? farmerDataService.getHealthReports(
          user?.id
        ) || []
      : [];

  /* ============================================================
     HELPERS
     ============================================================ */

  const getSpecies = (animal) => {
    return (
      animal?.species ||
      animal?.category ||
      animal?.animalType ||
      'Livestock'
    );
  };

  const getCategory = (animal) => {
    const value = String(
      getSpecies(animal)
    ).toLowerCase();

    if (
      value.includes('cow') ||
      value.includes('cattle')
    ) {
      return 'Cattle';
    }

    if (value.includes('buffalo')) {
      return 'Buffalo';
    }

    if (value.includes('goat')) {
      return 'Goat';
    }

    if (value.includes('sheep')) {
      return 'Sheep';
    }

    if (
      value.includes('poultry') ||
      value.includes('hen') ||
      value.includes('chicken') ||
      value.includes('bird')
    ) {
      return 'Poultry';
    }

    return (
      animal?.category ||
      'Other'
    );
  };

  const isPoultry = (animal) => {
    return (
      getCategory(animal) ===
      'Poultry'
    );
  };

  const getBilla = (animal) => {
    return (
      animal?.billaNumber ||
      animal?.billa ||
      animal?.tagNumber ||
      animal?.tagId ||
      animal?.tag ||
      animal?.earTag ||
      animal?.earTagNumber ||
      ''
    );
  };

  const getRecordId = (animal) => {
    return (
      animal?._recordId ||
      animal?.recordId ||
      animal?._id ||
      animal?.id ||
      ''
    );
  };

  const getDisplayName = (animal) => {
    if (isPoultry(animal)) {
      const block = animal?.blockName || animal?.blockId || animal?.block || '';
      const qty = getQuantity(animal);
      if (block) {
        return `${block} — ${qty || 0} birds`;
      }
      return (
        animal?.flockName ||
        animal?.batchName ||
        (qty ? `Flock — ${qty} birds` : 'Poultry flock')
      );
    }

    const billa = getBilla(animal);

    if (billa) {
      return `${getCategory(
        animal
      )} • Billa ${billa}`;
    }

    return (
      animal?.name ||
      getCategory(animal)
    );
  };

  const getQuantity = (animal) => {
    return (
      animal?.quantity ??
      animal?.count ??
      animal?.flockCount ??
      animal?.numberOfBirds ??
      null
    );
  };

  const getHealthStatus = (animal) => {
    return (
      animal?.healthStatus ||
      'Healthy'
    );
  };

  /* ============================================================
     HEALTH METRICS
     ============================================================ */

  const totalLivestock =
    livestockList.length;

  const healthyCount =
    livestockList.filter(
      (animal) => {
        const status =
          getHealthStatus(
            animal
          );

        return (
          status ===
            'Healthy' ||
          !status
        );
      }
    ).length;

  const treatmentCount =
    livestockList.filter(
      (animal) =>
        getHealthStatus(
          animal
        ) ===
        'Under Treatment'
    ).length;

  const healthIssuesCount =
    livestockList.filter(
      (animal) => {
        const status =
          getHealthStatus(
            animal
          );

        return (
          status ===
            'Needs Attention' ||
          status ===
            'Critical'
        );
      }
    ).length;

  const vaccinationsDueCount =
    vaccinations.filter(
      (vaccination) =>
        vaccination?.status ===
          'Upcoming' ||
        vaccination?.status ===
          'Due Soon' ||
        vaccination?.status ===
          'Due'
    ).length;

  const healthyPercentage =
    totalLivestock > 0
      ? Math.round(
          (healthyCount /
            totalLivestock) *
            100
        )
      : 100;

  const hasHealthAlerts =
    healthIssuesCount > 0 ||
    alerts.length > 0 ||
    healthReports.some(
      (report) =>
        report?.status !==
          'Resolved' &&
        report?.status !==
          'Closed'
    );

  /* ============================================================
     CREATE REAL ALERTS
     ============================================================ */

  const realAlerts =
    useMemo(() => {
      const result = [];

      /* --------------------------------------------------------
         Backend alerts
         -------------------------------------------------------- */

      alerts.forEach(
        (alert, index) => {
          const linkedAnimalId =
            alert?.animalId ||
            alert?.livestockId ||
            alert?.animalRecordId ||
            '';

          const linkedAnimal =
            livestockList.find(
              (animal) =>
                String(
                  getRecordId(
                    animal
                  )
                ) ===
                String(
                  linkedAnimalId
                )
            );

          let subtitle =
            alert?.message ||
            alert?.description ||
            'Surveillance advisory for your farm.';

          if (
            linkedAnimal
          ) {
            const animalName =
              getDisplayName(
                linkedAnimal
              );

            const symptoms =
              alert?.symptoms;

            subtitle =
              symptoms
                ? `${animalName} • ${symptoms}`
                : `${animalName} • ${
                    alert?.message ||
                    alert?.description ||
                    'Health attention required'
                  }`;
          }

          result.push({
            id:
              alert?._recordId ||
              alert?._id ||
              alert?.id ||
              `alert-${index}`,

            type:
              'backend-alert',

            title:
              alert?.title ||
              alert?.type ||
              'Health Advisory',

            subtitle,

            status:
              alert?.status ||
              'Active',

            priority:
              alert?.priority ||
              'Attention Required',

            icon:
              alert?.priority ===
              'Critical'
                ? '🚨'
                : '🟡',

            date:
              alert?.date ||
              alert?.createdAt ||
              'Active',

            animal:
              linkedAnimal ||
              null,

            animalId:
              linkedAnimalId ||
              null,

            source:
              alert,
          });
        }
      );

      /* --------------------------------------------------------
         Livestock health statuses
         -------------------------------------------------------- */

      livestockList
        .filter((animal) => {
          const status =
            getHealthStatus(
              animal
            );

          return (
            status ===
              'Needs Attention' ||
            status ===
              'Critical' ||
            status ===
              'Under Treatment'
          );
        })
        .forEach(
          (
            animal,
            index
          ) => {
            const status =
              getHealthStatus(
                animal
              );

            const billa =
              getBilla(
                animal
              );

            const quantity =
              getQuantity(
                animal
              );

            const animalId =
              getRecordId(
                animal
              );

            const name =
              isPoultry(
                animal
              )
                ? (animal?.blockName
                    ? `${animal.blockName} • ${quantity || 0} birds`
                    : `${getCategory(
                        animal
                      )}${
                        quantity
                          ? ` • ${quantity} birds`
                          : ''
                      }`)
                : billa
                ? `${getCategory(
                    animal
                  )} • Billa ${billa}`
                : getDisplayName(
                    animal
                  );

            let title =
              'Health issue reported';

            let icon =
              '🟡';

            let priority =
              'Attention Required';

            if (
              status ===
              'Critical'
            ) {
              title =
                'Critical health issue';
              icon = '🚨';
              priority =
                'Critical';
            }

            if (
              status ===
              'Under Treatment'
            ) {
              title =
                'Animal under treatment';
              icon = '💊';
              priority =
                'Attention Required';
            }

            result.push({
              id:
                `animal-health-${animalId || index}`,

              type:
                'animal-health',

              title,

              subtitle:
                `${name} • ${status}`,

              status,

              priority,

              icon,

              date:
                animal?.updatedAt ||
                'Active',

              animal,

              animalId,

              source:
                animal,
            });
          }
        );

      return result;
    }, [
      alerts,
      livestockList,
      healthReports,
    ]);

  /* ============================================================
     SORT ALERTS BY PRIORITY
     ============================================================ */

  const priorityRank = {
    Critical: 1,
    'Attention Required': 2,
    Informational: 3,
    Active: 4,
  };

  const sortedAlerts =
    [...realAlerts].sort(
      (a, b) =>
        (
          priorityRank[
            a.priority
          ] || 9
        ) -
        (
          priorityRank[
            b.priority
          ] || 9
        )
    );

  /* ============================================================
     OPEN ALERT
     ============================================================ */

  const handleAlertClick = (
    alert
  ) => {
    const animal =
      alert?.animal;

    const animalId =
      alert?.animalId ||
      getRecordId(animal);

    /*
     * We pass the real animal/case identifier through
     * navigation state. The destination page can then
     * retrieve the complete backend record.
     */

    navigate(
      '/farmer/health-records',
      {
        state: {
          focusAnimalId:
            animalId ||
            null,

          animal:
            animal || null,

          alert:
            alert?.source ||
            null,

          from:
            'dashboard-alert',
        },
      }
    );
  };

  /* ============================================================
     RENDER
     ============================================================ */

  return (
    <div
      className="farmer-dashboard-layout"
      style={{
        background:
          '#F5FAF7',
        minHeight:
          '100vh',
      }}
    >
      <FarmerSidebar />

      <main
        className="farmer-main-content"
        style={{
          padding: '24px',
        }}
      >
        <DashboardHeader
          farmInfo={farmInfo}
          hasHealthAlerts={
            hasHealthAlerts
          }
        />

        {/* ======================================================
            SUMMARY CARDS
        ====================================================== */}

        <div
          className="farmer-summary-cards-grid"
          style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '20px',
            alignItems:
              'stretch',
            marginBottom:
              '28px',
          }}
        >
          <SummaryCard
            icon="🐄"
            title={t(
              'dashboard.totalLivestock',
              'Total Livestock'
            )}
            count={String(
              totalLivestock
            )}
            subtitle={t(
              'dashboard.registeredAnimals',
              'Registered animals'
            )}
            footerText={t(
              'dashboard.acrossAllSpecies',
              'Across all species'
            )}
            variant="green"
          />

          <SummaryCard
            icon="🟢"
            title={t(
              'dashboard.healthyAnimals',
              'Healthy Animals'
            )}
            count={String(
              healthyCount
            )}
            subtitle={
              totalLivestock >
              0
                ? t(
                    'dashboard.pctOfHerd',
                    '{pct}% of total herd',
                    {
                      pct:
                        healthyPercentage,
                    }
                  )
                : t(
                    'dashboard.noLivestockRegistered',
                    'No livestock registered'
                  )
            }
            progress={
              healthyPercentage
            }
            variant="emerald"
          />

          <SummaryCard
            icon="💊"
            title={t(
              'dashboard.underTreatment',
              'Under Treatment'
            )}
            count={String(
              treatmentCount
            )}
            subtitle={t(
              'dashboard.activeClinicalCare',
              'Active clinical care'
            )}
            badgeText={t(
              'dashboard.active',
              'Active'
            )}
            variant="orange"
          />

          <SummaryCard
            icon="💉"
            title={t(
              'dashboard.vaccinationsDue',
              'Vaccinations Due'
            )}
            count={String(
              vaccinationsDueCount
            )}
            subtitle={t(
              'dashboard.scheduledImmunizations',
              'Scheduled immunizations'
            )}
            badgeText={
              vaccinationsDueCount >
              0
                ? t(
                    'dashboard.due',
                    'Due'
                  )
                : t(
                    'dashboard.completed',
                    'Up to date'
                  )
            }
            variant="amber"
          />

          <SummaryCard
            icon="🚨"
            title={t(
              'dashboard.healthIssues',
              'Health Issues'
            )}
            count={String(
              healthIssuesCount
            )}
            subtitle={t(
              'dashboard.requiresAttention',
              'Requires attention'
            )}
            badgeText={t(
              'dashboard.active',
              'Active'
            )}
            variant="red"
          />
        </div>

        {/* ======================================================
            IMPORTANT ALERTS (FULL WIDTH)
        ====================================================== */}

        <div
          style={{
            marginBottom:
              '24px',
          }}
        >
          <div
            style={{
              marginBottom:
                '16px',
            }}
          >
            <h2
              style={{
                fontSize:
                  '1.25rem',
                fontWeight: 800,
                color:
                  '#0F172A',
                margin: 0,
              }}
            >
              {t(
                'dashboard.alertsInfoSectionTitle',
                'Important Alerts & Information'
              )}
            </h2>

            <p
              style={{
                fontSize:
                  '0.86rem',
                color:
                  '#64748B',
                margin:
                  '3px 0 0',
              }}
            >
              {t(
                'dashboard.alertsInfoSectionSub',
                'Stay informed about your farm health, vaccinations, and veterinary care.'
              )}
            </p>
          </div>

          <div
            style={{
              width: '100%',
              background:
                '#FFFFFF',
              border:
                '1px solid #DDE7E3',
              borderRadius:
                '16px',
              padding:
                '24px',
              boxShadow:
                '0 2px 8px rgba(15,23,42,0.04)',
              boxSizing:
                'border-box',
            }}
          >
            <div
              style={{
                display:
                  'flex',
                alignItems:
                  'center',
                justifyContent:
                  'space-between',
                marginBottom:
                  '16px',
                flexWrap:
                  'wrap',
                gap: '10px',
              }}
            >
              <div>
                <h3
                  style={{
                    fontSize:
                      '1.05rem',
                    fontWeight: 700,
                    color:
                      '#0F172A',
                    margin: 0,
                  }}
                >
                  {t(
                    'dashboard.importantAlertsTitle',
                    'Important Alerts'
                  )}
                </h3>

                <p
                  style={{
                    fontSize:
                      '0.82rem',
                    color:
                      '#64748B',
                    margin:
                      '2px 0 0',
                  }}
                >
                  {t(
                    'dashboard.importantAlertsSub',
                    'Issues that may need your attention'
                  )}
                </p>
              </div>

              {sortedAlerts.length >
                0 && (
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      '/farmer/alerts'
                    )
                  }
                  style={{
                    background:
                      '#ECFDF5',
                    color:
                      '#047857',
                    border:
                      '1px solid #A7F3D0',
                    borderRadius:
                      '10px',
                    padding:
                      '6px 14px',
                    fontSize:
                      '0.82rem',
                    fontWeight: 700,
                    cursor:
                      'pointer',
                  }}
                >
                  {t(
                    'dashboard.viewAllAlertsBtn',
                    'View All Alerts'
                  )}{' '}
                  →
                </button>
              )}
            </div>

            {sortedAlerts.length ===
            0 ? (
              <div
                style={{
                  background:
                    '#ECFDF5',
                  border:
                    '1px solid #A7F3D0',
                  borderRadius:
                    '12px',
                  padding:
                    '28px 20px',
                  textAlign:
                    'center',
                  margin:
                    '12px 0',
                }}
              >
                <span
                  style={{
                    fontSize:
                      '32px',
                    display:
                      'block',
                    marginBottom:
                      '6px',
                  }}
                >
                  ✅
                </span>

                <h4
                  style={{
                    fontSize:
                      '0.95rem',
                    fontWeight: 700,
                    color:
                      '#047857',
                    margin:
                      '0 0 4px',
                  }}
                >
                  {t(
                    'dashboard.noAlertsTitle',
                    'No Important Alerts'
                  )}
                </h4>

                <p
                  style={{
                    fontSize:
                      '0.84rem',
                    color:
                      '#059669',
                    margin: 0,
                  }}
                >
                  {t(
                    'dashboard.noAlertsSub',
                    'Your farm currently has no active health alerts.'
                  )}
                </p>
              </div>
            ) : (
              <div
                style={{
                  display:
                    'flex',
                  flexDirection:
                    'column',
                  gap: '12px',
                }}
              >
                {sortedAlerts
                  .slice(
                    0,
                    4
                  )
                  .map(
                    (
                      alert
                    ) => {
                      const isCritical =
                        alert.priority ===
                        'Critical';

                      const isAttention =
                        alert.priority ===
                        'Attention Required';

                      return (
                        <button
                          key={
                            alert.id
                          }
                          type="button"
                          onClick={() =>
                            handleAlertClick(
                              alert
                            )
                          }
                          style={{
                            width:
                              '100%',
                            display:
                              'flex',
                            alignItems:
                              'center',
                            justifyContent:
                              'space-between',
                            gap:
                              '16px',
                            padding:
                              '14px 18px',
                            background:
                              isCritical
                                ? '#FEF2F2'
                                : isAttention
                                ? '#FFFBEB'
                                : '#F8FAFC',
                            borderRadius:
                              '12px',
                            border:
                              `1px solid ${
                                isCritical
                                  ? '#FCA5A5'
                                  : isAttention
                                  ? '#FDE68A'
                                  : '#E2E8F0'
                              }`,
                            cursor:
                              'pointer',
                            textAlign:
                              'left',
                            transition:
                              'transform 0.15s ease, box-shadow 0.15s ease',
                          }}
                          onMouseEnter={(
                            event
                          ) => {
                            event.currentTarget.style.transform =
                              'translateY(-1px)';
                            event.currentTarget.style.boxShadow =
                              '0 4px 12px rgba(15,23,42,0.08)';
                          }}
                          onMouseLeave={(
                            event
                          ) => {
                            event.currentTarget.style.transform =
                              'translateY(0)';
                            event.currentTarget.style.boxShadow =
                              'none';
                          }}
                        >
                          <div
                            style={{
                              display:
                                'flex',
                              alignItems:
                                'center',
                              gap:
                                '14px',
                              minWidth: 0,
                            }}
                          >
                            <span
                              style={{
                                width:
                                  '38px',
                                height:
                                  '38px',
                                flexShrink: 0,
                                display:
                                  'flex',
                                alignItems:
                                  'center',
                                justifyContent:
                                  'center',
                                borderRadius:
                                  '10px',
                                background:
                                  '#FFFFFF',
                                fontSize:
                                  '1.2rem',
                              }}
                            >
                              {
                                alert.icon
                              }
                            </span>

                            <div
                              style={{
                                minWidth: 0,
                              }}
                            >
                              <strong
                                style={{
                                  fontSize:
                                    '0.88rem',
                                  color:
                                    '#0F172A',
                                  display:
                                    'block',
                                  marginBottom:
                                    '3px',
                                }}
                              >
                                {
                                  alert.title
                                }
                              </strong>

                              <span
                                style={{
                                  fontSize:
                                    '0.8rem',
                                  color:
                                    '#64748B',
                                  display:
                                    'block',
                                  lineHeight:
                                    1.4,
                                }}
                              >
                                {
                                  alert.subtitle
                                }
                              </span>

                              {alert.animal && (
                                <span
                                  style={{
                                    display:
                                      'inline-block',
                                    marginTop:
                                      '5px',
                                    fontSize:
                                      '0.72rem',
                                    fontWeight: 800,
                                    color:
                                      '#047857',
                                  }}
                                >
                                  View
                                  animal
                                  /
                                  case
                                  →
                                </span>
                              )}
                            </div>
                          </div>

                          <span
                            style={{
                              fontSize:
                                '0.72rem',
                              fontWeight: 800,
                              padding:
                                '4px 10px',
                              borderRadius:
                                '999px',
                              background:
                                isCritical
                                  ? '#FEE2E2'
                                  : '#FEF3C7',
                              color:
                                isCritical
                                  ? '#991B1B'
                                  : '#92400E',
                              whiteSpace:
                                'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            {
                              alert.status
                            }
                          </span>
                        </button>
                      );
                    }
                  )}
              </div>
            )}
          </div>
        </div>

        {/* ======================================================
            FARM HEALTH TIP
        ====================================================== */}

        <div
          style={{
            background:
              'linear-gradient(135deg, #ECFDF5 0%, #F0FDF4 100%)',
            border:
              '1px solid #A7F3D0',
            borderRadius:
              '14px',
            padding:
              '16px 20px',
            display:
              'flex',
            alignItems:
              'center',
            gap: '14px',
            boxShadow:
              '0 2px 6px rgba(5,150,105,0.06)',
          }}
        >
          <span
            style={{
              fontSize:
                '1.6rem',
            }}
          >
            💡
          </span>

          <div>
            <h4
              style={{
                fontSize:
                  '0.9rem',
                fontWeight:
                  800,
                color:
                  '#065F46',
                margin:
                  '0 0 2px',
              }}
            >
              {t(
                'dashboard.farmHealthTipTitle',
                "Today's Farm Health Tip"
              )}
            </h4>

            <p
              style={{
                fontSize:
                  '0.82rem',
                color:
                  '#047857',
                margin: 0,
                lineHeight:
                  1.4,
              }}
            >
              {t(
                'dashboard.farmHealthTipDesc',
                'Observe livestock daily for changes in appetite, behavior, movement, or visible symptoms. Early reporting helps veterinary teams respond faster.'
              )}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

/* ================================================================
   INFORMATION ITEM
   ================================================================ */

const InfoItem = ({
  icon,
  title,
  description,
}) => {
  return (
    <div
      style={{
        display:
          'flex',
        gap: '12px',
        padding: '10px',
        background:
          '#F8FAFC',
        border:
          '1px solid #F1F5F9',
        borderRadius:
          '10px',
      }}
    >
      <span
        style={{
          fontSize:
            '1.3rem',
          flexShrink: 0,
        }}
      >
        {icon}
      </span>

      <div>
        <strong
          style={{
            fontSize:
              '0.85rem',
            color:
              '#102A43',
            display:
              'block',
          }}
        >
          {title}
        </strong>

        <p
          style={{
            fontSize:
              '0.78rem',
            color:
              '#475569',
            margin:
              '2px 0 0',
            lineHeight:
              1.35,
          }}
        >
          {description}
        </p>
      </div>
    </div>
  );
};

export default FarmerDashboard;