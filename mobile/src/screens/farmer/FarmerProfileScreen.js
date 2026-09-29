import React, { useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AppScreen, Button, Card, Field, Pill, Title } from '../../components/UI';
import { API_BASE_URL, getAccessToken } from '../../services/api';
import { C } from '../../config/theme';
import { removeProfilePhoto, uploadProfilePhoto } from '../../services/data';

export default function FarmerProfileScreen({
  user,
  onBack,
  onSaveProfile,
  onLogout,
  currentLang = 'en',
  onSelectLang,
}) {
  const p = user.profile || {};

  const [name, setName] = useState(user.fullName || '');
  const [mobile, setMobile] = useState(user.mobile || '');
  const [email, setEmail] = useState(user.email || '');
  const [state, setState] = useState(p.state || 'Maharashtra');
  const [district, setDistrict] = useState(p.district || '');
  const [village, setVillage] = useState(p.village || p.villageArea || '');
  const [farmName, setFarmName] = useState(p.farmName || '');
  const [pincode, setPincode] = useState(p.pincode || p.pinCode || '');

  // Notifications toggles
  const [inAppNotif, setInAppNotif] = useState(true);
  const [emailNotif, setEmailNotif] = useState(true);
  const [smsNotif, setSmsNotif] = useState(true);

  // Photo state
  const [photoKey, setPhotoKey] = useState(Date.now());
  const [photoFailed, setPhotoFailed] = useState(!p.profilePhotoFileId);
  const [busy, setBusy] = useState(false);

  const takePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permission Needed', 'Camera permission is required.');
      const res = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (!res.canceled && res.assets?.[0]) await handleUploadPhoto(res.assets[0]);
    } catch (e) {
      Alert.alert('Camera error', e.message);
    }
  };

  const pickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permission Needed', 'Gallery permission is required.');
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (!res.canceled && res.assets?.[0]) await handleUploadPhoto(res.assets[0]);
    } catch (e) {
      Alert.alert('Gallery error', e.message);
    }
  };

  const handleUploadPhoto = async (asset) => {
    if (asset.fileSize && asset.fileSize > 2 * 1024 * 1024) {
      return Alert.alert('File Too Large', 'Profile photo must be 2 MB or smaller.');
    }
    setBusy(true);
    try {
      await uploadProfilePhoto(asset);
      setPhotoKey(Date.now());
      setPhotoFailed(false);
      Alert.alert('Photo Updated', 'Your profile photo has been updated.');
    } catch (e) {
      Alert.alert('Upload Failed', e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    Alert.alert('Remove Photo', 'Are you sure you want to remove your photo?', [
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
            Alert.alert('Photo Removed', 'Your profile photo has been removed.');
          } catch (e) {
            Alert.alert('Remove Failed', e.message);
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const handleSaveDetails = async () => {
    setBusy(true);
    try {
      await onSaveProfile({
        fullName: name.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        state: state.trim(),
        district: district.trim(),
        village: village.trim(),
        farmName: farmName.trim(),
        pincode: pincode.trim(),
      });
      Alert.alert('Profile Saved', 'Your account settings have been saved.');
    } catch (e) {
      Alert.alert('Could Not Save', e.message);
    } finally {
      setBusy(false);
    }
  };

  const photoUri = `${API_BASE_URL}/auth/profile/photo?t=${photoKey}`;
  const token = getAccessToken();

  return (
    <AppScreen>
      <Button kind="secondary" title="← Dashboard" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 38 }} />

      <Title sub="Identity, language preferences, notification toggles & security settings.">
        Profile & Settings
      </Title>

      {/* 1. IDENTITY & AVATAR HERO CARD */}
      <Card style={{ alignItems: 'center', paddingVertical: 18, marginBottom: 12 }}>
        <View style={s.avatarContainer}>
          {!photoFailed && token ? (
            <Image
              source={{ uri: photoUri, headers: { Authorization: `Bearer ${token}` } }}
              style={s.avatarImage}
              onError={() => setPhotoFailed(true)}
              onLoad={() => setPhotoFailed(false)}
            />
          ) : (
            <Text style={s.avatarInitials}>{String(user.fullName || 'F').slice(0, 1).toUpperCase()}</Text>
          )}
        </View>

        <Text style={s.heroName}>{user.fullName || 'Farmer'}</Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
          <Pill tone="green">Farmer Role</Pill>
          <Pill tone="blue">Farmer Workspace</Pill>
        </View>

        <View style={s.photoActionsRow}>
          <Button kind="ghost" title="📷 Camera" onPress={takePhoto} disabled={busy} style={s.photoBtn} />
          <Button kind="secondary" title="▧ Choose" onPress={pickPhoto} disabled={busy} style={s.photoBtn} />
          {!photoFailed && (
            <Button kind="danger" title="Remove" onPress={handleRemovePhoto} disabled={busy} style={s.photoBtn} />
          )}
        </View>
      </Card>

      {/* 2. PERSONAL & ACCOUNT INFORMATION */}
      <Card style={{ marginBottom: 12 }}>
        <Text style={s.sectionHeader}>Personal & Farm Details</Text>
        <Field label="Full Name" value={name} onChangeText={setName} />
        <Field label="Mobile Number" value={mobile} onChangeText={setMobile} keyboardType="phone-pad" />
        <Field label="Email Address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <Field label="Farm Name" value={farmName} onChangeText={setFarmName} />
        <Field label="Village / Farm Area" value={village} onChangeText={setVillage} />
        <Field label="District" value={district} onChangeText={setDistrict} />
        <Field label="State" value={state} onChangeText={setState} />
        <Field label="PIN Code" value={pincode} onChangeText={setPincode} keyboardType="number-pad" />

        <Button
          title={busy ? 'Saving…' : 'Save Profile Changes'}
          onPress={handleSaveDetails}
          disabled={busy}
          style={{ marginTop: 12 }}
        />
      </Card>

      {/* 3. TRI-LINGUAL PREFERENCES */}
      <Card style={{ marginBottom: 12 }}>
        <Text style={s.sectionHeader}>Language Preferences</Text>
        <Text style={{ fontSize: 11, color: C.muted, marginBottom: 8 }}>
          Interface language is synchronized across all web and mobile views.
        </Text>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            { code: 'en', label: 'English' },
            { code: 'hi', label: 'हिन्दी (Hindi)' },
            { code: 'mr', label: 'मराठी (Marathi)' },
          ].map((lang) => (
            <Pressable
              key={lang.code}
              onPress={() => onSelectLang && onSelectLang(lang.code)}
              style={[s.langChip, currentLang === lang.code && s.langChipActive]}
            >
              <Text style={[s.langChipText, currentLang === lang.code && { color: '#065F46', fontWeight: '900' }]}>
                {lang.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {/* 4. NOTIFICATION TOGGLES */}
      <Card style={{ marginBottom: 12 }}>
        <Text style={s.sectionHeader}>Notification Settings</Text>

        <View style={s.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.toggleTitle}>In-App Notifications</Text>
            <Text style={s.toggleSub}>Real-time clinical alerts & lab test results</Text>
          </View>
          <Switch
            value={inAppNotif}
            onValueChange={setInAppNotif}
            trackColor={{ false: '#CBD5E1', true: C.primary }}
          />
        </View>

        <View style={s.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.toggleTitle}>Email Notifications</Text>
            <Text style={s.toggleSub}>Weekly farm summaries & advisories</Text>
          </View>
          <Switch
            value={emailNotif}
            onValueChange={setEmailNotif}
            trackColor={{ false: '#CBD5E1', true: C.primary }}
          />
        </View>

        <View style={[s.toggleRow, { borderBottomWidth: 0 }]}>
          <View style={{ flex: 1 }}>
            <Text style={s.toggleTitle}>SMS Notifications</Text>
            <Text style={s.toggleSub}>Critical outbreak alerts sent via SMS</Text>
          </View>
          <Switch
            value={smsNotif}
            onValueChange={setSmsNotif}
            trackColor={{ false: '#CBD5E1', true: C.primary }}
          />
        </View>
      </Card>

      {/* 5. PRIVACY & SECURITY CARD */}
      <Card style={{ backgroundColor: '#F8FAFC', marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <Text style={{ fontSize: 16 }}>🔒</Text>
          <Text style={{ fontSize: 12, fontWeight: '900', color: C.ink }}>Privacy & Cryptographic Security</Text>
        </View>
        <Text style={{ fontSize: 11, color: '#64748B', lineHeight: 16 }}>
          Your livestock records, AMR prescriptions, and test results are guarded by strict role-based access control. No third party or external role can modify clinical entries without authorization.
        </Text>
      </Card>

      {/* 6. ACTIVE SESSION & LOGOUT */}
      <Card style={{ marginBottom: 20 }}>
        <Text style={s.sectionHeader}>Active Session & Environment</Text>
        <View style={{ gap: 4, marginTop: 4 }}>
          <Text style={s.sessionText}>User ID: <Text style={{ fontWeight: '800' }}>{user.id || user._id}</Text></Text>
          <Text style={s.sessionText}>Role: <Text style={{ fontWeight: '800' }}>{user.role}</Text></Text>
          <Text style={s.sessionText}>API Endpoint: <Text style={{ fontWeight: '700', color: C.primary }}>{API_BASE_URL}</Text></Text>
        </View>

        <Button
          kind="danger"
          title="Sign Out from JeevRaksha"
          onPress={onLogout}
          style={{ marginTop: 14 }}
        />
      </Card>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  avatarContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: C.primary,
  },
  avatarImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
  },
  avatarInitials: {
    fontSize: 36,
    fontWeight: '900',
    color: C.primary,
  },
  heroName: {
    fontSize: 18,
    fontWeight: '900',
    color: C.ink,
    marginTop: 8,
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    width: '100%',
    paddingHorizontal: 8,
  },
  photoBtn: {
    flex: 1,
    minHeight: 38,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '900',
    color: C.ink,
    marginBottom: 8,
  },
  langChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  langChipActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  langChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: C.ink,
  },
  toggleSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },
  sessionText: {
    fontSize: 11,
    color: '#475569',
  },
});
