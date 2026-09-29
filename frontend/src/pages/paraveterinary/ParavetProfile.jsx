import React from 'react';
import ParaveterinarySidebar from '../../components/paraveterinary/ParaveterinarySidebar';
import UnifiedProfileSettings from '../../components/common/UnifiedProfileSettings';

export default function ParavetProfile(){
  return <div className="farmer-dashboard-layout"><ParaveterinarySidebar/><main className="farmer-main-content"><UnifiedProfileSettings roleKey="paraveterinary"/></main></div>;
}
