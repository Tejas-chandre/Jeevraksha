import React from 'react';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import UnifiedProfileSettings from '../../components/common/UnifiedProfileSettings';

export default function FarmerProfile(){
  return <div className="farmer-dashboard-layout"><FarmerSidebar/><main className="farmer-main-content"><UnifiedProfileSettings roleKey="farmer"/></main></div>;
}
