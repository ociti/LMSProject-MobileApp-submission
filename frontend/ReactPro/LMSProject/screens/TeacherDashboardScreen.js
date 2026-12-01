     import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { getLmsRequest, postLmsRequest } from '../services/lmsApi';
import { useAuth } from '../services/AuthContext';
import DashboardShell from '../components/DashboardShell';
import { DASHBOARD_THEMES, LMS_COLORS } from '../components/lmsTheme';

function SummaryCard({ label, value, style }) {
  return (
    <View style={[styles.summaryCard, style]}>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function Section({ title, children, theme }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitleText, { color: theme.heading }]}>{title}</Text>
      {children}
    </View>
  );
}

export default function TeacherDashboardScreen({ navigation }) {
  const { user, setUser } = useAuth();
  const { width } = useWindowDimensions();
  const theme = DASHBOARD_THEMES.staff;
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setError('');
    setLoading(true);

    try {
      setDashboard(await getLmsRequest('staff_dashboard'));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      navigation.replace('Login');
      return;
    }
    loadDashboard();
  }, [loadDashboard, navigation, user]);

  if (!user) return null;

  const menuItems = [
    { label: 'Overview', icon: '⌂', active: true, onPress: () => navigation.navigate('TeacherDashboard') },
    { label: 'Manage courses', icon: '▤', onPress: () => navigation.navigate('StaffWorkspace', { tab: 'Courses' }) },
    { label: 'Teaching workspace', icon: '▦', onPress: () => navigation.navigate('StaffWorkspace') },
    { label: 'Assignments & quizzes', icon: '▣', onPress: () => navigation.navigate('StaffWorkspace', { tab: 'Assignments' }) },
    { label: 'Discussion forums', icon: '◉', onPress: () => navigation.navigate('DiscussionForums') },
    { label: 'Home', icon: '⌂', onPress: () => navigation.navigate('Home') },
    { label: 'Account settings', icon: '⚙', onPress: () => navigation.navigate('AccountSettings') },
  ];
  const wideLayout = width >= 1300;
  const summaryCardStyle = wideLayout ? styles.summaryCardWide : null;
  const shellProps = {
    role: 'Staff',
    user,
    title: 'Staff dashboard',
    subtitle: 'Teaching overview and recent activity',
    menuItems,
    onLogout: () => {
      postLmsRequest('logout', {}).catch((logoutError) => {
        console.error('LMS logout failed:', logoutError);
      });
      setUser(null);
      navigation.replace('Login');
    },
  };

  if (loading && !dashboard) {
    return (
      <DashboardShell {...shellProps}>
        <View style={[styles.centered, styles.flexContent]}>
          <ActivityIndicator size="large" color={LMS_COLORS.cobalt} />
          <Text style={styles.statusText}>Loading your teaching dashboard...</Text>
        </View>
      </DashboardShell>
    );
  }

  if (error && !dashboard) {
    return (
      <DashboardShell {...shellProps}>
        <View style={[styles.centered, styles.flexContent]}>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.refreshButton} onPress={loadDashboard} accessibilityRole="button">
            <Text style={styles.refreshButtonText}>Try again</Text>
          </TouchableOpacity>
        </View>
      </DashboardShell>
    );
  }

  const classes = dashboard?.classes || [];
  const courses = dashboard?.courses || [];
  const students = dashboard?.students || [];
  const quizzes = dashboard?.quizzes || [];
  const assignments = dashboard?.assignments || [];
  const quizResults = dashboard?.quiz_results || [];

  return (
    <DashboardShell {...shellProps}>
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.container, { backgroundColor: theme.ground }]}>
        <View style={styles.actionRow}>
          <View>
            <Text style={[styles.sectionTitle, { color: theme.heading }]}>Teaching overview</Text>
            <Text style={styles.overviewSubtitle}>A snapshot of your classes and activity.</Text>
          </View>
          <TouchableOpacity
            style={[styles.refreshButton, { backgroundColor: theme.primary }, loading && styles.disabledButton]}
            onPress={loadDashboard}
            disabled={loading}
            accessibilityRole="button"
          >
            <Text style={styles.refreshButtonText}>{loading ? 'Refreshing...' : 'Refresh'}</Text>
          </TouchableOpacity>
        </View>

        {error ? <Text style={styles.inlineError}>{error}</Text> : null}

        <View style={styles.summaryGrid}>
          <SummaryCard label="Classes" value={classes.length} style={[summaryCardStyle, { borderTopWidth: 4, borderTopColor: theme.primary }]} />
          <SummaryCard label="Courses" value={courses.length} style={[summaryCardStyle, { borderTopWidth: 4, borderTopColor: theme.primary }]} />
          <SummaryCard label="Students" value={students.length} style={[summaryCardStyle, { borderTopWidth: 4, borderTopColor: theme.primary }]} />
          <SummaryCard label="Quizzes" value={quizzes.length} style={[summaryCardStyle, { borderTopWidth: 4, borderTopColor: theme.primary }]} />
        </View>

        <Section title="My courses" theme={theme}>
          {courses.length ? courses.map((course) => (
            <View key={course.course_id} style={[styles.listCard, { borderLeftWidth: 4, borderLeftColor: theme.primary }]}>
              <Text style={styles.itemTitle}>{course.course_title}</Text>
              <Text style={styles.itemDetail}>
                {course.course_code} · {course.class_name}
                {course.stream ? ` ${course.stream}` : ''}
              </Text>
              <Text style={styles.itemDetail}>
                {course.subject_name} · {course.academic_year} {course.term_name}
              </Text>
            </View>
          )) : <Text style={styles.emptyText}>No courses assigned yet.</Text>}
        </Section>

        <Section title="Recent quiz submissions" theme={theme}>
          {quizResults.length ? quizResults.slice(0, 5).map((result) => (
            <View key={result.attempt_id} style={[styles.listCard, { borderLeftWidth: 4, borderLeftColor: theme.accent }]}>
              <Text style={styles.itemTitle}>{result.first_name} {result.last_name}</Text>
              <Text style={styles.itemDetail}>{result.quiz_title}</Text>
              <Text style={styles.itemDetail}>
                Score: {result.score ?? 'Not graded'} / {result.total_marks}
                {' · '}{result.attempt_status}
              </Text>
            </View>
          )) : <Text style={styles.emptyText}>No quiz submissions yet.</Text>}
        </Section>

        <Section title="Assignments" theme={theme}>
          {assignments.length ? assignments.slice(0, 5).map((assignment) => (
            <View key={assignment.assignment_id} style={[styles.listCard, { borderLeftWidth: 4, borderLeftColor: theme.primary }]}>
              <Text style={styles.itemTitle}>{assignment.title}</Text>
              <Text style={styles.itemDetail}>
                {assignment.course_title} · Due {assignment.due_date}
              </Text>
            </View>
          )) : <Text style={styles.emptyText}>No assignments created yet.</Text>}
        </Section>
      </ScrollView>
    </DashboardShell>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  flexContent: { flex: 1 },
  container: {
    flexGrow: 1,
    padding: 26,
    paddingBottom: 40,
    backgroundColor: LMS_COLORS.ground,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: LMS_COLORS.ground,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryCard: {
    width: '48.5%',
    backgroundColor: LMS_COLORS.surface,
    borderWidth: 1,
    borderColor: LMS_COLORS.line,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  summaryCardWide: { width: '23.8%' },
  summaryValue: {
    color: LMS_COLORS.ink,
    fontSize: 26,
    fontWeight: '800',
  },
  summaryLabel: {
    color: LMS_COLORS.textMuted,
    fontSize: 13,
    marginTop: 4,
  },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 15 },
  sectionTitle: { color: LMS_COLORS.ink, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  overviewSubtitle: { color: LMS_COLORS.textMuted, fontSize: 12, marginTop: 4 },
  section: {
    marginTop: 16,
  },
  sectionTitleText: { color: LMS_COLORS.ink, fontSize: 18, fontWeight: '800', marginBottom: 11 },
  listCard: {
    backgroundColor: LMS_COLORS.surface,
    borderWidth: 1,
    borderColor: LMS_COLORS.line,
    borderRadius: 14,
    padding: 17,
    marginBottom: 10,
  },
  itemTitle: {
    color: LMS_COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 5,
  },
  itemDetail: {
    color: LMS_COLORS.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  emptyText: {
    color: LMS_COLORS.textMuted,
    backgroundColor: LMS_COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: LMS_COLORS.line,
    padding: 15,
    fontSize: 14,
  },
  statusText: {
    color: LMS_COLORS.textMuted,
    marginTop: 12,
  },
  error: {
    color: LMS_COLORS.danger,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 14,
  },
  inlineError: {
    color: LMS_COLORS.danger,
    backgroundColor: LMS_COLORS.dangerTint,
    borderRadius: 10,
    padding: 12,
    fontSize: 12,
    marginBottom: 12,
  },
  refreshButton: {
    backgroundColor: LMS_COLORS.cobalt,
    borderRadius: 9,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  refreshButtonText: {
    color: LMS_COLORS.surface,
    fontWeight: '600',
    fontSize: 13,
  },
  disabledButton: {
    opacity: 0.6,
  },
});
