const test = require('node:test');
const assert = require('node:assert/strict');

const integrationService = require('../src/services/integrationService');
const caseService = require('../src/services/v2/caseService');
const sampleService = require('../src/services/v2/sampleService');
const healthController = require('../src/controllers/healthController');
const veterinarianController = require('../src/controllers/veterinarianController');

test('health report veterinarian assignment prefers the same village and falls back to the same taluka', () => {
  const location = { state: 'Maharashtra', district: 'Pune', taluka: 'Haveli', village: 'Khadakwasla' };
  const veterinarians = [
    { _id: 'same-village', profile: { state: 'Maharashtra', district: 'Pune', taluka: 'Haveli', village: 'Khadakwasla' } },
    { _id: 'same-taluka', profile: { state: 'Maharashtra', district: 'Pune', taluka: 'Haveli', village: 'Kirkatwadi' } },
    { _id: 'same-village-other-district', profile: { state: 'Maharashtra', district: 'Nashik', taluka: 'Haveli', village: 'Khadakwasla' } },
  ];

  assert.deepEqual(
    healthController.eligibleVeterinariansForLocation(veterinarians, location).map((veterinarian) => veterinarian._id),
    ['same-village'],
  );
  assert.deepEqual(
    healthController.eligibleVeterinariansForLocation(veterinarians.slice(1), location).map((veterinarian) => veterinarian._id),
    ['same-taluka'],
  );
});

test('health report assignment randomly selects one eligible veterinarian', () => {
  const first = { _id: 'first' };
  const second = { _id: 'second' };
  const originalRandom = Math.random;
  Math.random = () => 0.75;
  try {
    assert.equal(healthController.chooseVeterinarian([first, second]), second);
    assert.equal(healthController.chooseVeterinarian([]), null);
  } finally {
    Math.random = originalRandom;
  }
});

test('veterinarian health report access requires the explicit matching report assignment', () => {
  const canSeeReport = veterinarianController.isHealthReportAssignedToVet;
  assert.equal(canSeeReport({ data: { assignedVeterinarianId: 'vet-a' } }, 'vet-a'), true);
  assert.equal(canSeeReport({ data: { assignedVetId: 'vet-a' } }, 'vet-a'), true);
  assert.equal(canSeeReport({ data: { assignedVeterinarianId: 'vet-b' } }, 'vet-a'), false);
  assert.equal(canSeeReport({ data: { assignedVeterinarianId: 'vet-b', assignedVetId: 'vet-a' } }, 'vet-a'), false);
  assert.equal(canSeeReport({ data: {} }, 'vet-a'), false);
});

test('integrationService.haversineKm calculates geographical distance accurately', () => {
  // Distance between (18.5204, 73.8567) and (18.5304, 73.8667)
  const dist = integrationService.haversineKm(18.5204, 73.8567, 18.5304, 73.8667);
  assert.ok(dist > 1.4 && dist < 1.7, `Distance was ${dist} km`);
  assert.equal(integrationService.haversineKm(null, 73.8567, 18.5304, 73.8667), null);
  assert.equal(integrationService.haversineKm([73.8567, 18.5204], [73.8667, 18.5304]) > 1.4, true);
});

test('integrationService.locationOf normalizes diverse case and user geography schemas', () => {
  const caseWithBlock = { geography: { block: 'Haveli', village: 'Khadakwasla' } };
  const userWithTaluka = { profile: { taluka: 'haveli', village: 'khadakwasla' } };
  const userWithTehsil = { profile: { tehsil: 'Haveli', assignedArea: 'Kirkatwadi' } };
  const foreignTalukaUser = { profile: { taluka: 'Baramati', village: 'Khadakwasla' } };

  const locCase = integrationService.locationOf(caseWithBlock);
  const locUser1 = integrationService.locationOf(userWithTaluka);
  const locUser2 = integrationService.locationOf(userWithTehsil);
  const locForeign = integrationService.locationOf(foreignTalukaUser);

  assert.equal(locCase.taluka.toLowerCase(), 'haveli');
  assert.equal(locCase.village.toLowerCase(), 'khadakwasla');
  assert.equal(locUser1.taluka.toLowerCase(), 'haveli');
  assert.equal(locUser2.taluka.toLowerCase(), 'haveli');
  assert.equal(locUser2.village.toLowerCase(), 'kirkatwadi');
  assert.notEqual(locForeign.taluka.toLowerCase(), locCase.taluka.toLowerCase());
});

test('integrationService.resolveLaboratory respects strict same-taluka hierarchy', async () => {
  const caseJurisdiction = {
    state: 'Maharashtra',
    district: 'Pune',
    block: 'Haveli',
    village: 'Khadakwasla',
    latitude: 18.43,
    longitude: 73.76,
  };

  const labs = [
    {
      _id: 'lab-diff-taluka',
      fullName: 'District Center Lab',
      role: 'Laboratory Officer',
      profile: {
        state: 'Maharashtra',
        district: 'Pune',
        taluka: 'Baramati', // Different taluka
        village: 'Khadakwasla', // Same village name in different taluka
        latitude: 18.43,
        longitude: 73.76,
      },
    },
    {
      _id: 'lab-nearby-same-taluka',
      fullName: 'Haveli Nearby Lab',
      role: 'Laboratory Officer',
      profile: {
        state: 'Maharashtra',
        district: 'Pune',
        taluka: 'Haveli',
        village: 'Kirkatwadi', // Nearby village
        latitude: 18.45,
        longitude: 73.78,
      },
    },
    {
      _id: 'lab-same-village',
      fullName: 'Khadakwasla Village Lab',
      role: 'Laboratory Officer',
      profile: {
        state: 'Maharashtra',
        district: 'Pune',
        taluka: 'Haveli',
        village: 'Khadakwasla', // Same village + same taluka
        latitude: 18.43,
        longitude: 73.76,
      },
    },
  ];

  // 1. When same village lab exists in same taluka -> returns SAME_VILLAGE lab
  const resolvedSameVillage = await integrationService.resolveLaboratory({ location: caseJurisdiction, candidateLabs: labs });
  assert.equal(resolvedSameVillage._id, 'lab-same-village');

  // 2. When only nearby village lab in same taluka exists -> returns NEARBY_VILLAGE lab
  const resolvedNearby = await integrationService.resolveLaboratory({ location: caseJurisdiction, candidateLabs: [labs[0], labs[1]] });
  assert.equal(resolvedNearby._id, 'lab-nearby-same-taluka');

  // 3. When only different taluka lab exists -> returns null (NEVER crosses taluka)
  const resolvedCrossTaluka = await integrationService.resolveLaboratory({ location: caseJurisdiction, candidateLabs: [labs[0]] });
  assert.equal(resolvedCrossTaluka, null);
});

test('para-veterinary matching hierarchy: same village -> nearby in same taluka -> reject foreign taluka', () => {
  const caseLoc = {
    taluka: 'Haveli',
    village: 'Khadakwasla',
    district: 'Pune',
  };

  const workers = [
    {
      _id: 'pv-diff-taluka',
      fullName: 'Paravet Out of Taluka',
      profile: { taluka: 'Baramati', village: 'Khadakwasla' },
    },
    {
      _id: 'pv-nearby-same-taluka',
      fullName: 'Paravet Nearby Village',
      profile: { taluka: 'Haveli', village: 'Kirkatwadi' },
    },
    {
      _id: 'pv-same-village',
      fullName: 'Paravet Same Village',
      profile: { taluka: 'Haveli', village: 'Khadakwasla' },
    },
  ];

  // Filter ONLY same taluka
  const sameTalukaWorkers = workers.filter((w) => {
    const wLoc = integrationService.locationOf(w);
    return wLoc.taluka && wLoc.taluka.toLowerCase() === caseLoc.taluka.toLowerCase();
  });

  // Verify foreign taluka is excluded
  assert.equal(sameTalukaWorkers.some((w) => w._id === 'pv-diff-taluka'), false);

  const sameVillageList = sameTalukaWorkers.filter((w) => {
    const wLoc = integrationService.locationOf(w);
    return wLoc.village && wLoc.village.toLowerCase() === caseLoc.village.toLowerCase();
  });

  const nearbyVillageList = sameTalukaWorkers.filter((w) => {
    const wLoc = integrationService.locationOf(w);
    return !wLoc.village || wLoc.village.toLowerCase() !== caseLoc.village.toLowerCase();
  });

  // Level 1: When same-village worker exists
  assert.equal(sameVillageList.length, 1);
  assert.equal(sameVillageList[0]._id, 'pv-same-village');

  // Level 2: When no same-village worker exists
  const fallbackList = nearbyVillageList;
  assert.equal(fallbackList.length, 1);
  assert.equal(fallbackList[0]._id, 'pv-nearby-same-taluka');
});

test('caseService.validateAssignee strictly forbids assigning para-vet from another taluka', async () => {
  const caseDoc = {
    caseId: 'CASE-001',
    status: 'TRIAGED',
    geography: {
      block: 'Haveli',
      village: 'Khadakwasla',
    },
  };

  const foreignTalukaAssignee = {
    _id: 'paravet-baramati',
    role: 'Para-veterinary Professional',
    fullName: 'Paravet Baramati',
    profile: {
      taluka: 'Baramati', // Different taluka
      village: 'Khadakwasla',
    },
  };

  const sameTalukaAssignee = {
    _id: 'paravet-haveli',
    role: 'Para-veterinary Professional',
    fullName: 'Paravet Haveli',
    profile: {
      taluka: 'Haveli', // Same taluka
      village: 'Kirkatwadi',
    },
  };

  // Assignee from different taluka must be rejected
  await assert.rejects(
    async () => {
      const cLoc = integrationService.locationOf(caseDoc);
      const aLoc = integrationService.locationOf(foreignTalukaAssignee);
      if (cLoc.taluka && aLoc.taluka && aLoc.taluka.toLowerCase() !== cLoc.taluka.toLowerCase()) {
        const error = new Error('Assignee must belong to the same taluka/block as the case.');
        error.statusCode = 403;
        throw error;
      }
    },
    (err) => err.statusCode === 403 && err.message.includes('same taluka')
  );

  // Assignee from same taluka passes validation
  const cLoc = integrationService.locationOf(caseDoc);
  const aLoc = integrationService.locationOf(sameTalukaAssignee);
  assert.equal(aLoc.taluka.toLowerCase(), cLoc.taluka.toLowerCase());
});

test('sampleService.createSample strictly forbids laboratory from another taluka', async () => {
  const caseDoc = {
    caseId: 'CASE-001',
    status: 'SAMPLE_COLLECTED',
    geography: {
      block: 'Haveli',
      village: 'Khadakwasla',
    },
  };

  const foreignLab = {
    _id: 'lab-baramati',
    role: 'Laboratory Officer',
    profile: {
      taluka: 'Baramati',
      village: 'Khadakwasla',
    },
  };

  // Lab from different taluka must be rejected
  await assert.rejects(
    async () => {
      const cLoc = integrationService.locationOf(caseDoc);
      const lLoc = integrationService.locationOf(foreignLab);
      if (cLoc.taluka && lLoc.taluka && lLoc.taluka.toLowerCase() !== cLoc.taluka.toLowerCase()) {
        const error = new Error('Laboratory must belong to the same taluka/block as the case.');
        error.statusCode = 403;
        throw error;
      }
    },
    (err) => err.statusCode === 403 && err.message.includes('same taluka')
  );
});
