import React from 'react';
import { ActivityIndicator, Image, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { C, shadow } from '../config/theme';

export const AppScreen = ({ children, scroll = true, style }) => {
  const body = scroll ? <ScrollView contentContainerStyle={[s.content, style]} keyboardShouldPersistTaps="handled">{children}</ScrollView> : <View style={[s.content, { flex: 1 }, style]}>{children}</View>;
  return <SafeAreaView style={s.safe}><StatusBar style="dark" />{body}</SafeAreaView>;
};

export const Logo = ({ compact = false }) => <Image source={compact ? require('../../assets/logo-mark.png') : require('../../assets/jeevraksha-logo-full.png')} style={compact ? s.logoMark : s.logo} resizeMode="contain" />;

export const Button = ({ title, onPress, kind = 'primary', disabled, style }) => (
  <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [s.button, s[`button_${kind}`], pressed && { opacity: .82 }, disabled && { opacity: .45 }, style]}>
    <Text style={[s.buttonText, kind !== 'primary' && { color: kind === 'danger' ? C.red : C.ink }]}>{title}</Text>
  </Pressable>
);

export const Field = ({ label, value, onChangeText, placeholder, keyboardType, secureTextEntry, multiline, autoCapitalize = 'sentences' }) => (
  <View style={s.fieldWrap}><Text style={s.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#90A4AE" keyboardType={keyboardType} secureTextEntry={secureTextEntry} multiline={multiline} autoCapitalize={autoCapitalize} style={[s.input, multiline && { minHeight: 94, textAlignVertical: 'top' }]} /></View>
);

export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;
export const Title = ({ children, sub }) => <View style={{ marginBottom: 18 }}><Text style={s.title}>{children}</Text>{sub ? <Text style={s.subtitle}>{sub}</Text> : null}</View>;
export const Pill = ({ children, tone = 'green' }) => <View style={[s.pill, tone === 'blue' && { backgroundColor: C.blueSoft }, tone === 'amber' && { backgroundColor: C.amberSoft }, tone === 'red' && { backgroundColor: C.redSoft }]}><Text style={[s.pillText, tone === 'blue' && { color: C.blue }, tone === 'amber' && { color: C.amber }, tone === 'red' && { color: C.red }]}>{children}</Text></View>;
export const Loading = ({ label = 'Loading JeevRaksha…' }) => <View style={s.center}><ActivityIndicator size="large" color={C.primary} /><Text style={s.muted}>{label}</Text></View>;
export const Empty = ({ title = 'Nothing here yet', text = 'Records will appear here when they are available.' }) => <Card style={{ alignItems: 'center', paddingVertical: 32 }}><Text style={{ fontSize: 28 }}>◌</Text><Text style={s.emptyTitle}>{title}</Text><Text style={[s.muted, { textAlign: 'center' }]}>{text}</Text></Card>;

export const SectionHeader = ({ title, action, onAction }) => <View style={s.sectionHead}><Text style={s.sectionTitle}>{title}</Text>{action ? <Pressable onPress={onAction}><Text style={s.link}>{action}</Text></Pressable> : null}</View>;

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  content: { padding: 18, paddingBottom: 42 },
  logo: { width: 210, height: 76, alignSelf: 'center' },
  logoMark: { width: 42, height: 42 },
  card: { backgroundColor: C.surface, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 16, marginBottom: 12, ...shadow },
  title: { color: C.ink, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: C.muted, fontSize: 14, lineHeight: 21, marginTop: 6 },
  label: { color: C.ink, fontSize: 13, fontWeight: '700', marginBottom: 7 },
  fieldWrap: { marginBottom: 14 },
  input: { backgroundColor: '#FBFDFC', borderWidth: 1, borderColor: '#CFDDD5', borderRadius: 13, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, color: C.ink },
  button: { minHeight: 50, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  button_primary: { backgroundColor: C.primary },
  button_secondary: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  button_ghost: { backgroundColor: C.primarySoft },
  button_danger: { backgroundColor: C.redSoft },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  pill: { alignSelf: 'flex-start', backgroundColor: C.primarySoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  pillText: { color: C.primaryDark, fontSize: 11, fontWeight: '800' },
  muted: { color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 10 },
  emptyTitle: { color: C.ink, fontWeight: '800', fontSize: 17, marginTop: 10 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  link: { color: C.primary, fontWeight: '800', fontSize: 13 },
});

export { s as styles };
