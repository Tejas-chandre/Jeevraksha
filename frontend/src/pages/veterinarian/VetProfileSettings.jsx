import React from 'react';
import VeterinarianSidebar from '../../components/veterinarian/VeterinarianSidebar';
import VeterinarianHeader from '../../components/veterinarian/VeterinarianHeader';
import UnifiedProfileSettings from '../../components/common/UnifiedProfileSettings';

export default function VetProfileSettings(){
  return <div className="farmer-dashboard-layout"><VeterinarianSidebar/><main className="farmer-main-content"><VeterinarianHeader pageTitle="Profile & Settings" pageSub="Manage your JeevRaksha account and workspace preferences."/><UnifiedProfileSettings roleKey="veterinarian"/></main></div>;
}
