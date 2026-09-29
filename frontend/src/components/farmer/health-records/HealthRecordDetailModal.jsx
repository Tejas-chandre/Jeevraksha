import React from 'react';
import CaseIntelligencePanel from '../../intelligence/CaseIntelligencePanel';

const HealthRecordDetailModal = ({
  record,
  onClose,
  onViewAnimalProfile,
}) => {
  if (!record) return null;

  const tag =
    record.animalTag ||
    record.tagNumber ||
    record.billaNumber ||
    '—';

  /*
    Health records use the canonical JR Case ID.
    farmerDataService.makeHealthRecord() sets both
    id and caseId from report.caseId.

    Mortality records should not request disease-risk
    intelligence through this health-issue panel.
  */
  const caseId =
    record.caseId ||
    (String(record.id || '').startsWith('JR-')
      ? record.id
      : '');

  const isHealthIssue =
    String(record.recordType || '')
      .trim()
      .toLowerCase() === 'health issue';

  const showIntelligence =
    isHealthIssue && Boolean(caseId);

  return (
    <div className="modal-backdrop-overlay">
      <div
        className="modal-content-card"
        style={{
          maxWidth: '760px',
          width: 'calc(100% - 32px)',
          maxHeight: '90vh',
        }}
      >
        {/* =====================================================
            MODAL HEADER
            ===================================================== */}
        <div
          className="modal-header-block flex-between"
          style={{
            borderBottom: '1px solid #f1f5f9',
            paddingBottom: '1rem',
          }}
        >
          <div>
            <span
              className="farm-id-badge"
              style={{
                marginBottom: '0.4rem',
                display: 'inline-block',
              }}
            >
              Record ID: {record.id}
            </span>

            <h3 className="modal-title">
              {record.recordType || 'Health'} Record Details
            </h3>

            <p className="modal-sub">
              {record.date} at {record.time}
            </p>
          </div>

          <button
            type="button"
            className="btn-close-modal"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* =====================================================
            MODAL BODY
            ===================================================== */}
        <div
          className="modal-form-body"
          style={{
            marginTop: '1rem',
            overflowY: 'auto',
          }}
        >
          {/* ===================================================
              ANIMAL BANNER
              =================================================== */}
          <div
            className="record-detail-animal-banner flex-between"
            style={{
              background: '#f8fafc',
              padding: '1rem',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              marginBottom: '1.25rem',
            }}
          >
            <div>
              <strong
                style={{
                  fontSize: '1.1rem',
                  color: '#102A43',
                  display: 'block',
                }}
              >
                {record.animalName ||
                  record.animalId ||
                  record.category ||
                  'Livestock group'}
              </strong>

              <span
                style={{
                  fontSize: '0.82rem',
                  color: '#64748b',
                }}
              >
                Billa / Tag: {tag} • Species:{' '}
                {record.species ||
                  record.category ||
                  'Livestock'}{' '}
                • {record.gender || 'Gender not recorded'} •{' '}
                {record.age || 'Age not recorded'}
              </span>
            </div>

            {onViewAnimalProfile &&
              (record._recordId || record.animalId) && (
                <button
                  type="button"
                  className="btn-link-action"
                  onClick={() => {
                    onClose();
                    onViewAnimalProfile(record);
                  }}
                >
                  View Profile →
                </button>
              )}
          </div>

          {/* ===================================================
              EXISTING RECORD INFORMATION
              =================================================== */}
          <div
            className="modal-detail-fields-grid"
            style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1rem',
            }}
          >
            <div className="detail-field">
              <span className="detail-field-lbl">
                Record Type
              </span>

              <strong className="detail-field-val">
                {record.recordType || '—'}
              </strong>
            </div>

            <div className="detail-field">
              <span className="detail-field-lbl">
                Status
              </span>

              <strong className="detail-field-val">
                {record.status || 'Active'}
              </strong>
            </div>

            <div className="detail-field">
              <span className="detail-field-lbl">
                Details
              </span>

              <span className="detail-field-val">
                {record.details ||
                  record.issue ||
                  '—'}
              </span>
            </div>

            <div className="detail-field">
              <span className="detail-field-lbl">
                Recorded By
              </span>

              <span className="detail-field-val">
                {record.recordedBy || 'Farmer'}
              </span>
            </div>

            {record.diagnosis && (
              <div
                className="detail-field"
                style={{
                  gridColumn: '1 / -1',
                }}
              >
                <span className="detail-field-lbl">
                  Diagnosis / Cause
                </span>

                <strong className="detail-field-val">
                  {record.diagnosis}
                </strong>
              </div>
            )}

            {record.symptoms?.length > 0 && (
              <div
                className="detail-field"
                style={{
                  gridColumn: '1 / -1',
                }}
              >
                <span className="detail-field-lbl">
                  Symptoms
                </span>

                <span className="detail-field-val">
                  {Array.isArray(record.symptoms)
                    ? record.symptoms
                        .map(
                          (s) =>
                            s?.label || s
                        )
                        .join(', ')
                    : record.symptoms}
                </span>
              </div>
            )}

            {record.notes && (
              <div
                className="detail-field"
                style={{
                  gridColumn: '1 / -1',
                }}
              >
                <span className="detail-field-lbl">
                  Additional Notes
                </span>

                <p
                  style={{
                    fontSize: '0.88rem',
                    color: '#475569',
                    marginTop: '0.2rem',
                  }}
                >
                  {record.notes}
                </p>
              </div>
            )}
          </div>

          {/* ===================================================
              JEEVRAKSHA AI / INTELLIGENCE
              =================================================== */}
          {showIntelligence && (
            <div
              style={{
                marginTop: '1.5rem',
                paddingTop: '1.25rem',
                borderTop: '1px solid #E2E8F0',
              }}
            >
              <div
                style={{
                  marginBottom: '0.9rem',
                }}
              >
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 900,
                    letterSpacing: '0.06em',
                    color: '#059669',
                  }}
                >
                  JEEVRAKSHA INTELLIGENCE
                </div>

                <div
                  style={{
                    marginTop: '3px',
                    fontSize: '18px',
                    fontWeight: 900,
                    color: '#102A43',
                  }}
                >
                  AI-assisted health assessment
                </div>

                <div
                  style={{
                    marginTop: '3px',
                    fontSize: '12px',
                    color: '#64748B',
                  }}
                >
                  Case ID: {caseId}
                </div>
              </div>

              <CaseIntelligencePanel
                caseId={caseId}
                animalId={record.animalId || ''}
              />
            </div>
          )}

          {/* ===================================================
              FOOTER
              =================================================== */}
          <div
            className="modal-footer-actions"
            style={{
              marginTop: '1.5rem',
              textAlign: 'right',
            }}
          >
            <button
              type="button"
              className="btn-modal-cancel"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthRecordDetailModal;