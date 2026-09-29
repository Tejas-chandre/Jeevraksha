import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppScreen, Button, Card, Logo, Pill } from '../../components/UI';
import { C } from '../../config/theme';
import { markAllAlertsRead, markNotificationRead } from '../../services/data';

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 21) return 'Good evening';
  return 'Good night';
};

export default function FarmerDashboardScreen({
  user,
  bundle,
  onNavigate,
  onProfile,
  onLogout,
  refresh,
  refreshing,
  currentLang = 'en',
  onSelectLang,
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);
  const [busyNotif, setBusyNotif] = useState(false);

  const livestock = Array.isArray(bundle.livestock) ? bundle.livestock : [];
  const healthReports = Array.isArray(bundle.health_reports) ? bundle.health_reports : [];
  const healthRecords = Array.isArray(bundle.health_records) ? bundle.health_records : [];
  const vaccinations = Array.isArray(bundle.vaccinations) ? bundle.vaccinations : [];
  const alerts = Array.isArray(bundle.alerts) ? bundle.alerts : [];

  // 1. Total active livestock
  const activeLivestock = livestock.filter((a) => (a.status || 'active').toLowerCase() !== 'deceased');
  const totalLivestock = activeLivestock.reduce((acc, a) => acc + (a.species === 'Poultry' ? Number(a.quantity || a.numberOfBirds || 1) : 1), 0);

  // 2. Healthy animals
  const healthyCount = activeLivestock.filter((a) => (a.healthStatus || 'Healthy').toLowerCase() === 'healthy').length;
  const healthyPct = activeLivestock.length > 0 ? Math.round((healthyCount / activeLivestock.length) * 100) : 100;

  // 3. Under treatment
  const underTreatmentCount = activeLivestock.filter((a) => (a.healthStatus || '').toLowerCase().includes('treatment')).length;

  // 4. Vaccinations due (due within 30 days or overdue)
  const now = new Date();
  const vaxDueCount = vaccinations.filter((v) => {
    if (!v.nextDueDate) return false;
    const due = new Date(v.nextDueDate);
    const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
    return diffDays <= 30;
  }).length;

  // 5. Health issues count
  const healthIssuesCount = healthReports.filter((r) => !['resolved', 'closed'].includes(String(r.status || '').toLowerCase())).length;

  // Farm Health Status: Attention Needed if active health issues, under treatment > 0, or urgent alerts exist
  const hasHealthAlerts = healthIssuesCount > 0 || underTreatmentCount > 0 || alerts.some((a) => String(a.priority || a.severity || '').toLowerCase().includes('high') || String(a.priority || a.severity || '').toLowerCase().includes('critical'));

  const unreadAlerts = alerts.filter((a) => !a.read && !a.isRead);

  // Sort alerts by priority
  const priorityWeight = (item) => {
    const s = String(item.priority || item.severity || '').toLowerCase();
    if (s.includes('critical') || s.includes('urgent')) return 3;
    if (s.includes('high')) return 2;
    if (s.includes('medium')) return 1;
    return 0;
  };
  const sortedAlerts = [...alerts].sort((a, b) => priorityWeight(b) - priorityWeight(a)).slice(0, 4);

  const handleMarkAll = async () => {
    setBusyNotif(true);
    try {
      await markAllAlertsRead();
      if (refresh) await refresh();
    } catch (_) {}
    finally {
      setBusyNotif(false);
    }
  };

  const handleSingleRead = async (id) => {
    try {
      await markNotificationRead(id);
      if (refresh) await refresh();
    } catch (_) {}
  };

  return (
    <AppScreen scroll={false} style={{ padding: 0 }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[C.primary]} />}
        showsVerticalScrollIndicator={false}
      >
        {/* TOP BAR / HEADER */}
        <View style={s.topBar}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Logo compact />
            <View>
              <Text style={s.brandTitle}>JeevRaksha</Text>
              <Text style={s.brandRole}>Farmer Workspace</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {/* Language Selector Button */}
            <Pressable onPress={() => setShowLangModal(true)} style={s.langBtn}>
              <Text style={s.langText}>{currentLang.toUpperCase()}</Text>
            </Pressable>

            {/* Notification Bell */}
            <Pressable onPress={() => setShowNotifications(true)} style={s.iconBtn}>
              <Text style={{ fontSize: 18 }}>🔔</Text>
              {unreadAlerts.length > 0 && (
                <View style={s.badgeDot}>
                  <Text style={s.badgeDotText}>{unreadAlerts.length > 9 ? '9+' : unreadAlerts.length}</Text>
                </View>
              )}
            </Pressable>

            {/* Profile Avatar */}
            <Pressable onPress={onProfile} style={s.avatarBtn}>
              <Text style={s.avatarText}>{String(user.fullName || 'F').slice(0, 1).toUpperCase()}</Text>
            </Pressable>
          </View>
        </View>

        {/* HERO GREETING & FARM HEALTH STATUS */}
        <View style={s.heroCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
            <View style={{ flex: 1, minWidth: 200 }}>
              <Text style={s.greetingText}>{getGreeting()},</Text>
              <Text style={s.farmerNameText}>{user.fullName || 'Farmer'}</Text>
              <Text style={s.subText}>Here is your farm health overview for today.</Text>
            </View>

            {/* Farm Health Status Badge */}
            <View style={[s.healthStatusBadge, hasHealthAlerts ? s.badgeAttention : s.badgeGood]}>
              <Text style={s.healthStatusDot}>{hasHealthAlerts ? '⚠️' : '🟢'}</Text>
              <View>
                <Text style={[s.healthStatusTitle, hasHealthAlerts ? { color: '#991B1B' } : { color: '#065F46' }]}>
                  {hasHealthAlerts ? 'Attention Needed' : 'Farm Health Good'}
                </Text>
                <Text style={s.healthStatusSub}>
                  {hasHealthAlerts ? `${healthIssuesCount} active issues` : 'All herds stable'}
                </Text>
              </View>
            </View>
          </View>

          {/* Quick Report CTA Button */}
          <Button
            title="＋ Report Animal Health Issue"
            onPress={() => onNavigate('report-health')}
            style={{ marginTop: 14 }}
          />
        </View>

        {/* 5 SUMMARY METRICS CARDS */}
        <View style={s.statsGrid}>
          {/* 1. Total Livestock */}
          <Pressable onPress={() => onNavigate('livestock')} style={s.statCardWrapper}>
            <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: '#10B981' }]}>
              <View style={s.statHeader}>
                <Text style={s.statEmoji}>🐄</Text>
                <Text style={s.statArrow}>→</Text>
              </View>
              <Text style={s.statVal}>{totalLivestock}</Text>
              <Text style={s.statLabel}>Total Livestock</Text>
              <Text style={s.statFoot}>Registered herd</Text>
            </Card>
          </Pressable>

          {/* 2. Healthy Animals */}
          <Pressable onPress={() => onNavigate('livestock')} style={s.statCardWrapper}>
            <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: '#059669' }]}>
              <View style={s.statHeader}>
                <Text style={s.statEmoji}>🟢</Text>
                <Text style={s.statArrow}>→</Text>
              </View>
              <Text style={s.statVal}>{healthyCount}</Text>
              <Text style={s.statLabel}>Healthy Animals</Text>
              <Text style={s.statFoot}>{healthyPct}% of total herd</Text>
            </Card>
          </Pressable>

          {/* 3. Under Treatment */}
          <Pressable onPress={() => onNavigate('health-records')} style={s.statCardWrapper}>
            <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: '#F59E0B' }]}>
              <View style={s.statHeader}>
                <Text style={s.statEmoji}>💊</Text>
                <Text style={s.statArrow}>→</Text>
              </View>
              <Text style={s.statVal}>{underTreatmentCount}</Text>
              <Text style={s.statLabel}>Under Treatment</Text>
              <Text style={s.statFoot}>Active care</Text>
            </Card>
          </Pressable>

          {/* 4. Vaccinations Due */}
          <Pressable onPress={() => onNavigate('vaccinations')} style={s.statCardWrapper}>
            <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: '#6366F1' }]}>
              <View style={s.statHeader}>
                <Text style={s.statEmoji}>💉</Text>
                <Text style={s.statArrow}>→</Text>
              </View>
              <Text style={s.statVal}>{vaxDueCount}</Text>
              <Text style={s.statLabel}>Vaccinations Due</Text>
              <Text style={s.statFoot}>Within 30 days</Text>
            </Card>
          </Pressable>

          {/* 5. Health Issues */}
          <Pressable onPress={() => onNavigate('health-records')} style={[s.statCardWrapper, { width: '100%' }]}>
            <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: healthIssuesCount > 0 ? '#EF4444' : '#10B981' }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Text style={{ fontSize: 26 }}>🚨</Text>
                  <View>
                    <Text style={s.statLabel}>Active Health Issues</Text>
                    <Text style={s.statFoot}>{healthIssuesCount > 0 ? 'Requires attention from veterinary team' : 'No active clinical complaints'}</Text>
                  </View>
                </View>
                <Text style={[s.statVal, { color: healthIssuesCount > 0 ? '#DC2626' : C.primary }]}>{healthIssuesCount}</Text>
              </View>
            </Card>
          </Pressable>
        </View>

        {/* DAILY FARM HEALTH TIP CARD */}
        <Card style={s.tipCard}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <Text style={{ fontSize: 26 }}>💡</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.tipTitle}>Today's Farm Health Tip</Text>
              <Text style={s.tipBody}>
                Observe livestock daily for changes in appetite, behavior, movement, or visible symptoms. Early reporting helps veterinary teams respond faster.
              </Text>
            </View>
          </View>
        </Card>

        {/* IMPORTANT ALERTS SECTION */}
        <View style={s.sectionHeaderRow}>
          <View>
            <Text style={s.sectionTitle}>Important Alerts</Text>
            <Text style={s.sectionSub}>Issues that may need your attention</Text>
          </View>
          <Pressable onPress={() => onNavigate('alerts')}>
            <Text style={s.viewAllBtn}>View All ({alerts.length}) →</Text>
          </Pressable>
        </View>

        {sortedAlerts.length === 0 ? (
          <Card style={s.emptyAlertsCard}>
            <Text style={{ fontSize: 24 }}>✅</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.emptyAlertsTitle}>No Important Alerts</Text>
              <Text style={s.emptyAlertsSub}>Your farm currently has no active health or surveillance alerts.</Text>
            </View>
          </Card>
        ) : (
          <View style={{ gap: 8, marginBottom: 14 }}>
            {sortedAlerts.map((item, idx) => {
              const isUrgent = priorityWeight(item) >= 2;
              return (
                <Pressable key={item.id || item._id || idx} onPress={() => onNavigate('alerts')}>
                  <Card style={[s.alertItem, isUrgent && s.alertItemUrgent]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <View style={{ flexDirection: 'row', gap: 10, flex: 1 }}>
                        <Text style={{ fontSize: 20 }}>{isUrgent ? '🚨' : item.type?.includes('Vaccin') ? '💉' : 'ℹ️'}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={s.alertTitle}>{item.title || item.message || 'Health Advisory'}</Text>
                          {item.message && item.title ? <Text style={s.alertMessage} numberOfLines={2}>{item.message}</Text> : null}
                          <Text style={s.alertMeta}>
                            {[item.species, item.district || item.village, item.date || item.createdAt?.slice(0, 10)].filter(Boolean).join(' • ')}
                          </Text>
                        </View>
                      </View>
                      <Pill tone={isUrgent ? 'red' : 'amber'}>{item.priority || item.severity || 'Notice'}</Pill>
                    </View>
                  </Card>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* WORKSPACE MODULES GRID */}
        <View style={s.sectionHeaderRow}>
          <Text style={s.sectionTitle}>Farmer Workspace</Text>
        </View>
        <View style={s.actionGrid}>
          <Pressable onPress={() => onNavigate('livestock')} style={s.actionBtn}>
            <Text style={s.actionEmoji}>🐄</Text>
            <Text style={s.actionTitle}>My Livestock</Text>
            <Text style={s.actionDesc}>Herd registry & poultry flocks</Text>
          </Pressable>

          <Pressable onPress={() => onNavigate('health-records')} style={s.actionBtn}>
            <Text style={s.actionEmoji}>📋</Text>
            <Text style={s.actionTitle}>Health Records</Text>
            <Text style={s.actionDesc}>Cases & AI risk insights</Text>
          </Pressable>

          <Pressable onPress={() => onNavigate('mortality')} style={s.actionBtn}>
            <Text style={s.actionEmoji}>🚨</Text>
            <Text style={s.actionTitle}>Mortality Report</Text>
            <Text style={s.actionDesc}>6-step casualty reporting</Text>
          </Pressable>

          <Pressable onPress={() => onNavigate('vaccinations')} style={s.actionBtn}>
            <Text style={s.actionEmoji}>💉</Text>
            <Text style={s.actionTitle}>Vaccination</Text>
            <Text style={s.actionDesc}>Coverage & schedules</Text>
          </Pressable>

          <Pressable onPress={() => onNavigate('assistance')} style={s.actionBtn}>
            <Text style={s.actionEmoji}>🩺</Text>
            <Text style={s.actionTitle}>Veterinary Help</Text>
            <Text style={s.actionDesc}>Visit request & SOS dispatch</Text>
          </Pressable>

          <Pressable onPress={() => onNavigate('amu')} style={s.actionBtn}>
            <Text style={s.actionEmoji}>💊</Text>
            <Text style={s.actionTitle}>AMU Assessment</Text>
            <Text style={s.actionDesc}>Antimicrobial audit</Text>
          </Pressable>

          <Pressable onPress={() => onNavigate('mrl')} style={s.actionBtn}>
            <Text style={s.actionEmoji}>🥛</Text>
            <Text style={s.actionTitle}>MRL / Milk Safety</Text>
            <Text style={s.actionDesc}>Withdrawal countdown</Text>
          </Pressable>

          <Pressable onPress={() => onNavigate('farm')} style={s.actionBtn}>
            <Text style={s.actionEmoji}>🏡</Text>
            <Text style={s.actionTitle}>My Farm / Herd</Text>
            <Text style={s.actionDesc}>Facility & herd summary</Text>
          </Pressable>
        </View>

        <View style={{ marginTop: 20 }}>
          <Button kind="secondary" title="Profile & Settings" onPress={onProfile} />
          <Button kind="danger" title="Logout" onPress={onLogout} style={{ marginTop: 8 }} />
        </View>
      </ScrollView>

      {/* NOTIFICATION DRAWER MODAL */}
      <Modal visible={showNotifications} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={s.modalHeader}>
              <View>
                <Text style={s.modalTitle}>Notifications & Alerts</Text>
                <Text style={s.modalSub}>{unreadAlerts.length} unread notifications</Text>
              </View>
              <Pressable onPress={() => setShowNotifications(false)} style={s.modalCloseBtn}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#64748B' }}>✕</Text>
              </Pressable>
            </View>

            {unreadAlerts.length > 0 && (
              <Button
                kind="ghost"
                title={busyNotif ? 'Marking…' : 'Mark all as read'}
                onPress={handleMarkAll}
                disabled={busyNotif}
                style={{ marginBottom: 12 }}
              />
            )}

            <ScrollView showsVerticalScrollIndicator={false}>
              {alerts.length === 0 ? (
                <View style={{ padding: 32, alignItems: 'center' }}>
                  <Text style={{ fontSize: 32 }}>🔔</Text>
                  <Text style={{ fontWeight: '800', marginTop: 10, color: '#334155' }}>No new notifications</Text>
                  <Text style={{ color: '#64748B', fontSize: 12, marginTop: 4 }}>You are all caught up.</Text>
                </View>
              ) : (
                alerts.map((item, idx) => (
                  <Pressable
                    key={item.id || item._id || idx}
                    onPress={() => item.id && handleSingleRead(item.id)}
                    style={[s.notifItem, (!item.read && !item.isRead) && s.notifUnread]}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={s.notifTitle}>{item.title || item.message || 'Notification'}</Text>
                      {(!item.read && !item.isRead) && <View style={s.unreadDot} />}
                    </View>
                    {item.message && item.title ? <Text style={s.notifBody}>{item.message}</Text> : null}
                    <Text style={s.notifDate}>{item.date || item.createdAt?.slice(0, 10) || 'Recent'}</Text>
                  </Pressable>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* LANGUAGE SELECT MODAL */}
      <Modal visible={showLangModal} animationType="fade" transparent>
        <View style={s.modalOverlay}>
          <View style={[s.modalSheet, { maxHeight: 300 }]}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Choose Language</Text>
              <Pressable onPress={() => setShowLangModal(false)}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#64748B' }}>✕</Text>
              </Pressable>
            </View>
            <View style={{ gap: 10, marginTop: 8 }}>
              {[
                { code: 'en', label: 'English' },
                { code: 'hi', label: 'हिन्दी (Hindi)' },
                { code: 'mr', label: 'मराठी (Marathi)' },
              ].map((lang) => (
                <Pressable
                  key={lang.code}
                  onPress={() => {
                    if (onSelectLang) onSelectLang(lang.code);
                    setShowLangModal(false);
                  }}
                  style={[s.langOption, currentLang === lang.code && s.langOptionActive]}
                >
                  <Text style={[s.langOptionText, currentLang === lang.code && { color: '#065F46', fontWeight: '900' }]}>
                    {lang.label}
                  </Text>
                  {currentLang === lang.code && <Text style={{ color: '#065F46', fontWeight: '900' }}>✓</Text>}
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  brandTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: C.ink,
  },
  brandRole: {
    fontSize: 11,
    color: C.primary,
    fontWeight: '800',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#EF4444',
    borderRadius: 99,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDotText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '900',
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 16,
  },
  langBtn: {
    backgroundColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  langText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#334155',
  },
  heroCard: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  greetingText: {
    fontSize: 14,
    color: '#065F46',
    fontWeight: '800',
  },
  farmerNameText: {
    fontSize: 22,
    fontWeight: '900',
    color: C.ink,
    marginTop: 2,
  },
  subText: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
  },
  healthStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeGood: {
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
  },
  badgeAttention: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  healthStatusDot: {
    fontSize: 14,
  },
  healthStatusTitle: {
    fontSize: 12,
    fontWeight: '900',
  },
  healthStatusSub: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '700',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  statCardWrapper: {
    width: '48.2%',
  },
  statCard: {
    padding: 12,
    marginBottom: 0,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statEmoji: {
    fontSize: 20,
  },
  statArrow: {
    fontSize: 13,
    color: C.primary,
    fontWeight: '900',
  },
  statVal: {
    fontSize: 22,
    fontWeight: '900',
    color: C.primary,
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: C.ink,
    marginTop: 2,
  },
  statFoot: {
    fontSize: 10,
    color: C.muted,
    marginTop: 2,
  },
  tipCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginBottom: 14,
    padding: 14,
  },
  tipTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#166534',
  },
  tipBody: {
    fontSize: 11,
    color: '#15803D',
    lineHeight: 16,
    marginTop: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: C.ink,
  },
  sectionSub: {
    fontSize: 11,
    color: C.muted,
  },
  viewAllBtn: {
    fontSize: 12,
    color: C.primary,
    fontWeight: '800',
  },
  emptyAlertsCard: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
    marginBottom: 14,
  },
  emptyAlertsTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#166534',
  },
  emptyAlertsSub: {
    fontSize: 11,
    color: '#15803D',
    marginTop: 2,
  },
  alertItem: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 0,
  },
  alertItemUrgent: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FFF5F5',
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: C.ink,
  },
  alertMessage: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
  alertMeta: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  actionBtn: {
    width: '48.2%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 14,
  },
  actionEmoji: {
    fontSize: 22,
    marginBottom: 6,
  },
  actionTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: C.ink,
  },
  actionDesc: {
    fontSize: 10,
    color: C.muted,
    marginTop: 2,
    lineHeight: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: C.ink,
  },
  modalSub: {
    fontSize: 12,
    color: C.muted,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  notifUnread: {
    backgroundColor: '#F8FAFC',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.primary,
  },
  notifTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: C.ink,
    flex: 1,
  },
  notifBody: {
    fontSize: 11,
    color: '#475569',
    marginTop: 3,
  },
  notifDate: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
  },
  langOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  langOptionActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  langOptionText: {
    fontSize: 14,
    fontWeight: '700',
    color: C.ink,
  },
});
