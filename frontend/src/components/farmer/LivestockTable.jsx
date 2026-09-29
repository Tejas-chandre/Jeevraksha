import React, { useMemo } from 'react';

/**
 * JeevRaksha - Farmer Livestock Table
 *
 * Responsibilities:
 * - Display livestock received from backend/MongoDB
 * - Support cattle, buffalo, goat, sheep and poultry
 * - Display Billa/Tag for individual animals
 * - Display quantity for poultry/flock records
 * - Show health status
 * - View / Edit / Delete actions
 * - Never create fake frontend records
 */

const LivestockTable = ({
  items = [],
  livestockList = [],
  onAddClick,
  onViewProfile,
  onEdit,
  onDelete,
}) => {
  /*
   * Support both prop names so older Farmer components
   * do not immediately break.
   */
  const records = useMemo(() => {
    if (Array.isArray(items)) return items;
    if (Array.isArray(livestockList)) return livestockList;
    return [];
  }, [items, livestockList]);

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
    const species = getSpecies(animal).toLowerCase();

    if (
      species.includes('cow') ||
      species.includes('cattle')
    ) {
      return 'Cattle';
    }

    if (
      species.includes('buffalo') ||
      species.includes('buffaloes')
    ) {
      return 'Buffalo';
    }

    if (species.includes('goat')) {
      return 'Goat';
    }

    if (species.includes('sheep')) {
      return 'Sheep';
    }

    if (
      species.includes('poultry') ||
      species.includes('chicken') ||
      species.includes('hen') ||
      species.includes('bird')
    ) {
      return 'Poultry';
    }

    return animal?.category || 'Other';
  };

  const isPoultry = (animal) => {
    const category = getCategory(animal).toLowerCase();

    return (
      category === 'poultry' ||
      category === 'chicken' ||
      category === 'hen' ||
      category === 'bird'
    );
  };

  const getBilla = (animal) => {
    return (
      animal?.billaNumber ||
      animal?.billa ||
      animal?.tagNumber ||
      animal?.tag ||
      animal?.earTag ||
      animal?.earTagNumber ||
      null
    );
  };

  const getQuantity = (animal) => {
    return (
      animal?.quantity ??
      animal?.count ??
      animal?.flockCount ??
      animal?.numberOfBirds ??
      0
    );
  };

  const getBreed = (animal) => {
    return (
      animal?.breed ||
      animal?.breedName ||
      'Not specified'
    );
  };

  const getGender = (animal) => {
    if (isPoultry(animal)) {
      return '—';
    }

    return (
      animal?.gender ||
      animal?.sex ||
      'Not specified'
    );
  };

  const getAge = (animal) => {
    if (isPoultry(animal)) {
      const quantity = getQuantity(animal);

      return quantity
        ? `${quantity} birds`
        : 'Flock';
    }

    if (animal?.age !== undefined && animal?.age !== null) {
      return `${animal.age} ${
        animal.ageUnit || 'years'
      }`;
    }

    if (animal?.ageRange) {
      return animal.ageRange;
    }

    if (animal?.ageGroup) {
      return animal.ageGroup;
    }

    return 'Not specified';
  };

  const getDisplayName = (animal) => {
    if (isPoultry(animal)) {
      const block = animal?.blockName || animal?.blockId || animal?.block || '';
      const qty = getQuantity(animal);
      if (block) {
        return `${block} — ${qty} birds`;
      }
      return (
        animal?.flockName ||
        animal?.batchName ||
        (qty ? `Flock — ${qty} birds` : 'Poultry flock')
      );
    }

    return (
      animal?.name ||
      getCategory(animal)
    );
  };

  const getRecordIdentifier = (animal) => {
    /*
     * _recordId is the MongoDB/backend record identifier.
     */
    return (
      animal?._recordId ||
      animal?.recordId ||
      animal?._id ||
      animal?.id ||
      null
    );
  };

  const getHealthStatus = (animal) => {
    const status =
      animal?.healthStatus ||
      animal?.healthCondition ||
      animal?.status ||
      'Healthy';

    return String(status);
  };

  const getHealthClass = (status) => {
    const value =
      String(status).toLowerCase();

    if (
      value.includes('critical') ||
      value.includes('urgent') ||
      value.includes('severe')
    ) {
      return 'critical';
    }

    if (
      value.includes('treatment') ||
      value.includes('sick') ||
      value.includes('ill') ||
      value.includes('warning')
    ) {
      return 'treatment';
    }

    if (
      value.includes('recover') ||
      value.includes('observation')
    ) {
      return 'observation';
    }

    return 'healthy';
  };

  const getUpdatedDate = (animal) => {
    const date =
      animal?.updatedAt ||
      animal?.lastUpdated ||
      animal?.createdAt;

    if (!date) {
      return 'Not available';
    }

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return String(date);
    }

    return parsed.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getSpeciesIcon = (animal) => {
    switch (getCategory(animal)) {
      case 'Cattle':
        return '🐄';

      case 'Buffalo':
        return '🐃';

      case 'Goat':
        return '🐐';

      case 'Sheep':
        return '🐑';

      case 'Poultry':
        return '🐔';

      default:
        return '🐾';
    }
  };

  /* ============================================================
     EMPTY STATE
     ============================================================ */

  if (records.length === 0) {
    return (
      <section
        style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '16px',
          padding: '56px 24px',
          textAlign: 'center',
          boxShadow:
            '0 2px 8px rgba(15, 23, 42, 0.03)',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '18px',
            background: '#ECFDF5',
            margin: '0 auto 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '30px',
          }}
        >
          🐄
        </div>

        <h3
          style={{
            margin: '0 0 6px',
            color: '#102A43',
            fontSize: '1.05rem',
            fontWeight: 800,
          }}
        >
          No livestock registered yet
        </h3>

        <p
          style={{
            margin: '0 auto 20px',
            maxWidth: '430px',
            color: '#64748B',
            fontSize: '0.86rem',
            lineHeight: 1.6,
          }}
        >
          Add your cattle, buffalo, goats, sheep or
          poultry to start managing your farm health
          records.
        </p>

        {onAddClick && (
          <button
            type="button"
            onClick={onAddClick}
            style={{
              border: 'none',
              borderRadius: '10px',
              background: '#059669',
              color: '#FFFFFF',
              padding: '11px 18px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            + Add Livestock
          </button>
        )}
      </section>
    );
  }

  /* ============================================================
     TABLE
     ============================================================ */

  return (
    <section
      style={{
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow:
          '0 2px 8px rgba(15, 23, 42, 0.03)',
      }}
    >
      {/* Desktop table */}
      <div
        style={{
          width: '100%',
          overflowX: 'auto',
        }}
      >
        <table
          style={{
            width: '100%',
            minWidth: '1080px',
            borderCollapse: 'collapse',
            tableLayout: 'fixed',
          }}
        >
          <colgroup>
            <col style={{ width: '14%' }} />
            <col style={{ width: '17%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '12%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '12%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '6%' }} />
          </colgroup>

          <thead>
            <tr
              style={{
                background: '#F8FAFC',
                borderBottom:
                  '1px solid #E2E8F0',
              }}
            >
              {[
                'ID / BILLA',
                'ANIMAL',
                'CATEGORY',
                'BREED',
                'GENDER',
                'AGE / COUNT',
                'HEALTH STATUS',
                'UPDATED',
                'ACTION',
              ].map((heading) => (
                <th
                  key={heading}
                  style={{
                    padding:
                      '14px 12px',
                    textAlign: 'left',
                    color: '#64748B',
                    fontSize:
                      '0.7rem',
                    fontWeight: 800,
                    letterSpacing:
                      '0.025em',
                    whiteSpace:
                      'nowrap',
                  }}
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {records.map((animal, index) => {
              const category =
                getCategory(animal);

              const status =
                getHealthStatus(animal);

              const statusClass =
                getHealthClass(status);

              const billa =
                getBilla(animal);

              const recordId =
                getRecordIdentifier(
                  animal
                );

              return (
                <tr
                  key={
                    recordId ||
                    `${category}-${index}`
                  }
                  style={{
                    borderBottom:
                      '1px solid #EEF2F6',
                    transition:
                      'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background =
                      '#FAFCFB';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background =
                      '#FFFFFF';
                  }}
                >
                  {/* =================================================
                      ID / BILLA
                  ================================================== */}

                  <td
                    style={{
                      padding: '15px 12px',
                      verticalAlign: 'middle',
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.7rem',
                        color: '#64748B',
                        fontWeight: 600,
                        marginBottom: '2px',
                      }}
                    >
                      Animal ID
                    </div>
                    <div
                      style={{
                        fontWeight: 700,
                        color: '#102A43',
                        fontSize: '0.78rem',
                        fontFamily: 'monospace, sans-serif',
                        overflowWrap: 'anywhere',
                        wordBreak: 'break-word',
                        lineHeight: 1.3,
                      }}
                    >
                      {recordId ? String(recordId) : '—'}
                    </div>

                    {billa && (
                      <div
                        style={{
                          marginTop: '6px',
                          color: '#047857',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          overflowWrap: 'anywhere',
                          wordBreak: 'break-word',
                        }}
                      >
                        Tag ID: {billa}
                      </div>
                    )}

                    {!billa &&
                      !isPoultry(
                        animal
                      ) && (
                        <div
                          style={{
                            marginTop:
                              '4px',
                            color:
                              '#94A3B8',
                            fontSize:
                              '0.7rem',
                          }}
                        >
                          Billa not
                          available
                        </div>
                      )}
                  </td>

                  {/* =================================================
                      ANIMAL
                  ================================================== */}

                  <td
                    style={{
                      padding:
                        '15px 12px',
                    }}
                  >
                    <div
                      style={{
                        display:
                          'flex',
                        alignItems:
                          'center',
                        gap: '10px',
                      }}
                    >
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          flexShrink: 0,
                          borderRadius:
                            '10px',
                          background:
                            '#F0FDF4',
                          display:
                            'flex',
                          alignItems:
                            'center',
                          justifyContent:
                            'center',
                          fontSize:
                            '21px',
                        }}
                      >
                        {getSpeciesIcon(
                          animal
                        )}
                      </div>

                      <div
                        style={{
                          minWidth: 0,
                        }}
                      >
                        <div
                          style={{
                            fontWeight:
                              800,
                            color:
                              '#102A43',
                            fontSize:
                              '0.84rem',
                          }}
                        >
                          {getDisplayName(
                            animal
                          )}
                        </div>

                        {animal?.name &&
                          getDisplayName(
                            animal
                          ) !==
                            category && (
                            <div
                              style={{
                                marginTop:
                                  '2px',
                                color:
                                  '#64748B',
                                fontSize:
                                  '0.7rem',
                              }}
                            >
                              Individual
                              animal
                            </div>
                          )}

                        {isPoultry(
                          animal
                        ) && (
                          <div
                            style={{
                              marginTop:
                                '2px',
                              color:
                                '#64748B',
                              fontSize:
                                '0.7rem',
                            }}
                          >
                            Flock / batch
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* =================================================
                      CATEGORY
                  ================================================== */}

                  <td
                    style={{
                      padding:
                        '15px 12px',
                    }}
                  >
                    <span
                      style={{
                        display:
                          'inline-flex',
                        alignItems:
                          'center',
                        padding:
                          '5px 9px',
                        borderRadius:
                          '8px',
                        background:
                          '#F1F5F9',
                        color:
                          '#334155',
                        fontSize:
                          '0.72rem',
                        fontWeight:
                          700,
                        whiteSpace:
                          'nowrap',
                      }}
                    >
                      {category}
                    </span>
                  </td>

                  {/* =================================================
                      BREED
                  ================================================== */}

                  <td
                    style={{
                      padding:
                        '15px 12px',
                      color: '#475569',
                      fontSize:
                        '0.78rem',
                    }}
                  >
                    {getBreed(
                      animal
                    )}
                  </td>

                  {/* =================================================
                      GENDER
                  ================================================== */}

                  <td
                    style={{
                      padding:
                        '15px 12px',
                      color: '#475569',
                      fontSize:
                        '0.78rem',
                    }}
                  >
                    {getGender(
                      animal
                    )}
                  </td>

                  {/* =================================================
                      AGE / COUNT
                  ================================================== */}

                  <td
                    style={{
                      padding:
                        '15px 12px',
                      color: '#475569',
                      fontSize:
                        '0.78rem',
                    }}
                  >
                    {getAge(
                      animal
                    )}
                  </td>

                  {/* =================================================
                      HEALTH STATUS
                  ================================================== */}

                  <td
                    style={{
                      padding:
                        '15px 12px',
                    }}
                  >
                    <HealthBadge
                      status={status}
                      statusClass={
                        statusClass
                      }
                    />
                  </td>

                  {/* =================================================
                      UPDATED
                  ================================================== */}

                  <td
                    style={{
                      padding:
                        '15px 12px',
                      color: '#64748B',
                      fontSize:
                        '0.72rem',
                    }}
                  >
                    {getUpdatedDate(
                      animal
                    )}
                  </td>

                  {/* =================================================
                      ACTION
                  ================================================== */}

                  <td
                    style={{
                      padding:
                        '15px 12px',
                      verticalAlign:
                        'middle',
                    }}
                  >
                    <div
                      style={{
                        display:
                          'flex',
                        alignItems:
                          'center',
                        justifyContent:
                          'flex-start',
                        gap: '6px',
                      }}
                    >
                      {onViewProfile && (
                        <button
                          type="button"
                          title="View profile"
                          aria-label={`View ${getDisplayName(
                            animal
                          )}`}
                          onClick={() =>
                            onViewProfile(
                              animal
                            )
                          }
                          style={actionButtonStyle(
                            'view'
                          )}
                        >
                          View
                        </button>
                      )}

                      {onEdit && (
                        <button
                          type="button"
                          title="Edit livestock"
                          aria-label={`Edit ${getDisplayName(
                            animal
                          )}`}
                          onClick={() =>
                            onEdit(
                              animal
                            )
                          }
                          style={actionButtonStyle(
                            'edit'
                          )}
                        >
                          Edit
                        </button>
                      )}

                      {onDelete && (
                        <button
                          type="button"
                          title="Delete livestock"
                          aria-label={`Delete ${getDisplayName(
                            animal
                          )}`}
                          onClick={() =>
                            onDelete(
                              animal
                            )
                          }
                          style={actionButtonStyle(
                            'delete'
                          )}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ============================================================
          TABLE FOOTER
      ============================================================ */}

      <div
        style={{
          borderTop:
            '1px solid #E2E8F0',
          background: '#FAFCFB',
          padding:
            '11px 16px',
          display:
            'flex',
          alignItems:
            'center',
          justifyContent:
            'space-between',
          gap: '12px',
        }}
      >
        <span
          style={{
            color: '#64748B',
            fontSize:
              '0.75rem',
          }}
        >
          Showing{' '}
          <strong
            style={{
              color:
                '#334155',
            }}
          >
            {records.length}
          </strong>{' '}
          registered{' '}
          {records.length === 1
            ? 'record'
            : 'records'}
        </span>

        {onAddClick && (
          <button
            type="button"
            onClick={onAddClick}
            style={{
              border: 'none',
              background:
                'transparent',
              color: '#059669',
              fontSize:
                '0.78rem',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            + Add livestock
          </button>
        )}
      </div>
    </section>
  );
};

/* ================================================================
   HEALTH BADGE
   ================================================================ */

const HealthBadge = ({
  status,
  statusClass,
}) => {
  const styles = {
    healthy: {
      background: '#ECFDF5',
      border: '#A7F3D0',
      color: '#047857',
      dot: '#10B981',
    },

    treatment: {
      background: '#FFF7ED',
      border: '#FED7AA',
      color: '#C2410C',
      dot: '#F59E0B',
    },

    critical: {
      background: '#FEF2F2',
      border: '#FECACA',
      color: '#B91C1C',
      dot: '#EF4444',
    },

    observation: {
      background: '#EFF6FF',
      border: '#BFDBFE',
      color: '#1D4ED8',
      dot: '#3B82F6',
    },
  };

  const style =
    styles[statusClass] ||
    styles.healthy;

  return (
    <span
      style={{
        display:
          'inline-flex',
        alignItems:
          'center',
        gap: '6px',
        border:
          `1px solid ${style.border}`,
        background:
          style.background,
        color:
          style.color,
        borderRadius:
          '999px',
        padding:
          '5px 9px',
        fontSize:
          '0.68rem',
        fontWeight:
          800,
        whiteSpace:
          'nowrap',
      }}
    >
      <span
        style={{
          width: '6px',
          height: '6px',
          borderRadius:
            '50%',
          background:
            style.dot,
        }}
      />

      {status}
    </span>
  );
};

/* ================================================================
   ACTION BUTTON STYLE
   ================================================================ */

const actionButtonStyle = (
  type
) => {
  const styles = {
    view: {
      color: '#047857',
      background: '#ECFDF5',
      border: '#A7F3D0',
    },

    edit: {
      color: '#1D4ED8',
      background: '#EFF6FF',
      border: '#BFDBFE',
    },

    delete: {
      color: '#B91C1C',
      background: '#FEF2F2',
      border: '#FECACA',
    },
  };

  const style =
    styles[type] ||
    styles.view;

  return {
    border:
      `1px solid ${style.border}`,
    background:
      style.background,
    color:
      style.color,
    borderRadius:
      '7px',
    padding:
      '5px 8px',
    fontSize:
      '0.66rem',
    fontWeight:
      800,
    cursor:
      'pointer',
    transition:
      'all 0.15s ease',
  };
};

export default LivestockTable;