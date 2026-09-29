import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  Platform,
} from 'react-native';

import DealerDashboardScreen from './DealerDashboardScreen';
import DealerFarmersScreen from './DealerFarmersScreen';
import DealerPurchaseMilkScreen from './DealerPurchaseMilkScreen';
import DealerPurchaseEggsScreen from './DealerPurchaseEggsScreen';
import DealerMilkSafetyScreen from './DealerMilkSafetyScreen';
import DealerFarmerDetailSafetyScreen from './DealerFarmerDetailSafetyScreen';
import DealerPurchaseHistoryScreen from './DealerPurchaseHistoryScreen';
import DealerQualityRecordsScreen from './DealerQualityRecordsScreen';
import DealerPaymentsScreen from './DealerPaymentsScreen';
import DealerReportsScreen from './DealerReportsScreen';
import DealerAlertsScreen from './DealerAlertsScreen';
import DealerProfileScreen from './DealerProfileScreen';

export default function DealerWorkspace({
  user,
  bundle,
  refresh,
  refreshing,
  saveProfile,
  logout,
}) {
  const [currentScreen, setCurrentScreen] = useState('dashboard');
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [currentLang, setCurrentLang] = useState('en');
  const [moreVisible, setMoreVisible] = useState(false);

  // Navigation router
  const navigate = (screenKey, param = null) => {
    setMoreVisible(false);
    if (param) {
      if (typeof param === 'object') {
        setSelectedFarmer(param);
      } else {
        setSelectedFarmer({ farmerId: param, farmId: param });
      }
    }
    setCurrentScreen(screenKey);
  };

  const handleSelectFarmer = (farmer) => {
    setSelectedFarmer(farmer);
    setCurrentScreen('farmer-safety');
  };

  const handleProcureMilk = (farmer = null) => {
    if (farmer) setSelectedFarmer(farmer);
    setCurrentScreen('purchase-milk');
  };

  const handleProcureEggs = (farmer = null) => {
    if (farmer) setSelectedFarmer(farmer);
    setCurrentScreen('purchase-eggs');
  };

  const renderActiveScreen = () => {
    switch (currentScreen) {
      case 'dashboard':
        return (
          <DealerDashboardScreen
            user={user}
            currentLang={currentLang}
            onSelectLang={setCurrentLang}
            onLogout={logout}
            onNavigate={(dest, param) => {
              if (dest === 'farmers') navigate('farmers');
              else if (dest === 'milk') handleProcureMilk(param);
              else if (dest === 'eggs') handleProcureEggs(param);
              else if (dest === 'safety') navigate('safety');
              else if (dest === 'farmer-safety' || dest === 'farmer-detail') handleSelectFarmer(param);
              else if (dest === 'history') navigate('history');
              else if (dest === 'alerts') navigate('alerts');
              else if (dest === 'profile') navigate('profile');
              else if (dest === 'reports') navigate('reports');
              else if (dest === 'quality') navigate('quality');
              else if (dest === 'payments') navigate('payments');
              else navigate(dest, param);
            }}
            onSelectFarmer={handleSelectFarmer}
          />
        );

      case 'farmers':
        return (
          <DealerFarmersScreen
            onNavigate={(dest) => navigate(dest)}
            onSelectFarmer={handleSelectFarmer}
            onProcureMilk={(farmer) => handleProcureMilk(farmer)}
            onProcureEggs={(farmer) => handleProcureEggs(farmer)}
          />
        );

      case 'purchase-milk':
        return (
          <DealerPurchaseMilkScreen
            initialFarmer={selectedFarmer}
            onBack={() => navigate('dashboard')}
            onSuccess={() => navigate('history')}
          />
        );

      case 'purchase-eggs':
        return (
          <DealerPurchaseEggsScreen
            initialFarmer={selectedFarmer}
            onBack={() => navigate('dashboard')}
            onSuccess={() => navigate('history')}
          />
        );

      case 'safety':
        return (
          <DealerMilkSafetyScreen
            onNavigate={(dest) => navigate(dest)}
            onSelectFarmer={handleSelectFarmer}
          />
        );

      case 'farmer-safety':
        return (
          <DealerFarmerDetailSafetyScreen
            farmer={selectedFarmer}
            onBack={() => navigate('farmers')}
            onProcureMilk={() => handleProcureMilk(selectedFarmer)}
            onProcureEggs={() => handleProcureEggs(selectedFarmer)}
          />
        );

      case 'history':
        return (
          <DealerPurchaseHistoryScreen
            onProcureMilk={() => handleProcureMilk()}
            onProcureEggs={() => handleProcureEggs()}
          />
        );

      case 'quality':
        return (
          <DealerQualityRecordsScreen
            onBack={() => navigate('dashboard')}
          />
        );

      case 'payments':
        return (
          <DealerPaymentsScreen
            onBack={() => navigate('dashboard')}
          />
        );

      case 'reports':
        return (
          <DealerReportsScreen
            onBack={() => navigate('dashboard')}
            onNavigate={(dest) => navigate(dest)}
          />
        );

      case 'alerts':
        return (
          <DealerAlertsScreen
            onBack={() => navigate('dashboard')}
            onNavigate={(dest, param) => navigate(dest, param)}
          />
        );

      case 'profile':
        return (
          <DealerProfileScreen
            user={user}
            onBack={() => navigate('dashboard')}
            onSaveProfile={saveProfile}
            onLogout={logout}
          />
        );

      default:
        return (
          <DealerDashboardScreen
            user={user}
            currentLang={currentLang}
            onSelectLang={setCurrentLang}
            onLogout={logout}
            onNavigate={(dest, param) => navigate(dest, param)}
            onSelectFarmer={handleSelectFarmer}
          />
        );
    }
  };

  // Determine active tab in bottom bar
  const isTabActive = (tabKey) => {
    if (tabKey === 'dashboard' && currentScreen === 'dashboard') return true;
    if (tabKey === 'farmers' && (currentScreen === 'farmers' || currentScreen === 'farmer-safety')) return true;
    if (tabKey === 'safety' && currentScreen === 'safety') return true;
    if (tabKey === 'history' && (currentScreen === 'history' || currentScreen === 'purchase-milk' || currentScreen === 'purchase-eggs')) return true;
    if (tabKey === 'more' && ['quality', 'payments', 'reports', 'alerts', 'profile'].includes(currentScreen)) return true;
    return false;
  };

  return (
    <SafeAreaView style={s.container}>
      <View style={s.content}>
        {renderActiveScreen()}
      </View>

      {/* BOTTOM NAVIGATION BAR */}
      <View style={s.bottomBar}>
        <TouchableOpacity
          style={[s.tabItem, isTabActive('dashboard') && s.tabItemActive]}
          onPress={() => navigate('dashboard')}
        >
          <Text style={[s.tabIcon, isTabActive('dashboard') && s.tabIconActive]}>📊</Text>
          <Text style={[s.tabLabel, isTabActive('dashboard') && s.tabLabelActive]}>Dashboard</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[s.tabItem, isTabActive('farmers') && s.tabItemActive]}
          onPress={() => navigate('farmers')}
        >
          <Text style={[s.tabIcon, isTabActive('farmers') && s.tabIconActive]}>👥</Text>
          <Text style={[s.tabLabel, isTabActive('farmers') && s.tabLabelActive]}>Farmers</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[s.tabItem, isTabActive('safety') && s.tabItemActive]}
          onPress={() => navigate('safety')}
        >
          <Text style={[s.tabIcon, isTabActive('safety') && s.tabIconActive]}>🛡️</Text>
          <Text style={[s.tabLabel, isTabActive('safety') && s.tabLabelActive]}>Safety</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[s.tabItem, isTabActive('history') && s.tabItemActive]}
          onPress={() => navigate('history')}
        >
          <Text style={[s.tabIcon, isTabActive('history') && s.tabIconActive]}>📋</Text>
          <Text style={[s.tabLabel, isTabActive('history') && s.tabLabelActive]}>History</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[s.tabItem, isTabActive('more') && s.tabItemActive]}
          onPress={() => setMoreVisible(true)}
        >
          <Text style={[s.tabIcon, isTabActive('more') && s.tabIconActive]}>☰</Text>
          <Text style={[s.tabLabel, isTabActive('more') && s.tabLabelActive]}>More</Text>
        </TouchableOpacity>
      </View>

      {/* MORE ACTIONS BOTTOM SHEET / MODAL */}
      <Modal
        visible={moreVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMoreVisible(false)}
      >
        <TouchableOpacity
          style={s.modalOverlay}
          activeOpacity={1}
          onPress={() => setMoreVisible(false)}
        >
          <View style={s.sheetContainer} onStartShouldSetResponder={() => true}>
            <View style={s.dragHandle} />
            <Text style={s.sheetTitle}>Dealer Operations & Tools</Text>

            <View style={s.menuGrid}>
              <TouchableOpacity
                style={s.menuItem}
                onPress={() => {
                  setMoreVisible(false);
                  handleProcureMilk();
                }}
              >
                <View style={[s.menuIconBox, { backgroundColor: '#eff6ff' }]}>
                  <Text style={s.menuIcon}>🥛</Text>
                </View>
                <Text style={s.menuLabel}>Procure Milk</Text>
                <Text style={s.menuSub}>Fat/SNF intake</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={s.menuItem}
                onPress={() => {
                  setMoreVisible(false);
                  handleProcureEggs();
                }}
              >
                <View style={[s.menuIconBox, { backgroundColor: '#fef3c7' }]}>
                  <Text style={s.menuIcon}>🥚</Text>
                </View>
                <Text style={s.menuLabel}>Procure Eggs</Text>
                <Text style={s.menuSub}>Grading & crates</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={s.menuItem}
                onPress={() => {
                  setMoreVisible(false);
                  navigate('quality');
                }}
              >
                <View style={[s.menuIconBox, { backgroundColor: '#f0fdf4' }]}>
                  <Text style={s.menuIcon}>🔬</Text>
                </View>
                <Text style={s.menuLabel}>Quality Records</Text>
                <Text style={s.menuSub}>QC inspections</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={s.menuItem}
                onPress={() => {
                  setMoreVisible(false);
                  navigate('payments');
                }}
              >
                <View style={[s.menuIconBox, { backgroundColor: '#faf5ff' }]}>
                  <Text style={s.menuIcon}>💳</Text>
                </View>
                <Text style={s.menuLabel}>Payments</Text>
                <Text style={s.menuSub}>Settlements & payouts</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={s.menuItem}
                onPress={() => {
                  setMoreVisible(false);
                  navigate('reports');
                }}
              >
                <View style={[s.menuIconBox, { backgroundColor: '#f8fafc' }]}>
                  <Text style={s.menuIcon}>📈</Text>
                </View>
                <Text style={s.menuLabel}>Analytics</Text>
                <Text style={s.menuSub}>Export reports</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={s.menuItem}
                onPress={() => {
                  setMoreVisible(false);
                  navigate('alerts');
                }}
              >
                <View style={[s.menuIconBox, { backgroundColor: '#fef2f2' }]}>
                  <Text style={s.menuIcon}>🔔</Text>
                </View>
                <Text style={s.menuLabel}>Safety Alerts</Text>
                <Text style={s.menuSub}>AMU notifications</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={s.menuItem}
                onPress={() => {
                  setMoreVisible(false);
                  navigate('profile');
                }}
              >
                <View style={[s.menuIconBox, { backgroundColor: '#f1f5f9' }]}>
                  <Text style={s.menuIcon}>⚙️</Text>
                </View>
                <Text style={s.menuLabel}>Profile</Text>
                <Text style={s.menuSub}>Center settings</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={s.closeButton}
              onPress={() => setMoreVisible(false)}
            >
              <Text style={s.closeButtonText}>Close Menu</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    flex: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    height: 60,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingBottom: Platform.OS === 'ios' ? 8 : 4,
    paddingTop: 6,
    justifyContent: 'space-around',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 8,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  tabItemActive: {},
  tabIcon: {
    fontSize: 18,
    color: '#64748b',
  },
  tabIconActive: {
    transform: [{ scale: 1.15 }],
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
  },
  tabLabelActive: {
    color: '#16a34a',
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 14,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  menuItem: {
    width: '31%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  menuIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  menuIcon: {
    fontSize: 22,
  },
  menuLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  menuSub: {
    fontSize: 9,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 2,
  },
  closeButton: {
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
});
