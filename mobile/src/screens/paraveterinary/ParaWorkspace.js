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

import ParaDashboardScreen from './ParaDashboardScreen';
import ParaCasesScreen from './ParaCasesScreen';
import ParaFieldVisitScreen from './ParaFieldVisitScreen';
import ParaSampleCollectionScreen from './ParaSampleCollectionScreen';
import ParaVaccinationScreen from './ParaVaccinationScreen';
import RoleNotificationsScreen from '../../components/RoleNotificationsScreen';
import RoleProfileScreen from '../../components/RoleProfileScreen';

export default function ParaWorkspace({
  user,
  bundle,
  refresh,
  refreshing,
  saveProfile,
  logout,
}) {
  const [currentScreen, setCurrentScreen] = useState('dashboard');
  const [selectedCase, setSelectedCase] = useState(null);
  const [moreVisible, setMoreVisible] = useState(false);
  const [navParams, setNavParams] = useState({});

  const navigate = (screenKey, params = {}) => {
    setMoreVisible(false);
    setNavParams(params);
    if (params?.selectedCase || params?.selectCase) {
      setSelectedCase(params.selectedCase || params.selectCase);
    }
    setCurrentScreen(screenKey);
  };

  const paraRoleFields = [
    { label: 'Employee / Worker ID', value: user?.profile?.employeeId || user?.profile?.workerId },
    { label: 'Qualification', value: user?.profile?.qualification },
    { label: 'Assigned Area', value: user?.profile?.assignedArea },
  ].filter((f) => f.value);

  const renderActiveScreen = () => {
    switch (currentScreen) {
      case 'dashboard':
        return (
          <ParaDashboardScreen
            user={user}
            onNavigate={(dest, params) => navigate(dest, params)}
            onLogout={logout}
          />
        );

      case 'cases':
        return (
          <ParaCasesScreen
            initialCase={selectedCase}
            initialFilter={navParams?.filter}
            onNavigate={(dest, params) => navigate(dest, params)}
            onBack={() => navigate('dashboard')}
          />
        );

      case 'visits':
        return (
          <ParaFieldVisitScreen
            initialCase={selectedCase}
            onBack={() => navigate('dashboard')}
            onNavigate={(dest, params) => navigate(dest, params)}
          />
        );

      case 'samples':
        return (
          <ParaSampleCollectionScreen
            initialCase={selectedCase}
            onBack={() => navigate('dashboard')}
            onNavigate={(dest, params) => navigate(dest, params)}
          />
        );

      case 'vaccinations':
        return (
          <ParaVaccinationScreen
            initialCase={selectedCase}
            onBack={() => navigate('dashboard')}
            onNavigate={(dest, params) => navigate(dest, params)}
          />
        );

      case 'notifications':
        return (
          <RoleNotificationsScreen
            roleName="Paraveterinary"
            onBack={() => navigate('dashboard')}
          />
        );

      case 'profile':
        return (
          <RoleProfileScreen
            user={user}
            roleName="Paraveterinary Worker"
            roleFields={paraRoleFields}
            onBack={() => navigate('dashboard')}
            onSaveProfile={saveProfile}
            onLogout={logout}
          />
        );

      default:
        return (
          <ParaDashboardScreen
            user={user}
            onNavigate={(dest, params) => navigate(dest, params)}
            onLogout={logout}
          />
        );
    }
  };

  const isTabActive = (tabKey) => {
    if (tabKey === 'dashboard' && currentScreen === 'dashboard') return true;
    if (tabKey === 'cases' && currentScreen === 'cases') return true;
    if (tabKey === 'visits' && currentScreen === 'visits') return true;
    if (tabKey === 'samples' && currentScreen === 'samples') return true;
    if (tabKey === 'more' && ['vaccinations', 'notifications', 'profile'].includes(currentScreen)) return true;
    return false;
  };

  return (
    <SafeAreaView style={s.container}>
      <View style={s.content}>
        {renderActiveScreen()}
      </View>

      {/* PARA BOTTOM NAVIGATION BAR */}
      <View style={s.bottomBar}>
        <TouchableOpacity style={s.tabItem} onPress={() => navigate('dashboard')}>
          <Text style={[s.tabIcon, isTabActive('dashboard') && s.tabIconActive]}>📊</Text>
          <Text style={[s.tabLabel, isTabActive('dashboard') && s.tabLabelActive]}>Dashboard</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.tabItem} onPress={() => navigate('cases')}>
          <Text style={[s.tabIcon, isTabActive('cases') && s.tabIconActive]}>📋</Text>
          <Text style={[s.tabLabel, isTabActive('cases') && s.tabLabelActive]}>Cases</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.tabItem} onPress={() => navigate('visits')}>
          <Text style={[s.tabIcon, isTabActive('visits') && s.tabIconActive]}>🏥</Text>
          <Text style={[s.tabLabel, isTabActive('visits') && s.tabLabelActive]}>Visits</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.tabItem} onPress={() => navigate('samples')}>
          <Text style={[s.tabIcon, isTabActive('samples') && s.tabIconActive]}>🧪</Text>
          <Text style={[s.tabLabel, isTabActive('samples') && s.tabLabelActive]}>Samples</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.tabItem} onPress={() => setMoreVisible(true)}>
          <Text style={[s.tabIcon, isTabActive('more') && s.tabIconActive]}>☰</Text>
          <Text style={[s.tabLabel, isTabActive('more') && s.tabLabelActive]}>More</Text>
        </TouchableOpacity>
      </View>

      {/* MORE ACTIONS SHEET */}
      <Modal visible={moreVisible} transparent animationType="slide" onRequestClose={() => setMoreVisible(false)}>
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setMoreVisible(false)}>
          <View style={s.sheetContainer} onStartShouldSetResponder={() => true}>
            <View style={s.dragHandle} />
            <Text style={s.sheetTitle}>Field Operations & Tools</Text>

            <View style={s.menuGrid}>
              <TouchableOpacity style={s.menuItem} onPress={() => navigate('vaccinations')}>
                <View style={[s.menuIconBox, { backgroundColor: '#f0fdf4' }]}>
                  <Text style={s.menuIcon}>💉</Text>
                </View>
                <Text style={s.menuLabel}>Vaccinations</Text>
                <Text style={s.menuSub}>Immunization register</Text>
              </TouchableOpacity>

              <TouchableOpacity style={s.menuItem} onPress={() => navigate('notifications')}>
                <View style={[s.menuIconBox, { backgroundColor: '#e0f2fe' }]}>
                  <Text style={s.menuIcon}>🔔</Text>
                </View>
                <Text style={s.menuLabel}>Notifications</Text>
                <Text style={s.menuSub}>Alerts & updates</Text>
              </TouchableOpacity>

              <TouchableOpacity style={s.menuItem} onPress={() => navigate('profile')}>
                <View style={[s.menuIconBox, { backgroundColor: '#f5f3ff' }]}>
                  <Text style={s.menuIcon}>👤</Text>
                </View>
                <Text style={s.menuLabel}>Profile</Text>
                <Text style={s.menuSub}>Account & settings</Text>
              </TouchableOpacity>

              <TouchableOpacity style={s.menuItem} onPress={() => { setMoreVisible(false); logout(); }}>
                <View style={[s.menuIconBox, { backgroundColor: '#f1f5f9' }]}>
                  <Text style={s.menuIcon}>🚪</Text>
                </View>
                <Text style={[s.menuLabel, { color: '#ef4444' }]}>Sign Out</Text>
                <Text style={s.menuSub}>Exit session</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={s.closeButton} onPress={() => setMoreVisible(false)}>
              <Text style={s.closeButtonText}>Close Menu</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { flex: 1 },
  bottomBar: { flexDirection: 'row', height: 60, backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingBottom: Platform.OS === 'ios' ? 8 : 4, paddingTop: 6, justifyContent: 'space-around', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 8 },
  tabItem: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  tabIcon: { fontSize: 18, color: '#64748b' },
  tabIconActive: { transform: [{ scale: 1.15 }] },
  tabLabel: { fontSize: 10, fontWeight: '600', color: '#64748b', marginTop: 2 },
  tabLabelActive: { color: '#0d9488', fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  sheetContainer: { backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
  dragHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#cbd5e1', alignSelf: 'center', marginBottom: 12 },
  sheetTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginBottom: 14 },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  menuItem: { width: '31%', backgroundColor: '#ffffff', borderRadius: 12, padding: 10, alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0' },
  menuIconBox: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  menuIcon: { fontSize: 22 },
  menuLabel: { fontSize: 11, fontWeight: '700', color: '#0f172a', textAlign: 'center' },
  menuSub: { fontSize: 9, color: '#64748b', textAlign: 'center', marginTop: 2 },
  closeButton: { marginTop: 16, paddingVertical: 12, backgroundColor: '#f1f5f9', borderRadius: 10, alignItems: 'center' },
  closeButtonText: { fontSize: 13, fontWeight: '700', color: '#475569' },
});
