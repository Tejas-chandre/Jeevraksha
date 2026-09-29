import React from 'react';

const tone = {
  HIGH: { bg: '#FEF2F2', border: '#FCA5A5', ink: '#991B1B' },
  MEDIUM: { bg: '#FFFBEB', border: '#FCD34D', ink: '#92400E' },
  LOW: { bg: '#ECFDF5', border: '#A7F3D0', ink: '#065F46' },
  INCONCLUSIVE: { bg: '#F8FAFC', border: '#CBD5E1', ink: '#475569' },
};

const mlTone = {
  HIGH: { bg: '#FEF2F2', border: '#FCA5A5', ink: '#991B1B' },
  MEDIUM: { bg: '#FFFBEB', border: '#FCD34D', ink: '#92400E' },
  LOW: { bg: '#ECFDF5', border: '#A7F3D0', ink: '#065F46' },
  INCONCLUSIVE: { bg: '#F8FAFC', border: '#CBD5E1', ink: '#475569' },
};

function formatDiseaseName(value) {
  if (!value) return 'Inconclusive';

  return String(value)
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatPercentage(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return '—';

  return `${Math.round(number * 100)}%`;
}

function formatSignal(signal) {
  return String(signal || '')
    .replaceAll('-', ' ')
    .replaceAll('_', ' ');
}

export default function RiskExplanationCard({ risk }) {
  if (!risk) return null;

  const style = tone[risk.priority] || tone.INCONCLUSIVE;

  const reasons =
    risk.explanation?.reasons ||
    risk.positiveEvidence ||
    [];

  const missing =
    risk.explanation?.missingEvidence ||
    risk.missingEvidence ||
    [];

  const ml = risk.modelSignals?.diseaseRiskML || null;

  const mlRisk = ml?.risk || 'INCONCLUSIVE';
  const mlStyle = mlTone[mlRisk] || mlTone.INCONCLUSIVE;

  const probabilities = ml?.probabilities
    ? Object.entries(ml.probabilities)
        .sort(([, a], [, b]) => Number(b) - Number(a))
        .slice(0, 3)
    : [];

  return (
    <div style={{ display: 'grid', gap: 14 }}>

      {/* ======================================================
          EXPLAINABLE RISK ENGINE
          ====================================================== */}
      <section
        style={{
          background: style.bg,
          border: `1px solid ${style.border}`,
          borderRadius: 14,
          padding: 16,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 900,
                color: style.ink,
                letterSpacing: '.04em',
              }}
            >
              EXPLAINABLE RISK
            </div>

            <div
              style={{
                fontSize: 20,
                fontWeight: 900,
                color: style.ink,
              }}
            >
              {risk.priority || 'INCONCLUSIVE'} PRIORITY
            </div>
          </div>

          <div
            style={{
              textAlign: 'right',
              color: style.ink,
            }}
          >
            <strong>
              {Number.isFinite(Number(risk.score))
                ? `${risk.score}/100`
                : '—'}
            </strong>

            <div style={{ fontSize: 12 }}>
              Confidence{' '}
              {Number.isFinite(Number(risk.confidence))
                ? `${Math.round(risk.confidence * 100)}%`
                : '—'}
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 12,
            display: 'grid',
            gap: 8,
          }}
        >
          {reasons.slice(0, 6).map((reason, index) => (
            <div
              key={`${reason.signal || 'reason'}-${index}`}
              style={{
                fontSize: 13,
                color: '#334155',
              }}
            >
              ✓{' '}
              {reason.signal
                ? `${formatSignal(reason.signal)}${
                    reason.points != null
                      ? ` (+${Math.round(reason.points)})`
                      : ''
                  }`
                : String(reason)}
            </div>
          ))}

          {missing.slice(0, 4).map((item, index) => (
            <div
              key={`${String(item)}-${index}`}
              style={{
                fontSize: 13,
                color: '#64748B',
              }}
            >
              ○ Missing: {String(item)}
            </div>
          ))}
        </div>

        <p
          style={{
            margin: '12px 0 0',
            fontSize: 13,
            fontWeight: 700,
            color: '#0F172A',
          }}
        >
          {risk.recommendedNextAction ||
            risk.explanation?.recommendedNextAction}
        </p>

        <div
          style={{
            marginTop: 8,
            fontSize: 11,
            color: '#64748B',
          }}
        >
          Decision support only — this prioritization does not confirm a
          diagnosis.
        </div>
      </section>


      {/* ======================================================
          DISEASE-RISK ML MODEL
          ====================================================== */}
      {ml && (
        <section
          style={{
            background: '#FFFFFF',
            border: `1px solid ${mlStyle.border}`,
            borderRadius: 14,
            padding: 16,
            boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              alignItems: 'flex-start',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 900,
                  color: '#475569',
                  letterSpacing: '.04em',
                }}
              >
                AI DISEASE-RISK ASSESSMENT
              </div>

              <div
                style={{
                  marginTop: 4,
                  fontSize: 20,
                  fontWeight: 900,
                  color: '#0F172A',
                }}
              >
                {formatDiseaseName(ml.predictedDisease)}
              </div>

              <div
                style={{
                  marginTop: 3,
                  fontSize: 12,
                  color: '#64748B',
                }}
              >
                Preliminary machine-learning assessment
              </div>
            </div>

            <div
              style={{
                background: mlStyle.bg,
                border: `1px solid ${mlStyle.border}`,
                borderRadius: 10,
                padding: '8px 12px',
                textAlign: 'right',
                minWidth: 110,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: mlStyle.ink,
                }}
              >
                AI RISK
              </div>

              <div
                style={{
                  marginTop: 2,
                  fontSize: 17,
                  fontWeight: 900,
                  color: mlStyle.ink,
                }}
              >
                {mlRisk}
              </div>
            </div>
          </div>


          {/* ML Metrics */}
          <div
            style={{
              marginTop: 14,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: 10,
            }}
          >
            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 10,
                padding: 11,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: '#64748B',
                  fontWeight: 700,
                }}
              >
                CONFIDENCE
              </div>

              <div
                style={{
                  marginTop: 3,
                  fontSize: 18,
                  fontWeight: 900,
                  color: '#0F172A',
                }}
              >
                {formatPercentage(ml.confidence)}
              </div>
            </div>

            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 10,
                padding: 11,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: '#64748B',
                  fontWeight: 700,
                }}
              >
                SENSOR DATA
              </div>

              <div
                style={{
                  marginTop: 3,
                  fontSize: 15,
                  fontWeight: 900,
                  color: '#0F172A',
                }}
              >
                {ml.telemetryAvailable ? 'Available' : 'Not available'}
              </div>
            </div>

            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 10,
                padding: 11,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: '#64748B',
                  fontWeight: 700,
                }}
              >
                MODEL STATUS
              </div>

              <div
                style={{
                  marginTop: 3,
                  fontSize: 15,
                  fontWeight: 900,
                  color: '#0F172A',
                }}
              >
                {ml.state || ml.status || 'Available'}
              </div>
            </div>
          </div>


          {/* Top disease probabilities */}
          {probabilities.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 900,
                  color: '#334155',
                  marginBottom: 8,
                }}
              >
                TOP MODEL PROBABILITIES
              </div>

              <div
                style={{
                  display: 'grid',
                  gap: 7,
                }}
              >
                {probabilities.map(([disease, probability]) => (
                  <div
                    key={disease}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        width: 125,
                        fontSize: 12,
                        fontWeight: 700,
                        color: '#475569',
                      }}
                    >
                      {formatDiseaseName(disease)}
                    </div>

                    <div
                      style={{
                        flex: 1,
                        height: 7,
                        background: '#E2E8F0',
                        borderRadius: 999,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(100, Number(probability) * 100)
                          )}%`,
                          height: '100%',
                          background: '#64748B',
                          borderRadius: 999,
                        }}
                      />
                    </div>

                    <div
                      style={{
                        width: 45,
                        textAlign: 'right',
                        fontSize: 12,
                        fontWeight: 800,
                        color: '#334155',
                      }}
                    >
                      {formatPercentage(probability)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}


          {/* Missing telemetry */}
          {Array.isArray(ml.missingTelemetry) &&
            ml.missingTelemetry.length > 0 && (
              <div
                style={{
                  marginTop: 12,
                  padding: 10,
                  borderRadius: 9,
                  background: '#F8FAFC',
                  color: '#64748B',
                  fontSize: 12,
                }}
              >
                <strong>Sensor information:</strong>{' '}
                {ml.missingTelemetry.join(', ')} not available for this
                assessment.
              </div>
            )}


          {/* Validation warning */}
          <div
            style={{
              marginTop: 14,
              padding: 11,
              borderRadius: 10,
              background: '#FFF7ED',
              border: '1px solid #FED7AA',
              color: '#9A3412',
              fontSize: 12,
              lineHeight: 1.5,
            }}
          >
            <strong>Prototype / decision-support notice:</strong>{' '}
            {ml.validation === 'DEMO_ONLY'
              ? 'This disease-risk model currently uses synthetic training data and is not clinically validated. It supports prioritization only and does not confirm a diagnosis.'
              : 'This AI assessment is decision support only and does not confirm a diagnosis.'}
          </div>

          {/* Model name */}
          {ml.model && (
            <div
              style={{
                marginTop: 8,
                fontSize: 10,
                color: '#94A3B8',
              }}
            >
              Model: {ml.model}
            </div>
          )}
        </section>
      )}
    </div>
  );
}