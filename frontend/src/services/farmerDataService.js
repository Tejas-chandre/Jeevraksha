import { enqueueOffline, createClientSubmissionId } from './offlineQueueService';
import {
  getCachedCollection,
  persistCollection,
  persistSingle,
  createRecord,
  hydrateCollections,
  setCachedCollection,
  refreshCollection,
} from './roleDataStore';
import { apiFetch } from './apiClient';

const COLLECTIONS = [
  'livestock',
  'farm',
  'health_records',
  'health_reports',
  'health_report_drafts',
  'vaccinations',
  'assistance_requests',
  'mortality_reports',
  'alerts',
  'assigned_vets',
];

export const hydrateFarmerData = (userId) =>
  hydrateCollections(userId, COLLECTIONS);

const now = () => new Date().toISOString();

/* ============================================================
   LOCAL SYNC EVENT
   ============================================================ */

const notifySync = (userId, collection, items) => {
  if (typeof window === 'undefined') return;

  window.dispatchEvent(
    new CustomEvent('jeevraksha:data-sync', {
      detail: {
        userId,
        collection,
        items,
        timestamp: Date.now(),
      },
    })
  );
};

const setCollectionLocal = (userId, collection, items) => {
  const safeItems = Array.isArray(items) ? items : [];

  setCachedCollection(userId, collection, safeItems);
  notifySync(userId, collection, safeItems);

  return safeItems;
};

/* ============================================================
   HEALTH RECORD HELPERS
   ============================================================ */

const makeHealthRecord = (report) => {
  const animalId =
    report.selectedAnimalIds?.[0] ||
    `GROUP-${report.groupCategory || 'LIVESTOCK'}`;

  const animal = report._animals?.find(
    (item) =>
      item.id === animalId ||
      item._recordId === animalId
  );

  const createdAt = report.createdAt || now();

  const date = createdAt.slice(0, 10);

  const time = new Date(createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const symptomLabels = Array.isArray(report.symptoms)
    ? report.symptoms
      .map((symptom) => symptom?.label || symptom)
      .join(', ')
    : '';

  return {
    id: report.caseId,

    date,
    time,

    animalId,

    animalName: animal?.name || '',

    animalTag:
      animal?.billaNumber ||
      animal?.tagNumber ||
      '',

    category:
      animal?.category ||
      report.groupCategory ||
      'Livestock',

    species:
      animal?.species ||
      report.groupCategory ||
      'Livestock',

    recordType: 'Health Issue',

    details:
      symptomLabels ||
      report.otherSymptomText ||
      'Health issue reported by farmer.',

    issue:
      symptomLabels ||
      report.otherSymptomText ||
      'Reported health concern',

    diagnosis: 'Pending veterinary assessment',

    doctor: '',

    recordedBy: 'Farmer',

    status: 'Submitted',

    caseId: report.caseId,

    severity: report.severity,

    createdAt,
  };
};

const makeHealthAlert = (report) => ({
  id: `AL-${report.caseId}`,

  title:
    report.severity === 'severe'
      ? 'Urgent health issue reported'
      : 'Health issue reported',

  message:
    'A new livestock health report is waiting for veterinary review.',

  description: Array.isArray(report.symptoms)
    ? report.symptoms
      .map((symptom) => symptom?.label || symptom)
      .join(', ')
    : '',

  type: 'Health Issue',

  severity:
    report.severity === 'severe'
      ? 'High'
      : report.severity === 'moderate'
        ? 'Medium'
        : 'Info',

  priority:
    report.severity === 'severe'
      ? 'Critical'
      : 'Attention Required',

  status: 'Unread',

  location: report.location?.village || '',

  affectedSpecies:
    report.groupCategory || '',

  date: report.createdAt
    ? report.createdAt.slice(0, 10)
    : now().slice(0, 10),

  caseId: report.caseId,

  createdAt:
    report.createdAt || now(),
});

const makeMortalityHealthRecord = (report) => ({
  id: report.reportId,

  date:
    report.dateOfDeath ||
    now().slice(0, 10),

  time:
    report.isTimeUnknown
      ? 'Time unknown'
      : report.timeOfDeath || 'Unknown',

  animalId:
    report.selectedAnimalId ||
    report.batchId ||
    `GROUP-${report.species || 'LIVESTOCK'}`,

  animalName: '',

  animalTag:
    report.selectedAnimalTag || '',

  category:
    report.species || 'Livestock',

  species:
    report.species || 'Livestock',

  recordType: 'Health Issue',

  details:
    `Mortality reported: ${report.numberOfDeaths || 1
    } death(s). ${Array.isArray(report.symptoms)
      ? report.symptoms
        .map((symptom) => symptom?.label || symptom)
        .join(', ')
      : ''
    }`,

  issue: 'Mortality',

  diagnosis:
    report.probableCause ||
    'Cause under investigation',

  doctor: '',

  recordedBy: 'Farmer',

  status: 'Submitted',

  reportId: report.reportId,

  createdAt:
    report.submittedAt || now(),
});

/* ============================================================
   FARMER DATA SERVICE
   ============================================================ */

export const farmerDataService = {

  /* ----------------------------------------------------------
     FORCE REFRESH
     ---------------------------------------------------------- */

  hydrate: async (userId) => {
    if (!userId) return {};

    const data = await hydrateFarmerData(userId);

    notifySync(userId, 'all', data);

    return data;
  },

  refreshLivestock: async (userId) => {
    const items = await refreshCollection(
      userId,
      'livestock'
    );

    notifySync(
      userId,
      'livestock',
      items
    );

    return items;
  },

  refreshHealthRecords: async (userId) => {
    const items = await refreshCollection(
      userId,
      'health_records'
    );

    notifySync(
      userId,
      'health_records',
      items
    );

    return items;
  },

  refreshHealthReports: async (userId) => {
    const items = await refreshCollection(
      userId,
      'health_reports'
    );

    notifySync(
      userId,
      'health_reports',
      items
    );

    return items;
  },

  refreshAlerts: async (userId) => {
    const items = await refreshCollection(
      userId,
      'alerts'
    );

    notifySync(
      userId,
      'alerts',
      items
    );

    return items;
  },

  refreshMortalityReports: async (userId) => {
    const items = await refreshCollection(
      userId,
      'mortality_reports'
    );

    notifySync(
      userId,
      'mortality_reports',
      items
    );

    return items;
  },

  /* ----------------------------------------------------------
     LIVESTOCK
     ---------------------------------------------------------- */

  getLivestock: (userId) =>
    getCachedCollection(
      userId,
      'livestock'
    ),

  saveLivestock: (userId, list) =>
    persistCollection(
      userId,
      'livestock',
      list
    ),

  addAnimal: async (userId, animal) => {
    if (!userId) {
      throw new Error(
        'Authentication is required to add livestock.'
      );
    }

    const record = {
      ...animal,

      createdAt:
        animal.createdAt || now(),

      updatedAt: now(),
    };

    const saved = await createRecord(
      userId,
      'livestock',
      record
    );

    const current =
      getCachedCollection(
        userId,
        'livestock'
      );

    const withoutDuplicate =
      current.filter(
        (item) =>
          item._recordId !== saved._recordId &&
          item.id !== saved.id
      );

    const next = [
      saved,
      ...withoutDuplicate,
    ];

    setCollectionLocal(
      userId,
      'livestock',
      next
    );

    return saved;
  },

  updateAnimal: async (
    userId,
    animalId,
    changes
  ) => {
    if (!userId) {
      throw new Error(
        'Authentication is required.'
      );
    }

    if (!animalId) {
      throw new Error(
        'Animal record ID is required.'
      );
    }

    const current =
      getCachedCollection(
        userId,
        'livestock'
      );

    const index =
      current.findIndex(
        (animal) =>
          animal._recordId === animalId ||
          animal.id === animalId
      );

    if (index === -1) {
      throw new Error(
        'Livestock record was not found.'
      );
    }

    const updatedAnimal = {
      ...current[index],
      ...changes,
      updatedAt: now(),
    };

    const next = [...current];

    next[index] = updatedAnimal;

    /*
      Existing backend exposes collection replacement.
      We save the complete farmer livestock collection.
    */

    await apiFetch('/data/livestock', {
      method: 'PUT',
      body: JSON.stringify({
        items: next,
      }),
    });

    setCollectionLocal(
      userId,
      'livestock',
      next
    );

    return updatedAnimal;
  },

  deleteAnimal: async (
    userId,
    animalId
  ) => {
    if (!userId) {
      throw new Error(
        'Authentication is required.'
      );
    }

    if (!animalId) {
      throw new Error(
        'Animal record ID is required.'
      );
    }

    const current =
      getCachedCollection(
        userId,
        'livestock'
      );

    const target =
      current.find(
        (animal) =>
          animal._recordId === animalId ||
          animal.id === animalId
      );

    if (!target) {
      throw new Error(
        'Livestock record was not found.'
      );
    }

    /*
      Use the real RoleRecord id when available.
      This prevents accidentally deleting another farmer's data.
    */

    if (target._recordId) {
      try {
        await apiFetch(
          `/data/livestock/${target._recordId}`,
          {
            method: 'DELETE',
          }
        );
      } catch (error) {
        /*
          If deletion through the record endpoint fails,
          do not silently remove the frontend record.
        */
        throw error;
      }
    } else {
      /*
        Legacy records without _recordId are saved through
        the authenticated collection replacement endpoint.
      */

      const next = current.filter(
        (animal) =>
          animal.id !== animalId
      );

      await apiFetch('/data/livestock', {
        method: 'PUT',
        body: JSON.stringify({
          items: next,
        }),
      });
    }

    const remaining =
      current.filter(
        (animal) =>
          animal._recordId !==
          target._recordId &&
          animal.id !== target.id
      );

    setCollectionLocal(
      userId,
      'livestock',
      remaining
    );

    return target;
  },

  /* ----------------------------------------------------------
     FARM
     ---------------------------------------------------------- */

  getFarm: (userId) =>
    getCachedCollection(
      userId,
      'farm'
    )[0] || null,

  saveFarm: async (
    userId,
    farmData
  ) => {
    const saved =
      await persistSingle(
        userId,
        'farm',
        {
          ...farmData,
          updatedAt: now(),
        }
      );

    notifySync(
      userId,
      'farm',
      [saved]
    );

    return saved;
  },

  /* ----------------------------------------------------------
     HEALTH RECORDS
     ---------------------------------------------------------- */

  getHealthRecords: (userId) =>
    getCachedCollection(
      userId,
      'health_records'
    ),

  saveHealthRecords: (
    userId,
    records
  ) =>
    persistCollection(
      userId,
      'health_records',
      records
    ),

  /* ----------------------------------------------------------
     HEALTH REPORTS
     ---------------------------------------------------------- */

  getHealthReports: (userId) =>
    getCachedCollection(
      userId,
      'health_reports'
    ),

  saveHealthReports: (
    userId,
    records
  ) =>
    persistCollection(
      userId,
      'health_reports',
      records
    ),

  /* ----------------------------------------------------------
     HEALTH REPORT DRAFT
     ---------------------------------------------------------- */

  getHealthReportDraft: (userId) =>
    getCachedCollection(
      userId,
      'health_report_drafts'
    )[0] || null,

  saveHealthReportDraft: (
    userId,
    draft
  ) =>
    persistSingle(
      userId,
      'health_report_drafts',
      draft
    ),

  clearHealthReportDraft: (
    userId
  ) =>
    persistCollection(
      userId,
      'health_report_drafts',
      []
    ),

  /* ----------------------------------------------------------
     VACCINATION
     ---------------------------------------------------------- */

  getVaccinations: (userId) =>
    getCachedCollection(
      userId,
      'vaccinations'
    ),

  fetchVaccinations: async (userId) => {
    if (!userId) return [];
    const response = await apiFetch('/vaccinations');
    const items = Array.isArray(response?.data?.items) ? response.data.items : [];
    setCollectionLocal(userId, 'vaccinations', items);
    return items;
  },

  createVaccination: async (userId, record) => {
    if (!userId) throw new Error('Authentication is required.');
    const response = await apiFetch('/vaccinations', {
      method: 'POST',
      body: JSON.stringify(record),
    });
    const saved = response?.data?.item || record;
    const current = getCachedCollection(userId, 'vaccinations');
    const next = [saved, ...current.filter((item) => String(item.id) !== String(saved.id))];
    setCollectionLocal(userId, 'vaccinations', next);
    return saved;
  },

  deleteVaccination: async (userId, vaccinationId) => {
    if (!userId) throw new Error('Authentication is required.');
    await apiFetch(`/vaccinations/${vaccinationId}`, { method: 'DELETE' });
    const next = getCachedCollection(userId, 'vaccinations').filter((item) => String(item.id) !== String(vaccinationId));
    setCollectionLocal(userId, 'vaccinations', next);
    return next;
  },

  saveVaccinations: (
    userId,
    records
  ) =>
    persistCollection(
      userId,
      'vaccinations',
      records
    ),

  /* ----------------------------------------------------------
     VETERINARY ASSISTANCE
     ---------------------------------------------------------- */

  getAssistanceRequests: (userId) =>
    getCachedCollection(
      userId,
      'assistance_requests'
    ),

  fetchAssistanceRequests: async (userId) => {
    if (!userId) return [];
    const response = await apiFetch('/veterinary-assistance');
    const items = Array.isArray(response?.data?.items) ? response.data.items : [];
    setCollectionLocal(userId, 'assistance_requests', items);
    return items;
  },

  createAssistanceRequest: async (userId, request) => {
    if (!userId) throw new Error('Authentication is required.');
    const response = await apiFetch('/veterinary-assistance', {
      method: 'POST',
      body: JSON.stringify(request),
    });
    const saved = response?.data?.item || request;
    const current = getCachedCollection(userId, 'assistance_requests');
    const next = [saved, ...current.filter((item) => String(item.id) !== String(saved.id))];
    setCollectionLocal(userId, 'assistance_requests', next);
    return saved;
  },

  cancelAssistanceRequest: async (userId, requestId) => {
    if (!userId) throw new Error('Authentication is required.');
    const response = await apiFetch(`/veterinary-assistance/${requestId}/cancel`, { method: 'PATCH' });
    const saved = response?.data?.item;
    const next = getCachedCollection(userId, 'assistance_requests').map((item) => String(item.id) === String(requestId) ? (saved || { ...item, status: 'Cancelled' }) : item);
    setCollectionLocal(userId, 'assistance_requests', next);
    return saved || next.find((item) => String(item.id) === String(requestId));
  },
  fetchAssignedProfessionals: async (userId, location = {}) => {
    if (!userId) return [];

    const params = new URLSearchParams();

    if (location.state) {
      params.set('state', location.state);
    }

    if (location.district) {
      params.set('district', location.district);
    }

    // IMPORTANT:
    // Veterinarians are filtered by Taluka / Block only.
    // Village is intentionally NOT sent.
    if (location.taluka) {
      params.set('taluka', location.taluka);
    }

    const query = params.toString();
    const endpoint = query
      ? `/veterinary-assistance/professionals?${query}`
      : '/veterinary-assistance/professionals';

    const response = await apiFetch(endpoint);
    const items = Array.isArray(response?.data?.items)
      ? response.data.items
      : [];

    setCollectionLocal(userId, 'assigned_vets', items);
    return items;
  },

  triggerEmergencyAssistance: async (userId, payload = {}) => {
    if (!userId) throw new Error('Authentication is required.');
    const response = await apiFetch('/veterinary-assistance/emergency', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const saved = response?.data?.item;
    if (saved) {
      const current = getCachedCollection(userId, 'assistance_requests');
      setCollectionLocal(userId, 'assistance_requests', [saved, ...current.filter((item) => String(item.id) !== String(saved.id))]);
    }
    return saved;
  },

  saveAssistanceRequests: (
    userId,
    requests
  ) =>
    persistCollection(
      userId,
      'assistance_requests',
      requests
    ),

  /* ----------------------------------------------------------
     MORTALITY
     ---------------------------------------------------------- */

  getMortalityReports: (userId) =>
    getCachedCollection(
      userId,
      'mortality_reports'
    ),

  saveMortalityReports: (
    userId,
    reports
  ) =>
    persistCollection(
      userId,
      'mortality_reports',
      reports
    ),

  /* ----------------------------------------------------------
     ALERTS
     ---------------------------------------------------------- */

  getAlerts: (userId) =>
    getCachedCollection(
      userId,
      'alerts'
    ),

  refreshAlerts: async (userId) => {
    const response = await apiFetch('/notifications');
    const items = response?.data?.items || [];
    setCollectionLocal(userId, 'alerts', items);
    return items;
  },

  markAlertRead: async (userId, alertId) => {
    await apiFetch(`/notifications/${encodeURIComponent(alertId)}/read`, { method: 'PATCH' });
    return farmerDataService.refreshAlerts(userId);
  },

  markAllAlertsRead: async (userId) => {
    await apiFetch('/notifications/read-all', { method: 'PATCH' });
    return farmerDataService.refreshAlerts(userId);
  },

  saveAlerts: (userId, alerts) => persistCollection(userId, 'alerts', alerts),

  /* ----------------------------------------------------------
     ASSIGNED PROFESSIONALS
     ---------------------------------------------------------- */

  getAssignedProfessionals: (
    userId
  ) =>
    getCachedCollection(
      userId,
      'assigned_vets'
    ),

  saveAssignedProfessionals: (
    userId,
    vets
  ) =>
    persistCollection(
      userId,
      'assigned_vets',
      vets
    ),

  /* ==========================================================
     HEALTH REPORT SUBMISSION
     ========================================================== */

  submitHealthReport: async (
    userId,
    report,
    options = {}
  ) => {
    if (!userId) {
      throw new Error(
        'Authentication is required to submit a health report.'
      );
    }

    const clientSubmissionId = options.clientSubmissionId || report.clientSubmissionId || createClientSubmissionId('health');
    const reportWithSubmissionId = { ...report, clientSubmissionId };

    if (!navigator.onLine && !options.fromOfflineQueue) {
      const queued = await enqueueOffline({ userId, type: 'HEALTH_REPORT', payload: reportWithSubmissionId, clientSubmissionId });
      return {
        report: { ...reportWithSubmissionId, status: 'Pending Sync', syncState: 'PENDING' },
        healthRecord: null,
        alert: null,
        updatedAnimals: [],
        queued: true,
        syncState: queued.status,
        clientSubmissionId,
      };
    }

    const livestock = getCachedCollection(
      userId,
      'livestock'
    );

    const selectedAnimalIds = Array.isArray(reportWithSubmissionId.selectedAnimalIds)
      ? reportWithSubmissionId.selectedAnimalIds.filter(Boolean)
      : [];

    if (!selectedAnimalIds.length) {
      throw new Error('Please select at least one affected animal.');
    }

    // Upload original files first. MongoDB stores only stable GridFS
    // references in the health report; browser blob URLs are never saved.
    const rawEvidence = Array.isArray(reportWithSubmissionId.evidenceFiles)
      ? reportWithSubmissionId.evidenceFiles
      : [];

    const filesToUpload = rawEvidence
      .map((entry) => entry?.file)
      .filter((file) => file instanceof File);

    let uploadedEvidence = rawEvidence
      .filter((entry) => entry?.fileId || entry?.id)
      .map((entry) => ({
        fileId: entry.fileId || entry.id,
        id: entry.fileId || entry.id,
        name: entry.name || '',
        mimeType: entry.mimeType || '',
        size: entry.bytes || entry.size || 0,
        type: entry.type || 'image',
      }));

    if (filesToUpload.length) {
      const formData = new FormData();
      formData.append('caseId', reportWithSubmissionId.caseId || '');
      formData.append('animalIds', selectedAnimalIds.join(','));
      filesToUpload.forEach((file) => formData.append('files', file));

      const uploadResponse = await apiFetch('/evidence/upload', {
        method: 'POST',
        body: formData,
      });

      uploadedEvidence = [
        ...uploadedEvidence,
        ...(uploadResponse?.data?.items || []),
      ];
    }

    const cleanReport = {
      ...reportWithSubmissionId,
      evidenceFiles: uploadedEvidence,
      evidence: uploadedEvidence,
      selectedAnimalIds,
      status: 'Submitted',
    };

    const response = await apiFetch('/health/reports', {
      method: 'POST',
      body: JSON.stringify(cleanReport),
    });

    const result = response?.data || {};
    const savedHealthReport = result.report || cleanReport;
    const savedHealthRecord = result.healthRecord || makeHealthRecord({
      ...cleanReport,
      _animals: livestock,
    });
    const savedAlert = result.alert || makeHealthAlert({
      ...cleanReport,
      _animals: livestock,
    });

    // The backend is authoritative. Refresh the collections used by the
    // Dashboard, My Livestock, Health Records and Alerts pages.
    await Promise.all([
      farmerDataService.refreshLivestock(userId),
      farmerDataService.refreshHealthRecords(userId),
      farmerDataService.refreshHealthReports(userId),
      farmerDataService.refreshAlerts(userId),
    ]);

    return {
      report: savedHealthReport,
      healthRecord: savedHealthRecord,
      alert: savedAlert,
      updatedAnimals: result.updatedAnimals || [],
    };
  },

  /* ==========================================================
     MORTALITY REPORT
     ========================================================== */

  submitMortalityReport: async (
    userId,
    report,
    options = {}
  ) => {
    if (!userId) {
      throw new Error(
        'Authentication is required to submit a mortality report.'
      );
    }

    const clientSubmissionId = options.clientSubmissionId || report.clientSubmissionId || createClientSubmissionId('mortality');
    const reportWithSubmissionId = { ...report, clientSubmissionId };

    if (!navigator.onLine && !options.fromOfflineQueue) {
      const queued = await enqueueOffline({
        userId,
        type: 'MORTALITY_REPORT',
        payload: reportWithSubmissionId,
        clientSubmissionId,
      });
      return {
        report: { ...reportWithSubmissionId, status: 'Pending Sync', syncState: 'PENDING' },
        healthRecord: null,
        alert: null,
        updatedAnimals: [],
        queued: true,
        syncState: queued.status,
        clientSubmissionId,
      };
    }

    /*
      Evidence must be uploaded to the backend first. Never persist a
      browser-only blob: URL in MongoDB. The backend returns a stable
      GridFS fileId + /api/evidence/:fileId URL which can be opened by
      authorized veterinary/para-veterinary users.
    */
    const rawEvidence = Array.isArray(reportWithSubmissionId?.evidenceFiles)
      ? reportWithSubmissionId.evidenceFiles
      : [];

    let evidenceFiles = rawEvidence
      .filter((file) => typeof File !== 'undefined' && file?.file instanceof File)
      .map((file) => file.file);

    if (evidenceFiles.length > 5) {
      throw new Error('You can upload a maximum of 5 evidence files.');
    }

    const uploadedEvidence = [];

    if (evidenceFiles.length) {
      const formData = new FormData();
      evidenceFiles.forEach((file) => {
        formData.append('files', file, file.name);
      });

      // The official JR Case ID is generated by the backend after the
      // report is accepted. Evidence is rebound to that ID server-side.
      formData.append('caseId', '');
      formData.append(
        'animalIds',
        (reportWithSubmissionId.selectedAnimalIds || [reportWithSubmissionId.selectedAnimalId || ''])
          .filter(Boolean)
          .join(',')
      );

      const uploadResponse = await apiFetch('/evidence/upload', {
        method: 'POST',
        body: formData,
      });

      uploadedEvidence.push(
        ...(uploadResponse?.data?.items || [])
      );
    }

    // Keep only JSON-safe evidence metadata in the mortality report.
    // File objects and temporary browser blob URLs never reach MongoDB.
    const safeEvidence = [
      ...uploadedEvidence,
      ...rawEvidence
        .filter((file) => !file?.file && file?.fileId)
        .map((file) => ({
          fileId: file.fileId,
          id: file.id || file.fileId,
          name: file.name || 'Evidence',
          mimeType: file.mimeType || '',
          type: file.type || 'image',
          size: file.size || 0,
          url: file.url || `/api/evidence/${file.fileId}`,
        })),
    ];

    const payload = {
      ...reportWithSubmissionId,
      evidenceFiles: safeEvidence,
    };

    // Remove any browser-only fields if a caller supplied them.
    delete payload._evidenceFiles;

    const response = await apiFetch('/mortality/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    const savedReport = response?.data?.report || payload;
    const savedHealthRecord = response?.data?.healthRecord;
    const savedAlert = response?.data?.alert;
    const updatedAnimals = response?.data?.updatedAnimals || [];

    /*
      The mortality endpoint is now the single source of truth. It
      creates mortality_reports + health_records + alerts atomically
      and marks the affected livestock as deceased on the server.
    */
    await Promise.all([
      farmerDataService.refreshLivestock(userId),
      farmerDataService.refreshHealthRecords(userId),
      farmerDataService.refreshAlerts(userId),
      farmerDataService.refreshMortalityReports(userId),
    ]);

    // Keep currently mounted pages immediately synchronized with the
    // server result, while the refreshes above remain authoritative.
    if (savedReport) {
      const current = getCachedCollection(userId, 'mortality_reports');
      setCollectionLocal(
        userId,
        'mortality_reports',
        [
          savedReport,
          ...current.filter(
            (item) => item.reportId !== savedReport.reportId
          ),
        ]
      );
    }

    return {
      report: savedReport,
      healthRecord: savedHealthRecord,
      alert: savedAlert,
      updatedAnimals,
    };
  },

  getAnimalHistory: async (animalId) => {
    if (!animalId) return null;
    const response = await apiFetch(`/animals/${encodeURIComponent(animalId)}/history`);
    return response?.data || null;
  },

  assignPrivateVet: async (veterinarianId, notes = '') => {
    const response = await apiFetch('/veterinary-assistance/assign-private-vet', {
      method: 'POST',
      body: JSON.stringify({ veterinarianId, notes }),
    });
    return response?.data || response;
  },

  unassignPrivateVet: async (veterinarianId) => {
    const response = await apiFetch('/veterinary-assistance/unassign-private-vet', {
      method: 'POST',
      body: JSON.stringify({ veterinarianId }),
    });
    return response?.data || response;
  },

  getMyPrivateVet: async () => {
    const response = await apiFetch('/veterinary-assistance/my-private-vet');
    return response?.data || null;
  },
};

