const number = (name, fallback) => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) ? value : fallback;
};

const boolean = (name, fallback = false) => {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(raw).toLowerCase());
};

module.exports = Object.freeze({
  baselineWindowDays: number('BASELINE_WINDOW_DAYS', 7),
  minimumBaselineSamples: number('BASELINE_MIN_SAMPLES', 3),
  risk: {
    mediumThreshold: number('RISK_MEDIUM_THRESHOLD', 30),
    highThreshold: number('RISK_HIGH_THRESHOLD', 60),
    minimumConfidence: number('RISK_MIN_CONFIDENCE', 0.35),
  },
  cluster: {
    radiusKm: number('CLUSTER_RADIUS_KM', 5),
    minCases: number('CLUSTER_MIN_CASES', 2),
    timeWindowHours: number('CLUSTER_TIME_WINDOW_HOURS', 48),
  },
  weatherProvider: String(process.env.WEATHER_PROVIDER || 'SIMULATED').toUpperCase(),
  weatherLiveEnabled: boolean('WEATHER_LIVE_ENABLED', false),
  demoMode: boolean('JEEVRAKSHA_DEMO_MODE', false),
  external: {
    visionServiceUrl: process.env.VISION_SERVICE_URL || '',
    visionContractVersion: process.env.VISION_MODEL_CONTRACT_VERSION || '',
    diseaseRiskServiceUrl: process.env.DISEASE_RISK_SERVICE_URL || '',
    diseaseRiskContractVersion: process.env.DISEASE_RISK_MODEL_CONTRACT_VERSION || '',
    whatsAppWebhookSecret: process.env.WHATSAPP_WEBHOOK_SECRET || '',
    telephonyWebhookSecret: process.env.TELEPHONY_WEBHOOK_SECRET || '',
  },
});
