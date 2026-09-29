import React from 'react';
import { ShieldCheck, UsersRound, Stethoscope, Tractor, FlaskConical, Building2, Settings2, Store } from 'lucide-react';
import { ROLES } from '../../services/authService';

const roleMeta = {
  [ROLES.FARMER]: { icon: Tractor, label: 'FARMER' },
  [ROLES.VETERINARIAN]: { icon: Stethoscope, label: 'VETERINARIAN' },
  [ROLES.PARAVETERINARY]: { icon: UsersRound, label: 'PARA-VETERINARY' },
  [ROLES.GOVERNMENT]: { icon: Building2, label: 'GOVERNMENT AUTHORITY' },
  [ROLES.SYSTEM]: { icon: Settings2, label: 'SYSTEM ADMINISTRATOR' },
  [ROLES.LABORATORY]: { icon: FlaskConical, label: 'LABORATORY OFFICER' },
  [ROLES.DEALER]: { icon: Store, label: 'DEALER' },
};

const RoleBadge = ({ role, onChangeRole }) => {
  const meta = roleMeta[role] || { icon: ShieldCheck, label: role ? String(role).toUpperCase() : 'USER' };
  const Icon = meta.icon;

  return (
    <div className="role-badge-wrapper">
      <div className="role-badge-pill">
        <span className="role-badge-icon" aria-hidden="true"><Icon size={16} strokeWidth={2.1} /></span>
        <span>
          <span className="role-badge-caption">ACTIVE WORKSPACE</span>
          <span className="role-badge-text">{meta.label}</span>
        </span>
      </div>

      {onChangeRole && (
        <button type="button" className="role-change-btn" onClick={onChangeRole} title="Switch workspace role">
          Change role <span aria-hidden="true">↺</span>
        </button>
      )}
    </div>
  );
};

export default RoleBadge;
