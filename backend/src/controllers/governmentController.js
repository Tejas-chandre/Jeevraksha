const RoleRecord = require('../models/RoleRecord');
const User = require('../models/User');
const Farm = require('../models/Farm');
const Animal = require('../models/Animal');
const Vaccination = require('../models/Vaccination');
const VeterinaryAssistanceRequest = require('../models/VeterinaryAssistanceRequest');

const FARMER_ROLES = ['Farmer', 'farmer'];
const LAB_ROLES = ['Laboratory Officer', 'laboratory_officer', 'laboratory'];
const VET_ROLES = ['Veterinarian', 'veterinarian'];
const PARA_ROLES = ['Paraveterinary Worker', 'paraveterinary_worker', 'paraveterinary'];

const clean = (v) => (v == null ? '' : String(v).trim());
const lower = (v) => clean(v).toLowerCase();
const number = (v, fallback = 0) => Number.isFinite(Number(v)) ? Number(v) : fallback;
const dateKey = (v) => {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.valueOf()) ? d.toISOString().slice(0, 10) : '';
};
const percent = (a, b) => b > 0 ? Math.round((a / b) * 100) : 0;

const getProfileLocation = (user) => ({
  state: clean(user?.profile?.state),
  district: clean(user?.profile?.district),
  block: clean(user?.profile?.block || user?.profile?.taluka || user?.profile?.tehsil),
  village: clean(user?.profile?.village || user?.profile?.villageArea),
});

const recordLocation = (record, ownerMap = new Map()) => {
  const d = record?.data || {};
  const nested = d.location && typeof d.location === 'object' ? d.location : {};
  const owner = ownerMap.get(String(record?.owner || ''));
  const p = getProfileLocation(owner);
  return {
    state: clean(d.state || nested.state || p.state),
    district: clean(d.district || nested.district || p.district),
    block: clean(d.block || d.taluka || d.tehsil || nested.block || nested.taluka || p.block),
    village: clean(d.village || nested.village || nested.villageArea || p.village),
  };
};

const locLabel = (loc) => [loc.village, loc.block, loc.district, loc.state].filter(Boolean).join(', ') || 'Location not recorded';

const inGovernmentScope = (loc, government) => {
  const scope = getProfileLocation(government);
  if (scope.state && lower(scope.state) !== lower(loc.state)) return false;
  if (scope.district && lower(scope.district) !== lower(loc.district)) return false;
  if (scope.block && lower(scope.block) !== lower(loc.block)) return false;
  return true;
};

const fetchCore = async (government) => {
  const [users, modelFarms, modelAnimals, vaccinations, assistance, records] = await Promise.all([
    User.find({ status: { $ne: 'disabled' } }).select('_id fullName role mobile email status profile createdAt lastLoginAt').lean(),
    Farm.find({}).lean(),
    Animal.find({}).lean(),
    Vaccination.find({}).lean(),
    VeterinaryAssistanceRequest.find({}).lean(),
    RoleRecord.find({ collection: { $in: [
      'farm', 'livestock', 'health_reports', 'health_records', 'mortality_reports', 'cases', 'visits', 'assessments',
      'samples', 'lab_samples', 'results', 'tests', 'vaccinations', 'followups', 'alerts', 'advisories', 'surveillance', 'diagnoses',
    ] } }).sort({ createdAt: -1 }).lean(),
  ]);

  const ownerMap = new Map(users.map((u) => [String(u._id), u]));
  const roleFarmRecords = records.filter((r) => r.collection === 'farm');
  const roleAnimalRecords = records.filter((r) => r.collection === 'livestock');
  const operationalRecords = records.filter((r) => !['farm', 'livestock'].includes(r.collection));

  const roleFarms = roleFarmRecords.map((record) => ({
    _id: record._id,
    owner: record.owner,
    ...(record.data || {}),
    __roleRecord: true,
  }));
  const farmKey = (f) => `${String(f.owner || '')}:${clean(f.farmId || f.id || f.farmName || f._id)}`;
  const farmMap = new Map();
  [...roleFarms, ...modelFarms].forEach((farm) => {
    const key = farmKey(farm);
    const existing = farmMap.get(key);
    // Farmer operational RoleRecord wins when both representations exist.
    if (!existing || farm.__roleRecord) farmMap.set(key, farm);
  });
  const allFarms = [...farmMap.values()];

  const roleAnimals = roleAnimalRecords.map((record) => ({
    _id: record._id,
    owner: record.owner,
    animalRecordId: String(record._id),
    ...(record.data || {}),
    __roleRecord: true,
  }));
  const animalKey = (a) => `${String(a.owner || '')}:${clean(a.animalId || a.id || a.tagNumber || a.billaNumber || a.tagId || a._id)}`;
  const animalMap = new Map();
  [...roleAnimals, ...modelAnimals].forEach((animal) => {
    const key = animalKey(animal);
    const existing = animalMap.get(key);
    if (!existing || animal.__roleRecord) animalMap.set(key, animal);
  });
  const allAnimals = [...animalMap.values()];

  const scopedRecords = operationalRecords.filter((r) => inGovernmentScope(recordLocation(r, ownerMap), government));
  const scopedFarms = allFarms.filter((f) => inGovernmentScope({
    state: clean(f.state || f.location?.state),
    district: clean(f.district || f.location?.district),
    block: clean(f.block || f.taluka || f.tehsil || f.location?.block || f.location?.taluka),
    village: clean(f.village || f.villageArea || f.location?.village),
  }, government));
  const scopedFarmerIds = new Set(scopedFarms.map((f) => String(f.owner)));
  users.filter((u) => FARMER_ROLES.includes(u.role)).forEach((u) => {
    if (inGovernmentScope(getProfileLocation(u), government)) scopedFarmerIds.add(String(u._id));
  });
  const scopedAnimals = allAnimals.filter((a) => scopedFarmerIds.has(String(a.owner)));
  const scopedVaccinations = vaccinations.filter((v) => scopedFarmerIds.has(String(v.owner)));
  const scopedAssistance = assistance.filter((a) => scopedFarmerIds.has(String(a.owner)));

  return { users, ownerMap, farms: scopedFarms, animals: scopedAnimals, vaccinations: scopedVaccinations, assistance: scopedAssistance, records: scopedRecords, farmerIds: scopedFarmerIds };
};

const healthReports = (core) => core.records.filter((r) => r.collection === 'health_reports');
const mortalityReports = (core) => core.records.filter((r) => r.collection === 'mortality_reports');
const labSamples = (core) => core.records.filter((r) => ['samples', 'lab_samples'].includes(r.collection));
const labResults = (core) => core.records.filter((r) => r.collection === 'results');

const isClosed = (status) => ['resolved', 'completed', 'closed', 'cancelled', 'rejected', 'reported'].includes(lower(status));
const isSevere = (d = {}) => ['severe', 'critical', 'high'].includes(lower(d.severity || d.priority || d.riskLevel));
const isConfirmed = (d = {}) => lower(d.status).includes('confirm') || lower(d.reviewStatus).includes('confirm') || lower(d.labResult).includes('positive') || lower(d.result).includes('positive');

const trendSeries = (reports, deaths) => {
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(); d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days.map((day) => ({
    label: new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
    cases: reports.filter((r) => dateKey(r.data?.submittedAt || r.data?.createdAt || r.createdAt) === day).length,
    mortality: deaths.reduce((sum, r) => dateKey(r.data?.submittedAt || r.data?.dateOfDeath || r.createdAt) === day ? sum + number(r.data?.numberOfDeaths || r.data?.count, 1) : sum, 0),
  }));
};

const overview = async (req, res, next) => {
  try {
    const core = await fetchCore(req.user);
    const reports = healthReports(core);
    const deaths = mortalityReports(core);
    const samples = labSamples(core);
    const results = labResults(core);
    const activeReports = reports.filter((r) => !isClosed(r.data?.status));
    const suspected = activeReports.filter((r) => !isConfirmed(r.data || {}));
    const confirmed = reports.filter((r) => isConfirmed(r.data || {}));
    const activeAnimals = core.animals.filter((a) => lower(a.status) !== 'deceased');
    const vaccinatedAnimalIds = new Set(core.vaccinations.map((v) => clean(v.animalRecordId || v.animalId)).filter(Boolean));
    const coverage = percent(vaccinatedAnimalIds.size, activeAnimals.length);
    const pendingSamples = samples.filter((r) => !['completed', 'reported', 'rejected'].includes(lower(r.data?.status))).length;
    const mortalityCount = deaths.reduce((sum, r) => sum + number(r.data?.numberOfDeaths || r.data?.count, 1), 0);
    const openField = core.assistance.filter((a) => !isClosed(a.status)).length + core.records.filter((r) => r.collection === 'visits' && !isClosed(r.data?.status)).length;

    const riskGroups = new Map();
    activeReports.forEach((r) => {
      const loc = recordLocation(r, core.ownerMap);
      const key = loc.village || loc.block || loc.district || 'Unspecified';
      const current = riskGroups.get(key) || { label: key, count: 0, severe: 0 };
      current.count += 1; if (isSevere(r.data || {})) current.severe += 1;
      riskGroups.set(key, current);
    });
    const highRiskAreas = [...riskGroups.values()].filter((x) => x.severe > 0 || x.count >= 3).length;
    const riskDistribution = [
      { label: 'High / Critical', value: [...riskGroups.values()].filter((x) => x.severe > 0 || x.count >= 3).length },
      { label: 'Moderate', value: [...riskGroups.values()].filter((x) => !x.severe && x.count === 2).length },
      { label: 'Low', value: [...riskGroups.values()].filter((x) => !x.severe && x.count <= 1).length },
    ];

    const alerts = activeReports.filter((r) => Boolean(r.data?.governmentEscalated || r.data?.governmentEscalationRequired || r.data?.outbreakSuspected || r.data?.notifiableDisease)).slice(0, 8).map((r) => ({
      id: clean(r.data?.caseId || r._id),
      title: clean(r.data?.suspectedCondition || r.data?.otherSymptomText || 'High-priority animal-health case'),
      location: locLabel(recordLocation(r, core.ownerMap)),
      severity: clean(r.data?.severity || r.data?.priority || 'High'),
      status: clean(r.data?.status || 'Active'),
      date: r.data?.submittedAt || r.createdAt,
    }));

    return res.json({ success: true, data: {
      kpis: [
        { key: 'activeCases', value: activeReports.length, note: 'Open farmer health reports' },
        { key: 'suspected', value: suspected.length, note: 'Awaiting confirmation' },
        { key: 'confirmed', value: confirmed.length, note: 'Confirmed / positive signals' },
        { key: 'coverage', value: `${coverage}%`, note: `${vaccinatedAnimalIds.size}/${activeAnimals.length || 0} animals recorded` },
        { key: 'pendingSamples', value: pendingSamples, note: 'Awaiting laboratory completion' },
        { key: 'mortality', value: mortalityCount, note: 'Reported deaths' },
        { key: 'riskAreas', value: highRiskAreas, note: 'Areas requiring attention' },
        { key: 'fieldActions', value: openField, note: 'Open visits / assistance' },
      ],
      charts: { trend: trendSeries(reports, deaths), risk: riskDistribution },
      alerts,
      meta: { labResults: results.length, farmers: core.farmerIds.size, farms: core.farms.length, animals: core.animals.length },
    } });
  } catch (error) { next(error); }
};

const districts = async (req, res, next) => {
  try {
    const core = await fetchCore(req.user); const map = new Map();
    for (const r of [...healthReports(core), ...mortalityReports(core)]) {
      const loc = recordLocation(r, core.ownerMap);
      const key = [loc.district || 'Unspecified', loc.block || 'Unspecified', loc.village || 'Unspecified'].join('|');
      const row = map.get(key) || { district: loc.district || 'Unspecified', block: loc.block || 'Unspecified', village: loc.village || 'Unspecified', cases: 0, mortality: 0, severe: 0 };
      if (r.collection === 'health_reports') { row.cases += 1; if (isSevere(r.data || {})) row.severe += 1; }
      else row.mortality += number(r.data?.numberOfDeaths || r.data?.count, 1);
      map.set(key, row);
    }
    let items = [...map.values()].map((x) => ({ ...x, risk: x.severe > 0 || x.cases >= 3 ? 'High' : x.cases >= 2 || x.mortality > 0 ? 'Moderate' : 'Low' }));
    ['district', 'block', 'village'].forEach((k) => { if (req.query[k]) items = items.filter((x) => lower(x[k]) === lower(req.query[k])); });
    return res.json({ success: true, data: { items, filters: {
      district: [...new Set(items.map((x) => x.district).filter(Boolean))], block: [...new Set(items.map((x) => x.block).filter(Boolean))], village: [...new Set(items.map((x) => x.village).filter(Boolean))],
    } } });
  } catch (error) { next(error); }
};

const surveillance = async (req, res, next) => {
  try {
    const core = await fetchCore(req.user); const map = new Map();
    for (const r of healthReports(core)) {
      const d = r.data || {}; const loc = recordLocation(r, core.ownerMap);
      const disease = clean(d.suspectedCondition || d.diagnosis || d.otherSymptomText || (Array.isArray(d.symptoms) ? d.symptoms.map((s) => s?.label || s).join(', ') : '') || 'Unspecified condition');
      const species = clean(d.species || d.groupCategory || 'Livestock');
      const key = `${lower(disease)}|${lower(loc.district || loc.village)}|${lower(species)}`;
      const row = map.get(key) || { disease, location: locLabel(loc), species, suspected: 0, confirmed: 0, severe: 0 };
      if (isConfirmed(d)) row.confirmed += 1; else row.suspected += 1;
      if (isSevere(d)) row.severe += 1;
      map.set(key, row);
    }
    const items = [...map.values()].map((x) => ({ ...x, severity: x.severe > 0 ? 'High' : x.suspected + x.confirmed >= 3 ? 'Moderate' : 'Low' }));
    const byDisease = items.map((x) => ({ label: x.disease, value: x.suspected + x.confirmed })).sort((a,b)=>b.value-a.value).slice(0,8);
    const trend = trendSeries(healthReports(core), []);
    return res.json({ success: true, data: { items, charts: { trend: trend.map((x) => ({ label: x.label, value: x.cases })), distribution: byDisease } } });
  } catch (error) { next(error); }
};

const riskMap = async (req, res, next) => {
  try {
    const core = await fetchCore(req.user);
    const reports = healthReports(core);
    const deaths = mortalityReports(core);
    const now = Date.now();
    const periodDays = Math.max(0, Math.min(3650, Number(req.query.days || 30)));
    const since = periodDays > 0 ? new Date(now - periodDays * 86400000) : null;
    const mode = lower(req.query.mode || 'risk');
    const diseaseFilter = lower(req.query.disease);
    const speciesFilter = lower(req.query.species);
    const riskFilter = lower(req.query.risk);
    const districtFilter = lower(req.query.district);
    const blockFilter = lower(req.query.block);
    const villageFilter = lower(req.query.village);

    const inPeriod = (record) => {
      if (!since) return true;
      const value = record?.data?.submittedAt || record?.data?.dateOfDeath || record?.data?.createdAt || record?.createdAt;
      const date = value ? new Date(value) : null;
      return !date || Number.isNaN(date.valueOf()) ? true : date >= since;
    };
    const matches = (loc) => {
      if (districtFilter && lower(loc.district) !== districtFilter) return false;
      if (blockFilter && lower(loc.block) !== blockFilter) return false;
      if (villageFilter && lower(loc.village) !== villageFilter) return false;
      return true;
    };

    const areaKey = (loc) => lower(loc.village || loc.block || loc.district || 'Unspecified');
    const farmForRecord = (record, loc) => {
      const d = record?.data || {};
      const directLat = Number(d.latitude ?? d.location?.latitude ?? d.location?.lat);
      const directLng = Number(d.longitude ?? d.location?.longitude ?? d.location?.lng ?? d.location?.long);
      if (Number.isFinite(directLat) && Number.isFinite(directLng)) return { latitude: directLat, longitude: directLng };
      const owner = String(record?.owner || '');
      const candidates = core.farms.filter((f) => String(f.owner || '') === owner);
      const exact = candidates.find((f) => lower(f.village) === lower(loc.village) || lower(f.block) === lower(loc.block) || lower(f.district) === lower(loc.district));
      const farm = exact || candidates[0];
      if (!farm) return { latitude: null, longitude: null };
      const latitude = Number(farm.latitude ?? farm.location?.latitude ?? farm.location?.coordinates?.[1]);
      const longitude = Number(farm.longitude ?? farm.location?.longitude ?? farm.location?.coordinates?.[0]);
      return { latitude, longitude };
    };
    const validCoords = (latitude, longitude) => Number.isFinite(latitude) && Number.isFinite(longitude) && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;

    const groups = new Map();
    const ensure = (loc, coords) => {
      const key = areaKey(loc);
      if (!groups.has(key)) groups.set(key, {
        key,
        label: loc.village || loc.block || loc.district || 'Unspecified',
        state: loc.state || '', district: loc.district || '', block: loc.block || '', village: loc.village || '',
        latitude: coords.latitude, longitude: coords.longitude,
        cases: 0, mortality: 0, severe: 0, vaccinated: 0, eligible: 0,
        diseases: new Map(), species: new Map(),
      });
      const g = groups.get(key);
      if (!validCoords(g.latitude, g.longitude) && validCoords(coords.latitude, coords.longitude)) {
        g.latitude = coords.latitude; g.longitude = coords.longitude;
      }
      return g;
    };

    reports.filter(inPeriod).forEach((r) => {
      const d = r.data || {};
      const loc = recordLocation(r, core.ownerMap);
      const disease = clean(d.suspectedCondition || d.diagnosis || d.otherSymptomText || 'Unspecified condition');
      const species = clean(d.species || d.groupCategory || 'Livestock');
      if (diseaseFilter && !lower(disease).includes(diseaseFilter)) return;
      if (speciesFilter && lower(species) !== speciesFilter) return;
      if (!matches(loc)) return;
      const g = ensure(loc, farmForRecord(r, loc));
      g.cases += 1;
      if (isSevere(d)) g.severe += 1;
      g.diseases.set(disease, (g.diseases.get(disease) || 0) + 1);
      g.species.set(species, (g.species.get(species) || 0) + 1);
    });

    deaths.filter(inPeriod).forEach((r) => {
      const loc = recordLocation(r, core.ownerMap);
      if (!matches(loc)) return;
      const g = ensure(loc, farmForRecord(r, loc));
      g.mortality += Math.max(1, number(r.data?.numberOfDeaths || r.data?.count, 1));
    });

    // Vaccination gap is calculated from actual animal and vaccination records in each area.
    // We use animals as the eligible denominator and unique vaccinated animal IDs as the numerator.
    const vaccinationByArea = new Map();
    core.animals.forEach((animal) => {
      const farm = core.farms.find((f) => String(f._id) === String(animal.farm));
      const loc = {
        state: clean(farm?.state || core.ownerMap.get(String(animal.owner))?.profile?.state),
        district: clean(farm?.district || core.ownerMap.get(String(animal.owner))?.profile?.district),
        block: clean(farm?.block || farm?.taluka || core.ownerMap.get(String(animal.owner))?.profile?.block),
        village: clean(farm?.village || core.ownerMap.get(String(animal.owner))?.profile?.village),
      };
      if (!matches(loc)) return;
      const key = areaKey(loc);
      const row = vaccinationByArea.get(key) || { loc, eligibleIds: new Set(), vaccinatedIds: new Set() };
      const animalId = clean(animal.animalRecordId || animal.animalId || animal._id);
      if (animalId) row.eligibleIds.add(animalId);
      vaccinationByArea.set(key, row);
    });
    core.vaccinations.forEach((v) => {
      const animal = core.animals.find((a) => clean(a.animalRecordId || a.animalId || a._id) === clean(v.animalRecordId || v.animalId));
      const farm = animal ? core.farms.find((f) => String(f._id) === String(animal.farm)) : core.farms.find((f) => String(f._id) === String(v.farm));
      const owner = core.ownerMap.get(String(v.owner));
      const loc = { state: clean(farm?.state || owner?.profile?.state), district: clean(farm?.district || owner?.profile?.district), block: clean(farm?.block || owner?.profile?.block), village: clean(farm?.village || owner?.profile?.village) };
      if (!matches(loc)) return;
      const key = areaKey(loc);
      const row = vaccinationByArea.get(key) || { loc, eligibleIds: new Set(), vaccinatedIds: new Set() };
      const animalId = clean(v.animalRecordId || v.animalId);
      if (animalId) row.vaccinatedIds.add(animalId);
      vaccinationByArea.set(key, row);
    });

    vaccinationByArea.forEach((row, key) => {
      const g = ensure(row.loc, farmForRecord({ owner: [...core.ownerMap.keys()].find((id) => id === String(row.loc.owner || '')) }, row.loc));
      // If the area already has coordinates, preserve them. Otherwise derive from any farm in that area.
      if (!validCoords(g.latitude, g.longitude)) {
        const farm = core.farms.find((f) => areaKey({ district: f.district, block: f.block, village: f.village }) === key);
        if (farm) { g.latitude = Number(farm.latitude ?? farm.location?.coordinates?.[1]); g.longitude = Number(farm.longitude ?? farm.location?.coordinates?.[0]); }
      }
      g.eligible = Math.max(g.eligible, row.eligibleIds.size);
      g.vaccinated = Math.max(g.vaccinated, [...row.vaccinatedIds].filter((id) => row.eligibleIds.has(id)).length);
    });

    const diseaseSet = new Set(); const speciesSet = new Set();
    const points = []; const unlocated = [];
    [...groups.values()].forEach((g) => {
      g.diseases.forEach((_, disease) => diseaseSet.add(disease));
      g.species.forEach((_, species) => speciesSet.add(species));
      const coverage = percent(g.vaccinated, g.eligible);
      const vaccinationGap = Math.max(0, 100 - coverage);
      const riskScore = Math.min(100, g.cases * 18 + g.severe * 28 + g.mortality * 15 + vaccinationGap * 0.25);
      const level = riskScore >= 70 ? 'critical' : riskScore >= 50 ? 'high' : riskScore >= 25 ? 'moderate' : 'low';
      if (riskFilter && level !== riskFilter && !(riskFilter === 'high' && level === 'critical')) return;
      const topDisease = [...g.diseases.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 'No disease signal';
      const topSpecies = [...g.species.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 'Livestock';
      const point = {
        label: g.label, state: g.state, district: g.district, block: g.block, village: g.village,
        latitude: g.latitude, longitude: g.longitude,
        cases: g.cases, mortality: g.mortality, severe: g.severe,
        vaccinated: g.vaccinated, eligible: g.eligible, vaccinationCoverage: coverage, vaccinationGap,
        riskScore: Math.round(riskScore), level, topDisease, topSpecies,
      };
      if (validCoords(g.latitude, g.longitude)) points.push(point); else unlocated.push(point);
    });

    const totals = points.concat(unlocated).reduce((acc, p) => {
      acc.cases += p.cases; acc.mortality += p.mortality; acc.vaccinated += p.vaccinated; acc.eligible += p.eligible; acc.highRisk += ['high','critical'].includes(p.level) ? 1 : 0; return acc;
    }, { cases: 0, mortality: 0, vaccinated: 0, eligible: 0, highRisk: 0 });

    return res.json({ success: true, data: {
      points, unlocated,
      filters: { diseases: [...diseaseSet].sort(), species: [...speciesSet].sort(), districts: [...new Set([...groups.values()].map((g) => g.district).filter(Boolean))].sort(), blocks: [...new Set([...groups.values()].map((g) => g.block).filter(Boolean))].sort(), villages: [...new Set([...groups.values()].map((g) => g.village).filter(Boolean))].sort() },
      totals: { ...totals, vaccinationCoverage: percent(totals.vaccinated, totals.eligible), vaccinationGap: Math.max(0, 100 - percent(totals.vaccinated, totals.eligible)) },
      meta: { located: points.length, unlocated: unlocated.length, periodDays, mode },
    } });
  } catch (error) { next(error); }
};

const vaccinationPrograms = async (req, res, next) => {
  try {
    const core = await fetchCore(req.user); const animalMap = new Map(core.animals.map((a) => [clean(a.animalRecordId || a._id || a.animalId), a])); const groups = new Map();
    core.vaccinations.forEach((v) => {
      const animal = animalMap.get(clean(v.animalRecordId)) || core.animals.find((a) => clean(a.animalId) === clean(v.animalId));
      const farmer = core.ownerMap.get(String(v.owner)); const loc = animal?.farm ? core.farms.find((f) => String(f._id) === String(animal.farm)) : null;
      const location = clean(loc?.district || farmer?.profile?.district || loc?.village || farmer?.profile?.village || 'Unspecified');
      const campaign = clean(v.vaccineName || 'Vaccination'); const species = clean(v.species || animal?.species || 'Livestock'); const key = `${campaign}|${location}|${species}`;
      const row = groups.get(key) || { campaign, location, species, vaccinated: 0 }; row.vaccinated += 1; groups.set(key, row);
    });
    const items = [...groups.values()].map((r) => {
      const eligible = Math.max(r.vaccinated, core.animals.filter((a) => lower(a.species) === lower(r.species)).length || r.vaccinated);
      const coverage = percent(r.vaccinated, eligible);
      return { ...r, eligible, coverage: `${coverage}%`, coverageValue: coverage, status: coverage >= 80 ? 'On Track' : coverage >= 50 ? 'Needs Attention' : 'Gap' };
    });
    const byArea = items.map((x) => ({ label: x.location, value: x.coverageValue })).slice(0,10);
    const status = ['On Track','Needs Attention','Gap'].map((label) => ({ label, value: items.filter((x) => x.status === label).length }));
    return res.json({ success: true, data: { items, charts: { coverage: byArea, status } } });
  } catch (error) { next(error); }
};

const treatments = async (req, res, next) => {
  try {
    const core = await fetchCore(req.user); const records = core.records.filter((r) => r.collection === 'health_records'); const map = new Map();
    records.forEach((r) => {
      const d = r.data || {}; const loc = recordLocation(r, core.ownerMap); const disease = clean(d.diagnosis || d.issue || d.recordType || 'Clinical care'); const key = `${lower(disease)}|${lower(loc.district || loc.village)}`;
      const row = map.get(key) || { disease, location: locLabel(loc), cases: 0, recovered: 0, referred: 0, unresolved: 0 };
      row.cases += 1; const st = lower(d.status || d.outcome); if (st.includes('recover') || st.includes('resolved') || st.includes('completed')) row.recovered += 1; else if (st.includes('refer') || lower(d.recordType).includes('sample')) row.referred += 1; else row.unresolved += 1; map.set(key,row);
    });
    const items = [...map.values()].map((x) => ({ ...x, outcome: x.recovered >= x.unresolved ? 'Improving' : 'Active follow-up' }));
    const chart = items.slice(0,10).map((x)=>({label:x.disease,value:x.cases}));
    return res.json({ success: true, data: { items, charts: { trend: chart } } });
  } catch (error) { next(error); }
};

const laboratory = async (req, res, next) => {
  try {
    const core = await fetchCore(req.user); const resultBySample = new Map(labResults(core).map((r) => [clean(r.data?.sampleId || r.data?.id), r.data || {}]));
    const seen = new Set(); const items = [];
    labSamples(core).forEach((r) => {
      const d = r.data || {}; const sampleId = clean(d.sampleId || d.id || r._id); if (seen.has(sampleId)) return; seen.add(sampleId);
      const result = resultBySample.get(sampleId) || {}; const loc = recordLocation(r, core.ownerMap);
      items.push({ sampleId, caseId: clean(d.caseId), location: locLabel(loc), status: clean(d.status || 'Received'), priority: clean(d.priority || 'Medium'), result: clean(result.result || result.interpretation || result.verifiedResult || d.result), date: d.collectionDate || d.date || r.createdAt });
    });
    const statusMap = new Map(); items.forEach((x)=>statusMap.set(x.status,(statusMap.get(x.status)||0)+1));
    const statusChart=[...statusMap].map(([label,value])=>({label,value}));
    const turnaround = labResults(core).map((r) => {
      const d=r.data||{}; const start=new Date(d.receivedAt||d.createdAt||r.createdAt); const end=new Date(d.reportedAt||d.completedAt||r.updatedAt); const hours=(end-start)/36e5; return Number.isFinite(hours)&&hours>=0?hours:null;
    }).filter((x)=>x!=null);
    const avg = turnaround.length ? Math.round(turnaround.reduce((a,b)=>a+b,0)/turnaround.length*10)/10 : 0;
    return res.json({ success: true, data: { items, charts: { status: statusChart, turnaround: [{ label: 'Average TAT (hrs)', value: avg }] } } });
  } catch (error) { next(error); }
};

const fieldOperations = async (req, res, next) => {
  try {
    const core = await fetchCore(req.user); const items = healthReports(core).filter((r) => !isClosed(r.data?.status)).map((r) => {
      const d=r.data||{}; const loc=recordLocation(r,core.ownerMap); return { caseId: clean(d.caseId||r._id), location: locLabel(loc), priority: clean(d.priority || (isSevere(d)?'High':'Medium')), veterinarian: clean(d.assignedVetName||d.assignedVeterinarianName), paraveterinary: clean(d.assignedParaveterinaryName||d.assignedParavetName), visitStatus: clean(d.visitStatus||d.status||'Pending'), due: d.dueDate||d.scheduledDate||d.assignedAt||d.submittedAt||r.createdAt };
    });
    core.assistance.filter((a)=>!isClosed(a.status)).forEach((a)=>items.push({caseId:`ASSIST-${a._id}`,location:'Farmer assistance request',priority:a.emergency?'High':'Medium',veterinarian:a.assignedProfessionalRole?.includes('Veterinarian')?a.assignedProfessionalName:'',paraveterinary:a.assignedProfessionalRole?.toLowerCase().includes('para')?a.assignedProfessionalName:'',visitStatus:a.status,due:a.requestedDate||a.createdAt}));
    return res.json({ success: true, data: { items } });
  } catch (error) { next(error); }
};

const mortality = async (req, res, next) => {
  try {
    const core=await fetchCore(req.user); const items=mortalityReports(core).map((r)=>{const d=r.data||{};const loc=recordLocation(r,core.ownerMap);return {location:locLabel(loc),species:clean(d.species||d.groupCategory||'Livestock'),disease:clean(d.probableCause||d.suspectedCause||d.cause||'Under investigation'),count:number(d.numberOfDeaths||d.count,1),period:d.dateOfDeath||d.reportedDate||dateKey(r.createdAt)};});
    const trendMap=new Map();items.forEach((x)=>{const k=dateKey(x.period)||clean(x.period);trendMap.set(k,(trendMap.get(k)||0)+x.count)});const trend=[...trendMap].sort().slice(-12).map(([label,value])=>({label,value}));
    return res.json({success:true,data:{items,charts:{trend}}});
  } catch(error){next(error);}
};

const advisories = async (req,res,next)=>{
  try{const core=await fetchCore(req.user);const items=core.records.filter((r)=>r.collection==='advisories').map((r)=>{const d=r.data||{};return {id:String(r._id),title:clean(d.title||d.message||'Animal health advisory'),type:clean(d.type||'Health Advisory'),target:clean(d.target||d.location||d.district||'Jurisdiction'),language:clean(d.language||'English'),publishedAt:d.publishedAt||d.createdAt||r.createdAt,expiresAt:d.expiresAt||'',status:clean(d.status||'Published')};});return res.json({success:true,data:{items}});}catch(error){next(error);}
};

const reports = async (req,res,next)=>{
  try{const core=await fetchCore(req.user);const now=new Date().toISOString();const items=[
    {id:'surveillance-summary',name:'Animal Health Surveillance Summary',period:'Current',scope:getProfileLocation(req.user).district||getProfileLocation(req.user).state||'Jurisdiction',generatedAt:now,status:'Ready',records:healthReports(core).length},
    {id:'vaccination-summary',name:'Vaccination Coverage Summary',period:'Current',scope:'Livestock population',generatedAt:now,status:'Ready',records:core.vaccinations.length},
    {id:'mortality-summary',name:'Mortality Signal Summary',period:'Current',scope:'Reported mortality',generatedAt:now,status:'Ready',records:mortalityReports(core).length},
    {id:'laboratory-summary',name:'Laboratory Diagnostic Summary',period:'Current',scope:'Diagnostic samples/results',generatedAt:now,status:'Ready',records:labSamples(core).length+labResults(core).length},
  ];return res.json({success:true,data:{items}});}catch(error){next(error);}
};

const dataQuality = async (req,res,next)=>{
  try{const core=await fetchCore(req.user);const specs=[
    ['Farmer','health_reports',['caseId','severity','location']],['Farmer','mortality_reports',['numberOfDeaths','species']],['Para-veterinary Worker','samples',['caseId','sampleType','farmerId']],['Veterinarian','diagnoses',['caseId','farmerId']],['Laboratory Officer','results',['sampleId','result']],
  ];const items=specs.map(([source,collection,fields])=>{const records=core.records.filter((r)=>r.collection===collection);let missing=0;records.forEach((r)=>fields.forEach((f)=>{const d=r.data||{};if(f==='location'){const l=recordLocation(r,core.ownerMap);if(!l.village&&!l.district)missing+=1;}else if(d[f]==null||d[f]==='')missing+=1;}));return {source,collection,records:records.length,requiredFields:fields.join(', '),missingFields:missing,status:records.length===0?'No Data':missing===0?'Good':missing<=records.length?'Needs Review':'Incomplete'};});return res.json({success:true,data:{items}});}catch(error){next(error);}
};

module.exports={overview,districts,surveillance,riskMap,vaccinationPrograms,treatments,laboratory,fieldOperations,mortality,advisories,reports,dataQuality};
