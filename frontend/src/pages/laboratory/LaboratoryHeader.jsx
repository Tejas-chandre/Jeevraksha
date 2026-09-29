import React, { useEffect, useState } from 'react';
import { Bell, ChevronDown } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getLabData, setLaboratoryUser } from './laboratoryStorage';
import { getLaboratoryProfile } from './laboratoryProfile';
import HeaderProfileDropdown from '../../components/common/HeaderProfileDropdown';

const getGreeting = () => { const hour = new Date().getHours(); if (hour >= 5 && hour < 12) return 'Good Morning'; if (hour >= 12 && hour < 17) return 'Good Afternoon'; if (hour >= 17 && hour < 21) return 'Good Evening'; return 'Good Night'; };

const LaboratoryHeader = ({ title, subtitle, icon = '🧪', dashboard = false, action }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [profile, setProfile] = useState(() => getLaboratoryProfile(user?.id, user || {}));
  const [alerts, setAlerts] = useState([]);
  const userName = profile.fullName || user?.fullName || user?.name || 'Laboratory Officer';

  useEffect(() => { setLaboratoryUser(user?.id); setProfile(getLaboratoryProfile(user?.id, user || {})); setAlerts(getLabData().alerts || []); }, [user?.id, location.pathname]);
  useEffect(() => { const sync = (e) => { if (!e.detail?.userId || e.detail.userId === user?.id) setProfile(getLaboratoryProfile(user?.id, user || {})); }; window.addEventListener('jeevraksha:laboratory-profile-sync', sync); return () => window.removeEventListener('jeevraksha:laboratory-profile-sync', sync); }, [user?.id]);

  const unread = alerts.filter((a) => a.status === 'Unread').length;

  return <header className="jr-lab-top-header">
    <div className="jr-lab-top-copy">
      <h1>{dashboard ? `${getGreeting()}, ${userName}!` : `${icon} ${title}`}</h1>
      <p>{subtitle}</p>
    </div>
    <div className="jr-lab-top-actions">
      {action && <div className="jr-lab-header-action">{action}</div>}
      <button type="button" className="jr-lab-language">EN <ChevronDown size={15} /></button>
      <button type="button" className="jr-lab-icon-button" onClick={() => navigate('/laboratory/alerts-notifications')} aria-label="Open laboratory alerts"><Bell size={19} />{unread > 0 && <span className="jr-lab-notification-dot">{unread}</span>}</button>
      <HeaderProfileDropdown />
    </div>
  </header>;
};
export default LaboratoryHeader;
