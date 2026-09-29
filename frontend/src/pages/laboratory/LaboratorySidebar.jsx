import React, { useEffect, useState } from 'react';
import { BarChart3, FileText, FlaskConical, LogOut, MapPin, Microscope, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { laboratoryNav } from './laboratoryNav';
import { getLaboratoryProfile } from './laboratoryProfile';

const iconMap = { Dashboard: BarChart3, 'Sample Management': FlaskConical, 'Sample Testing': Microscope, 'Test Results & Reports': FileText, 'Sample Tracking': MapPin };

const LaboratorySidebar = ({ activePath }) => {
  const navigate = useNavigate(); const { user, logout } = useAuth();
  const [profile, setProfile] = useState(() => getLaboratoryProfile(user?.id, user || {}));
  const name = profile.fullName || user?.fullName || user?.name || 'Laboratory Officer';
  useEffect(() => { const sync = (e) => { if (!e.detail?.userId || e.detail.userId === user?.id) setProfile(getLaboratoryProfile(user?.id, user || {})); }; window.addEventListener('jeevraksha:laboratory-profile-sync', sync); return () => window.removeEventListener('jeevraksha:laboratory-profile-sync', sync); }, [user?.id]);
  const handleLogout = () => { if (logout) logout(); navigate('/login'); };
  return <aside className="jr-lab-sidebar">
    <button type="button" className="jr-lab-brand" onClick={() => navigate('/laboratory/dashboard')}><img src="/logo.png" alt="JeevRaksha"/><span>Jeev<span>Raksha</span></span></button>
    <div className="jr-lab-sidebar-profile"><span className="jr-lab-sidebar-avatar"><UserRound size={18} /></span><span className="jr-lab-sidebar-profile-copy"><strong>{name}</strong><small>Laboratory Officer</small></span></div>
    <nav className="jr-lab-nav" aria-label="Laboratory navigation">{laboratoryNav.map((item) => { const Icon = iconMap[item.label]; return <button type="button" key={item.path} className={`jr-lab-nav-item ${activePath === item.path ? 'active' : ''}`} onClick={() => navigate(item.path)}><Icon size={18} strokeWidth={2}/><span>{item.label}</span></button>; })}</nav>
    <div className="jr-lab-sidebar-footer"><button type="button" className="jr-lab-logout" onClick={handleLogout}><LogOut size={17}/><span>Logout</span></button></div>
  </aside>;
};
export default LaboratorySidebar;
