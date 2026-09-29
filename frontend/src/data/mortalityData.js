export const MORTALITY_SYMPTOMS = [
  { id: 'fever', label: 'Fever', icon: '🌡️' },
  { id: 'appetite', label: 'Loss of appetite', icon: '🍽️' },
  { id: 'cough', label: 'Cough', icon: '😮‍💨' },
  { id: 'discharge', label: 'Nasal discharge', icon: '👃' },
  { id: 'diarrhea', label: 'Diarrhea', icon: '💧' },
  { id: 'weakness', label: 'Weakness', icon: '💪' },
  { id: 'lesions', label: 'Skin lesions', icon: '🩹' },
  { id: 'swelling', label: 'Swelling', icon: '🔴' },
  { id: 'breathing', label: 'Difficulty breathing', icon: '🫁' },
  { id: 'vomiting', label: 'Vomiting', icon: '🤢' },
  { id: 'bleeding', label: 'Bleeding', icon: '🩸' },
  { id: 'other', label: 'Other', icon: '⚠️' },
];

export const DEFAULT_FARM_LOCATION = {
  farmName: '',
  village: '',
  district: '',
  state: '',
};

export const getInitialMortalityForm = () => ({
  affectedType: 'single', // 'single' | 'multiple' | 'herd'
  // Livestock selection
  selectedAnimalId: '',
  selectedAnimalTag: '',
  species: 'Cattle',
  breed: '',
  gender: 'Female',
  age: '',
  selectedAnimalIds: [], // for multiple
  batchId: '',
  approxAffected: 1,
  // Death details
  dateOfDeath: new Date().toISOString().split('T')[0],
  timeOfDeath: '10:00',
  isTimeUnknown: false,
  locationArea: 'Shed / Stable',
  village: DEFAULT_FARM_LOCATION.village,
  district: DEFAULT_FARM_LOCATION.district,
  state: DEFAULT_FARM_LOCATION.state,
  numberOfDeaths: 1,
  // Symptoms & cause
  symptoms: [],
  otherSymptomDesc: '',
  probableCause: '',
  additionalNotes: '',
  // Evidence
  evidenceFiles: [],
  // Confirmation
  confirmedAccurate: false,
});
