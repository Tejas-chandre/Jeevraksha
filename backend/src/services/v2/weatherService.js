const WeatherDaily = require('../../models/WeatherDaily');
const config = require('../../config/jeevraksha2');
const { clean, geoFrom, hashObject, round } = require('./domainUtils');

const dayStart = (value = new Date()) => { const d = new Date(value); d.setUTCHours(0, 0, 0, 0); return d; };
const locationKeyFor = (input = {}) => clean(input.locationKey) || [input.village, input.block, input.district, input.state].map(clean).filter(Boolean).join('|').toLowerCase() || (input.latitude != null && input.longitude != null ? `${Number(input.latitude).toFixed(3)},${Number(input.longitude).toFixed(3)}` : 'unknown');

const deterministicSimulatedWeather = (locationKey, date) => {
  const seed = parseInt(hashObject(`${locationKey}:${dayStart(date).toISOString()}`).slice(0, 8), 16);
  const temperature = 24 + (seed % 1200) / 100;
  const humidity = 45 + ((seed >> 4) % 5000) / 100;
  const rainfall = ((seed >> 8) % 1500) / 100;
  return { temperature: round(temperature, 1), humidity: round(Math.min(95, humidity), 1), rainfall: round(rainfall, 1) };
};

const getWeather = async ({ date = new Date(), ...input } = {}) => {
  const locationKey = locationKeyFor(input);
  const targetDate = dayStart(date);
  const cached = await WeatherDaily.findOne({ locationKey, date: targetDate }).lean();
  if (cached) return cached;
  // No live provider implementation is claimed here. Provider credentials/contracts remain behind this adapter.
  const simulated = deterministicSimulatedWeather(locationKey, targetDate);
  const geo = geoFrom(input);
  const doc = await WeatherDaily.create({ locationKey, date: targetDate, ...(geo.point ? { location: geo.point } : {}), geography: { state: geo.state, district: geo.district, block: geo.block, village: geo.village }, ...simulated, source: 'JEEVRAKSHA_DETERMINISTIC_SIMULATOR', status: 'SIMULATED', providerMetadata: { configuredProvider: config.weatherProvider, liveEnabled: config.weatherLiveEnabled, diagnosisUse: false } });
  return doc.toObject();
};

const status = () => ({ configuredProvider: config.weatherProvider, liveEnabled: config.weatherLiveEnabled, activeMode: 'SIMULATED', integrationReady: true, note: 'Weather is contextual only and is never used as a direct disease diagnosis.' });
module.exports = { getWeather, status, locationKeyFor, deterministicSimulatedWeather };
