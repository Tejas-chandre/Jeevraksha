const RiskResult = require('../../models/RiskResult');
const HealthEvent = require('../../models/HealthEvent');
const Vaccination = require('../../models/Vaccination');
const Cluster = require('../../models/Cluster');
const Telemetry = require('../../models/Telemetry');
const config = require('../../config/jeevraksha2');

const { computeAllBaselines } = require('./baselineService');
const { matchCandidates } = require('./diseaseKnowledgeService');
const { diseaseRiskInference } = require('./modelAdapterService');
const {
  findCaseRecord,
  serializeCase,
  appendCaseTimeline,
  transitionCase,
  INTERNAL_TRANSITION_AUTHORITIES,
} = require('./caseService');
const { createAlert } = require('./alertService');
const {
  clean,
  normalizeSymptoms,
  randomId,
  clamp,
  round,
  haversineKm,
} = require('./domainUtils');

const HIGH_URGENCY_TERMS = new Set([
  'unable to stand',
  'seizure',
  'severe breathing difficulty',
  'heavy bleeding',
  'multiple deaths',
  'sudden death',
]);

/**
 * Existing rule-based risk score.
 * This remains the deterministic safety/risk layer.
 */
const pureRiskScore = ({
  symptoms = [],
  mortalityCount = 0,
  vaccinationGap = false,
  deviations = [],
  nearbyCaseCount = 0,
  diseaseCandidates = [],
} = {}) => {
  let score = 0;

  const positiveEvidence = [];
  const urgencyFactors = [];
  const safetyRuleTriggers = [];
  const contributingScores = [];

  const normalizedSymptoms = normalizeSymptoms(symptoms);

  if (normalizedSymptoms.length) {
    const points = Math.min(25, normalizedSymptoms.length * 6);

    score += points;

    positiveEvidence.push({
      signal: 'symptoms',
      value: normalizedSymptoms,
      points,
    });

    contributingScores.push({
      component: 'symptoms',
      points,
    });
  }

  const highUrgency = normalizedSymptoms.filter((s) =>
    HIGH_URGENCY_TERMS.has(s.toLowerCase())
  );

  if (highUrgency.length) {
    score += 30;

    urgencyFactors.push(...highUrgency);

    safetyRuleTriggers.push('SEVERE_SYMPTOM_RULE');

    contributingScores.push({
      component: 'severe-symptom-rule',
      points: 30,
    });
  }

  if (Number(mortalityCount) > 0) {
    const points = Math.min(
      45,
      25 + Math.max(0, Number(mortalityCount) - 1) * 10
    );

    score += points;

    positiveEvidence.push({
      signal: 'mortality',
      value: Number(mortalityCount),
      points,
    });

    safetyRuleTriggers.push(
      Number(mortalityCount) >= 2
        ? 'MULTIPLE_MORTALITY_RULE'
        : 'MORTALITY_RULE'
    );

    contributingScores.push({
      component: 'mortality',
      points,
    });
  }

  if (vaccinationGap) {
    score += 10;

    positiveEvidence.push({
      signal: 'vaccination-gap',
      value: true,
      points: 10,
    });

    contributingScores.push({
      component: 'vaccination-gap',
      points: 10,
    });
  }

  for (const d of deviations) {
    let points = 0;

    const pct = Math.abs(Number(d.percentageChange || 0));
    const z = Math.abs(Number(d.zScore || 0));

    if (z >= 2) {
      points = Math.max(points, Math.min(20, 8 + z * 3));
    }

    if (pct >= 20) {
      points = Math.max(points, Math.min(18, 6 + pct / 5));
    }

    if (
      d.signal === 'temperature' &&
      Number(d.deviation) >= 1
    ) {
      points = Math.max(points, 18);
    }

    if (points > 0) {
      score += points;

      positiveEvidence.push({
        signal: `baseline:${d.signal}`,
        value: d,
        points: round(points, 1),
      });

      contributingScores.push({
        component: `baseline:${d.signal}`,
        points: round(points, 1),
      });
    }
  }

  if (nearbyCaseCount > 0) {
    const points = Math.min(
      20,
      Number(nearbyCaseCount) * 5
    );

    score += points;

    positiveEvidence.push({
      signal: 'nearby-cases',
      value: Number(nearbyCaseCount),
      points,
    });

    contributingScores.push({
      component: 'spatial',
      points,
    });
  }

  if (
    diseaseCandidates.some(
      (d) =>
        d.validationStatus === 'APPROVED' &&
        (d.notifiable || d.zoonotic)
    )
  ) {
    score += 10;

    safetyRuleTriggers.push(
      'NOTIFIABLE_OR_ZOONOTIC_CANDIDATE_REQUIRES_VERIFICATION'
    );

    contributingScores.push({
      component: 'disease-safety-flag',
      points: 10,
    });
  }

  return {
    score: round(clamp(score, 0, 100), 1),
    positiveEvidence,
    urgencyFactors,
    safetyRuleTriggers: [...new Set(safetyRuleTriggers)],
    contributingScores,
  };
};

const priorityForScore = (score) =>
  score >= config.risk.highThreshold
    ? 'HIGH'
    : score >= config.risk.mediumThreshold
      ? 'MEDIUM'
      : 'LOW';

/**
 * Convert the canonical case location into a GeoJSON Point.
 *
 * Case serialization stores latitude/longitude as:
 * {
 *   latitude,
 *   longitude
 * }
 *
 * HealthEvent stores:
 * {
 *   type: 'Point',
 *   coordinates: [longitude, latitude]
 * }
 */
const pointFromCaseLocation = (location = {}) => {
  const latitude = Number(
    location.latitude ??
    location.lat
  );

  const longitude = Number(
    location.longitude ??
    location.lng ??
    location.lon
  );

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return {
    type: 'Point',
    coordinates: [longitude, latitude],
  };
};

/**
 * Calculate distinct recent cases from actual HealthEvents.
 *
 * A single case may produce many events:
 * HEALTH_REPORT
 * VET_REVIEW
 * DIAGNOSIS
 * LAB_RESULT
 * FOLLOW_UP
 *
 * They must count as ONE case.
 */
const getRecentCaseCount = async ({
  owner,
  currentCaseId = '',
  isDemo = false,
  days = 30,
} = {}) => {
  if (!owner) return 0;

  const since = new Date(
    Date.now() - Number(days) * 86400000
  );

  const events = await HealthEvent.find({
    owner,
    isDemo,
    eventAt: { $gte: since },
    caseId: {
      $exists: true,
      $nin: ['', clean(currentCaseId)],
    },
  })
    .select('caseId')
    .lean();

  return new Set(
    events
      .map((event) => clean(event.caseId))
      .filter(Boolean)
  ).size;
};

/**
 * Find distinct real cases within the configured cluster radius.
 *
 * Existing project configuration:
 *   radiusKm = 5
 *
 * We use the same spatial definition as the clustering engine.
 */
const getNearbyCaseEvidence = async ({
  owner,
  caseId = '',
  location = {},
  isDemo = false,
  radiusKm = config.cluster.radiusKm,
} = {}) => {
  const point = pointFromCaseLocation(location);

  if (!owner || !point) {
    return {
      count: 0,
      caseIds: [],
      distances: [],
      method: 'NO_VALID_GPS_LOCATION',
    };
  }

  const maxDistanceMeters =
    Math.max(0, Number(radiusKm) || 5) * 1000;

  const events = await HealthEvent.find({
    owner,
    isDemo,
    caseId: {
      $exists: true,
      $nin: ['', clean(caseId)],
    },
    location: {
      $near: {
        $geometry: point,
        $maxDistance: maxDistanceMeters,
      },
    },
  })
    .select('caseId location eventAt geography')
    .lean();

  /**
   * Deduplicate because one case can generate multiple HealthEvents.
   */
  const uniqueCases = new Map();

  for (const event of events) {
    const eventCaseId = clean(event.caseId);

    if (!eventCaseId || eventCaseId === clean(caseId)) {
      continue;
    }

    if (!uniqueCases.has(eventCaseId)) {
      uniqueCases.set(eventCaseId, event);
    }
  }

  const distances = [];

  for (const [nearbyCaseId, event] of uniqueCases.entries()) {
    const coordinates =
      event.location?.coordinates || [];

    if (coordinates.length === 2) {
      const distance = haversineKm(
        point.coordinates,
        coordinates.map(Number)
      );

      distances.push({
        caseId: nearbyCaseId,
        distanceKm:
          distance == null
            ? null
            : round(distance, 3),
        eventAt: event.eventAt,
        geography: event.geography || {},
      });
    }
  }

  return {
    count: uniqueCases.size,
    caseIds: [...uniqueCases.keys()],
    distances,
    radiusKm: Number(radiusKm) || 5,
    method: 'HEALTH_EVENT_GEO_5KM',
  };
};

/**
 * Extract mortality evidence for the current case.
 *
 * Important:
 * One mortality report can create one HealthEvent per selected animal.
 * Therefore we MUST NOT sum every mortality HealthEvent.
 *
 * Instead:
 * - group by caseId
 * - use the highest reported numberOfDeaths for that report
 */
const getMortalityEvidence = async ({
  owner,
  caseId = '',
  isDemo = false,
  explicitMortalityCount = null,
  caseData = {},
  caseAnimalIds = [],
} = {}) => {
  if (explicitMortalityCount != null) {
    const count =
      Math.max(0, Number(explicitMortalityCount) || 0);

    return {
      mortalityCount: count,
      affectedPopulation: 0,
      mortalityRate: 0,
      source: 'EXPLICIT_RISK_INPUT',
    };
  }

  const events = await HealthEvent.find({
    owner,
    caseId: clean(caseId),
    eventType: 'MORTALITY_REPORT',
    isDemo,
  })
    .select('caseId payload eventAt animalId')
    .sort({ eventAt: -1 })
    .lean();

  if (!events.length) {
    const fallbackCount = Math.max(
      0,
      Number(
        caseData.numberOfDeaths ??
        caseData.deathCount ??
        0
      ) || 0
    );

    return {
      mortalityCount: fallbackCount,
      affectedPopulation: 0,
      mortalityRate: 0,
      source:
        fallbackCount > 0
          ? 'CASE_DATA'
          : 'NONE',
    };
  }

  /**
   * All events belong to the same case/report.
   * Take the maximum reported count rather than summing
   * duplicate per-animal events.
   */
  const mortalityCount = Math.max(
    ...events.map((event) =>
      Math.max(
        0,
        Number(event.payload?.numberOfDeaths) || 0
      )
    )
  );

  /**
   * For a registered-animal mortality report, the selected
   * animal count is a defensible denominator.
   *
   * We do NOT invent a herd population when the report
   * does not provide one.
   */
  const registeredAnimalCount =
    Array.isArray(caseAnimalIds)
      ? new Set(
          caseAnimalIds
            .map((id) => clean(id))
            .filter(Boolean)
        ).size
      : 0;

  const explicitPopulation = Number(
    caseData.numberOfAnimals ??
    caseData.affectedAnimals ??
    caseData.affectedCount ??
    0
  );

  const affectedPopulation =
    explicitPopulation > 0
      ? explicitPopulation
      : registeredAnimalCount;

  const mortalityRate =
    mortalityCount > 0 &&
    affectedPopulation > 0
      ? round(
          (mortalityCount / affectedPopulation) * 100,
          2
        )
      : 0;

  return {
    mortalityCount,
    affectedPopulation,
    mortalityRate,
    source: 'MORTALITY_HEALTH_EVENT',
  };
};

/**
 * Obtain the affected-animal denominator for a normal
 * health report.
 *
 * captureService stores:
 * payload.affectedCount
 */
const getAffectedCountFromHealthEvents = async ({
  owner,
  caseId = '',
  isDemo = false,
} = {}) => {
  const events = await HealthEvent.find({
    owner,
    caseId: clean(caseId),
    eventType: 'HEALTH_REPORT',
    isDemo,
  })
    .select('payload eventAt')
    .sort({ eventAt: -1 })
    .lean();

  for (const event of events) {
    const value = Number(
      event.payload?.affectedCount
    );

    if (Number.isFinite(value) && value > 0) {
      return value;
    }
  }

  return 0;
};

const evaluateRisk = async ({
  caseId,
  ownerId = null,
  animalId = '',
  symptoms = null,
  mortalityCount = null,
  trigger = 'MANUAL',
  actor = null,
  isDemo = false,
  demoRunId = '',
  createAlerts = true,
} = {}) => {
  const record = await findCaseRecord(caseId);

  if (!record) {
    throw Object.assign(
      new Error('Case not found.'),
      { statusCode: 404 }
    );
  }

  const caseItem = await serializeCase(record);
  const owner = ownerId || record.owner;

  const data = caseItem.data || {};

  const canonicalAnimalId = clean(
    animalId ||
      caseItem.animalIds?.[0] ||
      data.animalId ||
      data.livestockId
  );

  const symptomInput =
    symptoms == null
      ? caseItem.symptoms ||
        data.symptoms ||
        []
      : symptoms;

  const normalizedSymptoms =
    normalizeSymptoms(symptomInput);

  const species = clean(
    caseItem.species ||
      data.species ||
      data.category
  );

  let baselines = {};
  let deviations = [];

  if (canonicalAnimalId) {
    try {
      baselines = await computeAllBaselines({
        ownerId: owner,
        animalId: canonicalAnimalId,
        isDemo,
      });

      deviations = Object.values(baselines)
        .filter((b) => b?.dataSufficient)
        .map((b) => b?.deviation)
        .filter(Boolean);
    } catch (error) {
      baselines = {
        error: error.message,
      };
    }
  }

  const [
    vaccinations,
    recentHealthEvents,
    candidates,
    latestTelemetry,
    recentCaseCount,
    nearbyEvidence,
    mortalityEvidence,
  ] = await Promise.all([
    canonicalAnimalId
      ? Vaccination.find({
          owner,
          animalId: canonicalAnimalId,
        })
          .sort({ date: -1 })
          .limit(50)
          .lean()
      : [],

    HealthEvent.find({
      owner,
      caseId: clean(caseId),
      isDemo,
    })
      .sort({ eventAt: -1 })
      .limit(50)
      .lean(),

    matchCandidates({
      species,
      symptoms: normalizedSymptoms,
    }),

    canonicalAnimalId
      ? Telemetry.findOne({
          owner,
          animalId: canonicalAnimalId,
          isDemo,
        })
          .sort({ timestamp: -1 })
          .lean()
      : null,

    getRecentCaseCount({
      owner,
      currentCaseId: caseId,
      isDemo,
      days: 30,
    }),

    getNearbyCaseEvidence({
      owner,
      caseId,
      location: caseItem.location || {},
      isDemo,
      radiusKm: config.cluster.radiusKm,
    }),

    getMortalityEvidence({
      owner,
      caseId,
      isDemo,
      explicitMortalityCount: mortalityCount,
      caseData: data,
      caseAnimalIds: caseItem.animalIds || [],
    }),
  ]);

  const now = Date.now();

  const vaccinationGap =
    vaccinations.some(
      (v) =>
        v.nextDueDate &&
        new Date(v.nextDueDate).getTime() < now
    ) ||
    clean(data.vaccinationStatus)
      .toLowerCase()
      .includes('overdue');

  let mortality =
    mortalityEvidence.mortalityCount;

  /**
   * Preserve the explicit mortality input when supplied,
   * but use database evidence for normal backend evaluation.
   */
  if (mortalityCount != null) {
    mortality =
      Math.max(
        0,
        Number(mortalityCount) || 0
      );
  }

  const nearbyCaseCount =
    nearbyEvidence.count;

  /**
   * Existing cluster evidence is retained for the
   * explanation/dashboard layer.
   *
   * It is no longer the source of nearbyCaseCount.
   */
  const location = caseItem.location || {};

  let spatialEvidence = [];

  if (
    location.district ||
    location.village
  ) {
    const activeClusters =
      await Cluster.find({
        status: {
          $in: ['ACTIVE', 'MONITORING'],
        },
        isDemo,

        ...(location.district
          ? {
              'geography.district':
                location.district,
            }
          : {}),

        ...(location.village
          ? {
              'geography.village':
                location.village,
            }
          : {}),
      })
        .limit(20)
        .lean();

    spatialEvidence = activeClusters.map(
      (cluster) => ({
        clusterId: cluster.clusterId,
        severity: cluster.severity,
        caseCount: cluster.caseCount,
        lastSeen: cluster.lastSeen,
        radiusKm: cluster.radiusKm,
        caseIds: (cluster.caseIds || []).filter(
          (id) => id !== caseId
        ),
      })
    );
  }

  /**
   * Add the actual GIS proximity calculation
   * to the explanation evidence.
   */
  if (nearbyEvidence.count > 0) {
    spatialEvidence.push({
      type: 'REAL_GIS_PROXIMITY',
      method: nearbyEvidence.method,
      radiusKm: nearbyEvidence.radiusKm,
      nearbyCaseCount: nearbyEvidence.count,
      nearbyCaseIds: nearbyEvidence.caseIds,
      distances: nearbyEvidence.distances,
    });
  }

  const scored = pureRiskScore({
    symptoms: normalizedSymptoms,
    mortalityCount: mortality,
    vaccinationGap,
    deviations,
    nearbyCaseCount,
    diseaseCandidates: candidates,
  });

  const evidenceSlots = [
    normalizedSymptoms.length > 0 ||
      mortality > 0,

    Boolean(latestTelemetry),

    deviations.length > 0,

    vaccinations.length > 0,

    nearbyCaseCount > 0 ||
      spatialEvidence.length > 0,
  ];

  const evidenceCompleteness =
    evidenceSlots.filter(Boolean).length /
    evidenceSlots.length;

  const safetyConfidenceFloor =
    scored.safetyRuleTriggers.length
      ? 0.5
      : 0;

  const confidence = round(
    Math.max(
      safetyConfidenceFloor,
      Math.min(
        0.95,
        0.25 +
          evidenceCompleteness * 0.55 +
          (candidates[0]?.matchScore || 0) * 0.15
      )
    ),
    3
  );

  let priority =
    priorityForScore(scored.score);

  let confidenceState =
    confidence >= 0.75
      ? 'HIGH'
      : confidence >= 0.5
        ? 'MEDIUM'
        : 'LOW';

  const missingEvidence = [];

  if (!normalizedSymptoms.length) {
    missingEvidence.push(
      'symptom observations'
    );
  }

  if (!latestTelemetry) {
    missingEvidence.push(
      'recent telemetry'
    );
  }

  if (!vaccinations.length) {
    missingEvidence.push(
      'vaccination history'
    );
  }

  if (!canonicalAnimalId) {
    missingEvidence.push(
      'animal linkage'
    );
  }

  if (
    canonicalAnimalId &&
    !deviations.length
  ) {
    missingEvidence.push(
      'sufficient historical baseline data'
    );
  }

  if (
    confidence <
      config.risk.minimumConfidence &&
    !scored.safetyRuleTriggers.length
  ) {
    priority = 'INCONCLUSIVE';
    confidenceState = 'INCONCLUSIVE';
  }

  const latestDeviationBySignal =
    Object.fromEntries(
      deviations
        .filter(Boolean)
        .map((d) => [d.signal, d])
    );

  const animalAge =
    Number(
      data.ageYears ??
        data.age ??
        caseItem.ageYears ??
        0
    ) || null;

  const vaccinated =
    vaccinations.length > 0 &&
    !vaccinationGap;

  /**
   * Mortality denominator:
   *
   * 1. Explicit population from case data, if available.
   * 2. Health report affectedCount.
   * 3. Registered selected animals for mortality reports.
   *
   * We do not fabricate a population.
   */
  let affectedPopulation =
    mortalityEvidence.affectedPopulation;

  if (
    affectedPopulation <= 0 &&
    mortality <= 0
  ) {
    affectedPopulation =
      await getAffectedCountFromHealthEvents({
        owner,
        caseId,
        isDemo,
      });
  }

  let mortalityRate = 0;

  if (
    mortality > 0 &&
    affectedPopulation > 0
  ) {
    mortalityRate = round(
      (mortality / affectedPopulation) *
        100,
      2
    );
  }

  /**
   * REAL calculated ML features.
   */
  const recentCases =
    Math.max(0, recentCaseCount);

  const diseaseRiskFeatures = {
    species,

    ageYears: animalAge,

    vaccinated,

    symptoms: normalizedSymptoms,

    mortalityCount: mortality,

    recentCases,

    nearbyCases: nearbyCaseCount,

    mortalityRate,

    telemetry: latestTelemetry
      ? {
          temperature:
            latestTelemetry.temperature,

          heartRate:
            latestTelemetry.heartRate,

          movement:
            latestTelemetry.movement ??
            latestTelemetry.activity,
        }
      : {},

    baselineDeviations:
      latestDeviationBySignal,
  };

  /**
   * Existing Node → Python ML bridge.
   */
  const mlSignal =
    await diseaseRiskInference(
      diseaseRiskFeatures
    );

  const recommendedNextAction =
    priority === 'HIGH'
      ? 'Urgent veterinary verification. Request field visit/sample when clinically appropriate.'
      : priority === 'MEDIUM'
        ? 'Veterinary review recommended; collect missing evidence and monitor progression.'
        : priority === 'INCONCLUSIVE'
          ? 'Collect missing evidence and obtain veterinary/field verification before assigning a disease label.'
          : 'Continue monitoring and follow routine animal-health guidance; escalate if signs worsen.';

  const result =
    await RiskResult.create({
      riskId: randomId('RSK'),

      owner,

      caseId: clean(caseId),

      animalId:
        canonicalAnimalId,

      farmId:
        clean(caseItem.farmId),

      score:
        scored.score,

      priority,

      confidence,

      confidenceState,

      positiveEvidence:
        scored.positiveEvidence,

      missingEvidence,

      baselineDeviations:
        deviations,

      symptomMatches:
        candidates.map((c) => ({
          diseaseId:
            c.diseaseId,

          matchedSymptoms:
            c.matchedSymptoms,

          missedHallmarkSymptoms:
            c.missingHallmarkSymptoms,
        })),

      diseaseCandidates:
        candidates,

      spatialEvidence,

      urgencyFactors:
        scored.urgencyFactors,

      safetyRuleTriggers:
        scored.safetyRuleTriggers,

      contributingScores:
        scored.contributingScores,

      recommendedNextAction,

      modelSignals: {
        diseaseRiskML:
          mlSignal,

        calculatedFeatures: {
          recentCases,

          nearbyCases:
            nearbyCaseCount,

          nearbyRadiusKm:
            nearbyEvidence.radiusKm ||
            Number(config.cluster.radiusKm) ||
            5,

          mortalityCount:
            mortality,

          affectedPopulation,

          mortalityRate,
        },

        latestTelemetry:
          latestTelemetry
            ? {
                timestamp:
                  latestTelemetry.timestamp,

                deviceId:
                  latestTelemetry.deviceId,
              }
            : null,
      },

      trigger:
        clean(trigger || 'MANUAL')
          .toUpperCase(),

      isDemo,

      demoRunId,
    });

  /**
   * Persist the latest triage summary on the
   * canonical Case so every role dashboard reads
   * the same priority/risk state.
   */
  record.latestRiskId =
    result.riskId;

  record.latestRiskScore =
    result.score;

  record.latestRiskConfidence =
    result.confidence;

  record.priority =
    result.priority;

  const shouldTriage =
    record.status === 'REPORTED';

  await record.save();

  if (shouldTriage) {
    await transitionCase({
      caseId,

      actor,

      nextStatus:
        'TRIAGED',

      authority:
        INTERNAL_TRANSITION_AUTHORITIES.RISK_ENGINE,

      reason:
        'Preliminary risk assessment completed; veterinarian review is required.',

      eventKey:
        `risk:${result.riskId}:triage`,

      eventType:
        'RISK_TRIAGED',

      stage:
        'Preliminary triage',

      metadata: {
        riskId:
          result.riskId,

        score:
          scored.score,

        priority,

        confidence,
      },
    });
  }

  await appendCaseTimeline({
    caseId,

    actor,

    stage:
      'Risk evaluated',

    eventKey:
      `risk:${result.riskId}`,

    details:
      `${priority} priority (score ${scored.score}, confidence ${Math.round(confidence * 100)}%). ${recommendedNextAction}`,

    metadata: {
      riskId:
        result.riskId,

      score:
        scored.score,

      priority,

      confidence,

      reasons:
        scored.positiveEvidence,
    },
  });

  if (
    createAlerts &&
    priority === 'HIGH'
  ) {
    await createAlert({
      actor,

      type:
        'HIGH_RISK_CASE',

      severity:
        'HIGH',

      title:
        `High-priority case ${caseId}`,

      message:
        `JeevRaksha risk fusion prioritized case ${caseId}. Human verification is required.`,

      caseId,

      animalId:
        canonicalAnimalId,

      recipientRole:
        CANONICAL_VET_ROLE,

      geography:
        location,

      slaMinutes:
        60,

      metadata: {
        riskId:
          result.riskId,

        score:
          scored.score,

        confidence,
      },

      isDemo,
    });
  }

  return {
    ...result.toObject(),

    explanation: {
      reasons:
        scored.positiveEvidence,

      missingEvidence,

      urgencyFactors:
        scored.urgencyFactors,

      safetyRuleTriggers:
        scored.safetyRuleTriggers,

      recommendedNextAction,

      calculatedSignals: {
        recentCases,

        nearbyCases:
          nearbyCaseCount,

        nearbyRadiusKm:
          nearbyEvidence.radiusKm ||
          Number(config.cluster.radiusKm) ||
          5,

        mortalityCount:
          mortality,

        affectedPopulation,

        mortalityRate,
      },
    },

    baselines,
  };
};

const CANONICAL_VET_ROLE =
  'Veterinarian';

module.exports = {
  pureRiskScore,
  priorityForScore,
  evaluateRisk,
};