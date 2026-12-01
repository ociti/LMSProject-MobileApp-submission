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

function progressOf(course) {
  return Math.min(100, Math.max(0, Number(course.progress_percent) || 0));
}

function SummaryCard({ label, value, detail, theme }) {
  return (
    <View style={[styles.summaryCard, { borderTopColor: theme.primary }]}>
      <Text style={[styles.summaryLabel, { color: theme.primary }]}>{label}</Text>
      <Text style={styles.summaryValue} numberOfLines={2}>{value}</Text>
      <Text style={styles.summaryDetail}>{detail}</Text>
    </View>
  );
}

const actions = [
  { title: 'My Courses', description: 'Open your enrolled subjects.', route: 'MyCourses', icon: '📚' },
  { title: 'Enrol in Courses', description: 'Browse classes and available courses.', route: 'EnrolCourses', icon: '➕' },
  { title: 'Learning Materials', description: 'Find topic notes and study resources.', route: 'LearningMaterials', icon: '📖' },
  { title: 'Assignments & Quizzes', description: 'Review your tasks and take quizzes.', route: 'Activities', icon: '📝' },
  { title: 'Discussion Forums', description: 'Read and join course discussions.', route: 'DiscussionForums', icon: '💬' },
  { title: 'Account Settings', description: 'Update your profile and password.', route: 'AccountSettings', icon: '⚙️' },
];

export default function StudentDashboardScreen({ navigation }) {
  const { user, setUser } = useAuth();
  const { width } = useWindowDimensions();
  const theme = DASHBOARD_THEMES.student;
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCourses = useCallback(async () => {
    const userId = user?.id ?? user?.user_id;
    if (!userId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await getLmsRequest(`my_courses?user_id=${encodeURIComponent(userId)}`);
      setCourses(Array.isArray(result.courses) ? result.courses : []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      navigation.replace('Login');
      return;
    }
    loadCourses();
  }, [loadCourses, navigation, user]);

  if (!user) return null;

  const fullName = user.full_name || user.username || 'Student';
  const firstName = fullName.trim().split(/\s+/)[0];
  const progress = courses.length
    ? Math.round(courses.reduce((total, course) => total + progressOf(course), 0) / courses.length)
    : 0;
  const activeCourse = [...courses]
    .filter((course) => progressOf(course) < 100)
    .sort((first, second) => progressOf(second) - progressOf(first))[0];
  const termCourse = courses.find((course) => course.term_name || course.academic_year);
  const classSummary = [...new Set(courses.map((course) => (
    [course.class_name, course.stream].filter(Boolean).join(' · ')
  )).filter(Boolean))];
  const statuses = [...new Set(courses.map((course) => course.enrolment_status).filter(Boolean))];
  const wideLayout = width >= 1200;
  const menuItems = [
    { label: 'Overview', icon: '⌂', active: true, onPress: () => navigation.navigate('StudentDashboard') },
    { label: 'My courses', icon: '▤', onPress: () => navigation.navigate('MyCourses') },
    { label: 'Enrol in courses', icon: '＋', onPress: () => navigation.navigate('EnrolCourses') },
    { label: 'Learning materials', icon: '▧', onPress: () => navigation.navigate('LearningMaterials') },
    { label: 'Assignments & quizzes', icon: '▣', onPress: () => navigation.navigate('Activities') },
    { label: 'Discussion forums', icon: '◉', onPress: () => navigation.navigate('DiscussionForums') },
    { label: 'Home', icon: '⌂', onPress: () => navigation.navigate('Home') },
    { label: 'Account settings', icon: '⚙', onPress: () => navigation.navigate('AccountSettings') },
  ];

  return (
    <DashboardShell
      role="Student"
      user={user}
      title="Student dashboard"
      subtitle="Your learning space"
      menuItems={menuItems}
      onLogout={() => {
        postLmsRequest('logout', {}).catch((logoutError) => {
          console.error('LMS logout failed:', logoutError);
        });
        setUser(null);
        navigation.replace('Login');
      }}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.container, { backgroundColor: theme.ground }]}>
        <View style={[styles.hero, { backgroundColor: theme.primary, borderLeftColor: theme.accent }]}>
          <Text style={styles.eyebrow}>MY LEARNING SPACE</Text>
          <Text style={styles.title}>Welcome back, {firstName}</Text>
          <Text style={styles.subtitle}>Your courses, learning resources, and school activities in one place.</Text>
          {activeCourse ? (
            <TouchableOpacity
              style={styles.heroButton}
              onPress={() => navigation.navigate('CourseDetails', { courseId: activeCourse.course_id })}
              accessibilityRole="button"
            >
              <Text style={styles.heroButtonText}>Continue learning</Text>
              <Text style={styles.heroCourse}>{activeCourse.subject_name || activeCourse.course_title}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {loading ? (
          <View style={styles.statusRow}><ActivityIndicator color={LMS_COLORS.cobalt} /><Text style={styles.statusText}>Loading your learning overview...</Text></View>
        ) : error ? (
          <View style={styles.notice}>
            <Text style={styles.error}>{error}</Text>
            <TouchableOpacity onPress={loadCourses} accessibilityRole="button"><Text style={styles.link}>Try again</Text></TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Term overview</Text>
            <Text style={styles.sectionSubtitle}>A summary of your class, subjects, and progress.</Text>
          </View>
          {!loading ? <Text style={styles.courseCount}>{courses.length} subjects</Text> : null}
        </View>
        <View style={styles.summaryGrid}>
        <SummaryCard theme={theme} label="Term" value={termCourse?.term_name || 'Current term'} detail={termCourse?.academic_year || 'Enrolment snapshot'} />
        <SummaryCard theme={theme} label="Class" value={classSummary.join(', ') || user.class_name || 'Not provided'} detail={classSummary.length > 1 ? 'Assigned classes' : 'Your enrolled class'} />
        <SummaryCard theme={theme} label="Status" value={statuses.join(', ') || 'Enrolled'} detail={`${courses.length} subjects this term`} />
        <SummaryCard theme={theme} label="Overall progress" value={`${progress}%`} detail="Across your enrolled subjects" />
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Your subjects</Text>
            <Text style={styles.sectionSubtitle}>{courses.length} enrolled subjects</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MyCourses')} accessibilityRole="button">
            <Text style={styles.link}>View all courses</Text>
          </TouchableOpacity>
        </View>
        {courses.map((course) => {
          const courseProgress = progressOf(course);
          const subjectName = course.subject_name || course.course_title || 'Untitled subject';
          return (
            <TouchableOpacity
              key={course.course_id}
              style={[styles.subjectCard, { borderLeftColor: theme.primary }]}
              onPress={() => navigation.navigate('CourseDetails', { courseId: course.course_id })}
              accessibilityRole="button"
            >
              <View style={styles.subjectHeading}>
                <View style={styles.subjectCopy}>
                  <Text style={styles.subjectTitle}>{subjectName}</Text>
                  <Text style={styles.subjectDetail}>{course.course_code || 'Subject'}{course.class_name ? ` · ${course.class_name}` : ''}</Text>
                </View>
                <Text style={styles.subjectStatus}>{course.enrolment_status || 'Enrolled'}</Text>
              </View>
              <View style={styles.progressHeading}>
                <Text style={styles.subjectDetail}>Progress</Text>
                <Text style={styles.progressValue}>{courseProgress}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${courseProgress}%`, backgroundColor: theme.primary }]} />
              </View>
            </TouchableOpacity>
          );
        })}
        {!loading && !error && !courses.length ? (
          <View style={styles.emptyCard}>
            <Text style={styles.subjectTitle}>No current enrolments</Text>
            <Text style={styles.subjectDetail}>Enrol in a class and its subjects to see your term summary here.</Text>
            <TouchableOpacity onPress={() => navigation.navigate('EnrolCourses')} accessibilityRole="button">
              <Text style={styles.link}>Browse enrolments</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Your learning tools</Text>
            <Text style={styles.sectionSubtitle}>Everything you need for this term.</Text>
          </View>
        </View>

        <View style={styles.actionGrid}>
          {actions.map((action) => (
            <TouchableOpacity
              key={action.route}
              style={[styles.actionCard, { borderLeftColor: theme.primary }, wideLayout && styles.actionCardWide]}
              onPress={() => navigation.navigate(action.route)}
              accessibilityRole="button"
            >
              <Text style={[styles.actionIcon, { backgroundColor: theme.tint }]}>{action.icon}</Text>
              <View style={styles.actionCopy}>
                <Text style={styles.actionTitle}>{action.title}</Text>
                <Text style={styles.actionDescription}>{action.description}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </DashboardShell>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  container: { flexGrow: 1, padding: 26, paddingBottom: 40, backgroundColor: LMS_COLORS.ground },
  hero: { backgroundColor: LMS_COLORS.cobalt, borderRadius: 20, borderLeftWidth: 5, borderLeftColor: LMS_COLORS.sun, padding: 28, marginBottom: 18 },
  eyebrow: { color: '#DCE3FF', fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 10 },
  title: { color: LMS_COLORS.surface, fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginBottom: 8 },
  subtitle: { color: '#E8EBFF', fontSize: 14, lineHeight: 21 },
  heroButton: { alignSelf: 'flex-start', backgroundColor: LMS_COLORS.surface, borderRadius: 10, paddingVertical: 11, paddingHorizontal: 15, marginTop: 18 },
  heroButtonText: { color: LMS_COLORS.ink, fontWeight: '800', fontSize: 13 },
  heroCourse: { color: LMS_COLORS.textMuted, fontSize: 12, marginTop: 3 },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 16 },
  summaryCard: { width: '48.8%', backgroundColor: LMS_COLORS.surface, padding: 16, borderRadius: 14, borderWidth: 1, borderTopWidth: 4, borderColor: LMS_COLORS.line, marginBottom: 10 },
  summaryLabel: { color: LMS_COLORS.textMuted, fontSize: 11, marginBottom: 7 },
  summaryValue: { color: LMS_COLORS.ink, fontSize: 18, fontWeight: '800' },
  summaryDetail: { color: LMS_COLORS.textMuted, fontSize: 11, marginTop: 5 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 13 },
  sectionTitle: { color: LMS_COLORS.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.2 },
  sectionSubtitle: { color: LMS_COLORS.textMuted, fontSize: 12, marginTop: 3 },
  courseCount: { color: LMS_COLORS.cobaltDeep, backgroundColor: LMS_COLORS.cobaltTint, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6, fontSize: 11, fontWeight: '700' },
  subjectCard: { backgroundColor: LMS_COLORS.surface, borderRadius: 13, borderWidth: 1, borderLeftWidth: 4, borderColor: LMS_COLORS.line, padding: 15, marginBottom: 10 },
  subjectHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 12 },
  subjectCopy: { flex: 1 },
  subjectTitle: { color: LMS_COLORS.text, fontSize: 14, fontWeight: '700' },
  subjectDetail: { color: LMS_COLORS.textMuted, fontSize: 11, lineHeight: 17, marginTop: 4 },
  subjectStatus: { color: LMS_COLORS.cobaltDeep, fontSize: 10, fontWeight: '700', backgroundColor: LMS_COLORS.cobaltTint, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 5 },
  progressHeading: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  progressValue: { color: LMS_COLORS.text, fontSize: 11, fontWeight: '700' },
  progressTrack: { height: 7, borderRadius: 4, backgroundColor: LMS_COLORS.line, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: LMS_COLORS.cobalt },
  emptyCard: { backgroundColor: LMS_COLORS.surface, borderRadius: 13, borderWidth: 1, borderColor: LMS_COLORS.line, padding: 16, marginBottom: 18 },
  link: { color: LMS_COLORS.cobaltDeep, fontSize: 12, fontWeight: '700' },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  actionCard: { width: '100%', flexDirection: 'row', alignItems: 'center', backgroundColor: LMS_COLORS.surface, borderRadius: 13, borderWidth: 1, borderLeftWidth: 4, borderColor: LMS_COLORS.line, padding: 15, marginBottom: 11 },
  actionCardWide: { width: '48.8%' },
  actionIcon: { width: 43, height: 43, textAlign: 'center', textAlignVertical: 'center', backgroundColor: LMS_COLORS.sunTint, borderRadius: 12, fontSize: 22, marginRight: 13, overflow: 'hidden' },
  actionCopy: { flex: 1, minWidth: 0 },
  actionTitle: { color: LMS_COLORS.text, fontSize: 14, fontWeight: '700', marginBottom: 4 },
  actionDescription: { color: LMS_COLORS.textMuted, fontSize: 11, lineHeight: 17 },
  chevron: { color: LMS_COLORS.cobalt, fontSize: 25, paddingLeft: 8 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  statusText: { color: LMS_COLORS.textMuted, marginLeft: 10, fontSize: 12 },
  notice: { backgroundColor: LMS_COLORS.surface, borderWidth: 1, borderColor: LMS_COLORS.dangerTint, borderRadius: 12, padding: 15, marginBottom: 16 },
  error: { color: LMS_COLORS.danger, fontSize: 12, marginBottom: 8, lineHeight: 18 },
  link: { color: LMS_COLORS.cobaltDeep, fontWeight: '700' },
});
