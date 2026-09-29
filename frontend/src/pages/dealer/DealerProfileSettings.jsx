import React from 'react';
import DealerSidebar from '../../components/dealer/DealerSidebar';
import DealerHeader from '../../components/dealer/DealerHeader';
import UnifiedProfileSettings from '../../components/common/UnifiedProfileSettings';

export default function DealerProfileSettings(){
  return <div className="farmer-dashboard-layout"><DealerSidebar/><main className="farmer-main-content"><DealerHeader/><UnifiedProfileSettings roleKey="dealer"/></main></div>;
}
