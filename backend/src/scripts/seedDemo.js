/* eslint-disable no-console */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Farm = require('../models/Farm');
const Animal = require('../models/Animal');
const Vaccination = require('../models/Vaccination');
const MilkCollection = require('../models/MilkCollection');
const DiseaseKnowledge = require('../models/DiseaseKnowledge');
const Case = require('../models/Case');
const diseaseSeed = require('../seeds/diseaseKnowledge.seed');
const caseService = require('../services/v2/caseService');
const { createHealthEvent } = require('../services/v2/healthEventService');
const telemetryService = require('../services/v2/telemetryService');
const riskService = require('../services/v2/riskService');
const sampleService = require('../services/v2/sampleService');
const responseService = require('../services/v2/responseService');
const treatmentService = require('../services/v2/treatmentService');
const alertService = require('../services/v2/alertService');

const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD || 'JeevRakshaDemo!2026';
const DEMO_RUN_ID = 'SEED-DEMO-2026';
const geo = { state: 'Maharashtra', district: 'Nashik', block: 'Demo Block', village: 'JeevRaksha Demo Village' };

const upsertUser = async ({ role, fullName, email, mobile, profile = {}, password = true }) => {
  const passwordHash = password ? await bcrypt.hash(DEMO_PASSWORD, 12) : undefined;
  return User.findOneAndUpdate(
    { mobile },
    { $set: { role, fullName, email, mobile, ...(passwordHash ? { passwordHash } : {}), isMobileVerified: true, isEmailVerified: Boolean(email), status: 'active', profile: { ...profile, isDemo: true, demoRunId: DEMO_RUN_ID } } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
};

const seed = async () => {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo seeding is disabled in production.');
  if (String(process.env.ALLOW_DEMO_SEED || '').toLowerCase() !== 'true') {
    throw new Error('Set ALLOW_DEMO_SEED=true explicitly before running the synthetic development seed.');
  }
  await connectDB();

  const [farmer, dealer, vet, para, lab, government, system] = await Promise.all([
    upsertUser({ role: 'Farmer', fullName: 'Demo Farmer', email: 'farmer.demo@jeevraksha.local', mobile: '9000000001', profile: geo, password: false }),
    upsertUser({ role: 'Dealer', fullName: 'Demo Milk Dealer', email: 'dealer.demo@jeevraksha.local', mobile: '9000000002', profile: geo, password: false }),
    upsertUser({ role: 'Veterinarian', fullName: 'Dr Demo Veterinarian', email: 'vet.demo@jeevraksha.local', mobile: '9000000003', profile: geo }),
    upsertUser({ role: 'Paraveterinary Worker', fullName: 'Demo Para-veterinary Worker', email: 'para.demo@jeevraksha.local', mobile: '9000000004', profile: geo }),
    upsertUser({ role: 'Laboratory Officer', fullName: 'Demo Laboratory Officer', email: 'lab.demo@jeevraksha.local', mobile: '9000000005', profile: { ...geo, laboratoryName: 'JeevRaksha Demo Diagnostic Center' } }),
    upsertUser({ role: 'Government Veterinary Authority', fullName: 'Demo Government Veterinary Authority', email: 'gov.demo@jeevraksha.local', mobile: '9000000006', profile: geo }),
    upsertUser({ role: 'System Authority', fullName: 'Demo System Authority', email: 'admin.demo@jeevraksha.local', mobile: '9000000007', profile: geo }),
  ]);

  // Attach authorized clinical workers to the synthetic farmer profile.
  farmer.profile = { ...(farmer.profile || {}), ...geo, isDemo: true, assignedVeterinarianIds: [String(vet._id)], assignedParaveterinaryIds: [String(para._id)] };
  await farmer.save();

  const farm = await Farm.findOneAndUpdate(
    { owner: farmer._id, farmName: 'JeevRaksha Synthetic Demo Farm' },
    { $set: { owner: farmer._id, farmName: 'JeevRaksha Synthetic Demo Farm', ...geo, address: 'Synthetic demo location — not a real farm', latitude: 20.0, longitude: 73.78, location: { type: 'Point', coordinates: [73.78, 20.0] }, isDemo: true, livestockTypes: ['Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'], status: 'active' } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );

  const animalSpecs = [
    ['DEMO-COW-001', 'Gauri Demo', 'Cattle', 'Female', 420],
    ['DEMO-BUF-001', 'Buffalo Demo', 'Buffalo', 'Female', 500],
    ['DEMO-GOAT-001', 'Goat Demo', 'Goat', 'Female', 45],
    ['DEMO-SHEEP-001', 'Sheep Demo', 'Sheep', 'Female', 50],
    ['DEMO-HEN-FLOCK-001', 'Demo Hen Flock', 'Poultry', 'Unknown', null],
  ];
  const animals = [];
  for (const [animalId, name, species, sex, weight] of animalSpecs) {
    animals.push(await Animal.findOneAndUpdate(
      { owner: farmer._id, animalId },
      { $set: { owner: farmer._id, farm: farm._id, animalId, tagNumber: animalId, name, species, sex, ...(weight ? { weight } : {}), quantity: species === 'Poultry' ? 25 : 1, numberOfBirds: species === 'Poultry' ? 25 : 0, healthStatus: 'Healthy', vaccinationStatus: 'Due', status: 'active', isDemo: true, notes: 'Synthetic development/demo animal.' } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    ));
  }
  const animal = animals[0];
  animal.deviceIds = [...new Set([...(animal.deviceIds || []), 'DEMO-IOT-001'])];
  await animal.save();

  for (const entry of diseaseSeed) {
    await DiseaseKnowledge.findOneAndUpdate({ diseaseId: entry.diseaseId }, { $set: { ...entry, validationStatus: 'DRAFT' } }, { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true });
  }

  await Vaccination.findOneAndUpdate(
    { owner: farmer._id, animalRecordId: String(animal._id), sourceRecordId: 'DEMO-VAX-001' },
    { $set: { owner: farmer._id, farm: farm._id, animalRecordId: String(animal._id), animalId: animal.animalId, animalName: animal.name, species: animal.species, gender: animal.sex, vaccineName: 'Synthetic Demo Vaccination Record', date: new Date(Date.now() - 120 * 86400000), nextDueDate: new Date(Date.now() + 30 * 86400000), administeredBy: para.fullName, notes: 'Synthetic demo record — not proof of real vaccination.', sourceRole: para.role, sourceRecordId: 'DEMO-VAX-001', administeredByUser: para._id } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );

  let caseDoc = await Case.findOne({ owner: farmer._id, clientSubmissionId: 'DEMO-SEED-CASE-001' });
  if (!caseDoc) {
    caseDoc = await caseService.createCanonicalCase({
      owner: farmer._id, farm, farmId: String(farm._id), animalIds: [animal.animalId], source: 'HEALTH_REPORT',
      clientSubmissionId: 'DEMO-SEED-CASE-001', species: animal.species, symptoms: ['fever', 'reduced feed intake'],
      location: { type: 'Point', coordinates: [73.78, 20.0] }, geography: geo, createdBy: farmer._id, createdByRole: farmer.role,
      assignedVeterinarian: vet._id, assignedParaveterinary: para._id, isDemo: true, demoRunId: DEMO_RUN_ID,
    });
    await createHealthEvent({ ownerId: farmer._id, actor: farmer, caseId: caseDoc.caseId, animalId: animal.animalId, eventType: 'SYMPTOM_REPORT', symptoms: ['fever', 'reduced feed intake'], severity: 'MEDIUM', payload: { isDemo: true }, isDemo: true, demoRunId: DEMO_RUN_ID });
    await riskService.evaluateRisk({ caseId: caseDoc.caseId, ownerId: farmer._id, animalId: animal.animalId, symptoms: ['fever', 'reduced feed intake'], trigger: 'DEMO_SEED', actor: system, isDemo: true, demoRunId: DEMO_RUN_ID });
    caseDoc = await Case.findOne({ caseId: caseDoc.caseId });
    if (caseDoc.status === 'TRIAGED') await caseService.transitionCase({ caseId: caseDoc.caseId, actor: system, nextStatus: 'ASSIGNED', reason: 'Synthetic demo case assigned to configured clinical team.', eventType: 'DEMO_ASSIGNMENT' });
  }

  const now = Date.now();
  for (let i = 7; i >= 1; i -= 1) {
    const timestamp = new Date(now - i * 86400000);
    const clientSubmissionId = `DEMO-TEL-${timestamp.toISOString().slice(0, 10)}`;
    await telemetryService.ingestTelemetry({ ownerId: farmer._id, actor: system, payload: { animalId: animal.animalId, deviceId: 'DEMO-IOT-001', timestamp, temperature: 38.4 + (7 - i) * 0.08, heartRate: 68 + (7 - i), activity: 70 - (7 - i) * 3, movement: 70 - (7 - i) * 3, rumination: 55 - (7 - i), feeding: 60 - (7 - i), environmentalTemperature: 29, humidity: 62, battery: 88, deviceStatus: 'OK', clientSubmissionId, caseId: caseDoc.caseId }, source: 'SIMULATOR', isDemo: true, demoRunId: DEMO_RUN_ID });
  }

  // Create the closed-loop sample/lab branch only once.
  let sample = await require('../models/Sample').findOne({ caseId: caseDoc.caseId, isDemo: true });
  if (!sample) {
    sample = await sampleService.createSample({ caseId: caseDoc.caseId, actor: para, payload: { animalId: animal.animalId, sampleType: 'Blood', testRequired: 'Synthetic demo diagnostic test', laboratoryId: String(lab._id), notes: 'Synthetic sample for development testing.', clientSubmissionId: 'DEMO-SAMPLE-001', isDemo: true, demoRunId: DEMO_RUN_ID } });
    await sampleService.addCustody({ sampleId: sample.sampleId, actor: para, action: 'DISPATCH', notes: 'Synthetic dispatch to assigned laboratory.' });
    await sampleService.addCustody({ sampleId: sample.sampleId, actor: lab, action: 'RECEIVE', notes: 'Synthetic laboratory receipt.' });
    await sampleService.addCustody({ sampleId: sample.sampleId, actor: lab, action: 'START_TESTING', notes: 'Synthetic testing started.' });
    await sampleService.submitLabResult({ sampleId: sample.sampleId, actor: lab, payload: { outcome: 'INCONCLUSIVE', result: 'INCONCLUSIVE', testName: 'Synthetic demo diagnostic test', findings: 'Synthetic result: insufficient evidence for confirmation.', notes: 'Demo only.' } });
  }

  let currentCase = await Case.findOne({ caseId: caseDoc.caseId });
  if (currentCase.status === 'LAB_RESULT') {
    await caseService.transitionCase({ caseId: caseDoc.caseId, actor: vet, nextStatus: 'VERIFIED', reason: 'Synthetic demo verification: additional clinical monitoring required.', eventType: 'VET_VERIFICATION' });
  }

  currentCase = await Case.findOne({ caseId: caseDoc.caseId });
  let treatment = await require('../models/Treatment').findOne({ caseId: caseDoc.caseId, isDemo: true });
  if (!treatment && ['VERIFIED', 'CONTAINMENT', 'FIELD_REVIEW', 'LAB_RESULT'].includes(currentCase.status)) {
    const result = await treatmentService.createTreatment({ actor: vet, caseId: caseDoc.caseId, payload: { animalId: animal.animalId, diagnosis: 'Working diagnosis pending definitive confirmation', medication: 'Oxytetracycline', antimicrobial: true, weightKg: animal.weight || 420, doseMl: 10, doseUnit: 'ml', treatmentDays: 3, frequency: 'As prescribed', route: 'IM', startedAt: new Date().toISOString(), notes: 'Synthetic demo prescription. Do not use as veterinary advice.' } });
    treatment = result;
  }

  currentCase = await Case.findOne({ caseId: caseDoc.caseId });
  if (currentCase.status === 'TREATMENT') {
    await responseService.createFollowUp({ actor: vet, caseId: caseDoc.caseId, payload: { animalId: animal.animalId, scheduledDate: new Date(Date.now() + 2 * 86400000), assignedUserId: vet._id, status: 'ONGOING', notes: 'Synthetic follow-up appointment.' } });
  }

  await MilkCollection.findOneAndUpdate(
    { owner: farmer._id, clientSubmissionId: 'DEMO-MILK-001' },
    { $set: { owner: farmer._id, farm: farm._id, farmId: String(farm._id), village: geo.village, district: geo.district, date: new Date(), observedYield: 18, expectedYield: 20, residual: -2, anomalyScore: -0.8, persistenceDays: 1, status: 'WATCH', reason: 'Synthetic demo milk variation; not a disease diagnosis.', weatherContext: { status: 'SIMULATED' }, clientSubmissionId: 'DEMO-MILK-001', isDemo: true } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );

  await alertService.createAlert({ actor: system, type: 'DEMO_CASE_REVIEW', severity: 'MEDIUM', title: 'Synthetic demo case review', message: `Synthetic case ${caseDoc.caseId} is available for workflow testing.`, caseId: caseDoc.caseId, recipientUserId: vet._id, recipientRole: vet.role, dedupeKey: `demo:${caseDoc.caseId}:review`, geography: geo, isDemo: true });

  console.log(JSON.stringify({
    success: true,
    demoOnly: true,
    caseId: caseDoc.caseId,
    farmId: String(farm._id),
    animalId: animal.animalId,
    users: {
      farmer: { mobile: farmer.mobile, login: 'OTP (development OTP returned/logged outside production)' },
      dealer: { mobile: dealer.mobile, login: 'OTP (development OTP returned/logged outside production)' },
      veterinarian: { email: vet.email, password: DEMO_PASSWORD },
      paraveterinary: { email: para.email, password: DEMO_PASSWORD },
      laboratory: { email: lab.email, password: DEMO_PASSWORD },
      government: { email: government.email, password: DEMO_PASSWORD },
      system: { email: system.email, password: DEMO_PASSWORD },
    },
  }, null, 2));
};

seed().catch((error) => {
  console.error('[seed:demo] failed:', error.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});
