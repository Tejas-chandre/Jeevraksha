export const ROLES = {
  FARMER: 'Farmer',
  DEALER: 'Dealer',
  PARA: 'Paraveterinary Worker',
  VET: 'Veterinarian',
  LAB: 'Laboratory Officer',
  GOV: 'Government Veterinary Authority',
  SYSTEM: 'System Authority',
};

export const normalizeRole = (value) => {
  const raw = String(value || '').trim().toLowerCase().replace(/[\s_-]+/g, '_');
  if (raw.includes('farmer')) return ROLES.FARMER;
  if (raw.includes('dealer')) return ROLES.DEALER;
  if (raw.includes('paravet') || raw.includes('para_veterinary')) return ROLES.PARA;
  if (raw.includes('government') || raw.includes('support_authority') || raw === 'gov') return ROLES.GOV;
  if (raw.includes('system') || raw.includes('admin')) return ROLES.SYSTEM;
  if (raw.includes('lab')) return ROLES.LAB;
  if (raw.includes('vet')) return ROLES.VET;
  return value || '';
};

export const MOBILE_ROLES = [ROLES.FARMER, ROLES.DEALER, ROLES.PARA, ROLES.VET, ROLES.LAB, ROLES.GOV, ROLES.SYSTEM];

const f = (key, title, icon, subtitle, collection, kind = 'collection') => ({ key, title, icon, subtitle, collection, kind });

export const FEATURES = {
  [ROLES.FARMER]: [
    f('report-health', 'Report Health Issue', '＋', 'Report symptoms quickly for veterinary review.', null, 'farmer-report'),
    f('livestock', 'My Livestock', '🐄', 'Registered animals and livestock profiles.', 'livestock', 'livestock'),
    f('farm', 'Farm & Herd', '⌂', 'Farm location, herd and contact information.', 'farm', 'farmer-farm'),
    f('health-records', 'Health Records', '♡', 'Cases, diagnoses and animal health history.', 'health_records'),
    f('treatment-safety', 'Treatment & AMU/MRL', 'Rx', 'Veterinary treatment, antimicrobial and food-safety history.', 'amu_mrl'),
    f('vaccinations', 'Vaccinations', '✓', 'Vaccination history and due records.', 'vaccinations', 'farmer-vaccination'),
    f('mortality', 'Mortality Reports', '!', 'Report and review livestock mortality.', 'mortality_reports', 'farmer-mortality'),
    f('assistance', 'Veterinary Assistance & Visits', '☎', 'Request help and track scheduled or past veterinary visits.', 'assistance_requests', 'farmer-assistance'),
    f('lab-results', 'Lab Reports', '⌁', 'Diagnostic results linked to your cases.', 'lab_results'),
    f('alerts', 'Alerts & Advisories', '●', 'Health alerts and important notifications.', 'alerts'),
    f('iot', 'IoT Monitoring', '◉', 'Start or review animal-specific sensor monitoring sessions.', 'telemetry', 'iot'),
  ],
  [ROLES.VET]: [
    f('cases', 'Health Cases', '▤', 'Assigned livestock cases requiring clinical action.', 'cases'),
    f('animals', 'Animal & Herd Health', '🐄', 'Animals linked to your clinical work.', 'animals'),
    f('diagnoses', 'Diagnosis', '✚', 'Clinical diagnosis records linked to canonical cases.', 'diagnoses', 'vet-diagnosis'),
    f('treatments', 'Treatment & Prescriptions', 'Rx', 'Record treatment through the canonical treatment/AMU/MRL workflow.', 'treatments', 'vet-treatment'),
    f('amu-safety', 'AMU / MRL Safety', '🛡', 'Review antimicrobial assessment and withdrawal safety from treatments.', 'treatments'),
    f('lab-samples', 'Laboratory Samples', '⌁', 'Samples and diagnostic investigation flow.', 'lab_samples', 'sample-create'),
    f('vaccinations', 'Vaccination', '✓', 'Vaccination records for assigned animals.', 'vaccinations'),
    f('mortality', 'Mortality', '!', 'Mortality cases relevant to your area.', 'mortality'),
    f('surveillance', 'Disease Surveillance', '◎', 'Clinical surveillance and emerging risks.', 'surveillance'),
    f('followups', 'Follow-ups', '↻', 'Scheduled and pending follow-up work.', 'followups'),
    f('alerts', 'Alerts', '●', 'Urgent cases and notifications.', 'alerts'),
    f('advisories', 'Advisories', 'i', 'Veterinary guidance and field advisories.', 'advisories'),
  ],
  [ROLES.PARA]: [
    f('cases', 'Assigned Cases', '▤', 'Cases assigned for field work.', 'cases', 'para-cases'),
    f('visits', 'Field Visits', '⌖', 'Visit schedule and submitted field work.', 'visits', 'para-record'),
    f('farms', 'Assigned Farms', '⌂', 'Farmers and farms in your assignment.', 'farms'),
    f('animals', 'Animals', '🐄', 'Animals linked to assigned farmers.', 'animals'),
    f('assessments', 'Health Assessments', '♡', 'Field health observations and assessments.', 'assessments', 'para-record'),
    f('samples', 'Sample Collection', '⌁', 'Collected samples and custody workflow.', 'samples', 'para-samples'),
    f('vaccinations', 'Vaccination & Treatment Activities', '✓', 'Vaccination and treatment-support work completed in the field.', 'vaccinations', 'para-record'),
    f('mortality', 'Mortality Reports', '!', 'Mortality observations and reports.', 'mortality'),
    f('followups', 'Follow-ups', '↻', 'Cases requiring another visit.', 'followups', 'para-record'),
    f('alerts', 'Alerts & Risk', '●', 'Area risks and field notifications.', 'alerts'),
  ],
  [ROLES.LAB]: [
    f('samples', 'Sample Management', '⌁', 'Receive samples and advance custody status.', 'samples', 'lab-samples'),
    f('testing', 'Sample Testing', '⚗', 'Start testing and publish diagnostic results.', 'tests', 'lab-testing'),
    f('results', 'Results & Reports', '▧', 'Published laboratory findings.', 'results'),
    f('tracking', 'Sample Tracking', '⌖', 'Sample custody and lifecycle status.', 'samples'),
    f('alerts', 'Alerts & Notifications', '●', 'Urgent laboratory messages and notifications.', 'alerts'),
  ],
  [ROLES.DEALER]: [
    f('procurement', 'Milk & Egg Procurement', '◫', 'Record traceable procurement only after veterinary withdrawal safety check.', 'purchases', 'dealer-purchases'),
    f('purchase-history', 'Purchase History', '▤', 'All milk and egg procurement transactions.', 'purchases'),
    f('farmers', 'Farmers', '♟', 'Registered farmers available for procurement.', 'farmers'),
    f('safety', 'Milk & Egg Safety', '✓', 'Withdrawal and food-safety information.', 'quality'),
    f('quality', 'Quality Records', '◎', 'Quality checks and procurement safety records.', 'quality'),
    f('payments', 'Payments', '₹', 'Farmer payment records.', 'payments'),
    f('reports', 'Reports', '▧', 'Procurement and quality summaries.', 'purchases'),
    f('alerts', 'Safety Alerts', '●', 'Withdrawal and procurement alerts.', 'alerts'),
  ],
  [ROLES.GOV]: [
    f('overview', 'Command Overview', '▤', 'Jurisdiction-wide health metrics and surveillance indicators.', 'overview'),
    f('districts', 'District Overview', '⌖', 'District-level case volume, coverage and health status.', 'districts'),
    f('surveillance', 'Disease Surveillance', '◎', 'Emerging disease patterns, syndromic alerts and species breakdown.', 'surveillance'),
    f('risk-map', 'Risk & Outbreak Map', '▲', 'Epidemiological risk hotspots, clusters and alert zones.', 'risk_map'),
    f('vaccinations', 'Vaccination Programs', '✓', 'Vaccination campaign progress, coverage and gap tracking.', 'vaccinations'),
    f('treatments', 'Treatment & AMU Statistics', 'Rx', 'Clinical treatments, antimicrobial usage and recovery outcomes.', 'treatments'),
    f('laboratory', 'Laboratory Intelligence', '⚗', 'Sample diagnostics, turnaround times and confirmation rates.', 'laboratory'),
    f('field-operations', 'Field Operations', '🏃', 'Active field cases, visits and veterinarian deployments.', 'field_operations'),
    f('mortality', 'Mortality & Economic Loss', '!', 'Reported livestock mortality incidents and economic impact.', 'mortality'),
    f('advisories', 'Advisories & Alerts', '📢', 'Broadcast public and veterinary health advisories.', 'advisories', 'gov-advisory'),
    f('reports', 'Reports & Planning', '▧', 'Jurisdiction analytics and disease control summaries.', 'reports'),
    f('data-quality', 'Data Sources & Quality', '⚙', 'System data integrity, sensor telemetry coverage and reporting latency.', 'data_quality'),
  ],
  [ROLES.SYSTEM]: [
    f('overview', 'System Overview', '▤', 'Platform services, active sessions and health status.', 'overview'),
    f('users', 'User Management', '👥', 'Manage user accounts, roles and verification status.', 'users', 'sys-users'),
    f('roles', 'Role & Permissions', '🛡', 'Role definitions, privileges and RBAC access policies.', 'roles'),
    f('monitoring', 'Service Monitoring', '◉', 'Real-time uptime and health of APIs, database and ML services.', 'monitoring'),
    f('audit', 'Audit Logs', '▧', 'Immutable record of security and administrative actions.', 'audit_logs'),
    f('settings', 'System Configuration', '⚙', 'Platform parameters, maintenance mode and alert rules.', 'settings', 'sys-settings'),
  ],
};

export const ROLE_LABEL = {
  [ROLES.FARMER]: 'Farmer Workspace',
  [ROLES.DEALER]: 'Dealer / Procurement',
  [ROLES.PARA]: 'Para-veterinary Field Workspace',
  [ROLES.VET]: 'Veterinary Clinical Workspace',
  [ROLES.LAB]: 'Laboratory Workspace',
  [ROLES.GOV]: 'Government Authority Workspace',
  [ROLES.SYSTEM]: 'System Administration Workspace',
};

