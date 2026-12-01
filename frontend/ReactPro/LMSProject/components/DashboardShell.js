import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { DASHBOARD_THEMES, LMS_COLORS } from './lmsTheme';

export default function DashboardShell({
  role,
  user,
  title,
  subtitle,
  menuItems,
  onLogout,
  children,
}) {
  const { width } = useWindowDimensions();
  const compact = width < 960;
  const [menuOpen, setMenuOpen] = useState(false);
  const theme = DASHBOARD_THEMES[String(role || '').toLowerCase()] || DASHBOARD_THEMES.student;
  const fullName = String(user?.full_name || user?.username || role);
  const initials = fullName.trim().split(/\s+/).slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase()).join('');

  const sidebarContent = (
    <>
      <View style={styles.brand}>
        <View style={[styles.brandMark, { backgroundColor: theme.accent }]}><Text style={styles.brandMarkText}>M</Text></View>
        <Text style={styles.brandText}>My <Text style={[styles.brandAccent, { color: theme.accent }]}>LMS</Text></Text>
        {compact ? (
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setMenuOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close navigation menu"
          >
            <Text style={styles.closeButtonText}>×</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={[styles.profile, { backgroundColor: theme.sidebarRaised }]}>
        <View style={[styles.profileAvatar, { backgroundColor: theme.accent }]}>
          <Text style={styles.profileAvatarText}>{initials || 'U'}</Text>
        </View>
        <View style={styles.profileCopy}>
          <Text numberOfLines={1} style={styles.profileName}>{fullName}</Text>
          <Text style={styles.profileRole}>{role}</Text>
        </View>
      </View>

      <Text style={styles.menuLabel}>WORKSPACE</Text>
      <View style={styles.menu}>
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.label}
            style={[styles.menuItem, item.active && styles.menuItemActive]}
            onPress={() => {
              setMenuOpen(false);
              item.onPress();
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: Boolean(item.active) }}
          >
            <Text style={[styles.menuIcon, item.active && { color: theme.accent }]}>{item.icon}</Text>
            <Text style={[styles.menuText, item.active && styles.menuTextActive]}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.logout, { borderColor: theme.accent }]}
        onPress={() => {
          setMenuOpen(false);
          onLogout();
        }}
        accessibilityRole="button"
      >
        <Text style={[styles.menuIcon, { color: theme.accent }]}>↪</Text>
        <Text style={styles.menuText}>Log out</Text>
      </TouchableOpacity>
    </>
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.ground }, Platform.OS === 'web' ? styles.webRoot : null]}>
      {!compact ? (
        <ScrollView
          style={[styles.sidebar, { backgroundColor: theme.sidebar }]}
          contentContainerStyle={styles.sidebarContent}
          showsVerticalScrollIndicator={false}
        >
          {sidebarContent}
        </ScrollView>
      ) : null}

      <View style={[styles.main, { backgroundColor: theme.ground }]}>
        <View style={[styles.topbar, { borderBottomColor: theme.tint }]}>
          {compact ? (
            <TouchableOpacity
              style={[styles.menuToggle, { backgroundColor: theme.tint }]}
              onPress={() => setMenuOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Open navigation menu"
            >
              <Text style={[styles.menuToggleText, { color: theme.heading }]}>☰</Text>
            </TouchableOpacity>
          ) : null}
          <View style={styles.heading}>
            <Text style={[styles.title, { color: theme.heading }]}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          <View style={styles.topbarAccount}>
            <Text numberOfLines={1} style={[styles.topbarName, compact && styles.compactTopbarName]}>{fullName}</Text>
            <View style={[styles.topbarAvatar, { backgroundColor: theme.tint }]}><Text style={[styles.topbarAvatarText, { color: theme.primary }]}>{initials || 'U'}</Text></View>
            <TouchableOpacity
              style={[styles.topbarLogout, { backgroundColor: theme.tint }]}
              onPress={onLogout}
              accessibilityRole="button"
              accessibilityLabel="Log out"
            >
              <Text style={[styles.topbarLogoutText, { color: theme.heading }]}>Log out</Text>
            </TouchableOpacity>
          </View>
        </View>
        {children}
      </View>

      {compact && menuOpen ? (
        <View style={styles.overlay}>
          <ScrollView
            style={[styles.drawer, { backgroundColor: theme.sidebar }]}
            contentContainerStyle={styles.sidebarContent}
            showsVerticalScrollIndicator={false}
          >
            {sidebarContent}
          </ScrollView>
          <Pressable
            style={styles.backdrop}
            onPress={() => setMenuOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close navigation menu"
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: LMS_COLORS.ground,
  },
  webRoot: { minHeight: '100vh' },
  sidebar: {
    width: 260,
    backgroundColor: LMS_COLORS.ink,
  },
  sidebarContent: {
    flexGrow: 1,
    paddingHorizontal: 14,
    paddingTop: 24,
    paddingBottom: 18,
  },
  brand: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 8,
    marginBottom: 24,
  },
  brandMark: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: LMS_COLORS.sun,
    marginRight: 10,
  },
  brandMarkText: { color: LMS_COLORS.ink, fontSize: 17, fontWeight: '900' },
  brandText: { color: LMS_COLORS.surface, fontSize: 21, fontWeight: '800', letterSpacing: -0.5 },
  brandAccent: { color: LMS_COLORS.sun },
  closeButton: { marginLeft: 'auto', paddingHorizontal: 8, paddingVertical: 2 },
  closeButtonText: { color: LMS_COLORS.inkMuted, fontSize: 28, lineHeight: 30 },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 26,
    padding: 11,
    borderRadius: 12,
    backgroundColor: LMS_COLORS.inkRaised,
  },
  profileAvatar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: LMS_COLORS.sun,
    marginRight: 11,
  },
  profileAvatarText: { color: LMS_COLORS.ink, fontSize: 14, fontWeight: '800' },
  profileCopy: { flex: 1, minWidth: 0 },
  profileName: { color: LMS_COLORS.surface, fontSize: 13, fontWeight: '700' },
  profileRole: { color: LMS_COLORS.inkMuted, fontSize: 11, marginTop: 3 },
  menuLabel: {
    color: LMS_COLORS.inkMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginHorizontal: 12,
    marginBottom: 9,
  },
  menu: { gap: 4 },
  menuItem: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  menuItemActive: { backgroundColor: 'rgba(255,255,255,0.13)' },
  menuIcon: {
    width: 25,
    color: LMS_COLORS.inkMuted,
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
    marginRight: 10,
  },
  menuIconActive: { color: LMS_COLORS.sun },
  menuText: { color: LMS_COLORS.inkMuted, fontSize: 13, fontWeight: '600' },
  menuTextActive: { color: LMS_COLORS.surface },
  logout: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 'auto',
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  main: { flex: 1, minWidth: 0, backgroundColor: LMS_COLORS.ground },
  topbar: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 12,
    backgroundColor: LMS_COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: LMS_COLORS.line,
  },
  heading: { flex: 1, minWidth: 0 },
  title: { color: LMS_COLORS.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  subtitle: { color: LMS_COLORS.textMuted, fontSize: 12, marginTop: 3 },
  topbarAccount: { flexDirection: 'row', alignItems: 'center', marginLeft: 12 },
  topbarName: { maxWidth: 160, color: LMS_COLORS.text, fontSize: 12, fontWeight: '600', marginRight: 10 },
  compactTopbarName: { display: 'none' },
  topbarAvatar: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: LMS_COLORS.cobaltTint,
  },
  topbarAvatarText: { color: LMS_COLORS.cobaltDeep, fontSize: 12, fontWeight: '800' },
  menuToggle: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderRadius: 10,
    backgroundColor: LMS_COLORS.ground,
  },
  menuToggleText: { color: LMS_COLORS.ink, fontSize: 19, fontWeight: '700' },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 30, flexDirection: 'row' },
  drawer: {
    width: 280,
    maxWidth: '84%',
    height: '100%',
    backgroundColor: LMS_COLORS.ink,
  },
  topbarLogout: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 9,
    marginLeft: 10,
  },
  topbarLogoutText: { fontSize: 12, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(18,22,43,0.44)' },
});
