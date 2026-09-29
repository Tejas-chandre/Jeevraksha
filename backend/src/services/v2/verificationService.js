const RiskResult = require('../../models/RiskResult');
const { appendCaseTimeline, transitionCase, getCaseForUser } = require('./caseService');
const { createHealthEvent } = require('./healthEventService');
const { writeAudit } = require('../integrationService');
const { clean } = require('./domainUtils');
const { canonicalRole, CANONICAL_ROLES } = require('./permissionService');

const ACTIONS = ['VERIFY', 'REJECT', 'REQUEST_VISIT', 'REQUEST_SAMPLE', 'ESCALATE', 'MARK_INCONCLUSIVE'];

const verifyRisk = async ({ caseId, riskId = '', actor, action, reason = '', evidence = {}, previousRisk = null }) => {
  const role = canonicalRole(actor?.role);
  if (![CANONICAL_ROLES.VETERINARIAN, CANONICAL_ROLES.SYSTEM].includes(role)) {
    throw Object.assign(new Error('Clinical risk verification is restricted to an authorized Veterinarian.'), { statusCode: 403, code: 'CLINICAL_VERIFICATION_FORBIDDEN' });
  }
  const normalized = clean(action).toUpperCase();
  if (!ACTIONS.includes(normalized)) throw Object.assign(new Error(`action must be one of ${ACTIONS.join(', ')}.`), { statusCode: 400, code: 'INVALID_VERIFICATION_ACTION' });
  const found = await getCaseForUser(actor, caseId);
  if (!found.record) throw Object.assign(new Error('Case not found.'), { statusCode: 404, code: 'CASE_NOT_FOUND' });
  if (!found.allowed) throw Object.assign(new Error('You are not authorized for this case.'), { statusCode: 403, code: 'CASE_ACCESS_DENIED' });

  const risk = riskId ? await RiskResult.findOne({ riskId, caseId }) : await RiskResult.findOne({ caseId }).sort({ createdAt: -1 });
  if (!risk) throw Object.assign(new Error('Risk result not found.'), { statusCode: 404, code: 'RISK_NOT_FOUND' });

  // Lifecycle validation happens before the verification result is persisted so
  // a rejected status transition cannot leave the RiskResult and Case disagreeing.
  const statusMap = { VERIFY: 'VERIFIED', REQUEST_SAMPLE: 'SAMPLE_REQUESTED', REQUEST_VISIT: 'FIELD_REVIEW' };
  if (statusMap[normalized]) {
    await transitionCase({
      caseId,
      actor,
      nextStatus: statusMap[normalized],
      reason: reason || `Veterinary verification action: ${normalized}`,
      eventKey: `risk:${risk.riskId}:verification:${normalized}`,
      eventType: `RISK_${normalized}`,
      stage: normalized === 'VERIFY' ? 'Veterinary verification' : normalized === 'REQUEST_SAMPLE' ? 'Sample requested' : 'Field review requested',
      objectType: 'RiskResult',
      objectId: risk.riskId,
      metadata: { riskId: risk.riskId, action: normalized },
    });
  } else {
    await appendCaseTimeline({
      caseId,
      actor,
      stage: normalized === 'ESCALATE' ? 'Veterinary escalation requested' : 'Veterinary verification',
      eventKey: `risk:${risk.riskId}:verification:${normalized}`,
      eventType: `RISK_${normalized}`,
      details: `${normalized}: ${clean(reason) || 'No additional reason supplied.'}`,
      objectType: 'RiskResult',
      objectId: risk.riskId,
      metadata: { riskId: risk.riskId, action: normalized, evidence },
    });
  }

  const state = normalized === 'VERIFY' ? 'VERIFIED'
    : normalized === 'REJECT' ? 'REJECTED'
      : normalized === 'MARK_INCONCLUSIVE' ? 'INCONCLUSIVE'
        : risk.verificationStatus;
  risk.verificationStatus = state;
  risk.verifiedBy = actor._id;
  risk.verifiedAt = new Date();
  risk.verificationReason = clean(reason);
  await risk.save();

  if (normalized === 'ESCALATE') {
    const { createAlert } = require('./alertService');
    await createAlert({
      actor,
      type: 'VETERINARY_ESCALATION',
      severity: risk.priority === 'HIGH' ? 'HIGH' : 'MEDIUM',
      title: 'Veterinary case escalation',
      message: `Case ${caseId} requires government surveillance review. ${clean(reason)}`.trim(),
      caseId,
      animalId: risk.animalId,
      recipientRole: CANONICAL_ROLES.GOVERNMENT,
      geography: found.record.geography || {},
      dedupeKey: `vet-escalation:${caseId}:${risk.riskId}`,
      isDemo: Boolean(found.record.isDemo),
    });
  }

  await createHealthEvent({
    ownerId: risk.owner,
    actor,
    caseId,
    animalId: risk.animalId,
    eventType: 'VERIFICATION',
    sourceChannel: 'WEB',
    status: state,
    payload: { action: normalized, reason, evidence, previousRisk: previousRisk || { riskId: risk.riskId, score: risk.score, priority: risk.priority } },
  });
  await writeAudit(actor, 'RISK_VERIFICATION', { caseId, riskId: risk.riskId, action: normalized, reason }, 'JeevRaksha 2.0');
  return risk.toObject();
};

module.exports = { ACTIONS, verifyRisk };
