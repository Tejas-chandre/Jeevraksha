import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  Switch,
  Pressable,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AppScreen, Card, Title, Pill, Button, Field } from './UI';
import { uploadProfilePhoto, removeProfilePhoto } from '../services/data';
import { API_BASE_URL, getAccessToken } from '../services/api';
import { ROLES, normalizeRole } from '../config/roles';

export default function RoleProfileScreen({
  user,
  roleName,
  onBack,
  onSaveProfile,
  onLogout,
  currentLang = 'en',
  onSelectLang,
}) {
  const role = normalizeRole(user?.role);
  const p = user?.profile || {};

  // Personal
  const [fullName, setFullName] = useState(user?.fullName || user?.name || '');
  const [mobile, setMobile] = useState(user?.mobile || user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');

  // Role details - Veterinarian
  const [regNumber, setRegNumber] = useState(p.regNumber || p.registrationNumber || user?.regNumber || '');
  const [qualification, setQualification] = useState(p.qualification || '');
  const [specialization, setSpecialization] = useState(p.specialization || '');
  const [hospitalClinic, setHospitalClinic] = useState(p.hospitalClinic || p.hospital || '');
  const [employeeId, setEmployeeId] = useState(p.employeeId || p.workerId || p.officerId || '');
  const [availability, setAvailability] = useState(p.availability || 'Available');

  // Role details - Paraveterinary
  const [assignedArea, setAssignedArea] = useState(p.assignedArea || '');
  const [villagesCovered, setVillagesCovered] = useState(p.villagesCovered || '');
  const [supervisor, setSupervisor] = useState(p.supervisor || '');
  const [department, setDepartment] = useState(p.department || p.departmentName || '');

  // Role details - Laboratory
  const [labName, setLabName] = useState(p.labName || p.laboratoryName || '');
  const [labId, setLabId] = useState(p.labId || p.laboratoryId || '');
  const [designation, setDesignation] = useState(p.designation || '');
  const [accreditation, setAccreditation] = useState(p.accreditation || '');

  // Location
  const [state, setState] = useState(p.state || 'Maharashtra');
  const [district, setDistrict] = useState(p.district || '');
  const [taluka, setTaluka] = useState(p.taluka || p.tehsil || p.block || '');
  const [villageArea, setVillageArea] = useState(p.villageArea || p.village || p.location || '');
  const [address, setAddress] = useState(p.address || '');
  const [pincode, setPincode] = useState(p.pincode || p.pinCode || '');

  // Notification Preferences
  const [notificationsEmail, setNotificationsEmail] = useState(p.notificationsEmail !== false);
  const [notificationsSMS, setNotificationsSMS] = useState(p.notificationsSMS !== false);
  const [notificationsPush, setNotificationsPush] = useState(p.notificationsPush !== false);

  // Selected Language
  const [lang, setLang] = useState(p.language || p.preferredLanguage || currentLang || 'en');

  // Photo
  const [photoKey, setPhotoKey] = useState(Date.now());
  const [photoFailed, setPhotoFailed] = useState(!p.profilePhotoFileId && !p.photoUrl);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (p.profilePhotoFileId || p.photoUrl) {
      setPhotoFailed(false);
    }
  }, [p.profilePhotoFileId, p.photoUrl]);

  const token = getAccessToken();
  const photoUri = p.photoUrl
    ? (p.photoUrl.startsWith('http') ? p.photoUrl : `${API_BASE_URL.replace('/api', '')}${p.photoUrl}`)
    : `${API_BASE_URL}/auth/profile/photo?t=${photoKey}`;

  const handlePickPhoto = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        return Alert.alert('Permission Required', 'Camera roll access is needed to update your profile photo.');
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]) {
        await processPhotoUpload(result.assets[0]);
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Unable to open image picker.');
    }
  };

  const handleCameraPhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        return Alert.alert('Permission Required', 'Camera access is needed to take a profile photo.');
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]) {
        await processPhotoUpload(result.assets[0]);
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Unable to access camera.');
    }
  };

  const processPhotoUpload = async (asset) => {
    if (asset.fileSize && asset.fileSize > 2 * 1024 * 1024) {
      return Alert.alert('File Too Large', 'Profile photo must be 2 MB or smaller.');
    }
    setUploading(true);
    try {
      await uploadProfilePhoto(asset);
      setPhotoKey(Date.now());
      setPhotoFailed(false);
      Alert.alert('Success', 'Profile photo updated successfully.');
    } catch (e) {
      Alert.alert('Upload Failed', e.message || 'Unable to upload profile photo.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    Alert.alert('Remove Photo', 'Are you sure you want to remove your profile photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeProfilePhoto();
            setPhotoFailed(true);
            setPhotoKey(Date.now());
            Alert.alert('Removed', 'Profile photo removed.');
          } catch (e) {
            Alert.alert('Error', e.message || 'Failed to remove photo.');
          }
        },
      },
    ]);
  };

  const handleSave = async () => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      return Alert.alert('Validation Error', 'Full Name must contain at least 2 characters.');
    }
    if (!mobile.trim()) {
      return Alert.alert('Validation Error', 'Valid mobile number is required.');
    }

    setSaving(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        state: state.trim(),
        district: district.trim(),
        taluka: taluka.trim(),
        block: taluka.trim(),
        villageArea: villageArea.trim(),
        address: address.trim(),
        pincode: pincode.trim(),
        language: lang,
        preferredLanguage: lang,
        notificationsEmail,
        notificationsSMS,
        notificationsPush,
      };

      if (role === ROLES.VET) {
        payload.regNumber = regNumber.trim();
        payload.registrationNumber = regNumber.trim();
        payload.qualification = qualification.trim();
        payload.specialization = specialization.trim();
        payload.hospitalClinic = hospitalClinic.trim();
        payload.employeeId = employeeId.trim();
        payload.availability = availability.trim();
      } else if (role === ROLES.PARA) {
        payload.employeeId = employeeId.trim();
        payload.workerId = employeeId.trim();
        payload.registrationNumber = regNumber.trim();
        payload.qualification = qualification.trim();
        payload.specialization = specialization.trim();
        payload.assignedArea = assignedArea.trim();
        payload.villagesCovered = villagesCovered.trim();
        payload.supervisor = supervisor.trim();
        payload.department = department.trim();
      } else if (role === ROLES.LAB) {
        payload.labName = labName.trim();
        payload.laboratoryName = labName.trim();
        payload.labId = labId.trim();
        payload.laboratoryId = labId.trim();
        payload.employeeId = employeeId.trim();
        payload.officerId = employeeId.trim();
        payload.designation = designation.trim();
        payload.qualification = qualification.trim();
        payload.accreditation = accreditation.trim();
        payload.location = villageArea.trim();
        payload.department = department.trim();
      }

      if (onSaveProfile) {
        await onSaveProfile(payload);
      }
      Alert.alert('Profile Saved', 'Your profile details have been saved to the JeevRaksha server.');
    } catch (e) {
      Alert.alert('Save Failed', e.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const initials = String(fullName || user?.fullName || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const roleTitle = roleName || user?.role || 'User Profile';

  return (
    <AppScreen>
      {onBack && (
        <Button kind="secondary" title="← Back" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 36, marginBottom: 8 }} />
      )}
      <Title sub={roleTitle}>{fullName || 'My Profile'}</Title>

      <ScrollView contentContainerStyle={s.scrollContent}>
        {/* 1. PROFILE PHOTO SECTION */}
        <Card style={s.photoCard}>
          <Text style={s.sectionTitle}>Profile Photo</Text>
          <View style={s.photoCenter}>
            {!photoFailed && token ? (
              <Image
                source={{ uri: photoUri, headers: { Authorization: `Bearer ${token}` } }}
                style={s.profilePhoto}
                onError={() => setPhotoFailed(true)}
                onLoad={() => setPhotoFailed(false)}
              />
            ) : (
              <View style={s.profilePhotoPlaceholder}>
                <Text style={s.profileInitials}>{initials}</Text>
              </View>
            )}
            {uploading && (
              <View style={s.uploadOverlay}>
                <ActivityIndicator size="small" color="#ffffff" />
              </View>
            )}
          </View>
          <View style={s.photoActions}>
            <Button kind="secondary" title="📷 Camera" onPress={handleCameraPhoto} disabled={uploading || saving} style={{ flex: 1, minHeight: 38 }} />
            <Button kind="secondary" title="▧ Gallery" onPress={handlePickPhoto} disabled={uploading || saving} style={{ flex: 1, minHeight: 38 }} />
            {!photoFailed && (
              <Button kind="ghost" title="Remove" onPress={handleRemovePhoto} disabled={uploading || saving} style={{ minHeight: 38 }} />
            )}
          </View>
        </Card>

        {/* 2. PERSONAL DETAILS */}
        <Card>
          <Text style={s.sectionTitle}>Personal Details</Text>
          <Field label="Full Name" value={fullName} onChangeText={setFullName} placeholder="Enter your full name" />
          <Field label="Mobile Number" value={mobile} onChangeText={setMobile} keyboardType="phone-pad" placeholder="10-digit mobile number" />
          <Field label="Email Address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" />
        </Card>

        {/* 3. ROLE SPECIFIC DETAILS */}
        {role === ROLES.VET && (
          <Card>
            <Text style={s.sectionTitle}>Veterinary Credentials</Text>
            <Field label="Veterinary Registration Number" value={regNumber} onChangeText={setRegNumber} placeholder="e.g. VCI-MH-2024-XXXX" />
            <Field label="Qualification" value={qualification} onChangeText={setQualification} placeholder="e.g. B.V.Sc & A.H., M.V.Sc" />
            <Field label="Specialization" value={specialization} onChangeText={setSpecialization} placeholder="e.g. Veterinary Medicine, Surgery" />
            <Field label="Hospital / Clinic / Posting" value={hospitalClinic} onChangeText={setHospitalClinic} placeholder="e.g. Taluka Veterinary Dispensary" />
            <Field label="Employee ID" value={employeeId} onChangeText={setEmployeeId} placeholder="e.g. VET-4401" />
            <Field label="Clinical Availability" value={availability} onChangeText={setAvailability} placeholder="e.g. Available, On Call, In Field" />
          </Card>
        )}

        {role === ROLES.PARA && (
          <Card>
            <Text style={s.sectionTitle}>Paraveterinary Credentials</Text>
            <Field label="Employee / Worker ID" value={employeeId} onChangeText={setEmployeeId} placeholder="e.g. PARA-9801" />
            <Field label="Registration / Certificate No." value={regNumber} onChangeText={setRegNumber} placeholder="e.g. PVW-MH-2024-XXXX" />
            <Field label="Qualification" value={qualification} onChangeText={setQualification} placeholder="e.g. Diploma in Animal Husbandry" />
            <Field label="Specialization" value={specialization} onChangeText={setSpecialization} placeholder="e.g. Artificial Insemination, First Aid" />
            <Field label="Assigned Field Area / Beat" value={assignedArea} onChangeText={setAssignedArea} placeholder="e.g. North Baramati Beat" />
            <Field label="Villages Covered" value={villagesCovered} onChangeText={setVillagesCovered} placeholder="e.g. Malegaon, Rui, Songaon" />
            <Field label="Supervisor / In-Charge Officer" value={supervisor} onChangeText={setSupervisor} placeholder="e.g. Dr. Patil (LDO)" />
            <Field label="Department / Unit" value={department} onChangeText={setDepartment} placeholder="e.g. Animal Husbandry Field Unit" />
          </Card>
        )}

        {role === ROLES.LAB && (
          <Card>
            <Text style={s.sectionTitle}>Laboratory Credentials</Text>
            <Field label="Laboratory Name" value={labName} onChangeText={setLabName} placeholder="e.g. District Disease Diagnostic Lab" />
            <Field label="Laboratory ID" value={labId} onChangeText={setLabId} placeholder="e.g. LAB-PUN-01" />
            <Field label="Officer / Employee ID" value={employeeId} onChangeText={setEmployeeId} placeholder="e.g. LAB-OFF-202" />
            <Field label="Designation" value={designation} onChangeText={setDesignation} placeholder="e.g. Senior Microbiologist" />
            <Field label="Qualification" value={qualification} onChangeText={setQualification} placeholder="e.g. M.Sc Microbiology, DMLT" />
            <Field label="Accreditation / Certification" value={accreditation} onChangeText={setAccreditation} placeholder="e.g. NABL Accredited / ISO 17025" />
            <Field label="Department / Section" value={department} onChangeText={setDepartment} placeholder="e.g. Serology & Molecular Diagnostics" />
          </Card>
        )}

        {/* 4. LOCATION DETAILS */}
        <Card>
          <Text style={s.sectionTitle}>Location & Jurisdiction</Text>
          <Field label="State" value={state} onChangeText={setState} placeholder="State" />
          <Field label="District" value={district} onChangeText={setDistrict} placeholder="District" />
          <Field label="Taluka / Block" value={taluka} onChangeText={setTaluka} placeholder="Taluka / Block" />
          <Field
            label={role === ROLES.LAB ? 'Laboratory Location / Area' : 'Village / Assigned Area'}
            value={villageArea}
            onChangeText={setVillageArea}
            placeholder="Village or Area"
          />
          <Field label="Postal / Street Address" value={address} onChangeText={setAddress} placeholder="Street address or office premises" />
          <Field label="PIN Code" value={pincode} onChangeText={setPincode} keyboardType="number-pad" placeholder="6-digit PIN code" />
        </Card>

        {/* 5. SETTINGS: LANGUAGE & NOTIFICATIONS */}
        <Card>
          <Text style={s.sectionTitle}>Preferences</Text>
          <Text style={s.fieldLabel}>Language</Text>
          <View style={s.langRow}>
            {[
              { code: 'en', label: 'English' },
              { code: 'hi', label: 'हिन्दी (Hindi)' },
              { code: 'mr', label: 'मराठी (Marathi)' },
            ].map((item) => (
              <Pressable
                key={item.code}
                onPress={() => {
                  setLang(item.code);
                  if (onSelectLang) onSelectLang(item.code);
                }}
                style={[s.langChip, lang === item.code && s.langChipActive]}
              >
                <Text style={[s.langChipText, lang === item.code && s.langChipTextActive]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={[s.fieldLabel, { marginTop: 14 }]}>Notification Channels</Text>
          <View style={s.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.toggleTitle}>In-App Push Notifications</Text>
              <Text style={s.toggleSub}>Real-time clinical cases and alerts</Text>
            </View>
            <Switch value={notificationsPush} onValueChange={setNotificationsPush} trackColor={{ false: '#CBD5E1', true: '#16a34a' }} />
          </View>

          <View style={s.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.toggleTitle}>Email Notifications</Text>
              <Text style={s.toggleSub}>Laboratory findings and summaries</Text>
            </View>
            <Switch value={notificationsEmail} onValueChange={setNotificationsEmail} trackColor={{ false: '#CBD5E1', true: '#16a34a' }} />
          </View>

          <View style={s.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.toggleTitle}>SMS Notifications</Text>
              <Text style={s.toggleSub}>Urgent epidemiological alerts</Text>
            </View>
            <Switch value={notificationsSMS} onValueChange={setNotificationsSMS} trackColor={{ false: '#CBD5E1', true: '#16a34a' }} />
          </View>
        </Card>

        {/* 6. SAVE BUTTON */}
        <Button
          kind="primary"
          title={saving ? 'Saving Profile...' : '💾 Save Profile Changes'}
          onPress={handleSave}
          disabled={saving || uploading}
          style={{ minHeight: 46 }}
        />

        {/* 7. ACCOUNT & SESSION INFO */}
        <Card style={{ marginTop: 8 }}>
          <Text style={s.sectionTitle}>Account & Session</Text>
          <View style={s.kvRow}>
            <Text style={s.k}>User ID</Text>
            <Text style={s.vSmall}>{user?._id || user?.id || '—'}</Text>
          </View>
          <View style={s.kvRow}>
            <Text style={s.k}>Active Role</Text>
            <Pill tone="blue">{user?.role || 'User'}</Pill>
          </View>
          <View style={s.kvRow}>
            <Text style={s.k}>Server API</Text>
            <Text style={s.vSmall}>{API_BASE_URL}</Text>
          </View>
          <View style={s.kvRow}>
            <Text style={s.k}>Session State</Text>
            <Pill tone="green">Authenticated</Pill>
          </View>

          <Button
            kind="primary"
            title="🚪 Sign Out"
            onPress={() => {
              Alert.alert('Sign Out', 'Are you sure you want to end your active session?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign Out', style: 'destructive', onPress: onLogout },
              ]);
            }}
            style={{ marginTop: 14, backgroundColor: '#dc2626' }}
          />
        </Card>
      </ScrollView>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  scrollContent: { gap: 14, paddingBottom: 40 },
  photoCard: { alignItems: 'center', gap: 12 },
  photoCenter: { position: 'relative' },
  profilePhoto: { width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: '#16a34a' },
  profilePhotoPlaceholder: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#dcfce7', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#16a34a' },
  profileInitials: { fontSize: 36, fontWeight: '900', color: '#16a34a' },
  uploadOverlay: { ...StyleSheet.absoluteFillObject, borderRadius: 48, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  photoActions: { flexDirection: 'row', gap: 8, width: '100%', marginTop: 4 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginBottom: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 6 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 6 },
  langRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  langChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0' },
  langChipActive: { backgroundColor: '#16a34a', borderColor: '#16a34a' },
  langChipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  langChipTextActive: { color: '#ffffff', fontWeight: '800' },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#f1f5f9' },
  toggleTitle: { fontSize: 13, fontWeight: '700', color: '#1e293b' },
  toggleSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  kvRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5 },
  k: { fontSize: 12, color: '#64748b', flex: 1 },
  vSmall: { fontSize: 11, color: '#475569', flex: 1.8, textAlign: 'right' },
});
