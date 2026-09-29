import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  Switch,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AppScreen, Card, Title, Pill, Button, Field } from '../../components/UI';
import { API_BASE_URL, getAccessToken } from '../../services/api';
import {
  uploadProfilePhoto,
  removeProfilePhoto,
  fetchDealerProfile,
  updateDealerProfile,
} from '../../services/data';

const DEALER_TYPES = [
  'Wholesale Procurement Center',
  'Milk Collection Society / Dairy Union',
  'Poultry & Egg Aggregator',
  'Retail Agricultural Trader',
  'Other',
];

export const DealerProfileScreen = ({ user = {}, onBack, onSaveProfile, onLogout }) => {
  const [busy, setBusy] = useState(false);
  const [photoKey, setPhotoKey] = useState(Date.now());
  const [photoFailed, setPhotoFailed] = useState(false);

  // Form fields
  const [name, setName] = useState(user.fullName || user.name || '');
  const [mobile, setMobile] = useState(user.mobile || user.phone || '');
  const [email, setEmail] = useState(user.email || '');
  const [businessName, setBusinessName] = useState(user.businessName || '');
  const [dealerType, setDealerType] = useState(user.dealerType || DEALER_TYPES[0]);
  const [address, setAddress] = useState(user.address || '');
  const [village, setVillage] = useState(user.village || '');
  const [district, setDistrict] = useState(user.district || '');
  const [stateVal, setStateVal] = useState(user.state || 'Maharashtra');
  const [pincode, setPincode] = useState(user.pincode || '');

  // Preferences
  const [language, setLanguage] = useState(user.language || 'EN');
  const [mrlAlerts, setMrlAlerts] = useState(true);
  const [qcAlerts, setQcAlerts] = useState(true);
  const [dailySummary, setDailySummary] = useState(false);

  // Load existing profile settings from backend
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetchDealerProfile();
        if (mounted && res && res.success && res.data) {
          const d = res.data;
          if (d.businessName) setBusinessName(d.businessName);
          if (d.dealerType) setDealerType(d.dealerType);
          if (d.address) setAddress(d.address);
          if (d.village) setVillage(d.village);
          if (d.district) setDistrict(d.district);
          if (d.state) setStateVal(d.state);
          if (d.pincode) setPincode(d.pincode);
          if (d.language) setLanguage(d.language);
          if (d.mrlAlerts !== undefined) setMrlAlerts(d.mrlAlerts);
          if (d.qcAlerts !== undefined) setQcAlerts(d.qcAlerts);
          if (d.dailySummary !== undefined) setDailySummary(d.dailySummary);
        }
      } catch (e) {
        console.warn('Unable to load extra dealer profile settings:', e);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const takePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        return Alert.alert('Permission Needed', 'Camera permission is required to capture profile picture.');
      }
      const res = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (!res.canceled && res.assets?.[0]) await handleUploadPhoto(res.assets[0]);
    } catch (e) {
      Alert.alert('Camera Error', e.message);
    }
  };

  const pickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        return Alert.alert('Permission Needed', 'Gallery permission is required to choose photo.');
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!res.canceled && res.assets?.[0]) await handleUploadPhoto(res.assets[0]);
    } catch (e) {
      Alert.alert('Gallery Error', e.message);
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
      Alert.alert('Photo Updated', 'Your profile picture has been updated on server.');
    } catch (e) {
      Alert.alert('Upload Failed', e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    Alert.alert('Remove Photo', 'Are you sure you want to remove your profile picture?', [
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
            Alert.alert('Photo Removed', 'Profile photo removed.');
          } catch (e) {
            Alert.alert('Error', e.message);
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const handleSave = async () => {
    setBusy(true);
    try {
      // 1. Save standard user profile
      if (onSaveProfile) {
        await onSaveProfile({
          fullName: name.trim(),
          mobile: mobile.trim(),
          email: email.trim(),
          district: district.trim(),
          state: stateVal.trim(),
          pincode: pincode.trim(),
        });
      }

      // 2. Persist dealer-specific settings in backend RoleRecord (profile_settings)
      await updateDealerProfile({
        businessName: businessName.trim(),
        dealerType,
        address: address.trim(),
        village: village.trim(),
        district: district.trim(),
        state: stateVal.trim(),
        pincode: pincode.trim(),
        language,
        mrlAlerts,
        qcAlerts,
        dailySummary,
        updatedAt: new Date().toISOString(),
      });

      Alert.alert('Profile Saved', 'Dealer profile and operational settings saved.');
    } catch (e) {
      Alert.alert('Save Failed', e.message || 'Unable to update profile.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of the JeevRaksha Dealer terminal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: onLogout },
    ]);
  };

  const photoUri = `${API_BASE_URL}/auth/profile/photo?t=${photoKey}`;
  const token = getAccessToken();

  return (
    <AppScreen>
      <View style={s.topNav}>
        {onBack && (
          <Button
            kind="secondary"
            title="← Back"
            onPress={onBack}
            style={{ minHeight: 36, alignSelf: 'flex-start' }}
          />
        )}
      </View>

      <Title sub="Manage collection center identity, operational details, and food safety alerts.">
        Dealer Profile & Settings
      </Title>

      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 32 }}>
        {/* AVATAR HERO CARD */}
        <Card style={s.avatarCard}>
          <View style={s.avatarContainer}>
            {!photoFailed && token ? (
              <Image
                source={{ uri: photoUri, headers: { Authorization: `Bearer ${token}` } }}
                style={s.avatarImg}
                onError={() => setPhotoFailed(true)}
                onLoad={() => setPhotoFailed(false)}
              />
            ) : (
              <Text style={s.avatarInitials}>
                {String(name || user.fullName || 'D').slice(0, 1).toUpperCase()}
              </Text>
            )}
          </View>

          <Text style={s.heroName}>{name || 'Authorized Dealer'}</Text>
          <Text style={s.heroSub}>{businessName || 'Procurement Center'}</Text>

          <View style={s.badgeRow}>
            <Pill tone="blue">DEALER</Pill>
            <Pill tone="green">Verified Operator</Pill>
          </View>

          <View style={s.photoActionsRow}>
            <Button kind="ghost" title="📷 Camera" onPress={takePhoto} disabled={busy} style={s.photoBtn} />
            <Button kind="secondary" title="🖼️ Gallery" onPress={pickPhoto} disabled={busy} style={s.photoBtn} />
            {!photoFailed && (
              <Button kind="danger" title="Remove" onPress={handleRemovePhoto} disabled={busy} style={s.photoBtn} />
            )}
          </View>
        </Card>

        {/* PERSONAL & CONTACT INFORMATION */}
        <Card>
          <Text style={s.sectionHeader}>Authorized Contact Details</Text>
          <Field label="Full Name" value={name} onChangeText={setName} />
          <Field label="Mobile Number" value={mobile} onChangeText={setMobile} keyboardType="phone-pad" />
          <Field label="Email Address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        </Card>

        {/* BUSINESS & PROCUREMENT CENTER DETAILS */}
        <Card>
          <Text style={s.sectionHeader}>Business & Collection Center</Text>
          <Field label="Business / Society / Center Name" value={businessName} onChangeText={setBusinessName} placeholder="e.g. Anand Dairy Union #12" />

          <Text style={s.label}>Dealer Classification</Text>
          <View style={s.chipRow}>
            {DEALER_TYPES.map(type => (
              <TouchableOpacity
                key={type}
                style={[s.typeChip, dealerType === type && s.typeChipActive]}
                onPress={() => setDealerType(type)}
              >
                <Text style={[s.typeChipText, dealerType === type && s.typeChipTextActive]}>
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Field label="Collection Center Address" value={address} onChangeText={setAddress} placeholder="Street / Road / Plot No." />
          <Field label="Village / Locality" value={village} onChangeText={setVillage} />
          <Field label="District" value={district} onChangeText={setDistrict} />
          <Field label="State" value={stateVal} onChangeText={setStateVal} />
          <Field label="PIN Code" value={pincode} onChangeText={setPincode} keyboardType="number-pad" />
        </Card>

        {/* PREFERRED LANGUAGE */}
        <Card>
          <Text style={s.sectionHeader}>Language Preference</Text>
          <View style={s.langRow}>
            {[
              { code: 'EN', label: 'English' },
              { code: 'HI', label: 'हिन्दी' },
              { code: 'MR', label: 'मराठी' },
            ].map(l => (
              <TouchableOpacity
                key={l.code}
                style={[s.langButton, language === l.code && s.langButtonActive]}
                onPress={() => setLanguage(l.code)}
              >
                <Text style={[s.langButtonText, language === l.code && s.langButtonTextActive]}>
                  {l.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* NOTIFICATION PREFERENCES */}
        <Card>
          <Text style={s.sectionHeader}>Food Safety & Audit Notifications</Text>

          <View style={s.toggleRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={s.toggleTitle}>MRL & AMU Withdrawal Alerts</Text>
              <Text style={s.toggleDesc}>Instant alerts when a connected farm is put on antibiotic restriction</Text>
            </View>
            <Switch value={mrlAlerts} onValueChange={setMrlAlerts} trackColor={{ false: '#cbd5e1', true: '#16a34a' }} />
          </View>

          <View style={s.toggleRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={s.toggleTitle}>Quality Control Approvals</Text>
              <Text style={s.toggleDesc}>Notifications for Fat/SNF and egg grade inspection certificates</Text>
            </View>
            <Switch value={qcAlerts} onValueChange={setQcAlerts} trackColor={{ false: '#cbd5e1', true: '#16a34a' }} />
          </View>

          <View style={s.toggleRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={s.toggleTitle}>Daily Procurement Summary</Text>
              <Text style={s.toggleDesc}>End of day total volume and settlement ledger dispatch</Text>
            </View>
            <Switch value={dailySummary} onValueChange={setDailySummary} trackColor={{ false: '#cbd5e1', true: '#16a34a' }} />
          </View>
        </Card>

        {/* ACTIVE SESSION & SYSTEM INFO */}
        <Card style={s.sessionCard}>
          <Text style={s.sectionHeader}>Active Session Diagnostics</Text>
          <View style={s.infoRow}>
            <Text style={s.infoLabel}>Server Endpoint:</Text>
            <Text style={s.infoVal} numberOfLines={1}>{API_BASE_URL}</Text>
          </View>
          <View style={s.infoRow}>
            <Text style={s.infoLabel}>Role Authorization:</Text>
            <Text style={s.infoVal}>DEALER (Authorized)</Text>
          </View>
          <View style={s.infoRow}>
            <Text style={s.infoLabel}>Account Status:</Text>
            <Text style={[s.infoVal, { color: '#16a34a', fontWeight: '700' }]}>● Online</Text>
          </View>
        </Card>

        {/* SAVE & SIGN OUT BUTTONS */}
        <Button
          kind="primary"
          title={busy ? 'Saving...' : '💾 Save Profile & Settings'}
          onPress={handleSave}
          disabled={busy}
          style={{ minHeight: 46 }}
        />

        <Button
          kind="danger"
          title="Sign Out of Terminal"
          onPress={handleLogout}
          style={{ minHeight: 44, marginTop: 4 }}
        />
      </ScrollView>
    </AppScreen>
  );
};

const s = StyleSheet.create({
  topNav: {
    marginBottom: 6,
  },
  avatarCard: {
    alignItems: 'center',
    paddingVertical: 18,
  },
  avatarContainer: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    overflow: 'hidden',
  },
  avatarImg: {
    width: 84,
    height: 84,
  },
  avatarInitials: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '800',
  },
  heroName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  heroSub: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  photoBtn: {
    minHeight: 34,
    paddingHorizontal: 10,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginTop: 8,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  typeChipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  typeChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  typeChipTextActive: {
    color: '#ffffff',
  },
  langRow: {
    flexDirection: 'row',
    gap: 8,
  },
  langButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  langButtonActive: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  langButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  langButtonTextActive: {
    color: '#ffffff',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#f1f5f9',
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
  },
  toggleDesc: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  sessionCard: {
    backgroundColor: '#f8fafc',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  infoLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  infoVal: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
    maxWidth: '65%',
  },
});

export default DealerProfileScreen;
