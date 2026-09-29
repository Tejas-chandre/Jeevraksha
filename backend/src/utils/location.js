const clean = (value) =>
  value == null ? '' : String(value).trim();

const lower = (value) =>
  clean(value).toLowerCase();

const getLocation = (source = {}) => {
  const profile =
    source.profile && typeof source.profile === 'object'
      ? source.profile
      : source;

  const nested =
    source.location &&
    typeof source.location === 'object'
      ? source.location
      : {};

  return {
    state: clean(
      nested.state ||
      profile.state
    ),

    district: clean(
      nested.district ||
      profile.district
    ),

    taluka: clean(
      nested.taluka ||
      nested.tehsil ||
      nested.block ||
      profile.taluka ||
      profile.tehsil ||
      profile.block
    ),

    village: clean(
      nested.village ||
      nested.villageArea ||
      profile.village ||
      profile.villageArea
    ),

    latitude: Number(
      nested.latitude ??
      profile.latitude ??
      source.latitude
    ),

    longitude: Number(
      nested.longitude ??
      profile.longitude ??
      source.longitude
    ),
  };
};

const hasCoordinates = (location) =>
  Number.isFinite(location.latitude) &&
  Number.isFinite(location.longitude) &&
  Math.abs(location.latitude) <= 90 &&
  Math.abs(location.longitude) <= 180;

const getDistanceKm = (source, target) => {
  const a = getLocation(source);
  const b = getLocation(target);

  if (!hasCoordinates(a) || !hasCoordinates(b)) {
    return null;
  }

  const R = 6371;

  const dLat =
    (b.latitude - a.latitude) *
    Math.PI / 180;

  const dLon =
    (b.longitude - a.longitude) *
    Math.PI / 180;

  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * Math.PI / 180) *
    Math.cos(b.latitude * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;

  return (
    R *
    2 *
    Math.atan2(
      Math.sqrt(x),
      Math.sqrt(1 - x)
    )
  );
};

const sameLocation = (source, target) => {
  const a = getLocation(source);
  const b = getLocation(target);

  if (
    a.state &&
    b.state &&
    lower(a.state) !== lower(b.state)
  ) {
    return false;
  }

  if (
    a.district &&
    b.district &&
    lower(a.district) !== lower(b.district)
  ) {
    return false;
  }

  if (
    a.taluka &&
    b.taluka &&
    lower(a.taluka) !== lower(b.taluka)
  ) {
    return false;
  }

  return true;
};

module.exports = {
  getLocation,
  hasCoordinates,
  getDistanceKm,
  sameLocation,
};