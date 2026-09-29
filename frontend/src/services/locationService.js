const BASE_URL = 'https://jeevraksha-location-api.onrender.com';

const safeFetch = async (url) => {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Location API error: ${response.status}`);
  }

  return response.json();
};

// Display name → Census/backend name
const districtToApiName = (districtName) => {
  const mapping = {
    'Ahilya Nagar': 'Ahmadnagar',
    'Chhatrapati Sambhajinagar': 'Aurangabad',
    'Dharashiv': 'Osmanabad',
  };

  return mapping[districtName] || districtName;
};

// Census/backend name → Display name
const districtToDisplayName = (districtName) => {
  const mapping = {
    'Aurangabad': 'Chhatrapati Sambhajinagar',
    'Osmanabad': 'Dharashiv',
    'Ahmadnagar': 'Ahilya Nagar',
  };

  return mapping[districtName] || districtName;
};

// Display name → Census/backend name
const talukaToApiName = (talukaName) => {
  const mapping = {
    'Yeola': 'Yevla',
  };

  return mapping[talukaName] || talukaName;
};

// Census/backend name → Display name
const talukaToDisplayName = (talukaName) => {
  const mapping = {
    'Yevla': 'Yeola',
  };

  return mapping[talukaName] || talukaName;
};

export const fetchStates = async () => {
  const data = await safeFetch(`${BASE_URL}/states`);

  return (data.states || []).map(
    (state) => state.state_name
  );
};

export const fetchDistricts = async (stateName) => {
  if (!stateName) return [];

  const data = await safeFetch(
    `${BASE_URL}/states/${encodeURIComponent(stateName)}/districts`
  );

  return (data.districts || []).map(
    (district) =>
      districtToDisplayName(district.district_name)
  );
};

export const fetchTalukas = async (
  stateName,
  districtName
) => {
  if (!stateName || !districtName) return [];

  const apiDistrictName =
    districtToApiName(districtName);

  const data = await safeFetch(
    `${BASE_URL}/districts/${encodeURIComponent(
      stateName
    )}/${encodeURIComponent(
      apiDistrictName
    )}/subdistricts`
  );

  return (data.subdistricts || []).map(
    (taluka) =>
      talukaToDisplayName(taluka.subdistrict_name)
  );
};

export const fetchVillages = async (
  stateName,
  districtName,
  talukaName
) => {
  if (!stateName || !districtName || !talukaName) {
    return [];
  }

  const apiDistrictName =
    districtToApiName(districtName);

  const apiTalukaName =
    talukaToApiName(talukaName);

  const data = await safeFetch(
    `${BASE_URL}/subdistricts/${encodeURIComponent(
      stateName
    )}/${encodeURIComponent(
      apiDistrictName
    )}/${encodeURIComponent(
      apiTalukaName
    )}/villages`
  );

  return (data.villages || []).map(
    (village) => village.village_name
  );
};