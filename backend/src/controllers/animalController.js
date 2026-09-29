const mongoose = require('mongoose');
const Animal = require('../models/Animal');
const Farm = require('../models/Farm');
const User = require('../models/User');
const Case = require('../models/Case');
const Treatment = require('../models/Treatment');
const Vaccination = require('../models/Vaccination');
const Sample = require('../models/Sample');
const LabResult = require('../models/LabResult');
const VeterinaryAssistanceRequest = require('../models/VeterinaryAssistanceRequest');
const RoleRecord = require('../models/RoleRecord');
const { writeAudit } = require('../services/integrationService');

const getUserId = (req) => req.user?._id;
const isValidId = (id) => mongoose.isValidObjectId(id);
const clean = (value) => typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();
const safeSex = (value) => ['Male', 'Female', 'Unknown'].includes(clean(value)) ? clean(value) : 'Unknown';

const FARMER_ROLES = new Set(['Farmer', 'farmer']);

const isFarmer = (user) => FARMER_ROLES.has(user?.role);

const nextAnimalId = async (ownerId) => {
  const prefix = `JR-ANI-${new Date().getFullYear()}-`;
  for (let i = 0; i < 20; i += 1) {
    const candidate = `${prefix}${Math.floor(100000 + Math.random() * 900000)}`;
    if (!(await Animal.exists({ owner: ownerId, animalId: candidate }))) return candidate;
  }
  return `${prefix}${String(Date.now()).slice(-6)}`;
};

const createAnimal = async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ success: false, message: 'Authentication required.' });
    const { farmId, animalId, tagId, tagNumber, name, species, breed, gender, sex, age, dateOfBirth, weight, color, purpose, healthStatus, vaccinationStatus, notes, quantity, numberOfBirds } = req.body || {};
    if (!clean(species)) return res.status(400).json({ success: false, message: 'Species is required.' });
    if (!farmId || !isValidId(farmId)) return res.status(400).json({ success: false, message: 'A valid farmId is required.' });
    const farm = await Farm.findOne({ _id: farmId, owner: userId, status: 'active' });
    if (!farm) return res.status(404).json({ success: false, message: 'Active farm not found.' });
    const canonicalAnimalId = clean(animalId) || await nextAnimalId(userId);
    const tag = clean(tagId || tagNumber || '');
    const duplicate = await Animal.findOne({ owner: userId, $or: [{ animalId: canonicalAnimalId }, ...(tag ? [{ tagNumber: tag }] : [])] });
    if (duplicate) return res.status(409).json({ success: false, message: 'An animal with this Animal ID or tag already exists.' });
    const animal = await Animal.create({
      owner: userId, farm: farm._id, animalId: canonicalAnimalId, tagNumber: tag, name: clean(name || ''), species: clean(species), breed: clean(breed || ''),
      sex: safeSex(sex || gender), age: age === '' || age == null ? null : Number(age), dateOfBirth: dateOfBirth || null, weight: weight === '' || weight == null ? null : Number(weight),
      color: clean(color || ''), purpose: clean(purpose || ''), quantity: Number(quantity) || 1, numberOfBirds: Number(numberOfBirds) || 0,
      healthStatus: clean(healthStatus) || 'Healthy', vaccinationStatus: clean(vaccinationStatus) || 'Not Vaccinated', notes: clean(notes || ''),
    });
    await writeAudit(req.user, 'ANIMAL_CREATED', { animalMongoId: String(animal._id), animalId: animal.animalId, farmId: String(animal.farm) }, 'Animal');
    return res.status(201).json({ success: true, message: 'Animal added successfully.', data: { animal } });
  } catch (error) { next(error); }
};

const getAnimals = async (req, res, next) => {
  try {
    const filter = { status: 'active' };
    const effectiveOwnerId = isFarmer(req.user)
      ? getUserId(req)
      : (isValidId(req.query.farmerId || req.query.owner) ? (req.query.farmerId || req.query.owner) : null);

    if (effectiveOwnerId) {
      filter.owner = effectiveOwnerId;
    }

    if (req.query.farmId) {
      if (!isValidId(req.query.farmId)) return res.status(400).json({ success: false, message: 'Invalid farm ID.' });
      filter.farm = req.query.farmId;
    }
    if (req.query.species) filter.species = req.query.species;
    if (req.query.healthStatus) filter.healthStatus = req.query.healthStatus;

    const canonicalAnimals = await Animal.find(filter).sort({ createdAt: -1 }).lean();

    // Controlled compatibility layer: merge any livestock from RoleRecord belonging to this owner
    let mergedAnimals = canonicalAnimals.map((a) => ({
      ...a,
      animalMongoId: String(a._id),
      farmId: a.farm ? String(a.farm) : null,
    }));

    if (effectiveOwnerId) {
      const rrFilter = {
        owner: effectiveOwnerId,
        collection: 'livestock',
      };
      const roleRecords = await RoleRecord.find(rrFilter).sort({ createdAt: -1 }).lean();

      for (const record of roleRecords) {
        const d = record.data || {};
        const animalId = clean(d.id || d.animalId || `ANI-${String(record._id).slice(-6).toUpperCase()}`);
        const tagNumber = clean(d.billaNumber || d.tagNumber || d.tagId || '');
        const species = clean(d.species || d.category || 'Cattle');
        const healthStatus = clean(d.healthStatus || 'Healthy');
        const rawStatus = clean(d.status || (healthStatus.toLowerCase() === 'deceased' ? 'deceased' : 'active'));

        // Check active status filter
        if (filter.status === 'active' && rawStatus.toLowerCase() === 'deceased') {
          continue;
        }

        // Check query filters
        if (req.query.species && species.toLowerCase() !== String(req.query.species).toLowerCase()) {
          continue;
        }
        if (req.query.healthStatus && healthStatus.toLowerCase() !== String(req.query.healthStatus).toLowerCase()) {
          continue;
        }

        // Deduplicate against existing canonical animals
        const alreadyExists = mergedAnimals.some((existing) => {
          if (existing.animalId && animalId && existing.animalId.toLowerCase() === animalId.toLowerCase()) return true;
          if (existing.tagNumber && tagNumber && existing.tagNumber.toLowerCase() === tagNumber.toLowerCase()) return true;
          if (String(existing._id) === String(record._id)) return true;
          return false;
        });

        if (!alreadyExists) {
          mergedAnimals.push({
            _id: record._id,
            animalMongoId: String(record._id),
            animalId,
            tagNumber,
            name: clean(d.name || ''),
            species,
            breed: clean(d.breed || ''),
            sex: safeSex(d.gender || d.sex),
            age: d.age != null ? (Number(String(d.age).replace(/\D/g, '')) || null) : null,
            weight: d.weight != null ? (Number(d.weight) || null) : null,
            healthStatus,
            vaccinationStatus: clean(d.vaccinationStatus || 'Not Vaccinated'),
            farm: d.farmId || d.farm || null,
            farmId: d.farmId || d.farm || null,
            owner: record.owner,
            quantity: Number(d.quantity) || 1,
            numberOfBirds: Number(d.numberOfBirds) || 0,
            status: rawStatus,
            createdAt: record.createdAt || d.createdAt,
            updatedAt: record.updatedAt || d.updatedAt,
            __fromRoleRecord: true,
          });
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Animals fetched successfully.',
      data: {
        animals: mergedAnimals,
        count: mergedAnimals.length,
      },
    });
  } catch (error) { next(error); }
};

const resolveAnimalDoc = async (animalIdParam, reqUser) => {
  const param = clean(animalIdParam);
  let animal = null;

  if (isValidId(param)) {
    animal = await Animal.findById(param).lean();
  }
  if (!animal) {
    animal = await Animal.findOne({ animalId: param }).lean()
      || await Animal.findOne({ tagNumber: param }).lean();
  }
  if (!animal) {
    // Check RoleRecord collection: 'livestock'
    const roleRecord = isValidId(param) ? await RoleRecord.findById(param).lean() : null;
    if (roleRecord && roleRecord.collection === 'livestock') {
      animal = { _id: roleRecord._id, ...roleRecord.data, owner: roleRecord.owner, __fromRoleRecord: true };
    } else {
      const match = await RoleRecord.findOne({
        collection: 'livestock',
        $or: [{ 'data.animalId': param }, { 'data.tagNumber': param }, { 'data.tagId': param }, { 'data.id': param }],
      }).lean();
      if (match) animal = { _id: match._id, ...match.data, owner: match.owner, __fromRoleRecord: true };
    }
  }

  if (animal && isFarmer(reqUser) && String(animal.owner) !== String(reqUser._id)) {
    return null;
  }
  return animal;
};

const getAnimal = async (req, res, next) => {
  try {
    const animal = await resolveAnimalDoc(req.params.animalId, req.user);
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found.' });
    return res.status(200).json({ success: true, message: 'Animal fetched successfully.', data: { animal } });
  } catch (error) { next(error); }
};

const getAnimalHistory = async (req, res, next) => {
  try {
    const animal = await resolveAnimalDoc(req.params.animalId, req.user);
    if (!animal) {
      return res.status(404).json({ success: false, message: 'Animal not found or you do not have permission to view its records.' });
    }

    const ownerId = animal.owner;
    const animalMongoId = String(animal._id);
    const canonicalAnimalId = clean(animal.animalId || animal.id || '');
    const tagNumber = clean(animal.tagNumber || animal.tagId || animal.billaNumber || '');
    const animalName = clean(animal.name || animal.animalName || '');
    const species = clean(animal.species || animal.category || animal.animalType || 'Livestock');

    const matchIds = [animalMongoId, canonicalAnimalId, tagNumber, animalName].filter(Boolean);

    // Parallel fetch related collections
    const [farmer, farm, cases, roleHealthReports, treatments, roleDiagnoses, rolePrescriptions, vaccinations, roleVaccinations, samples, roleSamples, labResults, roleLabResults, assistanceRequests] = await Promise.all([
      ownerId ? User.findById(ownerId).select('fullName email mobile profile').lean() : null,
      animal.farm && isValidId(animal.farm) ? Farm.findById(animal.farm).lean() : Farm.findOne({ owner: ownerId, status: 'active' }).lean(),
      Case.find({ owner: ownerId, $or: [{ animalIds: { $in: matchIds } }, { animalIds: canonicalAnimalId }] }).sort({ createdAt: -1 }).lean(),
      RoleRecord.find({ owner: ownerId, collection: 'health_reports' }).sort({ createdAt: -1 }).lean(),
      Treatment.find({ owner: ownerId, animalId: { $in: matchIds } }).sort({ startedAt: -1 }).lean(),
      RoleRecord.find({ owner: ownerId, collection: 'diagnoses' }).sort({ createdAt: -1 }).lean(),
      RoleRecord.find({ owner: ownerId, collection: 'prescriptions' }).sort({ createdAt: -1 }).lean(),
      Vaccination.find({ owner: ownerId, $or: [{ animalRecordId: { $in: matchIds } }, { animalId: { $in: matchIds } }, ...(tagNumber ? [{ tagNumber }] : [])] }).sort({ date: -1 }).lean(),
      RoleRecord.find({ owner: ownerId, collection: 'vaccinations' }).sort({ createdAt: -1 }).lean(),
      Sample.find({ owner: ownerId, $or: [{ animalId: { $in: matchIds } }] }).sort({ collectionDate: -1 }).lean(),
      RoleRecord.find({ owner: ownerId, collection: { $in: ['samples', 'lab_samples'] } }).sort({ createdAt: -1 }).lean(),
      LabResult.find({ owner: ownerId, $or: [{ animalId: { $in: matchIds } }] }).sort({ testedAt: -1 }).lean(),
      RoleRecord.find({ owner: ownerId, collection: 'results' }).sort({ createdAt: -1 }).lean(),
      VeterinaryAssistanceRequest.find({ owner: ownerId, $or: [{ animalRecordId: { $in: matchIds } }, { animalId: { $in: matchIds } }] }).sort({ createdAt: -1 }).lean(),
    ]);

    // Filter role records for this specific animal
    const matchesAnimal = (d) => {
      if (!d || typeof d !== 'object') return false;
      const ids = [d.animalId, d.animalRecordId, d.tagNumber, d.tagId, d.id, d._recordId, d.animalName, d.name, ...(Array.isArray(d.selectedAnimalIds) ? d.selectedAnimalIds : [])].filter(Boolean).map(String);
      return ids.some((id) => matchIds.includes(id));
    };

    const matchingHealthReports = roleHealthReports.filter((r) => matchesAnimal(r.data)).map((r) => ({ id: String(r._id), ...r.data, createdAt: r.createdAt, updatedAt: r.updatedAt }));
    const matchingDiagnoses = roleDiagnoses.filter((r) => matchesAnimal(r.data)).map((r) => ({ id: String(r._id), ...r.data, createdAt: r.createdAt }));
    const matchingPrescriptions = rolePrescriptions.filter((r) => matchesAnimal(r.data)).map((r) => ({ id: String(r._id), ...r.data, createdAt: r.createdAt }));
    const matchingRoleVaccinations = roleVaccinations.filter((r) => matchesAnimal(r.data)).map((r) => ({ id: String(r._id), ...r.data, createdAt: r.createdAt }));
    const matchingRoleSamples = roleSamples.filter((r) => matchesAnimal(r.data)).map((r) => ({ id: String(r._id), ...r.data, createdAt: r.createdAt }));
    const matchingRoleLabResults = roleLabResults.filter((r) => matchesAnimal(r.data)).map((r) => ({ id: String(r._id), ...r.data, createdAt: r.createdAt }));

    // Extract all unique symptoms
    const symptomsSet = new Set();
    cases.forEach((c) => (c.symptoms || []).forEach((s) => symptomsSet.add(s)));
    matchingHealthReports.forEach((hr) => {
      const symList = Array.isArray(hr.symptoms) ? hr.symptoms : [];
      symList.forEach((s) => symptomsSet.add(typeof s === 'string' ? s : s?.label || s?.id || ''));
      if (hr.otherSymptomText) symptomsSet.add(hr.otherSymptomText);
    });

    // Extract AMU / MRL assessments
    const amuMrlAssessments = [];
    treatments.forEach((t) => {
      if (t.amuResult || t.mrlResult || t.withdrawal?.withdrawalDays != null || t.antimicrobial) {
        amuMrlAssessments.push({
          treatmentId: t.treatmentId,
          caseId: t.caseId,
          medication: t.medication,
          antimicrobial: t.antimicrobial,
          dose: `${t.dose || ''} ${t.doseUnit || ''}`.trim(),
          route: t.route,
          startedAt: t.startedAt,
          endedAt: t.endedAt,
          status: t.status,
          amuResult: t.amuResult,
          mrlResult: t.mrlResult,
          withdrawal: t.withdrawal,
        });
      }
    });

    // Build consolidated chronological timeline
    const timelineEvents = [];

    // 1. Animal registration/creation
    timelineEvents.push({
      date: animal.createdAt || animal.registeredDate || new Date(),
      stage: 'Animal Registered',
      category: 'Registration',
      title: `${species} Registered (${animal.name || canonicalAnimalId || 'Animal'})`,
      details: `Registered with status: ${animal.healthStatus || 'Healthy'}, Breed: ${animal.breed || 'Unknown'}, Age: ${animal.age || 'N/A'}.`,
      actorRole: 'Farmer',
      badgeColor: 'emerald',
    });

    // 2. Health Cases & Reports
    cases.forEach((c) => {
      timelineEvents.push({
        date: c.createdAt,
        stage: 'Health Case Reported',
        category: 'Health Case',
        title: `Case ${c.caseId} Reported`,
        details: `Symptoms: ${(c.symptoms || []).join(', ') || 'General health concern'}. Status: ${c.status}. Priority: ${c.priority}.`,
        caseId: c.caseId,
        actorRole: c.createdByRole || 'Farmer',
        badgeColor: 'amber',
      });
      (c.timeline || []).forEach((tl) => {
        timelineEvents.push({
          date: tl.occurredAt || tl.date || c.createdAt,
          stage: tl.stage || tl.eventType || 'Case Progress',
          category: 'Health Case',
          title: `Case ${c.caseId}: ${tl.stage || tl.eventType}`,
          details: tl.details || `Status: ${tl.status || ''}`,
          caseId: c.caseId,
          sampleId: tl.sampleId,
          actorRole: tl.actorRole || 'Veterinary Team',
          badgeColor: 'blue',
        });
      });
    });

    matchingHealthReports.forEach((hr) => {
      if (!cases.some((c) => c.caseId === hr.caseId)) {
        timelineEvents.push({
          date: hr.createdAt || hr.submittedAt || new Date(),
          stage: 'Health Issue Reported',
          category: 'Health Case',
          title: hr.caseId ? `Case ${hr.caseId} Reported` : 'Health Issue Reported',
          details: `Reported issue: ${hr.otherSymptomText || (Array.isArray(hr.symptoms) ? hr.symptoms.map(s => typeof s === 'string' ? s : s.label).join(', ') : '') || 'Health concern'}. Status: ${hr.status || 'Submitted'}.`,
          caseId: hr.caseId,
          actorRole: 'Farmer',
          badgeColor: 'amber',
        });
      }
    });

    // 3. Veterinary Assistance Requests
    assistanceRequests.forEach((reqItem) => {
      timelineEvents.push({
        date: reqItem.createdAt,
        stage: 'Veterinary Assistance Requested',
        category: 'Consultation',
        title: `${reqItem.assistanceType || 'Veterinary Assistance'} (${reqItem.status || 'Pending'})`,
        details: `${reqItem.healthIssue || 'Issue'}: ${reqItem.description || ''}. Assigned to: ${reqItem.assignedProfessionalName || 'Pending'}.`,
        actorRole: 'Farmer',
        badgeColor: 'purple',
      });
    });

    // 4. Samples collected & tests
    samples.forEach((s) => {
      timelineEvents.push({
        date: s.collectionDate || s.createdAt,
        stage: 'Sample Collected',
        category: 'Diagnostics',
        title: `Sample ${s.sampleId} (${s.sampleType})`,
        details: `Diagnostic sample collected for case ${s.caseId}. Test required: ${s.testRequired || 'General analysis'}. Status: ${s.status}.`,
        caseId: s.caseId,
        sampleId: s.sampleId,
        actorRole: 'Para-veterinary / Laboratory',
        badgeColor: 'indigo',
      });
    });

    matchingRoleSamples.forEach((rs) => {
      if (!samples.some((s) => s.sampleId === rs.sampleId)) {
        timelineEvents.push({
          date: rs.collectionDate || rs.createdAt,
          stage: 'Sample Referral',
          category: 'Diagnostics',
          title: `Sample ${rs.sampleId || rs.id} (${rs.sampleType || 'Diagnostic'})`,
          details: `Referred to ${rs.laboratoryName || 'Laboratory'}. Status: ${rs.status || 'Sent'}.`,
          caseId: rs.caseId,
          sampleId: rs.sampleId,
          actorRole: 'Veterinary Team',
          badgeColor: 'indigo',
        });
      }
    });

    // 5. Lab Results
    labResults.forEach((lr) => {
      timelineEvents.push({
        date: lr.publishedAt || lr.testedAt || lr.createdAt,
        stage: 'Laboratory Result Available',
        category: 'Diagnostics',
        title: `Lab Report ${lr.labResultId}: ${lr.outcome}`,
        details: `Test: ${lr.testName || 'Diagnostic Test'}. Result: ${lr.result || lr.outcome}. Findings: ${lr.findings || lr.notes || 'None'}.`,
        caseId: lr.caseId,
        sampleId: lr.sampleId,
        actorRole: 'Laboratory Officer',
        badgeColor: lr.outcome === 'POSITIVE' ? 'rose' : lr.outcome === 'NEGATIVE' ? 'emerald' : 'sky',
      });
    });

    matchingRoleLabResults.forEach((rlr) => {
      if (!labResults.some((lr) => lr.labResultId === (rlr.labReportId || rlr.resultId || rlr.id))) {
        timelineEvents.push({
          date: rlr.date || rlr.createdAt,
          stage: 'Laboratory Result',
          category: 'Diagnostics',
          title: `Lab Report ${rlr.labReportId || rlr.resultId || rlr.id}: ${rlr.outcome || rlr.result || 'Available'}`,
          details: `Test: ${rlr.testType || rlr.testRequired || 'Analysis'}. Result: ${rlr.result || ''}. Remarks: ${rlr.remarks || rlr.details || ''}.`,
          caseId: rlr.caseId,
          sampleId: rlr.sampleId,
          actorRole: 'Laboratory Officer',
          badgeColor: 'sky',
        });
      }
    });

    // 6. Treatments & Prescriptions
    treatments.forEach((t) => {
      timelineEvents.push({
        date: t.startedAt || t.createdAt,
        stage: 'Treatment Prescribed',
        category: 'Treatment',
        title: `Treatment: ${t.medication}`,
        details: `Diagnosis: ${t.diagnosisText || 'Clinical diagnosis'}. Dose: ${t.dose || ''} ${t.doseUnit || ''} (${t.route || ''}, ${t.frequency || ''}, ${t.durationDays ? `${t.durationDays} days` : ''}). Antimicrobial: ${t.antimicrobial ? 'Yes' : 'No'}. Status: ${t.status}.`,
        caseId: t.caseId,
        actorRole: 'Veterinarian',
        badgeColor: 'emerald',
      });
    });

    matchingDiagnoses.forEach((d) => {
      if (!treatments.some((t) => t.treatmentId === d.id)) {
        timelineEvents.push({
          date: d.createdAt || d.date,
          stage: 'Clinical Diagnosis',
          category: 'Treatment',
          title: `Diagnosis: ${d.diagnosis || d.suspectedCondition || 'Clinical Review'}`,
          details: `Prescription: ${d.prescriptionDetails || d.treatment || d.medicine || 'No prescription notes'}. Status: ${d.status || 'Active'}.`,
          caseId: d.caseId,
          actorRole: 'Veterinarian',
          badgeColor: 'emerald',
        });
      }
    });

    // 7. Vaccinations
    vaccinations.forEach((v) => {
      timelineEvents.push({
        date: v.date,
        stage: 'Vaccination Administered',
        category: 'Vaccination',
        title: `Vaccine: ${v.vaccineName}`,
        details: `Dose: ${v.dose || 'Standard'}, Route: ${v.route || 'Injection'}, Batch: ${v.batchNumber || 'N/A'}. Next Due: ${v.nextDueDate ? new Date(v.nextDueDate).toISOString().slice(0, 10) : 'None'}. Administered by: ${v.administeredBy || 'Veterinary Staff'}.`,
        actorRole: v.sourceRole || 'Veterinary Staff',
        badgeColor: 'teal',
      });
    });

    matchingRoleVaccinations.forEach((rv) => {
      if (!vaccinations.some((v) => v.vaccineName === (rv.vaccineName || rv.title || rv.disease))) {
        timelineEvents.push({
          date: rv.date || rv.scheduledDate || rv.createdAt,
          stage: 'Vaccination Recorded',
          category: 'Vaccination',
          title: `Vaccine: ${rv.vaccineName || rv.disease || rv.title}`,
          details: `Scheduled/Administered: ${rv.date || rv.scheduledDate || ''}. Next Due: ${rv.nextDueDate || 'None'}. Status: ${rv.status || 'Completed'}.`,
          actorRole: 'Veterinary Staff',
          badgeColor: 'teal',
        });
      }
    });

    // Sort timeline chronologically descending (newest first)
    timelineEvents.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Consolidate Prescriptions list
    const prescriptions = [
      ...treatments.map((t) => ({
        id: t.treatmentId,
        medication: t.medication,
        dosage: `${t.dose || ''} ${t.doseUnit || ''}`.trim(),
        frequency: t.frequency,
        duration: t.durationDays ? `${t.durationDays} days` : '',
        route: t.route,
        startDate: t.startedAt,
        endDate: t.endedAt,
        status: t.status,
        diagnosis: t.diagnosisText,
        antimicrobial: Boolean(t.antimicrobial),
        withdrawalDays: t.withdrawal?.withdrawalDays,
        safeDate: t.withdrawal?.safeDate,
        notes: t.notes,
      })),
      ...matchingPrescriptions.map((p) => ({
        id: p.id,
        medication: p.medicine || p.medication || p.title,
        dosage: p.dosage || p.dose || '',
        frequency: p.frequency || '',
        duration: p.duration || '',
        route: p.route || '',
        startDate: p.startDate || p.date,
        endDate: p.endDate || null,
        status: p.status || 'Completed',
        diagnosis: p.diagnosis || '',
        antimicrobial: Boolean(p.antimicrobial),
        notes: p.notes || p.instructions || '',
      })),
    ];

    const farmerProfile = farmer?.profile || {};
    const farmerInfo = farmer ? {
      id: String(farmer._id),
      fullName: farmer.fullName,
      mobile: farmer.mobile,
      email: farmer.email || '',
      state: farmerProfile.state || farm?.state || '',
      district: farmerProfile.district || farm?.district || '',
      taluka: farmerProfile.taluka || farmerProfile.tehsil || farmerProfile.block || farm?.taluka || '',
      village: farmerProfile.villageArea || farmerProfile.village || farm?.village || '',
      address: farmerProfile.address || farm?.address || '',
    } : null;

    const farmInfo = farm ? {
      id: String(farm._id),
      farmName: farm.farmName,
      species: farm.species,
      totalAnimals: farm.totalAnimals,
      state: farm.state,
      district: farm.district,
      village: farm.village,
      address: farm.address,
    } : null;

    return res.status(200).json({
      success: true,
      message: 'Complete animal history aggregated successfully.',
      data: {
        animal: {
          id: String(animal._id),
          animalId: canonicalAnimalId,
          tagNumber,
          name: animalName,
          species,
          breed: animal.breed || '',
          sex: animal.sex || animal.gender || 'Unknown',
          gender: animal.sex || animal.gender || 'Unknown',
          age: animal.age,
          dateOfBirth: animal.dateOfBirth,
          weight: animal.weight,
          weightUnit: animal.weightUnit || 'kg',
          color: animal.color || '',
          purpose: animal.purpose || '',
          healthStatus: animal.healthStatus || 'Healthy',
          vaccinationStatus: animal.vaccinationStatus || 'Not Vaccinated',
          status: animal.status || 'active',
          notes: animal.notes || '',
          createdAt: animal.createdAt,
          updatedAt: animal.updatedAt,
        },
        farmer: farmerInfo,
        farm: farmInfo,
        symptomsSummary: Array.from(symptomsSet).filter(Boolean),
        cases: [
          ...cases.map((c) => ({
            id: c.caseId,
            caseId: c.caseId,
            status: c.status,
            priority: c.priority,
            source: c.source,
            symptoms: c.symptoms || [],
            createdAt: c.createdAt,
            assignedVeterinarian: c.assignedVeterinarian,
            assignedParaveterinary: c.assignedParaveterinary,
            verification: c.verification,
          })),
          ...matchingHealthReports.map((hr) => ({
            id: hr.caseId || hr.id,
            caseId: hr.caseId || hr.id,
            status: hr.status || 'Submitted',
            priority: hr.severity === 'severe' ? 'Critical' : 'Medium',
            source: 'Farmer Report',
            symptoms: Array.isArray(hr.symptoms) ? hr.symptoms.map(s => typeof s === 'string' ? s : s.label) : [],
            createdAt: hr.createdAt || hr.submittedAt,
            assignedVeterinarian: hr.assignedVetId,
            assignedParaveterinary: hr.assignedParaveterinaryId,
          })),
        ],
        treatments: treatments.map((t) => ({
          id: t.treatmentId,
          treatmentId: t.treatmentId,
          caseId: t.caseId,
          medication: t.medication,
          diagnosisText: t.diagnosisText,
          dose: t.dose,
          doseUnit: t.doseUnit,
          frequency: t.frequency,
          durationDays: t.durationDays,
          route: t.route,
          startedAt: t.startedAt,
          endedAt: t.endedAt,
          status: t.status,
          antimicrobial: t.antimicrobial,
          withdrawal: t.withdrawal,
        })),
        prescriptions,
        vaccinations: [
          ...vaccinations.map((v) => ({
            id: String(v._id),
            vaccineName: v.vaccineName,
            date: v.date,
            nextDueDate: v.nextDueDate,
            dose: v.dose,
            route: v.route,
            batchNumber: v.batchNumber,
            administeredBy: v.administeredBy,
            notes: v.notes,
          })),
          ...matchingRoleVaccinations.map((rv) => ({
            id: rv.id,
            vaccineName: rv.vaccineName || rv.disease || rv.title,
            date: rv.date || rv.scheduledDate,
            nextDueDate: rv.nextDueDate,
            status: rv.status || 'Completed',
            administeredBy: rv.administeredBy || rv.recordedBy || 'Veterinary Staff',
          })),
        ],
        samples: [
          ...samples.map((s) => ({
            id: s.sampleId,
            sampleId: s.sampleId,
            caseId: s.caseId,
            sampleType: s.sampleType,
            status: s.status,
            collectionDate: s.collectionDate,
            testRequired: s.testRequired,
            custodyEvents: s.custodyEvents || [],
          })),
          ...matchingRoleSamples.map((rs) => ({
            id: rs.sampleId || rs.id,
            sampleId: rs.sampleId || rs.id,
            caseId: rs.caseId,
            sampleType: rs.sampleType,
            status: rs.status,
            collectionDate: rs.collectionDate || rs.date,
            testRequired: rs.testRequested || rs.testRequired,
            laboratoryName: rs.laboratoryName,
          })),
        ],
        labResults: [
          ...labResults.map((lr) => ({
            id: lr.labResultId,
            labResultId: lr.labResultId,
            caseId: lr.caseId,
            sampleId: lr.sampleId,
            outcome: lr.outcome,
            result: lr.result,
            findings: lr.findings,
            testName: lr.testName,
            method: lr.method,
            testedAt: lr.testedAt,
            publishedAt: lr.publishedAt,
          })),
          ...matchingRoleLabResults.map((rlr) => ({
            id: rlr.labReportId || rlr.resultId || rlr.id,
            labResultId: rlr.labReportId || rlr.resultId || rlr.id,
            caseId: rlr.caseId,
            sampleId: rlr.sampleId,
            outcome: rlr.outcome || rlr.verificationStatus,
            result: rlr.result,
            findings: rlr.findings || rlr.remarks || rlr.details,
            testName: rlr.testType || rlr.testRequired,
            testedAt: rlr.date || rlr.testingDate,
          })),
        ],
        assistanceRequests: assistanceRequests.map((ar) => ({
          id: String(ar._id),
          assistanceType: ar.assistanceType,
          healthIssue: ar.healthIssue,
          description: ar.description,
          status: ar.status,
          assignedProfessionalName: ar.assignedProfessionalName,
          assignedProfessionalRole: ar.assignedProfessionalRole,
          requestedDate: ar.requestedDate,
          emergency: ar.emergency,
          createdAt: ar.createdAt,
        })),
        amuMrlAssessments,
        timeline: timelineEvents,
      },
    });
  } catch (error) { next(error); }
};

const updateAnimal = async (req, res, next) => {
  try {
    const { animalId: mongoId } = req.params;
    if (!isValidId(mongoId)) return res.status(400).json({ success: false, message: 'Invalid animal ID.' });
    const mapping = { farmId: 'farm', tagId: 'tagNumber', gender: 'sex' };
    const allowed = ['farmId', 'farm', 'animalId', 'tagId', 'tagNumber', 'name', 'species', 'breed', 'gender', 'sex', 'age', 'dateOfBirth', 'weight', 'color', 'purpose', 'healthStatus', 'vaccinationStatus', 'notes', 'quantity', 'numberOfBirds', 'status'];
    const updates = {};
    for (const field of allowed) if (req.body[field] !== undefined) updates[mapping[field] || field] = req.body[field];
    if (updates.farm) {
      if (!isValidId(updates.farm) || !(await Farm.exists({ _id: updates.farm, owner: getUserId(req), status: 'active' }))) return res.status(400).json({ success: false, message: 'Valid active farm is required.' });
    }
    if (updates.sex !== undefined) updates.sex = safeSex(updates.sex);
    if (updates.tagNumber !== undefined) updates.tagNumber = clean(updates.tagNumber);
    if (updates.animalId !== undefined) updates.animalId = clean(updates.animalId);
    if (updates.animalId || updates.tagNumber) {
      const clauses = [];
      if (updates.animalId) clauses.push({ animalId: updates.animalId });
      if (updates.tagNumber) clauses.push({ tagNumber: updates.tagNumber });
      if (clauses.length && await Animal.exists({ owner: getUserId(req), _id: { $ne: mongoId }, $or: clauses })) return res.status(409).json({ success: false, message: 'Another animal already uses that Animal ID or tag.' });
    }
    const animal = await Animal.findOneAndUpdate({ _id: mongoId, owner: getUserId(req) }, { $set: updates }, { new: true, runValidators: true });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found.' });
    await writeAudit(req.user, 'ANIMAL_UPDATED', { animalMongoId: String(animal._id), animalId: animal.animalId, fields: Object.keys(updates) }, 'Animal');
    return res.status(200).json({ success: true, message: 'Animal updated successfully.', data: { animal } });
  } catch (error) { next(error); }
};

const deleteAnimal = async (req, res, next) => {
  try {
    if (!isValidId(req.params.animalId)) return res.status(400).json({ success: false, message: 'Invalid animal ID.' });
    const animal = await Animal.findOneAndUpdate({ _id: req.params.animalId, owner: getUserId(req) }, { $set: { status: 'inactive' } }, { new: true });
    if (!animal) return res.status(404).json({ success: false, message: 'Animal not found.' });
    await writeAudit(req.user, 'ANIMAL_DEACTIVATED', { animalMongoId: String(animal._id), animalId: animal.animalId }, 'Animal');
    return res.status(200).json({ success: true, message: 'Animal deactivated successfully.' });
  } catch (error) { next(error); }
};

module.exports = { createAnimal, getAnimals, getAnimal, getAnimalHistory, updateAnimal, deleteAnimal };
