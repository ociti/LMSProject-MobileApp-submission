import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LMS_COLORS } from './lmsTheme';

export function PageFrame({ title, subtitle, children, navigation }) {
  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
        <Text style={styles.backText}>‹  Back</Text>
      </TouchableOpacity>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {children}
    </ScrollView>
  );
}

export function LmsButton({ title, onPress, disabled = false, secondary = false }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      style={[styles.button, secondary && styles.secondaryButton, disabled && styles.disabled]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function LmsCard({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function LmsText({ children, style }) {
  return <Text style={[styles.text, style]}>{children}</Text>;
}

export function LmsSection({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

export function LmsState({ loading, error, empty, onRetry }) {
  if (loading) {
    return <View style={styles.state}><ActivityIndicator color={LMS_COLORS.cobalt} /><Text style={styles.stateText}>Loading...</Text></View>;
  }
  if (error) {
    return (
      <View style={styles.state}>
        <Text style={styles.error}>{error}</Text>
        {onRetry ? <LmsButton title="Try again" onPress={onRetry} secondary /> : null}
      </View>
    );
  }
  return empty ? <Text style={styles.empty}>{empty}</Text> : null;
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, padding: 18, backgroundColor: LMS_COLORS.ground, paddingBottom: 32 },
  backButton: { alignSelf: 'flex-start', paddingVertical: 5, marginBottom: 12 },
  backText: { color: LMS_COLORS.cobaltDeep, fontSize: 15, fontWeight: '700' },
  title: { color: LMS_COLORS.ink, fontSize: 25, fontWeight: 'bold', marginBottom: 6 },
  subtitle: { color: LMS_COLORS.textMuted, fontSize: 14, lineHeight: 21, marginBottom: 18 },
  section: { marginTop: 16 },
  sectionTitle: { color: LMS_COLORS.ink, fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  card: { backgroundColor: LMS_COLORS.surface, borderWidth: 1, borderColor: LMS_COLORS.line, borderRadius: 12, padding: 15, marginBottom: 10 },
  text: { color: LMS_COLORS.textMuted, fontSize: 14, lineHeight: 21 },
  button: { backgroundColor: LMS_COLORS.cobalt, borderRadius: 9, paddingVertical: 13, paddingHorizontal: 15, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  secondaryButton: { backgroundColor: LMS_COLORS.cobaltTint, borderWidth: 1, borderColor: LMS_COLORS.lineStrong },
  secondaryButtonText: { color: LMS_COLORS.cobaltDeep },
  disabled: { opacity: 0.55 },
  state: { alignItems: 'center', backgroundColor: LMS_COLORS.surface, padding: 18, borderRadius: 12, marginVertical: 10 },
  stateText: { color: LMS_COLORS.textMuted, marginTop: 9 },
  error: { color: LMS_COLORS.danger, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  empty: { color: LMS_COLORS.textMuted, fontSize: 14, backgroundColor: LMS_COLORS.surface, borderRadius: 10, padding: 15, lineHeight: 21 },
});
