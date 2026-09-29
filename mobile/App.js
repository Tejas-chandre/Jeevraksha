import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AppScreen, Button, Card, Empty, Field, Loading, Logo, Pill, SectionHeader, Title, styles as ui } from './src/components/UI';
import ActionPanel from './src/components/ActionPanel';
import { API_BASE_URL, getAccessToken } from './src/services/api';
import { auth } from './src/services/auth';
import {
  acceptParavetCase, addLivestock, loadRoleBundle, markAllAlertsRead, submitFarmerHealthReport,
  updateSampleCustody, uploadEvidence, getAnimalTelemetry, getActiveTelemetrySession,
  startTelemetrySession, stopTelemetrySession, clearTelemetry, getCaseRisk, getCaseFingerprint,
  uploadProfilePhoto, removeProfilePhoto, updateUserStatus, saveSystemSettings,
  transitionCaseStatus, assignCase, verifyCaseRisk, createAdvisory,
} from './src/services/data';
import { AnimalDetail, CaseDetail, SampleDetail, PurchaseDetail, UserDetail, AdvisoryDetail, GenericDetail } from './src/components/DetailViews';
import { C } from './src/config/theme';
import { FEATURES, MOBILE_ROLES, normalizeRole, ROLE_LABEL, ROLES } from './src/config/roles';
import FarmerDashboardScreen from './src/screens/farmer/FarmerDashboardScreen';
import MyLivestockScreen from './src/screens/farmer/MyLivestockScreen';
import AnimalProfileScreen from './src/screens/farmer/AnimalProfileScreen';
import ReportHealthIssueScreen from './src/screens/farmer/ReportHealthIssueScreen';
import MortalityReportScreen from './src/screens/farmer/MortalityReportScreen';
import HealthRecordsScreen from './src/screens/farmer/HealthRecordsScreen';
import FarmerAmuScreen from './src/screens/farmer/FarmerAmuScreen';
import FarmerMrlScreen from './src/screens/farmer/FarmerMrlScreen';
import VaccinationScreen from './src/screens/farmer/VaccinationScreen';
import VeterinaryAssistanceScreen from './src/screens/farmer/VeterinaryAssistanceScreen';
import AlertsAdvisoriesScreen from './src/screens/farmer/AlertsAdvisoriesScreen';
import MyFarmHerdScreen from './src/screens/farmer/MyFarmHerdScreen';
import FarmerProfileScreen from './src/screens/farmer/FarmerProfileScreen';
import DealerWorkspace from './src/screens/dealer/DealerWorkspace';
import VetWorkspace from './src/screens/veterinarian/VetWorkspace';
import ParaWorkspace from './src/screens/paraveterinary/ParaWorkspace';
import LabWorkspace from './src/screens/laboratory/LabWorkspace';

const today = () => new Date().toISOString().slice(0, 10);
const SYMPTOMS = {
  Cattle: ['Not eating', 'Fever', 'Diarrhea', 'Coughing', 'Breathing problem', 'Nose/eye discharge', 'Weak', 'Lameness', 'Swelling', 'Wound', 'Less milk', 'Pregnancy/reproductive', 'Salivation', 'Skin nodules/spots/lesions', 'Other'],
  Buffalo: ['Not eating', 'Fever', 'Diarrhea', 'Coughing', 'Breathing problem', 'Nose/eye discharge', 'Weak', 'Lameness', 'Swelling', 'Wound', 'Less milk', 'Pregnancy/reproductive', 'Salivation', 'Skin problem/lesions', 'Other'],
  Goat: ['Not eating', 'Fever', 'Diarrhea', 'Coughing', 'Breathing problem', 'Nose discharge', 'Weak', 'Lameness', 'Swelling', 'Wound', 'Salivation', 'Skin nodules/lesions', 'Pregnancy/reproductive', 'Other'],
  Sheep: ['Not eating', 'Fever', 'Diarrhea', 'Coughing', 'Breathing problem', 'Nose discharge', 'Weak', 'Lameness', 'Swelling', 'Wound', 'Salivation', 'Skin nodules/lesions', 'Pregnancy/reproductive', 'Other'],
  Poultry: ['Reduced feed/water', 'Fever', 'Cough/sneeze', 'Breathing difficulty/gasping', 'Nose/eye discharge', 'Diarrhea/abnormal droppings', 'Weak/tired', 'Difficulty walking/neuro signs', 'Head/comb/wattle swelling', 'Reduced egg production', 'Sudden deaths', 'Feather/skin abnormality', 'Wound/injury', 'Other'],
};

const pretty = (v) => {
  if (v === null || v === undefined || v === '') return '—';
  if (Array.isArray(v)) return v.map((x) => typeof x === 'object' ? (x.label || x.name || x.id || JSON.stringify(x)) : x).join(', ');
  if (typeof v === 'object') return Object.values(v).filter((x) => typeof x !== 'object' && x !== '').slice(0, 4).join(' • ') || 'Details available';
  return String(v);
};

const recordTitle = (item, index) => item.caseId || item.sampleId || item.animalName || item.name || item.fullName || item.farmerName || item.title || item.id || `Record ${index + 1}`;
const recordStatus = (item) => item.status || item.caseStatus || item.reviewStatus || item.result || item.severity || item.priority || '';
const recordMeta = (item) => item.species || item.category || item.village || item.district || item.testName || item.testType || item.mobile || item.email || item.message || item.description || '';

function Splash() {
  return <AppScreen scroll={false} style={{ justifyContent: 'center' }}><Logo /><Text style={x.splashTitle}>Livestock Health & Early Disease Surveillance</Text><Text style={x.splashSub}>One connected platform for farmers and field animal-health teams.</Text><Loading label="Checking secure session…" /></AppScreen>;
}

function Login({ onLogin, onRegister, onForgot }) {
  const [method, setMethod] = useState('mobile');
  const [step, setStep] = useState('credentials');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const submit = async () => {
    setBusy(true); setNote('');
    try {
      if (method === 'mobile') {
        if (step === 'credentials') {
          const r = await auth.requestMobileOtp(mobile);
          const devCode = r?.data?.developmentOtp || r?.data?.devOtp;
          setNote(devCode ? `Development OTP: ${devCode}` : 'OTP sent to your registered mobile number.');
          setStep('otp');
        } else {
          onLogin(await auth.verifyMobileOtp(mobile, otp));
        }
      } else onLogin(await auth.passwordLogin(email, password));
    } catch (e) { Alert.alert('Login failed', e.message); }
    finally { setBusy(false); }
  };

  const switchMethod = (next) => { setMethod(next); setStep('credentials'); setOtp(''); setNote(''); };
  return <AppScreen>
    <View style={{ paddingTop: 18 }}><Logo /></View>
    <Title sub="One login screen. JeevRaksha checks your account and opens the correct mobile workspace automatically.">Welcome back</Title>
    <View style={x.segment}><Pressable onPress={() => switchMethod('mobile')} style={[x.segmentBtn, method === 'mobile' && x.segmentActive]}><Text style={[x.segmentText, method === 'mobile' && x.segmentTextActive]}>Mobile + OTP</Text></Pressable><Pressable onPress={() => switchMethod('password')} style={[x.segmentBtn, method === 'password' && x.segmentActive]}><Text style={[x.segmentText, method === 'password' && x.segmentTextActive]}>Email + Password</Text></Pressable></View>
    <Card>
      {method === 'mobile' ? <>
        <Pill>Farmer / Dealer</Pill>
        <Text style={ui.muted}>Use the mobile number already registered with your JeevRaksha account.</Text>
        <Field label="Mobile number" value={mobile} onChangeText={setMobile} keyboardType="phone-pad" placeholder="10-digit mobile number" />
        {step === 'otp' ? <Field label="OTP" value={otp} onChangeText={setOtp} keyboardType="number-pad" placeholder="Enter verification code" /> : null}
        {note ? <Text style={x.info}>{note}</Text> : null}
        <Button title={busy ? 'Please wait…' : step === 'otp' ? 'Verify OTP & Login' : 'Send Login OTP'} onPress={submit} disabled={busy} />
        {step === 'otp' ? <Button kind="secondary" title="Change mobile number" onPress={() => setStep('credentials')} /> : null}
      </> : <>
        <Pill tone="blue">Vet / Para-vet / Laboratory</Pill>
        <Text style={ui.muted}>No role selection is needed. Your existing account determines your workspace.</Text>
        <Field label="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Your password" />
        <Button title={busy ? 'Signing in…' : 'Login to Workspace'} onPress={submit} disabled={busy} />
        <Button kind="ghost" title="Forgot password?" onPress={onForgot} />
      </>}
    </Card>
    <Button kind="ghost" title="Create a new JeevRaksha account" onPress={onRegister} />
    <Text style={x.apiHint}>Development API: {API_BASE_URL}</Text>
  </AppScreen>;
}

function ForgotPassword({ onBack }) {
  const [step, setStep] = useState(1);
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const next = async () => {
    setBusy(true);
    try {
      if (step === 1) {
        const r = await auth.requestPasswordResetOtp(mobile);
        const devCode = r?.data?.developmentOtp || r?.data?.devOtp;
        setNote(devCode ? `Development OTP: ${devCode}` : 'Reset OTP sent to your registered mobile number.');
        setStep(2);
      } else if (step === 2) {
        const r = await auth.verifyPasswordResetOtp(mobile, otp);
        setResetToken(r?.data?.resetToken || '');
        setStep(3);
      } else {
        if (password.length < 8) throw new Error('Password must be at least 8 characters.');
        if (password !== confirm) throw new Error('Passwords do not match.');
        await auth.resetPassword(resetToken, password);
        Alert.alert('Password changed', 'Your password was reset successfully. Login with your new password.', [{ text: 'Back to login', onPress: onBack }]);
      }
    } catch (e) { Alert.alert('Password reset', e.message); }
    finally { setBusy(false); }
  };
  return <AppScreen>
    <Button kind="secondary" title="← Back to login" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40 }} />
    <Logo />
    <Title sub="For Veterinarian, Para-veterinary and Laboratory password accounts. The reset code is sent to your registered mobile number.">Reset password</Title>
    <Card>
      {step === 1 ? <Field label="Registered mobile number" value={mobile} onChangeText={setMobile} keyboardType="phone-pad" placeholder="10-digit mobile number" /> : null}
      {step === 2 ? <><Text style={ui.muted}>OTP sent to {mobile}.</Text>{note ? <Text style={x.info}>{note}</Text> : null}<Field label="OTP" value={otp} onChangeText={setOtp} keyboardType="number-pad" placeholder="Enter verification code" /></> : null}
      {step === 3 ? <><Field label="New password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Minimum 8 characters" /><Field label="Confirm new password" value={confirm} onChangeText={setConfirm} secureTextEntry placeholder="Repeat password" /></> : null}
      <Button title={busy ? 'Please wait…' : step === 1 ? 'Send reset OTP' : step === 2 ? 'Verify OTP' : 'Set new password'} onPress={next} disabled={busy} />
    </Card>
  </AppScreen>;
}

function Register({ onDone, onBack }) {
  const [role, setRole] = useState(ROLES.FARMER);
  const [step, setStep] = useState('form');
  const [busy, setBusy] = useState(false);
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [f, setF] = useState({ fullName: '', mobile: '', email: '', password: '', state: 'Maharashtra', district: '', village: '', businessName: '', employeeId: '', regNumber: '', labName: '', labId: '' });
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  const isPassword = [ROLES.PARA, ROLES.VET, ROLES.LAB].includes(role);

  const request = async () => {
    setBusy(true);
    try {
      const payload = { ...f, role };
      if (!isPassword) { delete payload.email; delete payload.password; }
      const r = await auth.requestRegistrationOtp(payload);
      const devCode = r?.data?.developmentOtp || r?.data?.devOtp;
      setDevOtp(devCode || ''); setStep('otp');
    } catch (e) { Alert.alert('Registration', e.message); }
    finally { setBusy(false); }
  };
  const verify = async () => { setBusy(true); try { onDone(await auth.verifyRegistrationOtp(f.mobile, otp)); } catch (e) { Alert.alert('OTP verification', e.message); } finally { setBusy(false); } };

  return <AppScreen><Button kind="secondary" title="← Back to login" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40 }} /><Title sub="Create an account using the same registration rules as the JeevRaksha website.">Create account</Title>
    {step === 'form' ? <>
      <Text style={x.miniLabel}>SELECT ROLE</Text><View style={x.roleWrap}>{MOBILE_ROLES.map((r) => <Pressable key={r} onPress={() => setRole(r)} style={[x.roleChip, role === r && x.roleChipActive]}><Text style={[x.roleChipText, role === r && { color: '#fff' }]}>{r}</Text></Pressable>)}</View>
      <Card><Field label="Full name" value={f.fullName} onChangeText={set('fullName')} placeholder="Your full name" /><Field label="Mobile number" value={f.mobile} onChangeText={set('mobile')} keyboardType="phone-pad" placeholder="10-digit mobile" />
        {isPassword ? <><Field label="Email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" placeholder="work@example.com" /><Field label="Password" value={f.password} onChangeText={set('password')} secureTextEntry placeholder="Minimum 8 characters" /></> : null}
        {role === ROLES.DEALER ? <Field label="Business / Shop name" value={f.businessName} onChangeText={set('businessName')} placeholder="Business name" /> : null}
        {role === ROLES.PARA ? <Field label="Employee / Worker ID" value={f.employeeId} onChangeText={set('employeeId')} placeholder="Worker ID" /> : null}
        {role === ROLES.VET ? <Field label="Veterinary registration number" value={f.regNumber} onChangeText={set('regNumber')} placeholder="Registration number" /> : null}
        {role === ROLES.LAB ? <><Field label="Laboratory name" value={f.labName} onChangeText={set('labName')} placeholder="Lab name" /><Field label="Laboratory ID" value={f.labId} onChangeText={set('labId')} placeholder="Lab ID" /></> : null}
        <Field label="District" value={f.district} onChangeText={set('district')} placeholder="District" /><Field label="Village / Area" value={f.village} onChangeText={set('village')} placeholder="Village or work area" />
        <Button title={busy ? 'Sending OTP…' : 'Continue with OTP verification'} onPress={request} disabled={busy} />
      </Card>
    </> : <Card><Pill>Mobile verification</Pill><Text style={ui.muted}>We sent an OTP to {f.mobile}.</Text>{devOtp ? <Text style={x.info}>Development OTP: {devOtp}</Text> : null}<Field label="OTP" value={otp} onChangeText={setOtp} keyboardType="number-pad" placeholder="Enter OTP" /><Button title={busy ? 'Verifying…' : 'Verify & Create Account'} onPress={verify} disabled={busy} /><Button kind="secondary" title="Back to details" onPress={() => setStep('form')} /></Card>}
  </AppScreen>;
}

function Header({ user, onProfile, onLogout }) {
  return <View style={x.header}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Logo compact /><View><Text style={x.headerBrand}>JeevRaksha</Text><Text style={x.headerRole}>{ROLE_LABEL[user.role] || user.role}</Text></View></View><Pressable onPress={onProfile} style={x.avatar}><Text style={x.avatarText}>{String(user.fullName || 'U').slice(0, 1).toUpperCase()}</Text></Pressable></View>;
}

function Dashboard({ user, bundle, onOpen, onProfile, onLogout, refresh, refreshing }) {
  const features = FEATURES[user.role] || [];
  const stats = user.role === ROLES.FARMER ? [
    ['Livestock', bundle.livestock?.length || 0], ['Health Cases', bundle.health_reports?.length || 0], ['Vaccinations', bundle.vaccinations?.length || 0], ['Alerts', bundle.alerts?.length || 0],
  ] : user.role === ROLES.LAB ? [
    ['Samples', bundle.samples?.length || 0], ['Testing', bundle.tests?.length || 0], ['Results', bundle.results?.length || 0], ['Alerts', bundle.alerts?.length || 0],
  ] : user.role === ROLES.DEALER ? [
    ['Purchases', bundle.purchases?.length || 0], ['Farmers', bundle.farmers?.length || 0], ['Quality', bundle.quality?.length || 0], ['Alerts', bundle.alerts?.length || 0],
  ] : user.role === ROLES.PARA ? [
    ['Assigned Cases', bundle.cases?.length || 0], ['Animals', bundle.animals?.length || 0], ['Samples', bundle.samples?.length || 0], ['Visits', bundle.visits?.length || 0],
  ] : user.role === ROLES.GOV ? [
    ['Districts', bundle.districts?.length || 0], ['Surveillance', bundle.surveillance?.length || 0], ['Risk Areas', bundle.risk_map?.length || 0], ['Advisories', bundle.advisories?.length || 0],
  ] : user.role === ROLES.SYSTEM ? [
    ['Users', bundle.users?.length || 0], ['Roles', bundle.roles?.length || 0], ['Monitoring', bundle.monitoring?.length || 0], ['Audit Logs', bundle.audit_logs?.length || 0],
  ] : [
    ['Cases', bundle.cases?.length || 0], ['Animals', bundle.animals?.length || 0], ['Follow-ups', bundle.followups?.length || 0], ['Alerts', bundle.alerts?.length || 0],
  ];

  const onStatPress = (k) => {
    const keyMap = {
      'Livestock': 'livestock',
      'Health Cases': 'health-records',
      'Vaccinations': 'vaccinations',
      'Alerts': 'alerts',
      'Samples': 'lab-samples',
      'Testing': 'lab-testing',
      'Results': 'lab-results',
      'Purchases': 'dealer-purchases',
      'Farmers': 'dealer-farmers',
      'Quality': 'dealer-quality',
      'Cases': 'cases',
      'Animals': 'animals',
      'Follow-ups': 'follow-ups',
      'Assigned Cases': 'para-cases',
      'Visits': 'para-visits',
      'Districts': 'gov-districts',
      'Surveillance': 'gov-surveillance',
      'Risk Areas': 'gov-risk-map',
      'Advisories': 'gov-advisories',
      'Users': 'sys-users',
      'Roles': 'sys-roles',
      'Monitoring': 'sys-monitoring',
      'Audit Logs': 'sys-audit',
    };
    const targetKey = keyMap[k];
    const targetFeature = features.find((f) => f.key === targetKey || f.collection === targetKey || f.kind === targetKey) || features.find((f) => f.collection && bundle[f.collection]) || features[0];
    if (targetFeature) onOpen(targetFeature);
  };

  return <AppScreen scroll={false} style={{ padding: 0 }}><ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 42 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />} showsVerticalScrollIndicator={false}><Header user={user} onProfile={onProfile} onLogout={onLogout} /><View style={x.hero}><Pill>{user.role}</Pill><Text style={x.heroTitle}>Hello, {String(user.fullName || 'there').split(' ')[0]} 👋</Text><Text style={x.heroSub}>{user.role === ROLES.FARMER ? 'Your livestock health at a glance. Report concerns early and track every case.' : 'Your field workspace is synced with the same JeevRaksha backend used by the web portal.'}</Text>{user.role === ROLES.FARMER ? <Button title="＋ Report Animal Health Issue" onPress={() => onOpen(features[0])} /> : null}</View>
    <View style={x.stats}>{stats.map(([k, v]) => <Pressable key={k} onPress={() => onStatPress(k)} style={x.statPress}><Card style={x.stat}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={x.statVal}>{v}</Text><Text style={{ fontSize: 13, color: C.primary, fontWeight: '900' }}>→</Text></View><Text style={x.statKey}>{k}</Text></Card></Pressable>)}</View>
    <SectionHeader title="Workspace" /><View style={x.grid}>{features.map((feature, i) => (user.role === ROLES.FARMER && i === 0) ? null : <Pressable key={feature.key} onPress={() => onOpen(feature)} style={x.feature}><View style={x.featureIcon}><Text style={x.featureIconText}>{feature.icon}</Text></View><Text style={x.featureTitle}>{feature.title}</Text><Text style={x.featureSub}>{feature.subtitle}</Text><Text style={x.open}>Open →</Text></Pressable>)}</View>
    <Button kind="secondary" title="Profile & account" onPress={onProfile} /><Button kind="danger" title="Logout" onPress={onLogout} />
  </ScrollView></AppScreen>;
}

const formatDiseaseName = (value) => {
  if (!value) return 'Inconclusive';
  return String(value)
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const formatPercentage = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return `${Math.round(number * 100)}%`;
};

const formatSignal = (signal) => {
  return String(signal || '')
    .replaceAll('-', ' ')
    .replaceAll('_', ' ');
};

function HealthRecordDetail({ record, bundle, onBack }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [risks, setRisks] = useState([]);
  const [fingerprint, setFingerprint] = useState(null);

  const tag = record.animalTag || record.tagNumber || record.billaNumber || '—';
  const caseId = record.caseId || (String(record.id || '').startsWith('JR-') ? record.id : (String(record.reportId || '').startsWith('JR-') ? record.reportId : String(record.id || '').replace(/^HR-/, '')));
  const showIntelligence = Boolean(caseId && (caseId.startsWith('JR-') || record.recordType === 'Health Issue' || record.issue === 'Health Issue'));

  const matchedAnimal = (bundle?.livestock || []).find((a) => String(a._recordId || a.id) === String(record.animalId) || (tag !== '—' && String(a.tagNumber || a.billaNumber) === String(tag))) || {};
  const species = record.species || record.category || matchedAnimal.species || matchedAnimal.category || 'Livestock';
  const gender = record.gender || matchedAnimal.gender || matchedAnimal.sex || 'Gender not recorded';
  const age = record.age ? `${record.age} yr` : (matchedAnimal.age ? `${matchedAnimal.age} yr` : 'Age not recorded');
  const animalName = record.animalName || matchedAnimal.name || record.animalId || 'Livestock group';

  useEffect(() => {
    if (!caseId) return;
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      getCaseRisk(caseId).catch((e) => {
        throw new Error(e.message || 'Could not load risk assessment');
      }),
      getCaseFingerprint(caseId, record.animalId || '').catch(() => null),
    ])
      .then(([rs, fp]) => {
        if (active) {
          setRisks(Array.isArray(rs) ? rs : []);
          setFingerprint(fp);
        }
      })
      .catch((e) => {
        if (active) setError(e?.message || 'Connected intelligence is unavailable for this case.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [caseId, record.animalId]);

  const risk = risks[0] || null;
  const tone = {
    HIGH: { bg: '#FEF2F2', border: '#FCA5A5', ink: '#991B1B' },
    MEDIUM: { bg: '#FFFBEB', border: '#FCD34D', ink: '#92400E' },
    LOW: { bg: '#ECFDF5', border: '#A7F3D0', ink: '#065F46' },
    INCONCLUSIVE: { bg: '#F8FAFC', border: '#CBD5E1', ink: '#475569' },
  };
  const style = tone[risk?.priority] || tone.INCONCLUSIVE;

  const reasons = risk?.explanation?.reasons || risk?.positiveEvidence || [];
  const missing = risk?.explanation?.missingEvidence || risk?.missingEvidence || [];

  const ml = risk?.modelSignals?.diseaseRiskML || null;
  const mlRisk = ml?.risk || 'INCONCLUSIVE';
  const mlStyle = tone[mlRisk] || tone.INCONCLUSIVE;

  const probabilities = ml?.probabilities
    ? Object.entries(ml.probabilities)
      .sort(([, a], [, b]) => Number(b) - Number(a))
      .slice(0, 3)
    : [];

  const locationStr = typeof record.location === 'object' && record.location !== null
    ? [record.location.farmName, record.location.village, record.location.district, record.location.state].filter(Boolean).join(', ')
    : (record.location || '—');

  const telemetry = fingerprint?.latestTelemetry || risk?.modelSignals?.latestTelemetry || null;

  return (
    <AppScreen>
      <Button kind="secondary" title="← Back to Health Records" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40, marginBottom: 12 }} />

      {/* RECORD HEADER */}
      <Card style={{ borderLeftWidth: 4, borderLeftColor: C.primary }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <View style={{ backgroundColor: '#E2E8F0', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6 }}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: '#334155' }}>Record ID: {record.id || record.caseId || '—'}</Text>
          </View>
          <Pill tone={String(record.status || '').toLowerCase().includes('high') || String(record.status || '').toLowerCase().includes('severe') ? 'red' : 'green'}>
            {pretty(record.status || 'Submitted')}
          </Pill>
        </View>

        <Text style={[x.recordTitle, { fontSize: 20, marginTop: 10 }]}>{record.recordType || 'Health'} Record Details</Text>
        <Text style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>
          {record.date || '—'}{record.time ? ` at ${record.time}` : ''}
        </Text>

        {/* Animal Banner */}
        <View style={{ backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, padding: 14, marginTop: 14 }}>
          <Text style={{ fontSize: 17, fontWeight: '900', color: '#102A43' }}>{animalName}</Text>
          <Text style={{ fontSize: 12, color: '#64748B', marginTop: 4, lineHeight: 18 }}>
            Billa / Tag: {tag} • Species: {species} • {gender} • {age}
          </Text>
          {locationStr && locationStr !== '—' ? (
            <Text style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
              Location: {locationStr}
            </Text>
          ) : null}
        </View>
      </Card>

      {/* HEALTH ISSUE & CLINICAL STATUS */}
      <Card>
        <Text style={{ fontSize: 12, fontWeight: '900', color: C.muted, letterSpacing: 0.8, marginBottom: 8 }}>HEALTH ISSUE & CLINICAL STATUS</Text>
        <View style={x.kv}>
          <View style={x.kvRow}><Text style={x.k}>Record Type</Text><Text style={x.v}>{record.recordType || '—'}</Text></View>
          <View style={x.kvRow}><Text style={x.k}>Status</Text><Text style={x.v}>{record.status || 'Active'}</Text></View>
          <View style={x.kvRow}><Text style={x.k}>Recorded By</Text><Text style={x.v}>{record.recordedBy || 'Farmer'}</Text></View>
          {record.severity ? <View style={x.kvRow}><Text style={x.k}>Severity</Text><Text style={[x.v, { textTransform: 'capitalize' }]}>{record.severity}</Text></View> : null}
          <View style={x.kvRow}><Text style={x.k}>Details</Text><Text style={x.v}>{record.details || record.issue || '—'}</Text></View>
          <View style={x.kvRow}><Text style={x.k}>Diagnosis / Cause</Text><Text style={[x.v, { color: C.ink, fontWeight: '800' }]}>{record.diagnosis || 'Pending veterinary assessment'}</Text></View>
          {record.symptoms?.length ? (
            <View style={x.kvRow}>
              <Text style={x.k}>Symptoms</Text>
              <Text style={x.v}>{Array.isArray(record.symptoms) ? record.symptoms.map((s) => s?.label || s).join(', ') : record.symptoms}</Text>
            </View>
          ) : null}
          {record.doctor ? <View style={x.kvRow}><Text style={x.k}>Doctor</Text><Text style={x.v}>{record.doctor}</Text></View> : null}
          {record.notes ? <View style={x.kvRow}><Text style={x.k}>Notes</Text><Text style={x.v}>{record.notes}</Text></View> : null}
        </View>
      </Card>

      {/* JEEVRAKSHA INTELLIGENCE SECTION */}
      {showIntelligence ? (
        <View style={{ marginTop: 6, marginBottom: 14 }}>
          <View style={{ marginBottom: 12, paddingHorizontal: 2 }}>
            <Text style={{ fontSize: 11, fontWeight: '900', letterSpacing: 1, color: '#059669' }}>JEEVRAKSHA INTELLIGENCE</Text>
            <Text style={{ fontSize: 19, fontWeight: '900', color: '#102A43', marginTop: 3 }}>AI-assisted health assessment</Text>
            <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>Case ID: {caseId}</Text>
          </View>

          {loading ? (
            <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 10 }}>
              <ActivityIndicator size="large" color={C.primary} />
              <Text style={{ fontSize: 13, color: '#64748B' }}>Evaluating connected AI intelligence…</Text>
            </Card>
          ) : error ? (
            <View style={{ backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FCD34D', borderRadius: 14, padding: 14, marginBottom: 12 }}>
              <Text style={{ fontSize: 13, color: '#92400E', fontWeight: '700' }}>Connected intelligence is currently unavailable for this case:</Text>
              <Text style={{ fontSize: 12, color: '#B45309', marginTop: 4 }}>{error}</Text>
            </View>
          ) : !risk ? (
            <Card>
              <Text style={{ fontSize: 14, color: '#64748B', textAlign: 'center', paddingVertical: 12 }}>
                No automated risk assessment has been recorded for Case {caseId} yet.
              </Text>
            </Card>
          ) : (
            <>
              {/* EXPLAINABLE RISK CARD */}
              <View style={{ backgroundColor: style.bg, borderWidth: 1, borderColor: style.border, borderRadius: 16, padding: 16, marginBottom: 14 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                  <View>
                    <Text style={{ fontSize: 11, fontWeight: '900', color: style.ink, letterSpacing: 0.6 }}>EXPLAINABLE RISK</Text>
                    <Text style={{ fontSize: 19, fontWeight: '900', color: style.ink, marginTop: 2 }}>{risk.priority || 'INCONCLUSIVE'} PRIORITY</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 20, fontWeight: '900', color: style.ink }}>
                      {Number.isFinite(Number(risk.score)) ? `${risk.score}/100` : '—'}
                    </Text>
                    <Text style={{ fontSize: 12, color: style.ink, fontWeight: '700' }}>
                      Confidence {Number.isFinite(Number(risk.confidence)) ? `${Math.round(risk.confidence * 100)}%` : '—'}
                    </Text>
                  </View>
                </View>

                {/* Evidence & Missing */}
                <View style={{ marginTop: 14, gap: 7 }}>
                  {reasons.slice(0, 6).map((reason, idx) => (
                    <Text key={idx} style={{ fontSize: 13, color: '#334155' }}>
                      ✓ {reason?.signal ? `${formatSignal(reason.signal)}${reason.points != null ? ` (+${Math.round(reason.points)})` : ''}` : String(reason)}
                    </Text>
                  ))}
                  {missing.slice(0, 4).map((item, idx) => (
                    <Text key={idx} style={{ fontSize: 13, color: '#64748B' }}>
                      ○ Missing: {String(item)}
                    </Text>
                  ))}
                </View>

                {/* Recommended Next Action */}
                {(risk.recommendedNextAction || risk.explanation?.recommendedNextAction) ? (
                  <Text style={{ marginTop: 14, fontSize: 13, fontWeight: '800', color: '#0F172A', lineHeight: 18 }}>
                    {risk.recommendedNextAction || risk.explanation?.recommendedNextAction}
                  </Text>
                ) : null}

                <Text style={{ marginTop: 10, fontSize: 11, color: '#64748B', lineHeight: 16 }}>
                  Decision support only — this prioritization does not confirm a diagnosis.
                </Text>
              </View>

              {/* AI DISEASE-RISK ASSESSMENT (ML MODEL) */}
              {ml ? (
                <View style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: mlStyle.border, borderRadius: 16, padding: 16, marginBottom: 14 }}>
                  {/* ML Header */}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                    <View style={{ flex: 1, minWidth: 160 }}>
                      <Text style={{ fontSize: 11, fontWeight: '900', color: '#475569', letterSpacing: 0.6 }}>AI DISEASE-RISK ASSESSMENT</Text>
                      <Text style={{ fontSize: 19, fontWeight: '900', color: '#0F172A', marginTop: 3 }}>
                        {formatDiseaseName(ml.predictedDisease)}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>Preliminary machine-learning assessment</Text>
                    </View>
                    <View style={{ backgroundColor: mlStyle.bg, borderWidth: 1, borderColor: mlStyle.border, borderRadius: 10, paddingVertical: 7, paddingHorizontal: 12, alignItems: 'center', minWidth: 90 }}>
                      <Text style={{ fontSize: 10, fontWeight: '800', color: mlStyle.ink }}>AI RISK</Text>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: mlStyle.ink, marginTop: 2 }}>{mlRisk}</Text>
                    </View>
                  </View>

                  {/* ML Metrics row */}
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                    <View style={{ flex: 1, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 10 }}>
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>CONFIDENCE</Text>
                      <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A', marginTop: 3 }}>{formatPercentage(ml.confidence)}</Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 10 }}>
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>SENSOR DATA</Text>
                      <Text style={{ fontSize: 14, fontWeight: '900', color: '#0F172A', marginTop: 3 }}>{ml.telemetryAvailable ? 'Available' : 'Not available'}</Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 10 }}>
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>MODEL STATUS</Text>
                      <Text style={{ fontSize: 13, fontWeight: '900', color: '#0F172A', marginTop: 3 }} numberOfLines={1}>
                        {ml.state || ml.status || 'Available'}
                      </Text>
                    </View>
                  </View>

                  {/* Top Model Probabilities */}
                  {probabilities.length > 0 ? (
                    <View style={{ marginTop: 14 }}>
                      <Text style={{ fontSize: 11, fontWeight: '900', color: '#334155', marginBottom: 8, letterSpacing: 0.5 }}>
                        TOP MODEL PROBABILITIES
                      </Text>
                      <View style={{ gap: 8 }}>
                        {probabilities.map(([disease, prob]) => {
                          const pct = Math.max(0, Math.min(100, Math.round(Number(prob) * 100)));
                          return (
                            <View key={disease} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                              <Text style={{ width: 110, fontSize: 12, fontWeight: '700', color: '#475569' }} numberOfLines={1}>
                                {formatDiseaseName(disease)}
                              </Text>
                              <View style={{ flex: 1, height: 8, backgroundColor: '#E2E8F0', borderRadius: 99, overflow: 'hidden' }}>
                                <View style={{ width: `${pct}%`, height: '100%', backgroundColor: '#64748B', borderRadius: 99 }} />
                              </View>
                              <Text style={{ width: 44, textAlign: 'right', fontSize: 12, fontWeight: '800', color: '#334155' }}>
                                {formatPercentage(prob)}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  ) : null}

                  {/* Missing Telemetry sensor notice */}
                  {Array.isArray(ml.missingTelemetry) && ml.missingTelemetry.length > 0 ? (
                    <View style={{ marginTop: 12, padding: 10, borderRadius: 9, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' }}>
                      <Text style={{ fontSize: 12, color: '#64748B' }}>
                        <Text style={{ fontWeight: '800', color: '#475569' }}>Sensor information: </Text>
                        {ml.missingTelemetry.join(', ')} not available for this assessment.
                      </Text>
                    </View>
                  ) : null}

                  {/* Validation notice */}
                  <View style={{ marginTop: 12, padding: 11, borderRadius: 10, backgroundColor: '#FFF7ED', borderWidth: 1, borderColor: '#FED7AA' }}>
                    <Text style={{ fontSize: 12, color: '#9A3412', lineHeight: 17 }}>
                      <Text style={{ fontWeight: '800' }}>Prototype / decision-support notice: </Text>
                      {ml.validation === 'DEMO_ONLY'
                        ? 'This disease-risk model currently uses synthetic training data and is not clinically validated. It supports prioritization only and does not confirm a diagnosis.'
                        : 'This AI assessment is decision support only and does not confirm a diagnosis.'}
                    </Text>
                  </View>

                  {/* Model name & version from backend */}
                  {ml.model ? (
                    <Text style={{ marginTop: 8, fontSize: 11, color: '#94A3B8' }}>
                      Model: {ml.model}
                    </Text>
                  ) : ml.name ? (
                    <Text style={{ marginTop: 8, fontSize: 11, color: '#94A3B8' }}>
                      Model: {ml.name} {ml.contractVersion ? `(${ml.contractVersion})` : ''}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              {/* SENSOR / IOT TELEMETRY */}
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={{ fontSize: 11, fontWeight: '900', color: '#475569', letterSpacing: 0.6 }}>IOT / TELEMETRY READINGS</Text>
                  <Pill tone={telemetry ? 'green' : 'amber'}>{telemetry ? 'Telemetry Recorded' : 'No Active Telemetry'}</Pill>
                </View>
                {telemetry ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                    <View style={{ flex: 1, minWidth: 95, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 10 }}>
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>TEMPERATURE</Text>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: '#0F172A', marginTop: 2 }}>{telemetry.temperature != null ? `${telemetry.temperature} °C` : '—'}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 95, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 10 }}>
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>HEART RATE</Text>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: '#0F172A', marginTop: 2 }}>{telemetry.heartRate != null ? `${telemetry.heartRate} bpm` : '—'}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 95, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 10 }}>
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>MOVEMENT</Text>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: '#0F172A', marginTop: 2 }}>{telemetry.movement ?? telemetry.activity ?? '—'}</Text>
                    </View>
                  </View>
                ) : (
                  <Text style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>
                    No sensor readings were recorded with this report. You can start a live monitoring session from the IoT Monitoring screen.
                  </Text>
                )}
              </Card>

              {/* ANIMAL HEALTH FINGERPRINT */}
              {fingerprint ? (
                <View style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DDE7E3', borderRadius: 16, padding: 16, marginBottom: 14 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 16, fontWeight: '900', color: '#0F172A' }}>Animal Health Fingerprint</Text>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                        One timeline built from backend health events, vaccination, treatment, telemetry and risk history.
                      </Text>
                    </View>
                    <Pill tone="green">{fingerprint.currentHealthState || 'UNKNOWN'}</Pill>
                  </View>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                    <View style={{ flex: 1, minWidth: 70, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 9 }}>
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>PRIOR CASES</Text>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: '#0F172A', marginTop: 2 }}>{fingerprint.priorCases?.length || 0}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 70, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 9 }}>
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>VAX GAPS</Text>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: '#0F172A', marginTop: 2 }}>{fingerprint.vaccinationGaps?.length || 0}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 70, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 9 }}>
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>TREATMENTS</Text>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: '#0F172A', marginTop: 2 }}>{fingerprint.recentTreatments?.length || 0}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 70, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 9 }}>
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '800' }}>RISK RESULTS</Text>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: '#0F172A', marginTop: 2 }}>{fingerprint.riskHistory?.length || 0}</Text>
                    </View>
                  </View>

                  {Array.isArray(fingerprint.recentDeviations) && fingerprint.recentDeviations.length > 0 ? (
                    <View style={{ marginTop: 12 }}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#334155', marginBottom: 6 }}>Recent baseline deviations</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        {fingerprint.recentDeviations.slice(0, 6).map((d, i) => (
                          <View key={i} style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 99 }}>
                            <Text style={{ fontSize: 11, color: '#334155' }}>
                              {d.signal}: {d.deviation > 0 ? '+' : ''}{d.deviation}{d.percentageChange != null ? ` (${d.percentageChange > 0 ? '+' : ''}${d.percentageChange}%)` : ''}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : null}
                </View>
              ) : null}
            </>
          )}
        </View>
      ) : null}

      <Button kind="secondary" title="Close / Back to list" onPress={onBack} style={{ marginTop: 10 }} />
    </AppScreen>
  );
}

function Collection({ user, feature, bundle, onBack, refresh, onNavigateReport }) {
  const records = Array.isArray(bundle[feature.collection]) ? bundle[feature.collection] : [];
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [detailType, setDetailType] = useState(null);
  const [busyId, setBusyId] = useState('');
  const [showAction, setShowAction] = useState(false);
  const [targetItem, setTargetItem] = useState(null);
  const addKinds = new Set(['farmer-vaccination', 'farmer-mortality', 'farmer-assistance', 'dealer-purchases', 'vet-diagnosis', 'vet-treatment', 'sample-create', 'para-record', 'para-samples', 'gov-advisory', 'advisory-create', 'sys-settings']);
  const sampleIdOf = (item) => item?.sampleId || item?.id || item?._id || '';
  const statusOf = (item) => String(item?.status || item?.caseStatus || item?.reviewStatus || item?.result || item?.severity || '').trim().toUpperCase();

  const accept = async (item) => {
    const id = item.caseId || item.id;
    setBusyId(id);
    try {
      await acceptParavetCase(id);
      await refresh();
      Alert.alert('Case accepted', `${id} is now ready for your field action.`);
    } catch (e) { Alert.alert('Could not accept case', e.message); }
    finally { setBusyId(''); }
  };
  const markAll = async () => {
    try { await markAllAlertsRead(); await refresh(); }
    catch (e) { Alert.alert('Alerts', e.message); }
  };
  const custody = async (item, action) => {
    const sampleId = sampleIdOf(item);
    if (!sampleId) return Alert.alert('Sample', 'This record does not contain a canonical sample ID.');
    setBusyId(`${sampleId}:${action}`);
    try {
      await updateSampleCustody(sampleId, action, `Updated from JeevRaksha mobile by ${user.fullName || user.role}.`);
      await refresh();
      Alert.alert('Sample updated', action === 'RECEIVE' ? `${sampleId} received by the laboratory.` : action === 'START_TESTING' ? `Testing started for ${sampleId}.` : `${sampleId} dispatched to the laboratory.`);
    } catch (e) { Alert.alert('Sample update failed', e.message); }
    finally { setBusyId(''); }
  };
  const openAction = (item = null) => { setTargetItem(item); setShowAction(true); };
  const closeAction = () => { setShowAction(false); setTargetItem(null); };

  const openDetail = (item) => {
    const isHealthRecord = feature.collection === 'health_records' || feature.key === 'health-records' || Boolean(item.caseId && (item.recordType || item.symptoms || item.details));
    const isAnimal = feature.kind === 'livestock' || feature.collection === 'livestock' || feature.collection === 'animals' || Boolean(item.tagNumber || item.billaNumber || (item.species && !item.caseId));
    const isCase = feature.kind === 'vet-cases' || feature.kind === 'para-cases' || feature.collection === 'cases' || Boolean(item.caseId && !item.sampleId);
    const isSample = feature.kind === 'lab-samples' || feature.kind === 'para-samples' || feature.collection === 'samples' || Boolean(item.sampleId);
    const isPurchase = feature.kind === 'dealer-purchases' || feature.collection === 'purchases' || Boolean(item.purchaseId);
    const isUser = feature.kind === 'sys-users' || feature.collection === 'users' || Boolean(item.role && item.email);
    const isAdvisory = feature.kind === 'gov-advisory' || feature.collection === 'advisories' || Boolean(item.type && (item.target || item.district));

    setSelectedRecord(item);
    if (isHealthRecord) setDetailType('health');
    else if (isCase) setDetailType('case');
    else if (isSample) setDetailType('sample');
    else if (isAnimal) setDetailType('animal');
    else if (isPurchase) setDetailType('purchase');
    else if (isUser) setDetailType('user');
    else if (isAdvisory) setDetailType('advisory');
    else setDetailType('generic');
  };

  const uniqueStatuses = useMemo(() => {
    const s = new Set();
    records.forEach((r) => {
      const st = statusOf(r);
      if (st) s.add(st);
    });
    return ['ALL', ...Array.from(s)];
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      if (selectedStatus !== 'ALL' && statusOf(item) !== selectedStatus) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const searchable = [
        recordTitle(item, 0),
        recordStatus(item),
        recordMeta(item),
        item.caseId,
        item.sampleId,
        item.animalId,
        item.tagNumber,
        item.billaNumber,
        item.farmerName,
        item.name,
        item.fullName,
        item.email,
        item.mobile,
        item.village,
        item.district,
        item.species,
        item.breed,
        item.diagnosis,
        item.testName,
        item.productType,
        Array.isArray(item.symptoms) ? item.symptoms.join(' ') : item.symptoms,
      ].filter(Boolean).join(' ').toLowerCase();
      return searchable.includes(q);
    });
  }, [records, searchQuery, selectedStatus]);

  if (selectedRecord) {
    if (detailType === 'health') {
      return <HealthRecordDetail record={selectedRecord} bundle={bundle} onBack={() => { setSelectedRecord(null); setDetailType(null); }} />;
    }
    if (detailType === 'case') {
      return (
        <CaseDetail
          caseItem={selectedRecord}
          bundle={bundle}
          onBack={() => { setSelectedRecord(null); setDetailType(null); }}
          onOpenRisk={(item) => { setDetailType('health'); setSelectedRecord(item); }}
          onRefresh={refresh}
        />
      );
    }
    if (detailType === 'sample') {
      return (
        <SampleDetail
          sample={selectedRecord}
          userRole={user.role}
          onBack={() => { setSelectedRecord(null); setDetailType(null); }}
          onCustody={custody}
          onResult={(item) => { setSelectedRecord(null); setDetailType(null); openAction(item); }}
        />
      );
    }
    if (detailType === 'animal') {
      return (
        <AnimalDetail
          animal={selectedRecord}
          bundle={bundle}
          onBack={() => { setSelectedRecord(null); setDetailType(null); }}
          onReport={user.role === ROLES.FARMER ? (a) => { setSelectedRecord(null); setDetailType(null); onNavigateReport?.(a); } : null}
        />
      );
    }
    if (detailType === 'purchase') {
      return (
        <PurchaseDetail
          purchase={selectedRecord}
          onBack={() => { setSelectedRecord(null); setDetailType(null); }}
        />
      );
    }
    if (detailType === 'user') {
      return (
        <UserDetail
          userItem={selectedRecord}
          onBack={() => { setSelectedRecord(null); setDetailType(null); }}
          onRefresh={refresh}
        />
      );
    }
    if (detailType === 'advisory') {
      return (
        <AdvisoryDetail
          advisory={selectedRecord}
          onBack={() => { setSelectedRecord(null); setDetailType(null); }}
        />
      );
    }
    return (
      <GenericDetail
        record={selectedRecord}
        onBack={() => { setSelectedRecord(null); setDetailType(null); }}
      />
    );
  }

  return <AppScreen>
    <Button kind="secondary" title="← Dashboard" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40 }} />
    <Title sub={feature.subtitle}>{feature.title}</Title>
    {feature.collection === 'alerts' && records.length ? <Button kind="ghost" title="Mark all alerts read" onPress={markAll} /> : null}
    {addKinds.has(feature.kind) ? <Button title={showAction ? 'Close action form' : `＋ ${feature.kind === 'para-samples' || feature.kind === 'sample-create' ? 'Create sample' : feature.kind === 'gov-advisory' ? 'Issue advisory' : feature.kind === 'sys-settings' ? 'Configure settings' : 'Add / record'}`} onPress={() => showAction ? closeAction() : openAction()} /> : null}
    {showAction && feature.kind !== 'lab-testing' ? <ActionPanel feature={feature} bundle={bundle} targetItem={targetItem} onDone={refresh} onClose={closeAction} /> : null}

    {records.length > 0 ? (
      <View style={{ marginVertical: 8 }}>
        <Field label="" value={searchQuery} onChangeText={setSearchQuery} placeholder="🔍 Search records..." />
        {uniqueStatuses.length > 2 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {uniqueStatuses.map((st) => (
                <Pressable key={st} onPress={() => setSelectedStatus(st)} style={[x.roleChip, selectedStatus === st && x.roleChipActive, { paddingVertical: 6, paddingHorizontal: 12 }]}>
                  <Text style={[x.roleChipText, selectedStatus === st && { color: '#fff' }]}>{st}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        ) : null}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <Text style={{ fontSize: 12, color: C.muted, fontWeight: '700' }}>Showing {filteredRecords.length} of {records.length} records</Text>
          {searchQuery || selectedStatus !== 'ALL' ? (
            <Pressable onPress={() => { setSearchQuery(''); setSelectedStatus('ALL'); }}>
              <Text style={{ fontSize: 12, color: C.primary, fontWeight: '800' }}>Clear filters</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    ) : null}

    {!records.length ? <Empty /> : !filteredRecords.length ? <Empty title="No matching records" text="No records match your search query or filter." /> : filteredRecords.map((item, index) => {
      const sampleId = sampleIdOf(item);
      const status = statusOf(item);
      const paraCanDispatch = feature.kind === 'para-samples' && sampleId && status === 'COLLECTED';
      const labCanReceive = feature.kind === 'lab-samples' && sampleId && ['COLLECTED', 'IN_TRANSIT'].includes(status);
      const labCanStart = feature.kind === 'lab-samples' && sampleId && status === 'RECEIVED';
      const labCanResult = feature.kind === 'lab-testing' && sampleId && ['RECEIVED', 'PROCESSING', 'REPORTED'].includes(status);
      const caseAccepted = Boolean(item.paraveterinaryAcceptedAt || item.paraveterinaryAssignedAt || item.fieldAcceptedAt || String(item.status || '').toLowerCase().includes('accepted'));
      return <Card key={String(item.id || item._id || item.caseId || item.sampleId || index)}>
        <Pressable onPress={() => openDetail(item)} style={({ pressed }) => [pressed && { opacity: 0.85 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
            <Text style={x.recordTitle}>{recordTitle(item, index)}</Text>
            {recordStatus(item) ? <Pill tone={String(recordStatus(item)).toLowerCase().includes('high') || String(recordStatus(item)).toLowerCase().includes('severe') || String(recordStatus(item)).toLowerCase().includes('positive') ? 'red' : 'blue'}>{pretty(recordStatus(item))}</Pill> : null}
          </View>
          {recordMeta(item) ? <Text style={x.recordMeta}>{pretty(recordMeta(item))}</Text> : null}
          <View style={x.kv}>{['caseId', 'sampleId', 'animalName', 'farmerName', 'date', 'createdAt', 'location', 'village', 'district', 'result', 'outcome', 'priority'].filter((k) => item[k]).slice(0, 4).map((k) => <View key={k} style={x.kvRow}><Text style={x.k}>{k.replace(/([A-Z])/g, ' $1')}</Text><Text style={x.v}>{pretty(item[k])}</Text></View>)}</View>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8 }}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: C.primary }}>View details →</Text>
          </View>
        </Pressable>
        {feature.kind === 'para-cases' && !caseAccepted ? <Button kind="ghost" title={busyId === (item.caseId || item.id) ? 'Accepting…' : 'Accept field case'} onPress={() => accept(item)} disabled={!!busyId} /> : null}
        {paraCanDispatch ? <Button kind="secondary" title={busyId === `${sampleId}:DISPATCH` ? 'Dispatching…' : 'Dispatch to laboratory'} onPress={() => custody(item, 'DISPATCH')} disabled={!!busyId} /> : null}
        {labCanReceive ? <Button title={busyId === `${sampleId}:RECEIVE` ? 'Receiving…' : 'Receive sample'} onPress={() => custody(item, 'RECEIVE')} disabled={!!busyId} /> : null}
        {labCanStart ? <Button title={busyId === `${sampleId}:START_TESTING` ? 'Starting…' : 'Start testing'} onPress={() => custody(item, 'START_TESTING')} disabled={!!busyId} /> : null}
        {labCanResult ? <Button kind="secondary" title="Publish / update result" onPress={() => openAction(item)} /> : null}
        {showAction && targetItem === item && feature.kind === 'lab-testing' ? <ActionPanel feature={feature} bundle={bundle} targetItem={item} onDone={refresh} onClose={closeAction} /> : null}
      </Card>;
    })}
  </AppScreen>;
}

function Livestock({ bundle, onBack, refresh, onReport }) {
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [add, setAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [a, setA] = useState({ species: '', tagNumber: '', breed: '', age: '', sex: '', healthStatus: 'Healthy', numberOfBirds: '' });
  const set = (k) => (v) => setA(p => ({ ...p, [k]: v }));
  const species = ['Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'];
  const breeds = { Cattle: ['Gir', 'Sahiwal', 'Red Sindhi', 'Jersey', 'HF', 'Other'], Buffalo: ['Murrah', 'Mehsana', 'Jaffarabadi', 'Other'], Goat: ['Osmanabadi', 'Sangamneri', 'Beetal', 'Other'], Sheep: ['Deccani', 'Madgyal', 'Nellore', 'Other'], Poultry: ['Layer', 'Broiler', 'Desi', 'Other'] };
  const save = async () => {
    if (!a.species) return Alert.alert('Select species', 'Choose Cattle, Buffalo, Goat, Sheep or Poultry.');
    setBusy(true);
    try {
      const prefix = { Cattle: 'CAT', Buffalo: 'BUF', Goat: 'GOA', Sheep: 'SHP', Poultry: 'POL' }[a.species];
      const generatedTag = a.tagNumber.trim() || `${prefix}-${String(Date.now()).slice(-6)}`;
      await addLivestock({ species: a.species, category: a.species, tagNumber: generatedTag, billaNumber: generatedTag, breed: a.breed, age: a.age ? Number(a.age) : '', gender: a.sex, sex: a.sex, healthStatus: a.healthStatus, quantity: a.species === 'Poultry' ? Number(a.numberOfBirds || 1) : 1, numberOfBirds: a.species === 'Poultry' ? Number(a.numberOfBirds || 1) : 0, status: 'active', createdAt: new Date().toISOString() });
      setAdd(false); setA({ species: '', tagNumber: '', breed: '', age: '', sex: '', healthStatus: 'Healthy', numberOfBirds: '' }); await refresh();
      Alert.alert('Livestock added', `${a.species} was added with tag ${generatedTag}.`);
    } catch (e) { Alert.alert('Livestock', e.message); } finally { setBusy(false) }
  };

  if (selectedAnimal) {
    return <AnimalDetail animal={selectedAnimal} bundle={bundle} onBack={() => setSelectedAnimal(null)} onReport={onReport} />;
  }

  return <AppScreen><Button kind="secondary" title="← Dashboard" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40 }} /><Title sub="Select the animal details; JeevRaksha generates the animal/tag identity. No animal name is required.">My Livestock</Title><Button title={add ? 'Close form' : '＋ Add livestock'} onPress={() => setAdd(!add)} />
    {add ? <Card><Text style={x.miniLabel}>SPECIES</Text><View style={x.roleWrap}>{species.map(v => <Pressable key={v} onPress={() => set('species')(v)} style={[x.roleChip, a.species === v && x.roleChipActive]}><Text style={[x.roleChipText, a.species === v && { color: '#fff' }]}>{v}</Text></Pressable>)}</View>
      {a.species ? <><Text style={x.miniLabel}>BREED</Text><View style={x.roleWrap}>{breeds[a.species].map(v => <Pressable key={v} onPress={() => set('breed')(v)} style={[x.roleChip, a.breed === v && x.roleChipActive]}><Text style={[x.roleChipText, a.breed === v && { color: '#fff' }]}>{v}</Text></Pressable>)}</View></> : null}
      {a.species !== 'Poultry' ? <><Text style={x.miniLabel}>AGE</Text><View style={x.roleWrap}>{['1', '2', '3', '4', '5', '6', '7', '8', '10'].map(v => <Pressable key={v} onPress={() => set('age')(v)} style={[x.roleChip, String(a.age) === v && x.roleChipActive]}><Text style={[x.roleChipText, String(a.age) === v && { color: '#fff' }]}>{v} yr</Text></Pressable>)}</View><Text style={x.miniLabel}>SEX</Text><View style={x.roleWrap}>{['Male', 'Female', 'Unknown'].map(v => <Pressable key={v} onPress={() => set('sex')(v)} style={[x.roleChip, a.sex === v && x.roleChipActive]}><Text style={[x.roleChipText, a.sex === v && { color: '#fff' }]}>{v}</Text></Pressable>)}</View></> : <><Text style={x.miniLabel}>NUMBER OF BIRDS</Text><View style={x.roleWrap}>{['10', '25', '50', '100', '250'].map(v => <Pressable key={v} onPress={() => set('numberOfBirds')(v)} style={[x.roleChip, String(a.numberOfBirds) === v && x.roleChipActive]}><Text style={[x.roleChipText, String(a.numberOfBirds) === v && { color: '#fff' }]}>{v}</Text></Pressable>)}</View></>}
      <Text style={x.miniLabel}>HEALTH STATUS</Text><View style={x.roleWrap}>{['Healthy', 'Under Observation', 'Under Treatment', 'High Risk'].map(v => <Pressable key={v} onPress={() => set('healthStatus')(v)} style={[x.roleChip, a.healthStatus === v && x.roleChipActive]}><Text style={[x.roleChipText, a.healthStatus === v && { color: '#fff' }]}>{v}</Text></Pressable>)}</View>
      <Field label="Tag / Billa (optional)" value={a.tagNumber} onChangeText={set('tagNumber')} placeholder="Leave empty to auto-generate" /><Button title={busy ? 'Saving…' : 'Save livestock'} onPress={save} disabled={busy} /></Card> : null}
    {!(bundle.livestock || []).length ? <Empty /> : (bundle.livestock || []).map((item, i) => <Card key={String(item.id || item._recordId || i)}><Pressable onPress={() => setSelectedAnimal(item)}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={x.recordTitle}>{item.name || item.animalName || item.animalId || item.tagNumber || item.billaNumber || `Animal ${i + 1}`}</Text><Pill>{item.healthStatus || item.status || 'Active'}</Pill></View><Text style={x.recordMeta}>{[item.species, item.breed, item.tagNumber || item.billaNumber].filter(Boolean).join(' • ')}</Text><View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 6 }}><Text style={{ fontSize: 11, fontWeight: '800', color: C.primary }}>View profile →</Text></View></Pressable></Card>)}</AppScreen>;
}

function IoTMonitoring({ bundle, onBack, refresh }) {
  const animals = bundle.livestock || [];
  const [animalId, setAnimalId] = useState('');
  const [transport, setTransport] = useState('BLUETOOTH');
  const [session, setSession] = useState(null);
  const [telemetry, setTelemetry] = useState(null);
  const [busy, setBusy] = useState(false);
  const selected = animals.find(a => String(a._recordId || a.id || a.animalId) === String(animalId));
  const animalKey = selected?.animalId || selected?._recordId || selected?.id;
  const load = async () => { if (!animalKey) return; setBusy(true); try { const [active, t] = await Promise.all([getActiveTelemetrySession(animalKey).catch(() => null), getAnimalTelemetry(animalKey).catch(() => ({}))]); setSession(active?.session || active || null); setTelemetry(t); } catch (e) { Alert.alert('IoT', e.message) } finally { setBusy(false) } };
  const start = async () => { if (!animalKey) return Alert.alert('Select animal', 'Choose the animal to monitor.'); setBusy(true); try { const r = await startTelemetrySession({ animalId: animalKey, deviceId: 'JR-SENSOR-SIMULATOR-001', deviceName: 'JeevRaksha IoT Sensor Simulator', transport, source: 'SIMULATOR' }); setSession(r?.session || r); Alert.alert('Monitoring started', 'The session is now bound to this animal. Start the simulator/physical sensor to send telemetry.'); await load(); } catch (e) { Alert.alert('Could not start monitoring', e.message) } finally { setBusy(false) } };
  const stop = async () => { if (!session?.sessionId && !session?._id && !session?.id) return; setBusy(true); try { await stopTelemetrySession(session.sessionId || session._id || session.id); setSession(null); await load(); } catch (e) { Alert.alert('Stop monitoring', e.message) } finally { setBusy(false) } };
  const clear = async () => { if (!animalKey) return; Alert.alert('Clear sensor data', 'Delete saved telemetry for this animal? Submitted health reports are not changed.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: async () => { try { await clearTelemetry(animalKey); setTelemetry(null); await load(); } catch (e) { Alert.alert('Clear failed', e.message) } } }]); };
  return <AppScreen><Button kind="secondary" title="← Dashboard" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40 }} /><Title sub="Temporary reusable sensor session. The physical sensor will later replace the simulator source.">IoT Monitoring</Title><Card><Text style={x.miniLabel}>SELECT ANIMAL</Text>{animals.map((a, i) => { const id = String(a._recordId || a.id || a.animalId); return <Pressable key={id || i} onPress={() => { setAnimalId(id); setSession(null); setTelemetry(null) }} style={[x.selectCard, String(animalId) === id && x.selectActive]}><Text style={x.recordTitle}>{a.name || a.animalName || a.animalId || a.tagNumber || `Animal ${i + 1}`}</Text><Text style={x.recordMeta}>{[a.species, a.breed, a.tagNumber || a.billaNumber].filter(Boolean).join(' • ')}</Text></Pressable> })}</Card>{selected ? <Card><Text style={x.miniLabel}>CONNECTION</Text><View style={x.roleWrap}>{['BLUETOOTH', 'WIFI'].map(v => <Pressable key={v} onPress={() => setTransport(v)} style={[x.roleChip, transport === v && x.roleChipActive]}><Text style={[x.roleChipText, transport === v && { color: '#fff' }]}>{v === 'BLUETOOTH' ? 'Bluetooth' : 'Wi-Fi'}</Text></Pressable>)}</View><Text style={ui.muted}>Device: JeevRaksha IoT Sensor Simulator</Text>{session ? <><Pill tone="blue">ACTIVE MONITORING</Pill><Button title={busy ? 'Stopping…' : 'Stop Monitoring'} kind="danger" onPress={stop} disabled={busy} /></> : <Button title={busy ? 'Connecting…' : 'Start Monitoring'} onPress={start} disabled={busy} />}<Button kind="secondary" title={busy ? 'Refreshing…' : 'Refresh telemetry'} onPress={load} disabled={busy} /><Button kind="ghost" title="🗑 Clear Sensor Data" onPress={clear} /></Card> : null}{telemetry ? <Card><Text style={x.recordTitle}>Latest Telemetry</Text><View style={x.kv}>{['temperature', 'heartRate', 'movement', 'batteryPercent', 'timestamp'].map(k => telemetry[k] != null ? <View key={k} style={x.kvRow}><Text style={x.k}>{k}</Text><Text style={x.v}>{String(telemetry[k])}</Text></View> : null)}</View></Card> : selected && !busy ? <Empty /> : null}</AppScreen>;
}

function FarmerReport({ bundle, onBack, onSubmitted }) {
  const animals = bundle.livestock || []; const farm = (bundle.farm || [])[0] || {}; const [step, setStep] = useState(1); const [animalId, setAnimalId] = useState(''); const [symptoms, setSymptoms] = useState([]); const [severity, setSeverity] = useState('moderate'); const [date, setDate] = useState(today()); const [info, setInfo] = useState(''); const [busy, setBusy] = useState(false); const [evidenceAssets, setEvidenceAssets] = useState([]); const [uploadedEvidence, setUploadedEvidence] = useState([]); const selected = animals.find(a => String(a._recordId || a.id) === animalId);
  const symptomOptions = (selected?.species && SYMPTOMS[selected.species]) || (selected?.category && SYMPTOMS[selected.category]) || SYMPTOMS.Cattle;
  const toggle = (s) => setSymptoms(p => p.includes(s) ? p.filter(x => x !== s) : [...p, s]);
  const addEvidence = async (source) => { try { let result; if (source === 'camera') { const perm = await ImagePicker.requestCameraPermissionsAsync(); if (!perm.granted) return Alert.alert('Camera permission', 'Camera access is needed to capture livestock evidence.'); result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: .8 }); } else { result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: Math.max(1, 5 - evidenceAssets.length), quality: .8 }); } if (!result.canceled) { setEvidenceAssets(prev => [...prev, ...result.assets].slice(0, 5)); setUploadedEvidence([]); } } catch (e) { Alert.alert('Evidence', e.message) } };
  const removeEvidence = (uri) => { setEvidenceAssets(prev => prev.filter(a => a.uri !== uri)); setUploadedEvidence([]) };
  const submit = async () => { if (!animalId || !symptoms.length) { Alert.alert('Complete report', 'Select an animal and at least one symptom.'); return; } const location = { farmName: farm.farmName || 'Registered Farm', village: farm.village || farm.villageArea || '', district: farm.district || '', state: farm.state || 'Maharashtra' }; if (!location.village || !location.district) { Alert.alert('Farm location needed', 'Please complete village and district in your farm/profile before submitting.'); return; } setBusy(true); try { let evidence = uploadedEvidence; if (evidenceAssets.length && !evidence.length) { evidence = await uploadEvidence(evidenceAssets, { animalIds: [animalId] }); setUploadedEvidence(evidence); } const result = await submitFarmerHealthReport({ clientSubmissionId: `mobile-health-${Date.now()}`, affectedType: 'single', groupCategory: selected?.species || selected?.category || 'Livestock', selectedAnimalIds: [animalId], symptoms, symptomStartDate: date, severity, otherSymptomText: '', additionalInfo: info, location, evidenceFiles: evidence }); const caseId = result?.report?.caseId || result?.caseId || 'Created'; Alert.alert('Health report submitted', `Case ${caseId} has been created and is available to the veterinary workflow.`, [{ text: 'View records', onPress: onSubmitted }]); } catch (e) { Alert.alert('Could not submit report', e.message); } finally { setBusy(false) } };
  return <AppScreen><Button kind="secondary" title="← Dashboard" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40 }} /><Title sub="A short mobile-first flow for reporting health problems from the field.">Report Health Issue</Title><View style={x.steps}>{[1, 2, 3, 4].map(n => <View key={n} style={[x.stepDot, n <= step && x.stepActive]}><Text style={[x.stepText, n <= step && { color: '#fff' }]}>{n}</Text></View>)}</View>
    {step === 1 ? <Card><Text style={x.recordTitle}>1. Select affected animal</Text><Text style={ui.muted}>Choose from your registered active livestock.</Text>{animals.map((a, i) => { const id = String(a._recordId || a.id); return <Pressable key={id || i} onPress={() => setAnimalId(id)} style={[x.selectCard, animalId === id && x.selectActive]}><Text style={x.featureTitle}>{a.name || `Animal ${i + 1}`}</Text><Text style={x.recordMeta}>{[a.species, a.tagNumber || a.billaNumber].filter(Boolean).join(' • ')}</Text></Pressable> })}<Button title="Next: Symptoms" onPress={() => animalId ? setStep(2) : Alert.alert('Select animal', 'Choose the affected animal first.')} /></Card> : null}
    {step === 2 ? <Card><Text style={x.recordTitle}>2. What symptoms do you see?</Text><View style={x.roleWrap}>{symptomOptions.map(s => <Pressable key={s} onPress={() => toggle(s)} style={[x.roleChip, symptoms.includes(s) && x.roleChipActive]}><Text style={[x.roleChipText, symptoms.includes(s) && { color: '#fff' }]}>{s}</Text></Pressable>)}</View><Button title="Next: Severity" onPress={() => symptoms.length ? setStep(3) : Alert.alert('Symptoms', 'Select at least one symptom.')} /><Button kind="secondary" title="Back" onPress={() => setStep(1)} /></Card> : null}
    {step === 3 ? <Card><Text style={x.recordTitle}>3. Severity, details & evidence</Text><Text style={x.miniLabel}>SEVERITY</Text><View style={x.segment}>{['mild', 'moderate', 'severe'].map(s => <Pressable key={s} onPress={() => setSeverity(s)} style={[x.segmentBtn, severity === s && x.segmentActive]}><Text style={[x.segmentText, severity === s && x.segmentTextActive]}>{s}</Text></Pressable>)}</View><Field label="Symptom start date (YYYY-MM-DD)" value={date} onChangeText={setDate} /><Field label="Additional information" value={info} onChangeText={setInfo} multiline placeholder="Anything useful for the veterinarian" /><Text style={x.miniLabel}>PHOTO EVIDENCE (OPTIONAL • MAX 5)</Text><View style={x.evidenceActions}><Button kind="ghost" title="📷 Take photo" onPress={() => addEvidence('camera')} style={x.evidenceBtn} /><Button kind="secondary" title="▧ Gallery" onPress={() => addEvidence('gallery')} style={x.evidenceBtn} /></View>{evidenceAssets.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>{evidenceAssets.map((a, i) => <Pressable key={a.uri || i} onPress={() => removeEvidence(a.uri)} style={x.evidenceTile}><Image source={{ uri: a.uri }} style={x.evidenceImage} /><Text style={x.evidenceRemove}>Tap to remove</Text></Pressable>)}</ScrollView> : <Text style={ui.muted}>Clear photos of visible symptoms can help the veterinary team triage faster.</Text>}<Button title="Review report" onPress={() => setStep(4)} /><Button kind="secondary" title="Back" onPress={() => setStep(2)} /></Card> : null}
    {step === 4 ? <Card><Text style={x.recordTitle}>4. Review & submit</Text><View style={x.kv}><View style={x.kvRow}><Text style={x.k}>Animal</Text><Text style={x.v}>{selected?.name || selected?.tagNumber || animalId}</Text></View><View style={x.kvRow}><Text style={x.k}>Symptoms</Text><Text style={x.v}>{symptoms.join(', ')}</Text></View><View style={x.kvRow}><Text style={x.k}>Severity</Text><Text style={x.v}>{severity}</Text></View><View style={x.kvRow}><Text style={x.k}>Farm</Text><Text style={x.v}>{[farm.farmName, farm.village, farm.district].filter(Boolean).join(', ')}</Text></View><View style={x.kvRow}><Text style={x.k}>Evidence</Text><Text style={x.v}>{evidenceAssets.length ? `${evidenceAssets.length} photo(s)` : 'No attachment'}</Text></View></View><Button title={busy ? 'Submitting…' : 'Submit Health Report'} onPress={submit} disabled={busy} /><Button kind="secondary" title="Back" onPress={() => setStep(3)} /></Card> : null}
  </AppScreen>;
}

function Profile({ user, onBack, onSave, onLogout }) {
  const p = user.profile || {};
  const [name, setName] = useState(user.fullName || '');
  const [mobile, setMobile] = useState(user.mobile || '');
  const [email, setEmail] = useState(user.email || '');
  const [state, setState] = useState(p.state || 'Maharashtra');
  const [district, setDistrict] = useState(p.district || '');
  const [village, setVillage] = useState(p.village || p.villageArea || '');
  const [businessName, setBusinessName] = useState(p.businessName || '');
  const [employeeId, setEmployeeId] = useState(p.employeeId || '');
  const [regNumber, setRegNumber] = useState(p.regNumber || '');
  const [labName, setLabName] = useState(p.labName || '');
  const [labId, setLabId] = useState(p.labId || '');
  const [busy, setBusy] = useState(false);
  const [photoKey, setPhotoKey] = useState(Date.now());
  const [photoFailed, setPhotoFailed] = useState(!p.profilePhotoFileId);

  const takePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permission needed', 'Camera permission is required to capture a photo.');
      const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (!result.canceled && result.assets?.[0]) {
        await handleUpload(result.assets[0]);
      }
    } catch (e) { Alert.alert('Camera error', e.message); }
  };

  const pickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permission needed', 'Media library permission is required to choose a photo.');
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (!result.canceled && result.assets?.[0]) {
        await handleUpload(result.assets[0]);
      }
    } catch (e) { Alert.alert('Gallery error', e.message); }
  };

  const handleUpload = async (asset) => {
    if (asset.fileSize && asset.fileSize > 2 * 1024 * 1024) {
      return Alert.alert('File too large', 'Profile photo must be 2 MB or smaller.');
    }
    setBusy(true);
    try {
      await uploadProfilePhoto(asset);
      setPhotoKey(Date.now());
      setPhotoFailed(false);
      Alert.alert('Photo updated', 'Your profile photo has been updated successfully.');
    } catch (e) {
      Alert.alert('Upload failed', e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    Alert.alert('Remove profile photo', 'Are you sure you want to remove your photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await removeProfilePhoto();
            setPhotoKey(Date.now());
            setPhotoFailed(true);
            Alert.alert('Photo removed', 'Your profile photo has been removed.');
          } catch (e) {
            Alert.alert('Remove failed', e.message);
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const save = async () => {
    setBusy(true);
    try {
      const payload = {
        fullName: name,
        mobile,
        email,
        state,
        district,
        village,
        businessName: user.role === ROLES.DEALER ? businessName : undefined,
        employeeId: user.role === ROLES.PARA ? employeeId : undefined,
        regNumber: user.role === ROLES.VET ? regNumber : undefined,
        labName: user.role === ROLES.LAB ? labName : undefined,
        labId: user.role === ROLES.LAB ? labId : undefined,
      };
      await onSave(payload);
      Alert.alert('Profile saved', 'Your profile details were updated successfully.');
    } catch (e) {
      Alert.alert('Profile save error', e.message);
    } finally {
      setBusy(false);
    }
  };

  const photoUri = `${API_BASE_URL}/auth/profile/photo?t=${photoKey}`;
  const token = getAccessToken();

  return (
    <AppScreen>
      <Button kind="secondary" title="← Dashboard" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40 }} />
      <Title sub="Manage your shared JeevRaksha account, credentials, and profile picture.">Profile & Account</Title>

      {/* PROFILE PHOTO CARD */}
      <Card style={{ alignItems: 'center', paddingVertical: 20 }}>
        <View style={x.profilePhotoBox}>
          {!photoFailed && token ? (
            <Image
              source={{ uri: photoUri, headers: { Authorization: `Bearer ${token}` } }}
              style={x.profilePhoto}
              onError={() => setPhotoFailed(true)}
              onLoad={() => setPhotoFailed(false)}
            />
          ) : (
            <Text style={x.profileInitials}>{String(user.fullName || 'U').slice(0, 1).toUpperCase()}</Text>
          )}
        </View>
        <Text style={{ fontSize: 18, fontWeight: '900', color: C.ink, marginTop: 10 }}>{user.fullName}</Text>
        <Pill style={{ marginTop: 6 }}>{ROLE_LABEL[user.role] || user.role}</Pill>

        <View style={x.photoActions}>
          <Button kind="ghost" title="📷 Camera" onPress={takePhoto} disabled={busy} style={x.photoBtn} />
          <Button kind="secondary" title="▧ Choose" onPress={pickPhoto} disabled={busy} style={x.photoBtn} />
          {!photoFailed ? (
            <Button kind="danger" title="Remove" onPress={handleRemove} disabled={busy} style={x.photoBtn} />
          ) : null}
        </View>
      </Card>

      {/* EDIT PROFILE DETAILS */}
      <Card>
        <Text style={x.recordTitle}>Account Details</Text>
        <Field label="Full name" value={name} onChangeText={setName} />
        <Field label="Mobile number" value={mobile} onChangeText={setMobile} keyboardType="phone-pad" />
        <Field label="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

        {user.role === ROLES.DEALER ? <Field label="Business / Shop name" value={businessName} onChangeText={setBusinessName} /> : null}
        {user.role === ROLES.PARA ? <Field label="Employee / Worker ID" value={employeeId} onChangeText={setEmployeeId} /> : null}
        {user.role === ROLES.VET ? <Field label="Veterinary registration number" value={regNumber} onChangeText={setRegNumber} /> : null}
        {user.role === ROLES.LAB ? (
          <>
            <Field label="Laboratory name" value={labName} onChangeText={setLabName} />
            <Field label="Laboratory ID" value={labId} onChangeText={setLabId} />
          </>
        ) : null}

        <Field label="District" value={district} onChangeText={setDistrict} />
        <Field label="Village / Work area" value={village} onChangeText={setVillage} />
        <Field label="State" value={state} onChangeText={setState} />

        <Button title={busy ? 'Saving…' : 'Save Profile Changes'} onPress={save} disabled={busy} />
      </Card>

      {/* SESSION CARD */}
      <Card>
        <Text style={x.recordTitle}>Active Session & Environment</Text>
        <Text style={ui.muted}>Physical device connected to JeevRaksha backend:</Text>
        <Text style={{ fontSize: 11, color: C.ink, fontWeight: '700', marginTop: 4 }}>{API_BASE_URL}</Text>
        <View style={x.kv}>
          <View style={x.kvRow}><Text style={x.k}>User ID</Text><Text style={x.v}>{user.id || user._id}</Text></View>
          <View style={x.kvRow}><Text style={x.k}>Role</Text><Text style={x.v}>{user.role}</Text></View>
        </View>
        <Button kind="danger" title="Logout from JeevRaksha" onPress={onLogout} style={{ marginTop: 14 }} />
      </Card>
    </AppScreen>
  );
}

export default function App() {
  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState(null);
  const [screen, setScreen] = useState('login');
  const [feature, setFeature] = useState(null);
  const [bundle, setBundle] = useState({});
  const [refreshing, setRefreshing] = useState(false);

  // Farmer specific navigation states
  const [farmerScreen, setFarmerScreen] = useState('dashboard');
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [initialAnimal, setInitialAnimal] = useState(null);
  const [currentLang, setCurrentLang] = useState('en');

  const refresh = async (u = user) => {
    if (!u) return;
    setRefreshing(true);
    try {
      setBundle(await loadRoleBundle(u.role));
    } catch (e) {
      Alert.alert('Sync problem', `${e.message}\n\nCheck that your phone can reach ${API_BASE_URL}`);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    (async () => {
      const restored = await auth.restore();
      if (restored) {
        setUser(restored);
        setScreen('home');
        setFarmerScreen('dashboard');
        await refresh(restored);
      }
      setChecking(false);
    })();
  }, []);

  const login = async (u) => {
    setUser(u);
    setScreen('home');
    setFarmerScreen('dashboard');
    await refresh(u);
  };

  const logout = async () => {
    await auth.logout();
    setUser(null);
    setBundle({});
    setFeature(null);
    setFarmerScreen('dashboard');
    setScreen('login');
  };

  const open = (f) => {
    setFeature(f);
    setScreen(f.kind === 'farmer-report' ? 'farmer-report' : f.kind === 'livestock' ? 'livestock' : f.kind === 'iot' ? 'iot' : 'collection');
  };

  const saveProfile = async (p) => {
    const saved = await auth.updateProfile(p);
    setUser((prev) => ({ ...prev, ...saved, role: normalizeRole(saved.role || prev.role) }));
  };

  if (checking) return <Splash />;
  if (!user) {
    if (screen === 'register') return <Register onBack={() => setScreen('login')} onDone={login} />;
    if (screen === 'forgot') return <ForgotPassword onBack={() => setScreen('login')} />;
    return <Login onLogin={login} onRegister={() => setScreen('register')} onForgot={() => setScreen('forgot')} />;
  }

  // ================= FARMER WORKSPACE (13 ACTIVE SCREENS) =================
  if (user.role === ROLES.FARMER) {
    if (farmerScreen === 'livestock') {
      return (
        <MyLivestockScreen
          bundle={bundle}
          onBack={() => setFarmerScreen('dashboard')}
          refresh={refresh}
          onSelectAnimal={(a) => {
            setSelectedAnimal(a);
            setFarmerScreen('animal-profile');
          }}
        />
      );
    }
    if (farmerScreen === 'animal-profile') {
      return (
        <AnimalProfileScreen
          animal={selectedAnimal || (bundle.livestock || [])[0] || {}}
          bundle={bundle}
          onBack={() => setFarmerScreen('livestock')}
          onReportIssue={(a) => {
            setInitialAnimal(a);
            setFarmerScreen('report-health');
          }}
          onRequestVet={(a) => {
            setInitialAnimal(a);
            setFarmerScreen('assistance');
          }}
          refresh={refresh}
        />
      );
    }
    if (farmerScreen === 'report-health') {
      return (
        <ReportHealthIssueScreen
          bundle={bundle}
          user={user}
          initialAnimal={initialAnimal}
          onBack={() => setFarmerScreen('dashboard')}
          onDone={async () => {
            await refresh();
            setFarmerScreen('health-records');
          }}
        />
      );
    }
    if (farmerScreen === 'mortality') {
      return (
        <MortalityReportScreen
          bundle={bundle}
          user={user}
          onBack={() => setFarmerScreen('dashboard')}
          onDone={async () => {
            await refresh();
            setFarmerScreen('health-records');
          }}
        />
      );
    }
    if (farmerScreen === 'health-records') {
      return (
        <HealthRecordsScreen
          bundle={bundle}
          onBack={() => setFarmerScreen('dashboard')}
          onSelectAnimal={(a) => {
            setSelectedAnimal(a);
            setFarmerScreen('animal-profile');
          }}
        />
      );
    }
    if (farmerScreen === 'amu') {
      return (
        <FarmerAmuScreen
          onBack={() => setFarmerScreen('dashboard')}
          user={user}
        />
      );
    }
    if (farmerScreen === 'mrl') {
      return (
        <FarmerMrlScreen
          onBack={() => setFarmerScreen('dashboard')}
          user={user}
        />
      );
    }
    if (farmerScreen === 'vaccinations') {
      return (
        <VaccinationScreen
          bundle={bundle}
          onBack={() => setFarmerScreen('dashboard')}
          refresh={refresh}
        />
      );
    }
    if (farmerScreen === 'assistance') {
      return (
        <VeterinaryAssistanceScreen
          bundle={bundle}
          user={user}
          initialAnimal={initialAnimal}
          onBack={() => setFarmerScreen('dashboard')}
          refresh={refresh}
        />
      );
    }
    if (farmerScreen === 'alerts') {
      return (
        <AlertsAdvisoriesScreen
          bundle={bundle}
          onBack={() => setFarmerScreen('dashboard')}
          refresh={refresh}
        />
      );
    }
    if (farmerScreen === 'farm') {
      return (
        <MyFarmHerdScreen
          bundle={bundle}
          user={user}
          onBack={() => setFarmerScreen('dashboard')}
          onNavigate={(dest) => {
            setInitialAnimal(null);
            setFarmerScreen(dest);
          }}
          refresh={refresh}
        />
      );
    }
    if (farmerScreen === 'profile') {
      return (
        <FarmerProfileScreen
          user={user}
          onBack={() => setFarmerScreen('dashboard')}
          onSaveProfile={saveProfile}
          onLogout={logout}
          currentLang={currentLang}
          onSelectLang={setCurrentLang}
        />
      );
    }
    // Default Farmer Screen: Dashboard
    return (
      <FarmerDashboardScreen
        user={user}
        bundle={bundle}
        onNavigate={(dest) => {
          setInitialAnimal(null);
          setFarmerScreen(dest);
        }}
        onProfile={() => setFarmerScreen('profile')}
        onLogout={logout}
        refresh={refresh}
        refreshing={refreshing}
        currentLang={currentLang}
        onSelectLang={setCurrentLang}
      />
    );
  }

  // ================= DEALER WORKSPACE (12 ACTIVE SCREENS) =================
  if (user.role === ROLES.DEALER) {
    return (
      <DealerWorkspace
        user={user}
        bundle={bundle}
        refresh={refresh}
        refreshing={refreshing}
        saveProfile={saveProfile}
        logout={logout}
      />
    );
  }

  // ================= VETERINARIAN WORKSPACE =================
  if (user.role === ROLES.VET) {
    return (
      <VetWorkspace
        user={user}
        bundle={bundle}
        refresh={refresh}
        refreshing={refreshing}
        saveProfile={saveProfile}
        logout={logout}
      />
    );
  }

  // ================= PARAVETERINARY WORKSPACE =================
  if (user.role === ROLES.PARA) {
    return (
      <ParaWorkspace
        user={user}
        bundle={bundle}
        refresh={refresh}
        refreshing={refreshing}
        saveProfile={saveProfile}
        logout={logout}
      />
    );
  }

  // ================= LABORATORY WORKSPACE =================
  if (user.role === ROLES.LAB) {
    return (
      <LabWorkspace
        user={user}
        bundle={bundle}
        refresh={refresh}
        refreshing={refreshing}
        saveProfile={saveProfile}
        logout={logout}
      />
    );
  }

  // ================= OTHER ROLES WORKSPACE =================
  if (screen === 'profile') return <Profile user={user} onBack={() => setScreen('home')} onSave={saveProfile} onLogout={logout} />;
  if (screen === 'farmer-report') return <FarmerReport bundle={bundle} onBack={() => setScreen('home')} onSubmitted={async () => { await refresh(); setFeature(FEATURES[ROLES.FARMER].find((f) => f.key === 'health-records')); setScreen('collection'); }} />;
  if (screen === 'livestock') return <Livestock bundle={bundle} onBack={() => setScreen('home')} refresh={refresh} onReport={() => { setScreen('farmer-report'); }} />;
  if (screen === 'iot') return <IoTMonitoring bundle={bundle} onBack={() => setScreen('home')} refresh={refresh} />;
  if (screen === 'collection' && feature) return <Collection user={user} feature={feature} bundle={bundle} onBack={() => setScreen('home')} refresh={refresh} onNavigateReport={() => { setScreen('farmer-report'); }} />;
  return <Dashboard user={user} bundle={bundle} onOpen={open} onProfile={() => setScreen('profile')} onLogout={logout} refresh={refresh} refreshing={refreshing} />;
}


const x = StyleSheet.create({
  splashTitle: { textAlign: 'center', fontWeight: '800', fontSize: 20, color: C.ink, marginTop: 16 }, splashSub: { textAlign: 'center', color: C.muted, lineHeight: 21, marginTop: 8, paddingHorizontal: 30 },
  segment: { flexDirection: 'row', backgroundColor: '#EAF1ED', borderRadius: 14, padding: 4, marginBottom: 16 }, segmentBtn: { flex: 1, paddingVertical: 11, paddingHorizontal: 8, borderRadius: 11, alignItems: 'center' }, segmentActive: { backgroundColor: C.surface }, segmentText: { color: C.muted, fontSize: 12, fontWeight: '800', textTransform: 'capitalize' }, segmentTextActive: { color: C.primary },
  info: { backgroundColor: C.amberSoft, color: C.amber, padding: 11, borderRadius: 11, fontSize: 12, fontWeight: '700', marginBottom: 8 }, apiHint: { fontSize: 10, color: '#78909C', textAlign: 'center', marginTop: 18 }, miniLabel: { fontSize: 10, fontWeight: '900', color: C.muted, letterSpacing: 1, marginVertical: 10 },
  roleWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }, roleChip: { borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 9 }, roleChipActive: { backgroundColor: C.primary, borderColor: C.primary }, roleChipText: { fontSize: 12, color: C.ink, fontWeight: '800' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }, headerBrand: { fontSize: 17, fontWeight: '900', color: C.ink }, headerRole: { fontSize: 10, color: C.muted, fontWeight: '700' }, avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#fff', fontWeight: '900', fontSize: 17 },
  hero: { backgroundColor: '#EAF7EF', borderRadius: 24, padding: 20, marginBottom: 14, borderWidth: 1, borderColor: '#CDE7D7' }, heroTitle: { fontSize: 25, fontWeight: '900', color: C.ink, marginTop: 12 }, heroSub: { fontSize: 14, color: C.muted, lineHeight: 21, marginVertical: 8 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, statPress: { width: '47.8%', marginBottom: 0 }, stat: { marginBottom: 0, shadowOpacity: .03 }, statVal: { fontSize: 24, fontWeight: '900', color: C.primary }, statKey: { fontSize: 11, color: C.muted, fontWeight: '700', marginTop: 3 }, grid: { gap: 10 }, feature: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 16 }, featureIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 9 }, featureIconText: { fontSize: 18, color: C.primary, fontWeight: '900' }, featureTitle: { fontSize: 15, fontWeight: '900', color: C.ink }, featureSub: { fontSize: 12, color: C.muted, lineHeight: 18, marginTop: 4 }, open: { fontSize: 12, color: C.primary, fontWeight: '900', marginTop: 10 },
  recordTitle: { fontSize: 16, fontWeight: '900', color: C.ink, flex: 1 }, recordMeta: { fontSize: 12, color: C.muted, lineHeight: 18, marginTop: 6 }, kv: { marginTop: 10, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 }, kvRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 5 }, k: { fontSize: 11, color: C.muted, textTransform: 'capitalize', flex: 1 }, v: { fontSize: 11, color: C.ink, fontWeight: '700', textAlign: 'right', flex: 1.5 },
  selectCard: { borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 13, marginTop: 9 }, selectActive: { borderColor: C.primary, backgroundColor: C.primarySoft }, evidenceActions: { flexDirection: 'row', gap: 8, marginBottom: 8 }, evidenceBtn: { flex: 1, minHeight: 44 }, evidenceTile: { width: 112, marginRight: 9, borderWidth: 1, borderColor: C.line, borderRadius: 12, overflow: 'hidden', backgroundColor: C.surface }, evidenceImage: { width: 112, height: 84 }, evidenceRemove: { fontSize: 9, color: C.red, fontWeight: '800', textAlign: 'center', paddingVertical: 5 }, steps: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 16 }, stepDot: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#E3ECE7', alignItems: 'center', justifyContent: 'center' }, stepActive: { backgroundColor: C.primary }, stepText: { fontWeight: '900', color: C.muted },
  profilePhotoBox: { width: 96, height: 96, borderRadius: 48, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 3, borderColor: C.primary },
  profilePhoto: { width: 96, height: 96, borderRadius: 48 },
  profileInitials: { fontSize: 36, fontWeight: '900', color: C.primary },
  photoActions: { flexDirection: 'row', gap: 8, marginTop: 14, width: '100%', paddingHorizontal: 8 },
  photoBtn: { flex: 1, minHeight: 40 },
});
