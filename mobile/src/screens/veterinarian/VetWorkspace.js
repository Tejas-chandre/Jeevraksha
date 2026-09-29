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

import VetDashboardScreen from './VetDashboardScreen';
import VetCasesScreen from './VetCasesScreen';
import VetDiagnosisTreatmentScreen from './VetDiagnosisTreatmentScreen';
import VetLabSamplesScreen from './VetLabSamplesScreen';
import VetAmuMrlScreen from './VetAmuMrlScreen';
import VetFollowupsScreen from './VetFollowupsScreen';
import VetDiseaseSurveillanceScreen from './VetDiseaseSurveillanceScreen';
import RoleNotificationsScreen from '../../components/RoleNotificationsScreen';
import RoleProfileScreen from '../../components/RoleProfileScreen';

export default function VetWorkspace({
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

  const vetRoleFields = [
    { label: 'Registration No.', value: user?.profile?.regNumber || user?.profile?.registrationNumber || user?.regNumber },
    { label: 'Qualification', value: user?.profile?.qualification },
    { label: 'Specialization', value: user?.profile?.specialization },
    { label: 'Employee ID', value: user?.profile?.employeeId },
  ].filter((f) => f.value);

  const renderActiveScreen = () => {
    switch (currentScreen) {
      case 'dashboard':
        return (
          <VetDashboardScreen
            user={user}
            onNavigate={(dest, params) => navigate(dest, params)}
            onLogout={logout}
          />
        );

      case 'cases':
        return (
          <VetCasesScreen
            initialCase={selectedCase}
            initialFilter={navParams?.filter}
            onNavigate={(dest, params) => navigate(dest, params)}
            onBack={() => navigate('dashboard')}
          />
        );

      case 'treatments':
        return (
          <VetDiagnosisTreatmentScreen
            initialCase={selectedCase}
            onBack={() => navigate('dashboard')}
            onNavigate={(dest, params) => navigate(dest, params)}
          />
        );

      case 'lab':
        return (
          <VetLabSamplesScreen
            initialCase={selectedCase}
            onBack={() => navigate('dashboard')}
            onNavigate={(dest, params) => navigate(dest, params)}
          />
        );

      case 'amu':
        return (
          <VetAmuMrlScreen
            onBack={() => navigate('dashboard')}
            onNavigate={(dest, params) => navigate(dest, params)}
          />
        );

      case 'followups':
        return (
          <VetFollowupsScreen
            initialCase={selectedCase}
            onBack={() => navigate('dashboard')}
            onNavigate={(dest, params) => navigate(dest, params)}
          />
        );

      case 'surveillance':
        return (
          <VetDiseaseSurveillanceScreen
            onBack={() => navigate('dashboard')}
            onNavigate={(dest, params) => navigate(dest, params)}
          />
        );

      case 'notifications':
        return (
          <RoleNotificationsScreen
            roleName="Veterinarian"
            onBack={() => navigate('dashboard')}
          />
        );

      case 'profile':
        return (
          <RoleProfileScreen
            user={user}
            roleName="Veterinarian"
            roleFields={vetRoleFields}
            onBack={() => navigate('dashboard')}
            onSaveProfile={saveProfile}
            onLogout={logout}
          />
        );

      default:
        return (
          <VetDashboardScreen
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
    if (tabKey === 'treatments' && currentScreen === 'treatments') return true;
    if (tabKey === 'lab' && currentScreen === 'lab') return true;
    if (tabKey === 'more' && ['amu', 'followups', 'surveillance', 'notifications', 'profile'].includes(currentScreen)) return true;
    return false;
  };

  return (
    <SafeAreaView style={s.container}>
      <View style={s.content}>
        {renderActiveScreen()}
      </View>

      {/* VET BOTTOM NAVIGATION BAR */}
      <View style={s.bottomBar}>
        <TouchableOpacity style={s.tabItem} onPress={() => navigate('dashboard')}>
          <Text style={[s.tabIcon, isTabActive('dashboard') && s.tabIconActive]}>📊</Text>
          <Text style={[s.tabLabel, isTabActive('dashboard') && s.tabLabelActive]}>Dashboard</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.tabItem} onPress={() => navigate('cases')}>
          <Text style={[s.tabIcon, isTabActive('cases') && s.tabIconActive]}>🩺</Text>
          <Text style={[s.tabLabel, isTabActive('cases') && s.tabLabelActive]}>Cases</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.tabItem} onPress={() => navigate('treatments')}>
          <Text style={[s.tabIcon, isTabActive('treatments') && s.tabIconActive]}>💊</Text>
          <Text style={[s.tabLabel, isTabActive('treatments') && s.tabLabelActive]}>Treatments</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.tabItem} onPress={() => navigate('lab')}>
          <Text style={[s.tabIcon, isTabActive('lab') && s.tabIconActive]}>🧪</Text>
          <Text style={[s.tabLabel, isTabActive('lab') && s.tabLabelActive]}>Lab</Text>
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
            <Text style={s.sheetTitle}>Veterinary Operations & Tools</Text>

            <View style={s.menuGrid}>
              <TouchableOpacity style={s.menuItem} onPress={() => navigate('amu')}>
                <View style={[s.menuIconBox, { backgroundColor: '#fef2f2' }]}>
                  <Text style={s.menuIcon}>🛡️</Text>
                </View>
                <Text style={s.menuLabel}>AMU / MRL</Text>
                <Text style={s.menuSub}>Withdrawal audit</Text>
              </TouchableOpacity>

              <TouchableOpacity style={s.menuItem} onPress={() => navigate('followups')}>
                <View style={[s.menuIconBox, { backgroundColor: '#f0fdf4' }]}>
                  <Text style={s.menuIcon}>↻</Text>
                </View>
                <Text style={s.menuLabel}>Follow-ups</Text>
                <Text style={s.menuSub}>Re-checks & visits</Text>
              </TouchableOpacity>

              <TouchableOpacity style={s.menuItem} onPress={() => navigate('surveillance')}>
                <View style={[s.menuIconBox, { backgroundColor: '#fef3c7' }]}>
                  <Text style={s.menuIcon}>◎</Text>
                </View>
                <Text style={s.menuLabel}>Surveillance</Text>
                <Text style={s.menuSub}>Disease clusters</Text>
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
  tabLabelActive: { color: '#16a34a', fontWeight: '800' },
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
