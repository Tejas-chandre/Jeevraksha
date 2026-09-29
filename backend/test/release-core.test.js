const test = require('node:test');
const assert = require('node:assert/strict');

const caseService = require('../src/services/v2/caseService');
const { CANONICAL_ROLES, PERMISSIONS, canonicalRole, hasPermission } = require('../src/services/v2/permissionService');
const { normalizeWithdrawal } = require('../src/services/v2/treatmentService');
const modelAdapter = require('../src/services/v2/modelAdapterService');
const diseaseSeed = require('../src/seeds/diseaseKnowledge.seed');
const Case = require('../src/models/Case');
const Sample = require('../src/models/Sample');

test('canonical Case status normalization rejects invalid values', () => {
  assert.equal(caseService.normalizeCaseStatus('reported'), 'REPORTED');
  assert.equal(caseService.normalizeCaseStatus('resolved'), 'RECOVERED');
  assert.throws(() => caseService.normalizeCaseStatus('made_up_status'), /Invalid case status/);
});

test('canonical Case lifecycle contains expected lab and treatment transitions', () => {
  assert.equal(caseService.TRANSITIONS.SAMPLE_COLLECTED.has('LAB_PENDING'), true);
  assert.equal(caseService.TRANSITIONS.LAB_PENDING.has('LAB_RESULT'), true);
  assert.equal(caseService.TRANSITIONS.LAB_RESULT.has('TREATMENT'), true);
  assert.equal(caseService.TRANSITIONS.CLOSED.size, 0);
});

test('canonical role mapping preserves all seven JeevRaksha roles', () => {
  const expected = [
    CANONICAL_ROLES.FARMER, CANONICAL_ROLES.DEALER, CANONICAL_ROLES.VETERINARIAN,
    CANONICAL_ROLES.PARAVETERINARY, CANONICAL_ROLES.LABORATORY,
    CANONICAL_ROLES.GOVERNMENT, CANONICAL_ROLES.SYSTEM,
  ];
  assert.equal(new Set(expected).size, 7);
  assert.equal(canonicalRole('Laboratory Officer'), CANONICAL_ROLES.LABORATORY);
  assert.equal(canonicalRole('System Authority'), CANONICAL_ROLES.SYSTEM);
});

test('RBAC does not grant Dealer clinical permissions or Farmer lab permissions', () => {
  assert.equal(hasPermission({ role: CANONICAL_ROLES.DEALER }, 'lab:result'), false);
  assert.equal(hasPermission({ role: CANONICAL_ROLES.DEALER }, 'case:read-assigned'), false);
  assert.equal(hasPermission({ role: CANONICAL_ROLES.FARMER }, 'lab:result'), false);
  assert.equal(hasPermission({ role: CANONICAL_ROLES.PARAVETERINARY }, 'lab:result'), false);
  assert.equal(hasPermission({ role: CANONICAL_ROLES.LABORATORY }, 'lab:result'), true);
  assert.equal(PERMISSIONS[CANONICAL_ROLES.SYSTEM].has('*'), true);
});

test('missing withdrawal evidence is never classified SAFE', () => {
  const result = normalizeWithdrawal({ mrlResult: { status: 'SAFE' }, lastDoseDate: new Date() });
  assert.equal(result.state, 'INCONCLUSIVE');
  assert.equal(result.safeDate, null);
});

test('validated withdrawal interval remains WITHHOLD until safe date', () => {
  const result = normalizeWithdrawal({
    mrlResult: { status: 'SAFE', withdrawalPeriod: 5, tissue: 'Milk' },
    lastDoseDate: new Date(),
  });
  assert.equal(result.state, 'WITHHOLD');
  assert.ok(result.safeDate instanceof Date);
});

test('disease/CV adapters preserve safe model-status boundaries', async () => {
  const disease = await modelAdapter.diseaseRiskInference({});
  const vision = await modelAdapter.visionInference({ evidenceId: 'EVD-TEST' });

  // Disease-risk model is available as a real-source research decision-support model.
  // It must never be represented as clinically validated production AI.
  assert.equal(disease.used, true);
  assert.equal(disease.status, 'AVAILABLE_REAL_SOURCE_MODEL');
  assert.equal(disease.validation, 'REAL_SOURCE_RESEARCH_MODEL');
  assert.equal(disease.serviceConfigured, true);

  // Computer vision remains unavailable until a validated production
  // vision model is integrated.
  assert.equal(vision.used, false);
  assert.equal(vision.state, 'INCONCLUSIVE');
});
test('draft disease knowledge seed covers all target species', () => {
  const all = diseaseSeed.flatMap((row) => row.species || []).map((s) => String(s).toLowerCase());
  for (const species of ['cattle', 'buffalo', 'goat', 'sheep', 'poultry']) {
    assert.equal(all.includes(species), true, `missing species ${species}`);
  }
  assert.equal(diseaseSeed.every((row) => row.validationStatus === 'DRAFT'), true);
});

test('Case and Sample schemas enforce canonical identifier formats', () => {
  const caseDoc = new Case({
    caseId: 'CASE-123', owner: '64b000000000000000000001', source: 'OTHER',
    createdBy: '64b000000000000000000001', status: 'REPORTED',
  });
  assert.ok(caseDoc.validateSync()?.errors?.caseId);

  const sampleDoc = new Sample({
    sampleId: 'SAMPLE-1', caseId: 'JR-2026-000001', owner: '64b000000000000000000001',
    collector: '64b000000000000000000002', sampleType: 'Blood',
  });
  assert.ok(sampleDoc.validateSync()?.errors?.sampleId);
});
