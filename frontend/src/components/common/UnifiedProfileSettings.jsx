import React, { useMemo, useState } from 'react';
import { Bell, Globe2, LockKeyhole, LogOut, Mail, MapPin, Pencil, Phone, ShieldCheck, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import PersistentProfilePhoto from '../profile/PersistentProfilePhoto';
import EditProfileModal from './EditProfileModal';
import './UnifiedProfileSettings.css';

const roleMeta = {
  farmer: { label: 'Farmer', workspace: 'Farmer Workspace', home: '/farmer/dashboard' },
  paraveterinary: { label: 'Para-veterinary Worker', workspace: 'Field Operations', home: '/paraveterinary/dashboard' },
  veterinarian: { label: 'Veterinarian', workspace: 'Veterinary Workspace', home: '/veterinarian/dashboard' },
  laboratory: { label: 'Laboratory Officer', workspace: 'Laboratory Workspace', home: '/laboratory/dashboard' },
  dealer: { label: 'Dealer / Procurement Partner', workspace: 'Dealer Workspace', home: '/dealer/dashboard' },
  government: { label: 'Government Veterinary Authority', workspace: 'Government Command Centre', home: '/government/dashboard' },
  system: { label: 'System Administrator', workspace: 'System Administration', home: '/system/dashboard' },
};

const getRoleKey = (raw = '') => {
  const role = String(raw).toLowerCase();
  if (role.includes('para')) return 'paraveterinary';
  if (role.includes('vet') && !role.includes('para')) return 'veterinarian';
  if (role.includes('lab')) return 'laboratory';
  if (role.includes('dealer')) return 'dealer';
  if (role.includes('gov')) return 'government';
  if (role.includes('system') || role.includes('admin')) return 'system';
  return 'farmer';
};

export default function UnifiedProfileSettings({ roleKey: forcedRole, extraDetails = [] }) {
  const { user, logout, updateProfile } = useAuth();
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const roleKey = forcedRole || getRoleKey(user?.role);
  const meta = roleMeta[roleKey] || roleMeta.farmer;
  const profile = user?.profile || {};
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  const [prefs, setPrefs] = useState({ email: true, push: true, sms: roleKey === 'farmer' || roleKey === 'dealer' });

  const name = user?.fullName || user?.name || meta.label;
  const email = user?.email || profile.email || 'Not provided';
  const phone = user?.mobile || user?.phone || user?.phoneNumber || profile.mobile || 'Not provided';
  const location = [profile.village || user?.village, profile.taluka || profile.block, profile.district || user?.district, profile.state || user?.state].filter(Boolean).join(', ') || profile.address || user?.location || 'Not provided';
  const accountId = user?.farmerId || user?.dealerId || user?.employeeId || profile.employeeId || profile.workerId || user?.id || user?._id || '—';

  const roleDetails = useMemo(() => {
    const base = [
      ['Account ID', accountId],
      ['Role', meta.label],
      ['Workspace', meta.workspace],
    ];
    const dynamic = [
      ['Assigned area', profile.assignedArea || user?.assignedArea],
      ['Department / Organisation', profile.department || user?.department || profile.labName || user?.labName || profile.businessName || user?.businessName || profile.farmName],
      ['Registration / License', profile.registrationNumber || user?.registrationNumber || profile.licenseNumber || user?.licenseNumber],
    ].filter(([, value]) => value);
    return [...base, ...dynamic, ...extraDetails];
  }, [accountId, meta.label, meta.workspace, profile, user, extraDetails]);

  const notice = (text) => {
    setMessage(text);
    window.setTimeout(() => setMessage(''), 2800);
  };

  const signOut = async () => {
    await logout?.();
    navigate('/login');
  };

  return (
    <section className="jr-profile-page" aria-label="Profile and settings">
      {message && <div className="jr-profile-toast" role="status">{message}</div>}

      <div className="jr-profile-heading">
        <div>
          <span className="jr-profile-eyebrow">ACCOUNT</span>
          <h1>Profile & Settings</h1>
          <p>Manage your identity, contact details, language, notifications and account preferences.</p>
        </div>
        <button type="button" className="jr-profile-back" onClick={() => navigate(meta.home)}>← Back to dashboard</button>
      </div>

      <div className="jr-profile-hero">
        <div className="jr-profile-identity">
          <PersistentProfilePhoto name={name} editable size={76} />
          <div>
            <h2>{name}</h2>
            <span className="jr-profile-role">{meta.label}</span>
            <small>{meta.workspace}</small>
          </div>
        </div>
        <button type="button" className="jr-profile-primary" onClick={() => setEditing(true)} >
          <Pencil size={17} /> Edit profile
        </button>
      </div>

      <div className="jr-profile-grid">
        <article className="jr-profile-card">
          <div className="jr-profile-card-title"><UserRound size={19} /><div><h3>Personal & Contact</h3><p>Core account information used across JeevRaksha.</p></div></div>
          <div className="jr-profile-detail-list">
            <div><span><Mail size={16}/> Email</span><strong>{email}</strong></div>
            <div><span><Phone size={16}/> Mobile</span><strong>{phone}</strong></div>
            <div><span><MapPin size={16}/> Location</span><strong>{location}</strong></div>
          </div>
        </article>

        <article className="jr-profile-card">
          <div className="jr-profile-card-title"><ShieldCheck size={19} /><div><h3>Role & Workspace</h3><p>Verified role context for this account.</p></div></div>
          <div className="jr-profile-detail-list">
            {roleDetails.map(([label, value]) => <div key={`${label}-${value}`}><span>{label}</span><strong>{value || '—'}</strong></div>)}
          </div>
        </article>

        <article className="jr-profile-card">
          <div className="jr-profile-card-title"><Globe2 size={19} /><div><h3>Language</h3><p>Use one language preference across the workspace.</p></div></div>
          <label className="jr-profile-field">Interface language
            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="en">English</option><option value="hi">हिन्दी</option><option value="mr">मराठी</option>
            </select>
          </label>
        </article>

        <article className="jr-profile-card">
          <div className="jr-profile-card-title"><Bell size={19} /><div><h3>Notifications</h3><p>Choose how JeevRaksha should notify you.</p></div></div>
          <div className="jr-profile-toggle-list">
            {[['push','In-app notifications'],['email','Email notifications'],['sms','SMS notifications']].map(([key,label]) => (
              <label key={key}><span>{label}</span><input type="checkbox" checked={Boolean(prefs[key])} onChange={(e) => setPrefs((current) => ({ ...current, [key]: e.target.checked }))} /></label>
            ))}
          </div>
        </article>

        <article className="jr-profile-card jr-profile-security">
          <div className="jr-profile-card-title"><LockKeyhole size={19} /><div><h3>Privacy & Security</h3><p>Account security is controlled by your authenticated JeevRaksha identity.</p></div></div>
          <div className="jr-profile-security-note"><ShieldCheck size={18}/><span>Your role permissions and access remain enforced by the backend. Profile changes do not alter authorization.</span></div>
        </article>
      </div>

      <article className="jr-profile-danger">
        <div><h3>Account Session</h3><p>Sign out safely from this device when you finish your work.</p></div>
        <button type="button" onClick={signOut}><LogOut size={17}/> Sign out</button>
      </article>

      <EditProfileModal isOpen={editing} onClose={() => setEditing(false)} onSuccessNotice={notice} />
    </section>
  );
}
