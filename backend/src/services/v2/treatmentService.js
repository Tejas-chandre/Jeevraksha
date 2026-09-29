const mongoose = require('mongoose');
const Treatment = require('../../models/Treatment');
const RoleRecord = require('../../models/RoleRecord');
const User = require('../../models/User');
const Case = require('../../models/Case');
const runAMUModel = require('../../ml/amuRunner');
const runMRLModel = require('../../ml/mrlRunner');
const { nextTreatmentId, writeAudit, writeNotification } = require('../integrationService');
const caseService = require('./caseService');
const { resolveAnimal } = require('./animalResolver');
const { canonicalRole, CANONICAL_ROLES } = require('./permissionService');
const { clean } = require('./domainUtils');

const AMU_MODEL_VERSION = 'repository-amu-model';
const MRL_MODEL_VERSION = 'repository-mrl-model';

const httpError = (message, statusCode = 400, code = 'VALIDATION_ERROR', details) =>
  Object.assign(new Error(message), { statusCode, code, ...(details ? { details } : {}) });

const finitePositive = (value, field, { required = true } = {}) => {
  if ((value === '' || value === null || value === undefined) && !required) return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw httpError(`${field} must be greater than 0.`, 400, 'INVALID_TREATMENT_INPUT');
  return number;
};

const validDate = (value, field = 'date') => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.valueOf())) throw httpError(`${field} is invalid.`, 400, 'INVALID_TREATMENT_DATE');
  if (date > new Date(Date.now() + 5 * 60 * 1000)) throw httpError(`${field} cannot be in the future.`, 400, 'INVALID_TREATMENT_DATE');
  return date;
};

const dateOnly = (date) => new Date(date).toISOString().slice(0, 10);

const addDays = (date, days) => {
  const out = new Date(date);
  out.setUTCDate(out.getUTCDate() + Number(days));
  return out;
};

const normalizeModelFailure = (name, result, error = null) => ({
  status: 'INCONCLUSIVE',
  confidenceState: 'INCONCLUSIVE',
  model: name,
  modelAvailable: true,
  reason: clean(result?.error || error?.message || `${name} assessment could not be completed.`),
});

const normalizeWithdrawal = ({ mrlResult, lastDoseDate }) => {
  if (!mrlResult || mrlResult.error || clean(mrlResult.status).toUpperCase() === 'INCONCLUSIVE') {
    return {
      productType: clean(mrlResult?.tissue),
      withdrawalDays: null,
      safeDate: null,
      state: 'INCONCLUSIVE',
      reason: clean(mrlResult?.reason || mrlResult?.error || 'Withdrawal/MRL information is unavailable. Product must be withheld until verified.'),
    };
  }
  const withdrawalDays = Number(mrlResult.withdrawalPeriod ?? mrlResult.withdrawalDays);
  if (!Number.isFinite(withdrawalDays) || withdrawalDays < 0) {
    return {
      productType: clean(mrlResult.tissue),
      withdrawalDays: null,
      safeDate: null,
      state: 'INCONCLUSIVE',
      reason: 'Withdrawal period is missing or unverified. Product must be withheld until verified.',
    };
  }
  const safeDate = addDays(lastDoseDate, withdrawalDays);
  const rawStatus = clean(mrlResult.status).toUpperCase();
  const state = rawStatus === 'SAFE' && new Date() >= safeDate ? 'SAFE' : 'WITHHOLD';
  return {
    productType: clean(mrlResult.tissue),
    withdrawalDays,
    safeDate,
    state,
    reason: clean(mrlResult.reason) || (state === 'SAFE' ? 'Validated withdrawal interval has elapsed.' : 'Withdrawal interval has not elapsed.'),
  };
};

const serializeTreatment = (doc) => {
  const t = doc?.toObject ? doc.toObject() : doc;
  if (!t) return null;
  return {
    id: t.treatmentId,
    treatmentId: t.treatmentId,
    prescriptionId: t.prescriptionId || t.treatmentId,
    caseId: t.caseId,
    farmerId: t.owner ? String(t.owner) : '',
    animalId: t.animalId,
    veterinarianId: t.veterinarian ? String(t.veterinarian) : '',
    diagnosis: t.diagnosisText,
    medicine: t.medication,
    antimicrobial: Boolean(t.antimicrobial),
    weightKg: t.weightKg ?? null,
    dose: t.dose,
    doseMl: t.dose,
    doseUnit: t.doseUnit,
    route: t.route,
    frequency: t.frequency,
    duration: t.durationDays != null ? `${t.durationDays} Days` : '',
    treatmentDays: t.durationDays,
    status: t.status,
    notes: t.notes,
    prescribedDate: t.startedAt,
    amuResult: t.amuResult,
    mrlResult: t.mrlResult,
    withdrawal: t.withdrawal,
    isDemo: Boolean(t.isDemo),
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
};

const assertTreatmentActor = (actor) => {
  const role = canonicalRole(actor?.role);
  if (![CANONICAL_ROLES.VETERINARIAN, CANONICAL_ROLES.SYSTEM].includes(role)) {
    throw httpError('Only an authorized veterinarian can record a clinical treatment.', 403, 'TREATMENT_FORBIDDEN');
  }
  return role;
};

const evaluateAMUAndMRL = async ({ animalType, weightKg, drug, doseMl, treatmentDays, startedAt, antimicrobial }) => {
  if (!antimicrobial) return { amuResult: null, mrlResult: null, withdrawal: null };

  let amuResult;
  try {
    amuResult = await runAMUModel({ animalType, weightKg, drug, doseMl, treatmentDays });
  } catch (error) {
    amuResult = normalizeModelFailure('AMU', null, error);
  }
  if (!amuResult || amuResult.error) amuResult = normalizeModelFailure('AMU', amuResult);
  else amuResult = { ...amuResult, model: 'AMU', modelVersion: AMU_MODEL_VERSION, inferredAt: new Date().toISOString() };

  const amuConclusive = !['INCONCLUSIVE', 'MODEL_UNAVAILABLE'].includes(clean(amuResult.status).toUpperCase()) && clean(amuResult.tissue);
  if (!amuConclusive) {
    const mrlResult = {
      status: 'INCONCLUSIVE', model: 'MRL', modelVersion: MRL_MODEL_VERSION, inferredAt: new Date().toISOString(),
      reason: 'MRL assessment was not run because the AMU/product reference was inconclusive.',
    };
    return { amuResult, mrlResult, withdrawal: normalizeWithdrawal({ mrlResult, lastDoseDate: startedAt }) };
  }

  // The repository MRL model's `prescriptionDate` input is used as the
  // reference date from which withdrawal is counted. For a multi-day course,
  // pass the estimated last-dose date rather than the first prescription date.
  const lastDoseDate = addDays(startedAt, Math.max(0, Math.ceil(treatmentDays) - 1));
  let mrlResult;
  try {
    mrlResult = await runMRLModel({
      animalType,
      productType: amuResult.tissue,
      weightKg,
      drug,
      doseMl,
      prescriptionDate: dateOnly(lastDoseDate),
    });
  } catch (error) {
    mrlResult = normalizeModelFailure('MRL', null, error);
  }
  if (!mrlResult || mrlResult.error) mrlResult = normalizeModelFailure('MRL', mrlResult);
  else mrlResult = { ...mrlResult, model: 'MRL', modelVersion: MRL_MODEL_VERSION, inferredAt: new Date().toISOString(), assessedFromLastDoseDate: dateOnly(lastDoseDate) };

  return { amuResult, mrlResult, withdrawal: normalizeWithdrawal({ mrlResult, lastDoseDate }) };
};

const createTreatment = async ({ actor, caseId, payload = {} }) => {
  assertTreatmentActor(actor);
  const { record: caseRecord, allowed } = await caseService.getCaseForUser(actor, caseId);
  if (!caseRecord) throw httpError('Case not found.', 404, 'CASE_NOT_FOUND');
  if (!allowed) throw httpError('You are not authorized for this case.', 403, 'CASE_ACCESS_DENIED');
  if (caseRecord.status === 'CLOSED') throw httpError('A closed case cannot receive a new treatment.', 409, 'CASE_CLOSED');
  // Validate the lifecycle before any model inference or database write. This
  // prevents an orphan Treatment/AMU/MRL record if the clinical action is not
  // valid for the current canonical Case state.
  if (caseRecord.status !== 'TREATMENT' && !caseService.TRANSITIONS[caseRecord.status]?.has('TREATMENT')) {
    throw httpError(`Treatment is not valid while case is ${caseRecord.status}.`, 409, 'INVALID_CASE_TRANSITION');
  }

  const animalId = clean(payload.animalId || caseRecord.animalIds?.[0]);
  if (!animalId || !caseRecord.animalIds.map(String).includes(animalId)) {
    throw httpError('Treatment animal must belong to the selected canonical case.', 400, 'CASE_ANIMAL_MISMATCH');
  }
  const animal = await resolveAnimal(caseRecord.owner, animalId);
  if (!animal) throw httpError('Case animal was not found.', 404, 'ANIMAL_NOT_FOUND');

  const diagnosisText = clean(payload.diagnosis || payload.diagnosisText);
  const medication = clean(payload.medication || payload.medicine || payload.drug);
  if (!diagnosisText) throw httpError('Clinical/working diagnosis is required.', 400, 'TREATMENT_DIAGNOSIS_REQUIRED');
  if (!medication) throw httpError('Medication is required.', 400, 'TREATMENT_MEDICATION_REQUIRED');

  const antimicrobial = payload.antimicrobial === true || String(payload.antimicrobial).toLowerCase() === 'true';
  const startedAt = validDate(payload.startedAt || payload.prescriptionDate, 'Treatment date');
  const durationDays = finitePositive(payload.durationDays ?? payload.treatmentDays, 'Treatment duration', { required: antimicrobial });
  const dose = finitePositive(payload.dose ?? payload.doseMl, 'Dose', { required: antimicrobial });
  const animalWeight = Number(payload.weightKg ?? animal.raw?.weightKg ?? animal.raw?.weight);
  const weightKg = antimicrobial ? finitePositive(animalWeight, 'Animal weight') : (Number.isFinite(animalWeight) && animalWeight > 0 ? animalWeight : null);
  const animalType = clean(payload.animalType || animal.species);

  const evaluations = await evaluateAMUAndMRL({
    animalType,
    weightKg,
    drug: medication,
    doseMl: dose,
    treatmentDays: durationDays,
    startedAt,
    antimicrobial,
  });

  let treatment;
  let compatibilityRecord;

  const persistTreatment = async (session = null) => {
    const treatmentId = await nextTreatmentId(caseRecord.caseId, { session });
    const createOptions = session ? { session } : {};
    [treatment] = await Treatment.create([{
      treatmentId,
      prescriptionId: treatmentId,
      caseId: caseRecord.caseId,
      owner: caseRecord.owner,
      animalId,
      veterinarian: actor._id,
      diagnosisText,
      medication,
      antimicrobial,
      weightKg,
      dose,
      doseUnit: clean(payload.doseUnit || (antimicrobial ? 'ml' : '')),
      frequency: clean(payload.frequency),
      durationDays,
      route: clean(payload.route),
      startedAt,
      endedAt: payload.endedAt ? validDate(payload.endedAt, 'Treatment end date') : null,
      status: clean(payload.status || 'ONGOING').toUpperCase(),
      notes: clean(payload.notes),
      amuResult: evaluations.amuResult,
      mrlResult: evaluations.mrlResult,
      withdrawal: evaluations.withdrawal || undefined,
      isDemo: Boolean(caseRecord.isDemo),
    }], createOptions);

    let farmerQuery = User.findById(caseRecord.owner).select('_id fullName role');
    if (session) farmerQuery = farmerQuery.session(session);
    const farmer = await farmerQuery.lean();
    const amuCompat = antimicrobial ? {
      id: treatmentId,
      treatmentId,
      prescriptionId: treatmentId,
      caseId: caseRecord.caseId,
      farmerId: String(caseRecord.owner),
      farmerName: farmer?.fullName || '',
      animalId,
      animalType,
      weightKg,
      drug: medication,
      doseMl: dose,
      treatmentDays: durationDays,
      prescriptionDate: dateOnly(startedAt),
      route: clean(payload.route),
      frequency: clean(payload.frequency),
      diagnosis: diagnosisText,
      notes: clean(payload.notes),
      veterinarianId: String(actor._id),
      veterinarianName: clean(actor.fullName),
      ...(evaluations.amuResult || {}),
      model: 'AMU',
      createdAt: new Date().toISOString(),
    } : null;
    const mrlCompat = antimicrobial ? {
      id: `${treatmentId}-MRL`,
      treatmentId,
      prescriptionId: treatmentId,
      caseId: caseRecord.caseId,
      farmerId: String(caseRecord.owner),
      farmerName: farmer?.fullName || '',
      animalId,
      animalType,
      drug: medication,
      tissue: evaluations.mrlResult?.tissue || evaluations.amuResult?.tissue || '',
      weightKg,
      doseMl: dose,
      prescriptionDate: dateOnly(startedAt),
      veterinarianId: String(actor._id),
      veterinarianName: clean(actor.fullName),
      ...(evaluations.mrlResult || {}),
      withdrawalState: evaluations.withdrawal?.state || 'INCONCLUSIVE',
      safeDate: evaluations.withdrawal?.safeDate || null,
      createdAt: new Date().toISOString(),
    } : null;

    if (amuCompat) {
      [compatibilityRecord] = await RoleRecord.create([{
        owner: caseRecord.owner, role: 'Farmer', collection: 'amu_records', data: amuCompat,
      }], createOptions);
      await RoleRecord.create([{
        owner: caseRecord.owner, role: 'Farmer', collection: 'mrl_records', data: mrlCompat,
      }], createOptions);
    }

    treatment.sourceRecordId = compatibilityRecord?._id || null;
    await treatment.save(session ? { session } : undefined);
    await Case.updateOne(
      { _id: caseRecord._id },
      { $addToSet: { treatmentIds: treatmentId } },
      session ? { session } : undefined
    );
  };

  // Transactions protect the treatment + compatibility projection + Case
  // relationship when MongoDB is a replica set or mongos. For a developer
  // running a standalone mongod, retry the same persistence routine without a
  // transaction rather than making local development impossible. Canonical
  // lifecycle mutation still happens only through transitionCase() below.
  let session = null;
  try {
    session = await mongoose.startSession();
    try {
      await session.withTransaction(() => persistTreatment(session));
    } catch (error) {
      const standaloneTransactionError = /Transaction numbers are only allowed on a replica set member or mongos|does not support transactions/i.test(String(error?.message || ''));
      if (!standaloneTransactionError) throw error;
      treatment = null;
      compatibilityRecord = null;
      await persistTreatment(null);
    }
  } finally {
    if (session) await session.endSession();
  }

  // Case lifecycle changes always pass through the canonical state machine.
  // Re-check after the transaction to catch a concurrent lifecycle change.
  // If another actor moved the case meanwhile, fail visibly rather than
  // directly mutating Case.status from this service.
  const refreshedBeforeTransition = await Case.findOne({ caseId: caseRecord.caseId });
  if (!refreshedBeforeTransition) throw httpError('Case not found after treatment persistence.', 404, 'CASE_NOT_FOUND');
  if (refreshedBeforeTransition.status !== 'TREATMENT' && !caseService.TRANSITIONS[refreshedBeforeTransition.status]?.has('TREATMENT')) {
    throw httpError(`Case changed to ${refreshedBeforeTransition.status} while treatment was being recorded. Treatment ${treatment.treatmentId} is persisted but the case transition requires clinical review.`, 409, 'CONCURRENT_CASE_STATE_CHANGE', { treatmentId: treatment.treatmentId });
  }
  await caseService.transitionCase({
    caseId: caseRecord.caseId,
    actor,
    nextStatus: 'TREATMENT',
    reason: antimicrobial
      ? 'Veterinary treatment recorded; AMU and food-safety assessment attached.'
      : 'Veterinary treatment recorded.',
    eventKey: `treatment:${treatment.treatmentId}:created`,
    eventType: 'TREATMENT_RECORDED',
    stage: 'Treatment',
    objectType: 'Treatment',
    objectId: treatment.treatmentId,
    metadata: {
      antimicrobial,
      amuStatus: clean(evaluations.amuResult?.status),
      mrlStatus: clean(evaluations.mrlResult?.status),
      withdrawalState: clean(evaluations.withdrawal?.state),
    },
  });
  await writeAudit(actor, 'TREATMENT_RECORDED', {
    caseId: caseRecord.caseId, treatmentId: treatment.treatmentId, animalId, antimicrobial,
    amuStatus: evaluations.amuResult?.status || '', mrlStatus: evaluations.mrlResult?.status || '', withdrawalState: evaluations.withdrawal?.state || '',
    objectType: 'Treatment', objectId: treatment.treatmentId,
  }, 'JeevRaksha 2.0');
  await writeNotification(caseRecord.owner, {
    notificationKey: `treatment:${treatment.treatmentId}:farmer`, type: 'Treatment', severity: 'INFO', caseId: caseRecord.caseId,
    entityType: 'Treatment', entityId: treatment.treatmentId,
    title: 'Treatment update',
    message: evaluations.withdrawal?.state === 'SAFE'
      ? `Treatment ${treatment.treatmentId} was recorded. Food-safety assessment is SAFE for the evaluated product.`
      : evaluations.withdrawal?.state
        ? `Treatment ${treatment.treatmentId} was recorded. Product status: ${evaluations.withdrawal.state}. Follow veterinary withdrawal guidance.`
        : `Treatment ${treatment.treatmentId} was recorded for case ${caseRecord.caseId}.`,
  });

  return serializeTreatment(treatment);
};

const listTreatmentsForCase = async ({ actor, caseId, page = 1, limit = 50 }) => {
  const { record, allowed } = await caseService.getCaseForUser(actor, caseId);
  if (!record) throw httpError('Case not found.', 404, 'CASE_NOT_FOUND');
  if (!allowed) throw httpError('You are not authorized for this case.', 403, 'CASE_ACCESS_DENIED');
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const [items, total] = await Promise.all([
    Treatment.find({ caseId }).sort({ startedAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit),
    Treatment.countDocuments({ caseId }),
  ]);
  return { items: items.map(serializeTreatment), page: safePage, limit: safeLimit, total, pages: Math.max(1, Math.ceil(total / safeLimit)) };
};

const listTreatmentsForVet = async ({ actor, page = 1, limit = 50 }) => {
  assertTreatmentActor(actor);
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const query = canonicalRole(actor.role) === CANONICAL_ROLES.SYSTEM ? {} : { veterinarian: actor._id };
  const [items, total] = await Promise.all([
    Treatment.find(query).sort({ startedAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit),
    Treatment.countDocuments(query),
  ]);
  return { items: items.map(serializeTreatment), page: safePage, limit: safeLimit, total, pages: Math.max(1, Math.ceil(total / safeLimit)) };
};

module.exports = {
  AMU_MODEL_VERSION,
  MRL_MODEL_VERSION,
  normalizeWithdrawal,
  evaluateAMUAndMRL,
  serializeTreatment,
  createTreatment,
  listTreatmentsForCase,
  listTreatmentsForVet,
};
