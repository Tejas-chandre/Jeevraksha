// Centralized Farm Data Definitions
// ALL MOCK/DUMMY FARM RECORDS HAVE BEEN REMOVED FOR AUTHENTICATED DATA COMPLIANCE.

export const initialFarmData = {
  farmId: '',
  farmName: '',
  village: '',
  district: '',
  state: '',
  lastUpdated: '',
  livestockSummary: {
    cattle: 0,
    buffalo: 0,
    goat: 0,
    sheep: 0,
    poultry: 0,
  },
  overallHealth: {
    status: 'Normal',
    message: 'No active health risks reported.',
  },
  herdHealth: {
    healthy: 0,
    observation: 0,
    treatment: 0,
    highRisk: 0,
  },
  affectedLivestock: [],
  recentEvents: [],
  vaccination: {
    vaccinated: 0,
    due: 0,
    overdue: 0,
    coveragePercentage: 0,
    note: 'No vaccination records logged.',
  },
  treatment: {
    underTreatment: 0,
    newTreatments: 0,
    completedTreatments: 0,
    followUpsDue: 0,
  },
  mortality: {
    recentDeaths: 0,
    currentMonth: 0,
    previousMonth: 0,
    trend: 'Stable',
  },
  alerts: [],
};
