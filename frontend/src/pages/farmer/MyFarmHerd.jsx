import React, { useState, useEffect } from 'react';
import FarmerSidebar from '../../components/farmer/FarmerSidebar';
import FarmInformation from '../../components/farmer/FarmInformation';
import LivestockSummary from '../../components/farmer/LivestockSummary';
import OverallFarmHealth from '../../components/farmer/OverallFarmHealth';
import RecentHealthEvents from '../../components/farmer/RecentHealthEvents';
import FarmHealthAlerts from '../../components/farmer/FarmHealthAlerts';
import FarmQuickActions from '../../components/farmer/FarmQuickActions';
import { useAuth } from '../../context/AuthContext';
import { farmerDataService } from '../../services/farmerDataService';

const MyFarmHerd = () => {
  const { user } = useAuth();
  const [farmData, setFarmData] = useState(null);
  const [livestockList, setLivestockList] = useState([]);

  useEffect(() => {
    if (user?.id) {
      const storedFarm = farmerDataService.getFarm(user.id);
      const storedLivestock = farmerDataService.getLivestock(user.id);
      setFarmData(storedFarm);
      setLivestockList(storedLivestock);
    }
  }, [user]);

  const handleUpdateFarm = (updated) => {
    setFarmData(updated);
    if (user?.id) {
      farmerDataService.saveFarm(user.id, updated);
    }
  };

  const hasFarm = farmData && (farmData.farmName || farmData.village);

  return (
    <div className="farmer-dashboard-layout" style={{ background: '#F5FAF7', minHeight: '100vh' }}>
      {/* 1. Left Sidebar */}
      <FarmerSidebar />

      {/* 2. Main Content Area */}
      <main className="farmer-main-content">
        {/* PAGE HEADER CARD */}
        <header className="farmer-top-header flex-between">
          <div>
            <h1 className="farmer-header-title">My Farm / Herd</h1>
            <p className="farmer-header-sub">Get a complete overview of your farm's livestock health, recent events, vaccinations, treatments and important alerts.</p>
          </div>

          <div className="farm-header-overview-badge flex-align">
            <span className="badge-icon">🏡</span>
            <div className="badge-text-group">
              <strong className="badge-title">Farm Overview</strong>
              <span className="badge-sub">{user?.fullName || user?.name || 'Farmer Account'}</span>
            </div>
          </div>
        </header>

        {!hasFarm && livestockList.length === 0 ? (
          <div className="empty-livestock-card flex-align flex-between" style={{ flexDirection: 'column', textAlign: 'center', padding: '3rem 2rem', background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '18px', margin: '24px 0' }}>
            <div className="empty-icon-circle" style={{ fontSize: '3rem', marginBottom: '1rem' }}>🏡</div>
            <h4 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#102A43', marginBottom: '0.5rem' }}>Farm information has not been added yet</h4>
            <p style={{ fontSize: '0.92rem', color: '#64748b', maxWidth: '460px', marginBottom: '1.5rem' }}>
              Complete your farm location and livestock details to start tracking your herd health overview.
            </p>
            <button
              type="button"
              className="btn-add-livestock-primary"
              onClick={() => {
                const initial = {
                  farmName: user?.farmName || 'My Farm',
                  village: user?.village || '',
                  district: user?.district || '',
                  state: user?.state || '',
                  lastUpdated: new Date().toLocaleDateString(),
                };
                handleUpdateFarm(initial);
              }}
            >
              + Complete Farm Profile
            </button>
          </div>
        ) : (
          <>
            {/* 1. FARM PROFILE & 2-COLUMN DETAILS */}
            <FarmInformation farmData={farmData || {}} onUpdateFarm={handleUpdateFarm} />

            {/* 2. LIVESTOCK SUMMARY */}
            <LivestockSummary summary={farmData?.livestockSummary || {}} livestockList={livestockList} />

            {/* 3. FARM HEALTH STATUS & BREAKDOWN */}
            <OverallFarmHealth
              overallHealth={farmData?.overallHealth}
              herdHealth={farmData?.herdHealth}
            />

            {/* 4. RECENT FARM ACTIVITY */}
            <RecentHealthEvents events={farmData?.recentEvents || []} />

            {/* 5. FARM ALERTS */}
            <FarmHealthAlerts alerts={farmData?.alerts || []} />

            {/* 6. QUICK ACTIONS */}
            <FarmQuickActions />
          </>
        )}
      </main>
    </div>
  );
};

export default MyFarmHerd;
