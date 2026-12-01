import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { LmsButton, LmsCard, LmsSection, LmsState, LmsText, PageFrame } from '../components/LmsUI';
import { useAuth } from '../services/AuthContext';
import { API_BASE_URL, getLmsRequest, postLmsRequest } from '../services/lmsApi';

function useCurrentUser(navigation, studentOnly = false) {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) navigation.replace('Login');
    else if (studentOnly && String(user.role || '').toLowerCase() !== 'student') {
      const role = String(user.role || '').toLowerCase();
      navigation.replace(role === 'administrator' ? 'AdminDashboard' : 'TeacherDashboard');
    }
  }, [navigation, studentOnly, user]);
  return studentOnly && user && String(user.role || '').toLowerCase() !== 'student' ? null : user;
}

function courseName(course) {
  return course.subject_name || course.course_title || 'Course';
}

export function MyCoursesScreen({ navigation }) {
  const user = useCurrentUser(navigation, true);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const userId = user?.id ?? user?.user_id;

  const loadCourses = useCallback(async () => {
    if (!userId) return;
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
  }, [userId]);

  useEffect(() => { loadCourses(); }, [loadCourses]);
  if (!user) return null;

  return (
    <PageFrame title="My Courses" subtitle="Your enrolled subjects and learning progress." navigation={navigation}>
      <LmsState loading={loading} error={error} empty={!loading && !error && !courses.length ? 'You are not enrolled in any courses yet.' : ''} onRetry={loadCourses} />
      {courses.map((course) => {
        const progress = Math.min(100, Math.max(0, Number(course.progress_percent) || 0));
        return (
          <LmsCard key={course.course_id}>
            <LmsText style={styles.code}>{course.course_code || 'SUBJECT'} · {course.enrolment_status || 'Enrolled'}</LmsText>
            <Text style={styles.cardTitle}>{courseName(course)}</Text>
            <LmsText>{course.course_title}{course.class_name ? ` · ${course.class_name}` : ''}</LmsText>
            <View style={styles.progressLabel}><LmsText>Learning progress</LmsText><Text style={styles.code}>{progress}%</Text></View>
            <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progress}%` }]} /></View>
            <LmsButton title="Open course" onPress={() => navigation.navigate('CourseDetails', { courseId: course.course_id })} />
          </LmsCard>
        );
      })}
      {!loading && !error && courses.length === 0 ? <LmsButton title="Browse courses" onPress={() => navigation.navigate('EnrolCourses')} /> : null}
    </PageFrame>
  );
}

export function CourseDetailsScreen({ navigation, route }) {
  const user = useCurrentUser(navigation, true);
  const [course, setCourse] = useState(null);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const userId = user?.id ?? user?.user_id;
  const courseId = route.params?.courseId;

  const loadCourse = useCallback(async () => {
    if (!userId || !courseId) return;
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({ course_id: String(courseId), user_id: String(userId) });
      const result = await getLmsRequest(`course_details?${query}`);
      setCourse(result.course || null);
      setTopics(Array.isArray(result.topics) ? result.topics.map((topic) => ({
        ...topic,
        resources: Array.isArray(topic.resources) ? topic.resources : [],
      })) : []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [courseId, userId]);

  useEffect(() => { loadCourse(); }, [loadCourse]);
  if (!user) return null;

  async function openResource(resource) {
    const resourcePath = resource.external_url || resource.file_path;
    if (!resourcePath) return;
    const url = /^https?:\/\//i.test(resourcePath)
      ? resourcePath
      : `${API_BASE_URL}/${String(resourcePath).replace(/^\/+/, '')}`;
    try {
      await Linking.openURL(url);
    } catch (openError) {
      Alert.alert('Unable to open resource', openError.message || 'Check the resource URL and try again.');
    }
  }

  return (
    <PageFrame title={course?.course_title || 'Course Details'} subtitle={course?.description || 'Course topics and study resources.'} navigation={navigation}>
      <LmsState loading={loading} error={error} empty={!loading && !error && !course ? 'Course not found.' : ''} onRetry={loadCourse} />
      {!loading && !error && course ? (
        <>
          <LmsCard>
            <LmsText style={styles.code}>{course.course_code} · {course.school_level}</LmsText>
            <Text style={styles.cardTitle}>{course.subject_name || course.course_title}</Text>
            <LmsText>{course.class_name || ''}</LmsText>
            <LmsButton title="Open discussion forum" secondary onPress={() => navigation.navigate('DiscussionForums', { courseId: course.course_id })} />
          </LmsCard>
          <LmsSection title={`Course topics (${topics.length})`}>
            {topics.length ? topics.map((topic) => (
              <LmsCard key={topic.topic_id}>
                <Text style={styles.cardTitle}>{topic.sequence_no ? `${topic.sequence_no}. ` : ''}{topic.topic_title}</Text>
                {topic.objectives ? <LmsText>{topic.objectives}</LmsText> : null}
                <LmsSection title="Learning materials">
                  {topic.resources.length ? topic.resources.map((resource) => (
                    <TouchableOpacity key={resource.resource_id} style={styles.resource} onPress={() => openResource(resource)}>
                      <View style={styles.resourceCopy}>
                        <Text style={styles.resourceTitle}>{resource.title}</Text>
                        <LmsText>{resource.resource_type || 'Resource'}{resource.file_size_kb ? ` · ${resource.file_size_kb} KB` : ''}</LmsText>
                      </View>
                      <Text style={styles.linkText}>Open ↗</Text>
                    </TouchableOpacity>
                  )) : <LmsText>No resources have been added to this topic yet.</LmsText>}
                </LmsSection>
              </LmsCard>
            )) : <LmsText>No published topics have been added yet.</LmsText>}
          </LmsSection>
        </>
      ) : null}
    </PageFrame>
  );
}

export function EnrolCoursesScreen({ navigation }) {
  const user = useCurrentUser(navigation, true);
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const userId = user?.id ?? user?.user_id;

  const loadClasses = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const result = await getLmsRequest(`browse_courses?user_id=${encodeURIComponent(userId)}`);
      setClasses(Array.isArray(result.classes) ? result.classes : []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { loadClasses(); }, [loadClasses]);
  if (!user) return null;

  async function chooseSubject(subject) {
    setSelectedSubject(subject);
    setCourses([]);
    setMessage('');
    setError('');
    setLoading(true);
    try {
      const query = new URLSearchParams({
        user_id: String(userId),
        class_id: String(selectedClass.class_id),
        subject_id: String(subject.subject_id),
      });
      const result = await getLmsRequest(`available_courses?${query}`);
      setCourses(Array.isArray(result.courses) ? result.courses : []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function enrol(course) {
    setWorking(true);
    setError('');
    setMessage('');
    try {
      const result = await postLmsRequest('enrol_course', {
        user_id: userId,
        class_id: selectedClass.class_id,
        course_id: course.course_id,
      });
      setMessage(result.message || 'You have enrolled in this course.');
      await chooseSubject(selectedSubject);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setWorking(false);
    }
  }

  return (
    <PageFrame title="Enrol in Courses" subtitle="Choose a class and subject to browse published courses." navigation={navigation}>
      <LmsState loading={loading && !classes.length} error={error && !classes.length ? error : ''} onRetry={loadClasses} />
      {message ? <LmsCard><LmsText style={styles.success}>{message}</LmsText></LmsCard> : null}
      {error && classes.length ? <LmsCard><LmsText style={styles.error}>{error}</LmsText></LmsCard> : null}
      <LmsSection title="Choose a class">
        {classes.map((schoolClass) => (
          <TouchableOpacity
            key={schoolClass.class_id}
            style={[styles.choice, String(selectedClass?.class_id) === String(schoolClass.class_id) && styles.choiceSelected]}
            onPress={() => {
              setSelectedClass(schoolClass);
              setSelectedSubject(null);
              setCourses([]);
              setMessage('');
              setError('');
            }}
          >
            <Text style={styles.choiceTitle}>{schoolClass.class_name}{schoolClass.stream ? ` · ${schoolClass.stream}` : ''}</Text>
            <Text style={styles.choiceDescription}>{schoolClass.school_level || ''}</Text>
          </TouchableOpacity>
        ))}
        {!loading && !classes.length && !error ? <LmsText>No classes are currently available.</LmsText> : null}
      </LmsSection>
      {selectedClass ? (
        <LmsSection title="Choose a subject">
          {(selectedClass.subjects || []).map((subject) => (
            <LmsButton
              key={subject.subject_id}
              title={subject.subject_name}
              secondary={String(selectedSubject?.subject_id) !== String(subject.subject_id)}
              onPress={() => chooseSubject(subject)}
            />
          ))}
          {!(selectedClass.subjects || []).length ? <LmsText>No subjects are available for this class.</LmsText> : null}
        </LmsSection>
      ) : null}
      {selectedSubject ? (
        <LmsSection title="Available courses">
          <LmsState loading={loading} error={error} empty={!loading && !error && !courses.length ? 'No published courses were found for this subject.' : ''} />
          {courses.map((course) => (
            <LmsCard key={course.course_id}>
              <LmsText style={styles.code}>{course.course_code}</LmsText>
              <Text style={styles.cardTitle}>{course.course_title}</Text>
              <LmsText>{course.description || 'No description available yet.'}</LmsText>
              <LmsButton
                title={Number(course.is_enrolled) === 1 ? 'Already enrolled' : working ? 'Enrolling...' : 'Enrol now'}
                disabled={working || Number(course.is_enrolled) === 1}
                onPress={() => enrol(course)}
              />
            </LmsCard>
          ))}
        </LmsSection>
      ) : null}
    </PageFrame>
  );
}

export function LearningMaterialsScreen({ navigation }) {
  const user = useCurrentUser(navigation, true);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const userId = user?.id ?? user?.user_id;

  const loadMaterials = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const coursesResult = await getLmsRequest(`my_courses?user_id=${encodeURIComponent(userId)}`);
      const courses = Array.isArray(coursesResult.courses) ? coursesResult.courses : [];
      const details = await Promise.all(courses.map(async (course) => {
        const query = new URLSearchParams({ course_id: String(course.course_id), user_id: String(userId) });
        const result = await getLmsRequest(`course_details?${query}`);
        return {
          course: result.course || course,
          topics: Array.isArray(result.topics) ? result.topics : [],
        };
      }));
      setGroups(details);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { loadMaterials(); }, [loadMaterials]);
  if (!user) return null;

  async function openResource(resource) {
    const path = resource.external_url || resource.file_path;
    if (!path) return;
    const url = /^https?:\/\//i.test(path) ? path : `${API_BASE_URL}/${String(path).replace(/^\/+/, '')}`;
    try {
      await Linking.openURL(url);
    } catch (openError) {
      Alert.alert('Unable to open resource', openError.message || 'Check the resource URL and try again.');
    }
  }

  return (
    <PageFrame title="Learning Materials" subtitle="Notes and resources from your enrolled subjects." navigation={navigation}>
      <LmsState loading={loading} error={error} empty={!loading && !error && !groups.length ? 'Enrol in a course to find its learning materials here.' : ''} onRetry={loadMaterials} />
      {groups.map((group) => (
        <LmsSection key={group.course.course_id} title={courseName(group.course)}>
          {group.topics.length ? group.topics.map((topic) => (
            <LmsCard key={topic.topic_id}>
              <Text style={styles.cardTitle}>{topic.sequence_no ? `${topic.sequence_no}. ` : ''}{topic.topic_title}</Text>
              {topic.objectives ? <LmsText>{topic.objectives}</LmsText> : null}
              {topic.resources?.length ? topic.resources.map((resource) => (
                <TouchableOpacity key={resource.resource_id} style={styles.resource} onPress={() => openResource(resource)}>
                  <View style={styles.resourceCopy}><Text style={styles.resourceTitle}>{resource.title}</Text><LmsText>{resource.resource_type || 'Resource'}</LmsText></View>
                  <Text style={styles.linkText}>Open ↗</Text>
                </TouchableOpacity>
              )) : <LmsText>No materials in this topic yet.</LmsText>}
            </LmsCard>
          )) : <LmsText>No published topics or materials have been added yet.</LmsText>}
        </LmsSection>
      ))}
    </PageFrame>
  );
}

const styles = StyleSheet.create({
  code: { color: '#245BB5', fontSize: 12, fontWeight: '700', marginBottom: 6 },
  cardTitle: { color: '#26364D', fontSize: 16, fontWeight: '700', marginBottom: 7 },
  progressLabel: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, marginBottom: 6 },
  progressTrack: { height: 7, borderRadius: 6, backgroundColor: '#E7EEF9', overflow: 'hidden' },
  progressFill: { height: 7, backgroundColor: '#245BB5', borderRadius: 6 },
  resource: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#E8EDF4' },
  resourceCopy: { flex: 1, paddingRight: 10 },
  resourceTitle: { color: '#26364D', fontSize: 14, fontWeight: '600', marginBottom: 3 },
  linkText: { color: '#245BB5', fontWeight: '700', fontSize: 13 },
  choice: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E8F0', borderRadius: 10, padding: 13, marginBottom: 8 },
  choiceSelected: { borderColor: '#245BB5', backgroundColor: '#E7EEF9' },
  choiceTitle: { color: '#26364D', fontSize: 14, fontWeight: '700' },
  choiceDescription: { color: '#596579', fontSize: 12, marginTop: 4 },
  success: { color: '#16794A' },
  error: { color: '#B42318' },
});
