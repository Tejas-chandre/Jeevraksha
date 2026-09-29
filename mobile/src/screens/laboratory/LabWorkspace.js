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

import LabDashboardScreen from './LabDashboardScreen';
import LabSamplesScreen from './LabSamplesScreen';
import LabTestingScreen from './LabTestingScreen';
import LabResultsScreen from './LabResultsScreen';
import LabTrackingScreen from './LabTrackingScreen';
import RoleNotificationsScreen from '../../components/RoleNotificationsScreen';
import RoleProfileScreen from '../../components/RoleProfileScreen';

export default function LabWorkspace({
  user,
  bundle,
  refresh,
  refreshing,
  saveProfile,
  logout,
}) {
  const [currentScreen, setCurrentScreen] = useState('dashboard');
  const [selectedSample, setSelectedSample] = useState(null);
  const [moreVisible, setMoreVisible] = useState(false);
  const [navParams, setNavParams] = useState({});

  const navigate = (screenKey, params = {}) => {
    setMoreVisible(false);
    setNavParams(params);
    if (params?.selectedSample || params?.sample) {
      setSelectedSample(params.selectedSample || params.sample);
    }
    setCurrentScreen(screenKey);
  };

  const labRoleFields = [
    { label: 'Laboratory Name', value: user?.profile?.labName || user?.profile?.laboratoryName },
    { label: 'Laboratory ID', value: user?.profile?.labId || user?.profile?.laboratoryId },
    { label: 'Officer ID', value: user?.profile?.employeeId || user?.profile?.officerId },
    { label: 'Accreditation', value: user?.profile?.accreditation },
  ].filter((f) => f.value);

  const renderActiveScreen = () => {
    switch (currentScreen) {
      case 'dashboard':
        return (
          <LabDashboardScreen
            user={user}
            onNavigate={(dest, params) => navigate(dest, params)}
            onLogout={logout}
          />
        );

      case 'samples':
        return (
          <LabSamplesScreen
            initialFilter={navParams?.filter}
            onNavigate={(dest, params) => navigate(dest, params)}
            onBack={() => navigate('dashboard')}
          />
        );

      case 'testing':
        return (
          <LabTestingScreen
            initialSample={selectedSample}
            onBack={() => navigate('dashboard')}
            onNavigate={(dest, params) => navigate(dest, params)}
          />
        );

      case 'results':
        return (
          <LabResultsScreen
            onBack={() => navigate('dashboard')}
            onNavigate={(dest, params) => navigate(dest, params)}
          />
        );

      case 'tracking':
        return (
          <LabTrackingScreen
            onBack={() => navigate('dashboard')}
            onNavigate={(dest, params) => navigate(dest, params)}
          />
        );

      case 'notifications':
        return (
          <RoleNotificationsScreen
            roleName="Laboratory"
            onBack={() => navigate('dashboard')}
          />
        );

      case 'profile':
        return (
          <RoleProfileScreen
            user={user}
            roleName="Laboratory Officer"
            roleFields={labRoleFields}
            onBack={() => navigate('dashboard')}
            onSaveProfile={saveProfile}
            onLogout={logout}
          />
        );

      default:
        return (
          <LabDashboardScreen
            user={user}
            onNavigate={(dest, params) => navigate(dest, params)}
            onLogout={logout}
          />
        );
    }
  };

  const isTabActive = (tabKey) => {
    if (tabKey === 'dashboard' && currentScreen === 'dashboard') return true;
    if (tabKey === 'samples' && currentScreen === 'samples') return true;
    if (tabKey === 'testing' && currentScreen === 'testing') return true;
    if (tabKey === 'results' && currentScreen === 'results') return true;
    if (tabKey === 'more' && ['tracking', 'notifications', 'profile'].includes(currentScreen)) return true;
    return false;
  };

  return (
    <SafeAreaView style={s.safeArea}>
      <View style={s.container}>
        <View style={s.contentArea}>
          {renderActiveScreen()}
        </View>

        {/* BOTTOM TAB BAR */}
        <View style={s.tabBar}>
          <TouchableOpacity style={[s.tabItem, isTabActive('dashboard') && s.tabItemActive]} onPress={() => navigate('dashboard')} activeOpacity={0.7}>
            <Text style={[s.tabIcon, isTabActive('dashboard') && s.tabIconActive]}>📊</Text>
            <Text style={[s.tabLabel, isTabActive('dashboard') && s.tabLabelActive]}>Dashboard</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[s.tabItem, isTabActive('samples') && s.tabItemActive]} onPress={() => navigate('samples')} activeOpacity={0.7}>
            <Text style={[s.tabIcon, isTabActive('samples') && s.tabIconActive]}>🧪</Text>
            <Text style={[s.tabLabel, isTabActive('samples') && s.tabLabelActive]}>Samples</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[s.tabItem, isTabActive('testing') && s.tabItemActive]} onPress={() => navigate('testing')} activeOpacity={0.7}>
            <Text style={[s.tabIcon, isTabActive('testing') && s.tabIconActive]}>🔬</Text>
            <Text style={[s.tabLabel, isTabActive('testing') && s.tabLabelActive]}>Testing</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[s.tabItem, isTabActive('results') && s.tabItemActive]} onPress={() => navigate('results')} activeOpacity={0.7}>
            <Text style={[s.tabIcon, isTabActive('results') && s.tabIconActive]}>📋</Text>
            <Text style={[s.tabLabel, isTabActive('results') && s.tabLabelActive]}>Results</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[s.tabItem, moreVisible && s.tabItemActive]} onPress={() => setMoreVisible(true)} activeOpacity={0.7}>
            <Text style={[s.tabIcon, moreVisible && s.tabIconActive]}>⚙️</Text>
            <Text style={[s.tabLabel, moreVisible && s.tabLabelActive]}>More</Text>
          </TouchableOpacity>
        </View>

        {/* MORE MENU MODAL */}
        <Modal visible={moreVisible} transparent animationType="fade" onRequestClose={() => setMoreVisible(false)}>
          <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setMoreVisible(false)}>
            <View style={s.drawerContent} onStartShouldSetResponder={() => true}>
              <View style={s.drawerHeader}>
                <View>
                  <Text style={s.drawerTitle}>Laboratory Actions</Text>
                  <Text style={s.drawerSub}>Officer: {user?.fullName || 'Certified Specialist'}</Text>
                </View>
                <TouchableOpacity style={s.closeBtn} onPress={() => setMoreVisible(false)}>
                  <Text style={s.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={s.drawerList}>
                <TouchableOpacity style={s.drawerItem} onPress={() => navigate('tracking')}>
                  <Text style={s.drawerItemIcon}>📦</Text>
                  <View style={s.drawerItemTextGroup}>
                    <Text style={s.drawerItemLabel}>Sample Tracking</Text>
                    <Text style={s.drawerItemDesc}>Specimen custody chain & lifecycle</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity style={s.drawerItem} onPress={() => navigate('notifications')}>
                  <Text style={s.drawerItemIcon}>🔔</Text>
                  <View style={s.drawerItemTextGroup}>
                    <Text style={s.drawerItemLabel}>Notifications</Text>
                    <Text style={s.drawerItemDesc}>Alerts and system updates</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity style={s.drawerItem} onPress={() => navigate('profile')}>
                  <Text style={s.drawerItemIcon}>👤</Text>
                  <View style={s.drawerItemTextGroup}>
                    <Text style={s.drawerItemLabel}>Profile & Settings</Text>
                    <Text style={s.drawerItemDesc}>Account, photo, and session</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity style={s.drawerItem} onPress={() => { setMoreVisible(false); if (refresh) refresh(); }}>
                  <Text style={s.drawerItemIcon}>🔄</Text>
                  <View style={s.drawerItemTextGroup}>
                    <Text style={s.drawerItemLabel}>Sync Laboratory Data</Text>
                    <Text style={s.drawerItemDesc}>Refresh sample inbox and results</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity style={[s.drawerItem, s.drawerItemLogout]} onPress={() => { setMoreVisible(false); if (logout) logout(); }}>
                  <Text style={s.drawerItemIcon}>🚪</Text>
                  <View style={s.drawerItemTextGroup}>
                    <Text style={[s.drawerItemLabel, s.logoutLabel]}>Sign Out</Text>
                    <Text style={s.drawerItemDesc}>Terminate active laboratory session</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0f172a' },
  container: { flex: 1, backgroundColor: '#f8fafc' },
  contentArea: { flex: 1 },
  tabBar: { flexDirection: 'row', backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingBottom: Platform.OS === 'ios' ? 16 : 8, paddingTop: 8, elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.06, shadowRadius: 4 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 2 },
  tabItemActive: {},
  tabIcon: { fontSize: 20, marginBottom: 2, opacity: 0.6 },
  tabIconActive: { opacity: 1, transform: [{ scale: 1.1 }] },
  tabLabel: { fontSize: 10, fontWeight: '500', color: '#64748b' },
  tabLabelActive: { color: '#0284c7', fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.45)', justifyContent: 'flex-end' },
  drawerContent: { backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: Platform.OS === 'ios' ? 36 : 24, gap: 16 },
  drawerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 12 },
  drawerTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  drawerSub: { fontSize: 12, color: '#0284c7', fontWeight: '600', marginTop: 2 },
  closeBtn: { padding: 6, borderRadius: 16, backgroundColor: '#f1f5f9' },
  closeBtnText: { fontSize: 14, color: '#475569', fontWeight: '600' },
  drawerList: { gap: 8 },
  drawerItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, backgroundColor: '#f8fafc', gap: 12 },
  drawerItemLogout: { backgroundColor: '#fef2f2' },
  drawerItemIcon: { fontSize: 20 },
  drawerItemTextGroup: { flex: 1 },
  drawerItemLabel: { fontSize: 14, fontWeight: '600', color: '#1e293b' },
  logoutLabel: { color: '#b91c1c' },
  drawerItemDesc: { fontSize: 11, color: '#64748b', marginTop: 1 },
});
