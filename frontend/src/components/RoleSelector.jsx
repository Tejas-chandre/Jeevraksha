import React from 'react';
import { Tractor, Stethoscope, UsersRound, FlaskConical, Building2, Store, Settings2 } from 'lucide-react';
import { ROLES } from '../services/authService';
import { useLanguage } from '../context/LanguageContext';

const RoleSelector = ({ selectedRole, onSelectRole }) => {
  const { t } = useLanguage();

  const roleDetails = [
    {
      id: ROLES.FARMER,
      icon: Tractor,
      short: 'FAR',
      titleKey: 'roles.farmerTitle',
      categoryKey: 'roles.farmerCat',
      descKey: 'roles.farmerDesc',
      defaultTitle: 'Farmer',
      defaultCategory: 'Primary reporting',
      defaultDesc: 'Report symptoms, mortality and manage livestock health records.'
    },
    {
      id: ROLES.VETERINARIAN,
      icon: Stethoscope,
      short: 'VET',
      titleKey: 'roles.vetTitle',
      categoryKey: 'roles.vetCat',
      descKey: 'roles.vetDesc',
      defaultTitle: 'Veterinarian',
      defaultCategory: 'Clinical care',
      defaultDesc: 'Review cases, diagnose conditions and guide treatment.'
    },
    {
      id: ROLES.PARAVETERINARY,
      icon: UsersRound,
      short: 'FIELD',
      titleKey: 'roles.paravetTitle',
      categoryKey: 'roles.paravetCat',
      descKey: 'roles.paravetDesc',
      defaultTitle: 'Para-veterinary Worker',
      defaultCategory: 'Field response',
      defaultDesc: 'Verify field cases, visits, samples and vaccinations.'
    },
    {
      id: ROLES.LABORATORY,
      icon: FlaskConical,
      short: 'LAB',
      titleKey: 'roles.labTitle',
      categoryKey: 'roles.labCat',
      descKey: 'roles.labDesc',
      defaultTitle: 'Laboratory Officer',
      defaultCategory: 'Diagnostics',
      defaultDesc: 'Process samples and publish verified diagnostic findings.'
    },
    {
      id: ROLES.GOVERNMENT,
      icon: Building2,
      short: 'GOV',
      titleKey: 'roles.govTitle',
      categoryKey: 'roles.govCat',
      descKey: 'roles.govDesc',
      defaultTitle: 'Government Veterinary Authority',
      defaultCategory: 'Surveillance',
      defaultDesc: 'Monitor risk, disease trends and coordinated response.'
    },
    {
      id: ROLES.DEALER,
      icon: Store,
      short: 'DLR',
      titleKey: 'roles.dealerTitle',
      categoryKey: 'roles.dealerCat',
      descKey: 'roles.dealerDesc',
      defaultTitle: 'Dealer',
      defaultCategory: 'Procurement & Safety',
      defaultDesc: 'Manage procurement and safety traceability workflows.'
    },
    {
      id: ROLES.SYSTEM,
      icon: Settings2,
      short: 'SYS',
      titleKey: 'roles.sysTitle',
      categoryKey: 'roles.sysCat',
      descKey: 'roles.sysDesc',
      defaultTitle: 'System Administrator',
      defaultCategory: 'Platform governance',
      defaultDesc: 'Manage users, permissions, audit activity and settings.'
    },
  ];

  return (
    <div className="role-selector-container">
      <div className="role-selector-heading">
        <div>
          <span className="role-selector-overline">{t('auth.selectRole', 'WORKSPACE ACCESS')}</span>
          <h3 className="role-selector-title">{t('auth.selectRole', 'Select your workspace role')}</h3>
          <p className="role-selector-subtitle">
            {t('auth.loginSub', 'Choose your active role to enter your custom JeevRaksha portal.')}
          </p>
        </div>
        <span className="role-selector-count">7 {t('roles.users', 'Available Roles')}</span>
      </div>

      <div className="role-cards-grid">
        {roleDetails.map((role) => {
          const isSelected = selectedRole === role.id;
          const Icon = role.icon;
          return (
            <button
              key={role.id}
              type="button"
              className={`role-card ${isSelected ? 'active' : ''}`}
              onClick={() => onSelectRole(role.id)}
              aria-pressed={isSelected}
            >
              <span className="role-card-icon" aria-hidden="true"><Icon size={18} strokeWidth={2.1} /></span>

              <span className="role-card-content">
                <span className="role-card-meta">{t(role.categoryKey, role.defaultCategory)}</span>
                <span className="role-card-title">{t(role.titleKey, role.defaultTitle)}</span>
                <span className="role-card-desc">{t(role.descKey, role.defaultDesc)}</span>
              </span>

              <span className="role-card-check" aria-hidden="true">
                {isSelected ? '✓' : '→'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="role-selector-note">
        <span className="role-selector-note-dot" />
        <span>{t('roles.h2', 'Your interface, tools, and permissions adapt dynamically to your selected role.')}</span>
      </div>
    </div>
  );
};

export default RoleSelector;
