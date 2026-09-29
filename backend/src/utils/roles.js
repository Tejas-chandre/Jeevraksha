const ROLES = Object.freeze({
  FARMER: 'Farmer',
  PARAVETERINARY: 'Paraveterinary Worker',
  VETERINARIAN: 'Veterinarian',
  LABORATORY: 'Laboratory Officer',
  GOVERNMENT: 'Government Veterinary Authority',
  SYSTEM: 'System Authority',
  DEALER: 'dealer',
  DEALER_CAP: 'Dealer',
});

const PASSWORD_ROLES = new Set([
  ROLES.PARAVETERINARY,
  'paraveterinary_worker',
  'Paraveterinary Worker',
  ROLES.VETERINARIAN,
  'veterinarian',
  'Veterinarian',
  ROLES.LABORATORY,
  'laboratory_officer',
  'Laboratory Officer',
  ROLES.GOVERNMENT,
  'government_veterinary_authority',
  'Government Veterinary Authority',
  'support_authority',
  ROLES.SYSTEM,
  'system_authority',
  'System Authority',
  'administrator',
]);

const ALL_ROLES = [
  'Farmer', 'farmer',
  'Paraveterinary Worker', 'paraveterinary_worker', 'paraveterinary',
  'Veterinarian', 'veterinarian',
  'Laboratory Officer', 'laboratory_officer', 'laboratory',
  'Government Veterinary Authority', 'government_veterinary_authority', 'government', 'support_authority',
  'System Authority', 'system_authority', 'system', 'administrator',
  'Dealer', 'dealer'
];

const normalizeRole = (roleInput) => {
  if (!roleInput) return '';
  const str = String(roleInput).trim();
  const lower = str.toLowerCase().replace(/[\s_-]+/g, '_');

  if (lower === 'dealer' || lower.includes('dealer')) return 'dealer';
  if (lower === 'farmer' || lower.includes('farmer')) return ROLES.FARMER;
  if (lower.includes('paravet') || lower.includes('para_veterinary')) return ROLES.PARAVETERINARY;
  if (lower.includes('vet') && !lower.includes('gov')) return ROLES.VETERINARIAN;
  if (lower.includes('lab')) return ROLES.LABORATORY;
  if (lower.includes('gov') || lower.includes('support_authority')) return ROLES.GOVERNMENT;
  if (lower.includes('sys') || lower.includes('admin') || lower.includes('administrator')) return ROLES.SYSTEM;

  const directMatch = ALL_ROLES.find(r => r.toLowerCase() === str.toLowerCase() || r === str);
  return directMatch || str;
};

const isValidRole = (roleInput) => {
  if (!roleInput) return false;
  const str = String(roleInput).trim().toLowerCase();
  return ALL_ROLES.map(r => r.toLowerCase()).includes(str);
};

const usesPasswordLogin = (roleInput) => {
  if (!roleInput) return false;
  const str = String(roleInput).trim().toLowerCase();
  return Array.from(PASSWORD_ROLES).some(r => r.toLowerCase() === str);
};

module.exports = {
  ROLES,
  PASSWORD_ROLES,
  ALL_ROLES,
  normalizeRole,
  isValidRole,
  usesPasswordLogin,
};
