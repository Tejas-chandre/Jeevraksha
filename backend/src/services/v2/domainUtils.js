const crypto = require('crypto');

const clean = (value) => (value == null ? '' : String(value).trim());
const lower = (value) => clean(value).toLowerCase();
const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value)));
const isFiniteNumber = (value) => value !== null && value !== '' && Number.isFinite(Number(value));
const round = (value, digits = 2) => {
  const factor = 10 ** digits;
  return Math.round(Number(value) * factor) / factor;
};
const randomId = (prefix = 'JR2') => `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
const hashObject = (value) => crypto.createHash('sha256').update(JSON.stringify(value ?? null)).digest('hex');

const normalizeSymptoms = (input) => {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.map((item) => {
    if (typeof item === 'string') return clean(item);
    return clean(item?.label || item?.name || item?.id || item?.value);
  }).filter(Boolean))];
};

const geoFrom = (source = {}) => {
  const location = source.location && typeof source.location === 'object' ? source.location : {};
  const latitude = Number(location.latitude ?? location.lat ?? source.latitude ?? source.lat);
  const longitude = Number(location.longitude ?? location.lng ?? location.lon ?? source.longitude ?? source.lng ?? source.lon);
  return {
    state: clean(location.state || source.state),
    district: clean(location.district || source.district),
    block: clean(location.block || location.taluka || location.tehsil || source.block || source.taluka || source.tehsil),
    village: clean(location.village || location.villageArea || source.village || source.villageArea),
    point: Number.isFinite(latitude) && Number.isFinite(longitude)
      ? { type: 'Point', coordinates: [longitude, latitude] }
      : null,
  };
};

const haversineKm = (a, b) => {
  if (!a || !b) return null;
  const [lon1, lat1] = a;
  const [lon2, lat2] = b;
  if (![lon1, lat1, lon2, lat2].every(Number.isFinite)) return null;
  const toRad = (v) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const p = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(p), Math.sqrt(1 - p));
};

module.exports = { clean, lower, clamp, isFiniteNumber, round, randomId, hashObject, normalizeSymptoms, geoFrom, haversineKm };
