import React, { useCallback, useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LmsButton, LmsCard, LmsState, LmsText } from '../components/LmsUI';
import { useAuth } from '../services/AuthContext';
import { getLmsRequest, postLmsRequest } from '../services/lmsApi';
import { DASHBOARD_THEMES } from '../components/lmsTheme';

const tabs = ['Overview', 'Courses', 'Students', 'Enrolments', 'Classes', 'Assignments', 'Quizzes', 'Quiz Marks', 'Discussions'];

function emptyQuestion() {
  return {
    question_text: '',
    question_type: 'Multiple Choice',
    marks: '1',
    options: [
      { option_text: '', is_correct: true },
      { option_text: '', is_correct: false },
    ],
  };
}

function emptyQuiz() {
  return {
    course_id: '',
    title: '',
    open_time: '',
    close_time: '',
    duration_minutes: '',
    attempts_allowed: '1',
    questions: [emptyQuestion()],
  };
}

function TextField({ label, value, onChangeText, ...props }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value || ''}
        onChangeText={onChangeText}
        placeholderTextColor="#8792A5"
        {...props}
      />
    </>
  );
}

export default function StaffWorkspaceScreen({ navigation, route }) {
  const { user, setUser } = useAuth();
  const [activeTab, setActiveTab] = useState(route.params?.tab || 'Overview');
  const [data, setData] = useState(null);
  const [courseOptions, setCourseOptions] = useState({ classes: [], subjects: [], terms: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [assignment, setAssignment] = useState({
    course_id: '',
    title: '',
    instructions: '',
    due_date: '',
    max_score: '100',
    allow_late: false,
  });
  const [quiz, setQuiz] = useState(emptyQuiz);
  const [courseForm, setCourseForm] = useState({
    course_title: '',
    course_code: '',
    class_id: '',
    subject_id: '',
    term_id: '',
    description: '',
    status: 'Published',
  });
  const theme = DASHBOARD_THEMES.staff;

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashboard, options] = await Promise.all([
        getLmsRequest('staff_dashboard'),
        getLmsRequest('staff_course_options'),
      ]);
      setData(dashboard);
      setCourseOptions({
        classes: Array.isArray(options.classes) ? options.classes : [],
        subjects: Array.isArray(options.subjects) ? options.subjects : [],
        terms: Array.isArray(options.terms) ? options.terms : [],
      });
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
    const role = String(user.role || '').toLowerCase();
    if (role === 'administrator') {
      navigation.replace('AdminDashboard');
      return;
    }
    if (!['teacher', 'head teacher', 'staff'].includes(role)) {
      navigation.replace('StudentDashboard');
      return;
    }
    loadWorkspace();
  }, [loadWorkspace, navigation, user]);

  useEffect(() => {
    if (tabs.includes(route.params?.tab)) {
      setActiveTab(route.params.tab);
    }
  }, [route.params?.tab]);

  if (!user) return null;
  const courses = (data?.courses || []).filter((course) => (
    Number(course.can_manage) === 1 && course.course_status === 'Published'
  ));
  const enrolments = data?.enrolments || [];
  const assignments = data?.assignments || [];
  const quizzes = data?.quizzes || [];
  const quizResults = data?.quiz_results || [];

  async function submit(endpoint, payload) {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const result = await postLmsRequest(endpoint, payload);
      setMessage(result.message || 'Saved successfully.');
      await loadWorkspace();
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function createAssignment() {
    if (!assignment.course_id || !assignment.title.trim() || !assignment.due_date.trim()) {
      setError('Choose a published course and complete the assignment title and due date.');
      return;
    }
    const saved = await submit('staff_create_assignment', assignment);
    if (saved) {
      setAssignment({ course_id: '', title: '', instructions: '', due_date: '', max_score: '100', allow_late: false });
    }
  }

  async function createCourse() {
    if (!courseForm.course_title.trim() || !courseForm.course_code.trim() ||
        !courseForm.class_id || !courseForm.subject_id || !courseForm.term_id) {
      setError('Complete the course title, code, class, subject, and academic term.');
      return;
    }
    const saved = await submit('staff_create_course', courseForm);
    if (saved) {
      setCourseForm({
        course_title: '',
        course_code: '',
        class_id: '',
        subject_id: '',
        term_id: '',
        description: '',
        status: 'Published',
      });
    }
  }

  async function createQuiz() {
    if (!quiz.course_id || !quiz.title.trim()) {
      setError('Choose a published course and enter a quiz title.');
      return;
    }
    const invalidQuestion = quiz.questions.some((question) => (
      !question.question_text.trim() ||
      question.options.length < 2 ||
      question.options.some((option) => !option.option_text.trim()) ||
      !question.options.some((option) => option.is_correct)
    ));
    if (invalidQuestion) {
      setError('Each quiz question needs text, at least two complete options, and one correct answer.');
      return;
    }
    const saved = await submit('staff_create_quiz', quiz);
    if (saved) setQuiz(emptyQuiz());
  }

  function updateQuestion(index, patch) {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question, questionIndex) => (
        questionIndex === index ? { ...question, ...patch } : question
      )),
    }));
  }

  function updateOption(questionIndex, optionIndex, patch) {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((question, index) => {
        if (index !== questionIndex) return question;
        return {
          ...question,
          options: question.options.map((option, itemIndex) => (
            itemIndex === optionIndex
              ? { ...option, ...patch }
              : patch.is_correct ? { ...option, is_correct: false } : option
          )),
        };
      }),
    }));
  }

  function setQuestionType(index, question_type) {
    updateQuestion(index, {
      question_type,
      options: question_type === 'True or False'
        ? [{ option_text: 'True', is_correct: true }, { option_text: 'False', is_correct: false }]
        : [{ option_text: '', is_correct: true }, { option_text: '', is_correct: false }],
    });
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.ground }]} keyboardShouldPersistTaps="handled">
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Staff dashboard</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.logoutButton, { backgroundColor: theme.primary }]}
          onPress={() => {
            postLmsRequest('logout', {}).catch((logoutError) => {
              console.error('LMS logout failed:', logoutError);
            });
            setUser(null);
            navigation.replace('Login');
          }}
          accessibilityRole="button"
        >
          <Text style={styles.logoutButtonText}>Log out</Text>
        </TouchableOpacity>
      </View>
      <Text style={[styles.title, { color: theme.heading }]}>Teaching workspace</Text>
      <Text style={styles.subtitle}>Manage assigned course activities and review student quiz submissions.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs}>
        {tabs.map((tab) => (
          <TouchableOpacity key={tab} style={[styles.tab, activeTab === tab && styles.activeTab]} onPress={() => {
            if (tab === 'Discussions') {
              navigation.navigate('DiscussionForums');
              return;
            }
            setActiveTab(tab);
            setError('');
            setMessage('');
          }}>
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText, activeTab === tab && { color: '#FFFFFF' }]}>{tab}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.tab} onPress={() => navigation.navigate('AccountSettings')}>
          <Text style={styles.tabText}>Account</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.statusRow}>
        <Text style={styles.sectionTitle}>{activeTab}</Text>
        <TouchableOpacity onPress={loadWorkspace} disabled={loading}><Text style={styles.refresh}>{loading ? 'Loading...' : 'Refresh'}</Text></TouchableOpacity>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {message ? <Text style={styles.success}>{message}</Text> : null}
      <LmsState loading={loading && !data} error={error && !data ? error : ''} onRetry={loadWorkspace} />

      {activeTab === 'Overview' && data ? (
        <>
          <View style={styles.metrics}>
            <Metric label="Classes" value={(data.classes || []).length} />
            <Metric label="Courses" value={courses.length} />
            <Metric label="Students" value={(data.students || []).length} />
            <Metric label="Quizzes" value={quizzes.length} />
          </View>
          <Text style={styles.sectionTitle}>My assigned courses</Text>
          {courses.length ? courses.map((course) => (
            <LmsCard key={course.course_id}>
              <Text style={styles.cardTitle}>{course.course_title}</Text>
              <LmsText>{course.course_code} · {course.class_name}{course.stream ? ` ${course.stream}` : ''}</LmsText>
              <LmsText>{course.subject_name} · {course.academic_year || ''} {course.term_name || ''}</LmsText>
            </LmsCard>
          )) : <LmsText>No published courses are assigned to your staff account.</LmsText>}
          <LmsButton title="Create an assignment" onPress={() => setActiveTab('Assignments')} />
          <LmsButton title="Create a quiz" secondary onPress={() => setActiveTab('Quizzes')} />
        </>
      ) : null}

      {activeTab === 'Courses' ? (
        <>
          <Text style={styles.sectionTitle}>Add a course</Text>
          <LmsCard>
            <TextField label="Course title" value={courseForm.course_title} onChangeText={(value) => setCourseForm((current) => ({ ...current, course_title: value }))} maxLength={120} />
            <TextField label="Course code" value={courseForm.course_code} onChangeText={(value) => setCourseForm((current) => ({ ...current, course_code: value.toUpperCase() }))} maxLength={20} autoCapitalize="characters" />
            <Text style={styles.label}>Class</Text>
            <View style={styles.options}>
              {courseOptions.classes.map((schoolClass) => (
                <TouchableOpacity
                  key={schoolClass.class_id}
                  style={[styles.option, String(courseForm.class_id) === String(schoolClass.class_id) && [styles.selectedOption, { borderColor: theme.primary, backgroundColor: theme.tint }]]}
                  onPress={() => setCourseForm((current) => ({ ...current, class_id: String(schoolClass.class_id), subject_id: '' }))}
                >
                  <Text style={styles.optionText}>{schoolClass.class_name}{schoolClass.stream ? ` · ${schoolClass.stream}` : ''} · {schoolClass.school_level}</Text>
                </TouchableOpacity>
              ))}
              {!courseOptions.classes.length ? <LmsText>No classes are configured. Ask an administrator to add one.</LmsText> : null}
            </View>
            <Text style={styles.label}>Subject</Text>
            <View style={styles.options}>
              {courseOptions.subjects
                .filter((subject) => !courseForm.class_id || courseOptions.classes.find((schoolClass) => String(schoolClass.class_id) === String(courseForm.class_id))?.school_level === subject.school_level)
                .map((subject) => (
                  <TouchableOpacity
                    key={subject.subject_id}
                    style={[styles.option, String(courseForm.subject_id) === String(subject.subject_id) && [styles.selectedOption, { borderColor: theme.primary, backgroundColor: theme.tint }]]}
                    onPress={() => setCourseForm((current) => ({ ...current, subject_id: String(subject.subject_id) }))}
                  >
                    <Text style={styles.optionText}>{subject.subject_name} ({subject.school_level})</Text>
                  </TouchableOpacity>
                ))}
              {!courseOptions.subjects.length ? <LmsText>No subjects are configured. Ask an administrator to add one.</LmsText> : null}
            </View>
            <Text style={styles.label}>Academic term</Text>
            <View style={styles.options}>
              {courseOptions.terms.map((term) => (
                <TouchableOpacity
                  key={term.term_id}
                  style={[styles.option, String(courseForm.term_id) === String(term.term_id) && [styles.selectedOption, { borderColor: theme.primary, backgroundColor: theme.tint }]]}
                  onPress={() => setCourseForm((current) => ({ ...current, term_id: String(term.term_id) }))}
                >
                  <Text style={styles.optionText}>{term.term_name} {term.academic_year}{Number(term.is_current) === 1 ? ' · Current' : ''}</Text>
                </TouchableOpacity>
              ))}
              {!courseOptions.terms.length ? <LmsText>No academic terms are configured. Ask an administrator to add one.</LmsText> : null}
            </View>
            <TextField label="Description (optional)" value={courseForm.description} onChangeText={(value) => setCourseForm((current) => ({ ...current, description: value }))} multiline maxLength={2000} />
            <View style={styles.options}>
              {['Published', 'Draft'].map((status) => (
                <TouchableOpacity
                  key={status}
                  style={[styles.option, courseForm.status === status && [styles.selectedOption, { borderColor: theme.primary, backgroundColor: theme.tint }]]}
                  onPress={() => setCourseForm((current) => ({ ...current, status }))}
                >
                  <Text style={styles.optionText}>{status}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <LmsButton title={saving ? 'Adding course...' : 'Add course'} disabled={saving} onPress={createCourse} />
          </LmsCard>
          <Text style={styles.sectionTitle}>Your courses ({(data?.courses || []).length})</Text>
          {(data?.courses || []).map((course) => (
            <LmsCard key={course.course_id}>
              <Text style={styles.cardTitle}>{course.course_title}</Text>
              <LmsText>{course.course_code} · {course.class_name}{course.stream ? ` ${course.stream}` : ''}</LmsText>
              <LmsText>{course.subject_name} · {course.academic_year} {course.term_name} · {course.course_status}</LmsText>
            </LmsCard>
          ))}
        </>
      ) : null}

      {activeTab === 'Classes' && data ? (
        <>
          <Text style={styles.sectionTitle}>My classes ({(data.classes || []).length})</Text>
          {(data.classes || []).map((schoolClass) => {
            const classStudents = (data.students || []).filter((student) => (
              String(student.class_id) === String(schoolClass.class_id)
            )).length;
            const classCourses = (data.courses || []).filter((course) => (
              String(course.class_id) === String(schoolClass.class_id)
            )).length;
            return (
              <LmsCard key={schoolClass.class_id}>
                <Text style={styles.cardTitle}>{schoolClass.class_name}{schoolClass.stream ? ` · ${schoolClass.stream}` : ''}</Text>
                <LmsText>{schoolClass.school_level || 'School level not set'} · {classStudents} students · {classCourses} courses</LmsText>
                {schoolClass.capacity ? <LmsText>Capacity: {schoolClass.capacity}</LmsText> : null}
              </LmsCard>
            );
          })}
          {!loading && !(data.classes || []).length ? <LmsText>No classes are assigned to your staff account.</LmsText> : null}
        </>
      ) : null}

      {activeTab === 'Students' && data ? (
        <>
          <Text style={styles.sectionTitle}>My students ({(data.students || []).length})</Text>
          {(data.students || []).map((student) => (
            <LmsCard key={student.student_id}>
              <Text style={styles.cardTitle}>{student.first_name} {student.last_name}</Text>
              <LmsText>{student.admission_no || 'No admission number'} · {student.class_name || 'Class not assigned'}{student.stream ? ` ${student.stream}` : ''}</LmsText>
              <LmsText>{student.school_level || 'School level not set'} · {student.username || 'No login linked'}</LmsText>
            </LmsCard>
          ))}
          {!loading && !(data.students || []).length ? <LmsText>No students are assigned to your classes.</LmsText> : null}
        </>
      ) : null}

      {activeTab === 'Enrolments' && data ? (
        <>
          <Text style={styles.sectionTitle}>Course enrolments ({enrolments.length})</Text>
          {enrolments.map((item) => (
            <LmsCard key={item.enrolment_id}>
              <Text style={styles.cardTitle}>{item.first_name} {item.last_name}</Text>
              <LmsText>{item.course_title} · {item.course_code || 'No course code'}</LmsText>
              <LmsText>{item.class_name}{item.stream ? ` · ${item.stream}` : ''} · {Number(item.progress_percent) || 0}% progress</LmsText>
              <LmsText>{item.enrolment_status || 'Unknown'} · Enrolled {item.enrol_date || 'date unavailable'}</LmsText>
            </LmsCard>
          ))}
          {!loading && !enrolments.length ? <LmsText>No course enrolments are available for your courses.</LmsText> : null}
        </>
      ) : null}

      {activeTab === 'Assignments' ? (
        <>
          <Text style={styles.sectionTitle}>Create assignment</Text>
          <LmsCard>
            <Text style={styles.label}>Published course</Text>
            <View style={styles.options}>
              {courses.map((course) => (
                <TouchableOpacity key={course.course_id} style={[styles.option, String(assignment.course_id) === String(course.course_id) && styles.selectedOption]} onPress={() => setAssignment((current) => ({ ...current, course_id: String(course.course_id) }))}>
                  <Text style={styles.optionText}>{course.subject_name || course.course_title} · {course.class_name}</Text>
                </TouchableOpacity>
              ))}
              {!courses.length ? <LmsText>No published courses are assigned to you.</LmsText> : null}
            </View>
            <TextField label="Assignment title" value={assignment.title} onChangeText={(value) => setAssignment((current) => ({ ...current, title: value }))} maxLength={120} />
            <TextField label="Instructions" value={assignment.instructions} onChangeText={(value) => setAssignment((current) => ({ ...current, instructions: value }))} multiline />
            <TextField label="Due date (YYYY-MM-DD HH:MM)" value={assignment.due_date} onChangeText={(value) => setAssignment((current) => ({ ...current, due_date: value }))} placeholder="2026-12-15 17:00" />
            <TextField label="Maximum marks" value={assignment.max_score} onChangeText={(value) => setAssignment((current) => ({ ...current, max_score: value }))} keyboardType="decimal-pad" />
            <TouchableOpacity style={styles.checkbox} onPress={() => setAssignment((current) => ({ ...current, allow_late: !current.allow_late }))}>
              <Text style={styles.optionText}>{assignment.allow_late ? '☑' : '☐'}  Allow late submissions</Text>
            </TouchableOpacity>
            <LmsButton title={saving ? 'Creating...' : 'Create assignment'} disabled={saving || !courses.length} onPress={createAssignment} />
          </LmsCard>
          <Text style={styles.sectionTitle}>Your assignments ({assignments.length})</Text>
          {assignments.map((item) => (
            <LmsCard key={item.assignment_id}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <LmsText>{item.course_title} · Due {item.due_date}</LmsText>
              <LmsText>Maximum marks: {item.max_score} · Late work: {Number(item.allow_late) === 1 ? 'Allowed' : 'Not allowed'}</LmsText>
            </LmsCard>
          ))}
          {!loading && !assignments.length ? <LmsText>No assignments have been created for your courses yet.</LmsText> : null}
        </>
      ) : null}

      {activeTab === 'Quizzes' ? (
        <>
          <Text style={styles.sectionTitle}>Create online quiz</Text>
          <LmsCard>
            <Text style={styles.label}>Published course</Text>
            <View style={styles.options}>
              {courses.map((course) => (
                <TouchableOpacity key={course.course_id} style={[styles.option, String(quiz.course_id) === String(course.course_id) && styles.selectedOption]} onPress={() => setQuiz((current) => ({ ...current, course_id: String(course.course_id) }))}>
                  <Text style={styles.optionText}>{course.course_title} · {course.course_code}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextField label="Quiz title" value={quiz.title} onChangeText={(value) => setQuiz((current) => ({ ...current, title: value }))} maxLength={120} />
            <TextField label="Opens at (YYYY-MM-DD HH:MM, optional)" value={quiz.open_time} onChangeText={(value) => setQuiz((current) => ({ ...current, open_time: value }))} />
            <TextField label="Closes at (YYYY-MM-DD HH:MM, optional)" value={quiz.close_time} onChangeText={(value) => setQuiz((current) => ({ ...current, close_time: value }))} />
            <TextField label="Duration in minutes (optional)" value={quiz.duration_minutes} onChangeText={(value) => setQuiz((current) => ({ ...current, duration_minutes: value }))} keyboardType="number-pad" />
            <TextField label="Attempts allowed" value={quiz.attempts_allowed} onChangeText={(value) => setQuiz((current) => ({ ...current, attempts_allowed: value }))} keyboardType="number-pad" />
          </LmsCard>
          {quiz.questions.map((question, index) => (
            <LmsCard key={index}>
              <Text style={styles.cardTitle}>Question {index + 1}</Text>
              <TextField label="Question text" value={question.question_text} onChangeText={(value) => updateQuestion(index, { question_text: value })} multiline />
              <View style={styles.options}>
                {['Multiple Choice', 'True or False'].map((type) => (
                  <TouchableOpacity key={type} style={[styles.option, question.question_type === type && styles.selectedOption]} onPress={() => setQuestionType(index, type)}>
                    <Text style={styles.optionText}>{type}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextField label="Marks" value={question.marks} onChangeText={(value) => updateQuestion(index, { marks: value })} keyboardType="decimal-pad" />
              {question.options.map((option, optionIndex) => (
                <View key={optionIndex} style={styles.answerRow}>
                  <TouchableOpacity onPress={() => updateOption(index, optionIndex, { is_correct: true })} style={styles.correctToggle}>
                    <Text style={styles.optionText}>{option.is_correct ? '●' : '○'}</Text>
                  </TouchableOpacity>
                  <TextInput
                    style={[styles.input, styles.answerInput]}
                    value={option.option_text}
                    onChangeText={(value) => updateOption(index, optionIndex, { option_text: value })}
                    editable={question.question_type !== 'True or False'}
                    placeholder={`Option ${optionIndex + 1}`}
                    placeholderTextColor="#8792A5"
                  />
                </View>
              ))}
              {question.question_type === 'Multiple Choice' && question.options.length < 6 ? (
                <LmsButton
                  title="Add answer option"
                  secondary
                  onPress={() => updateQuestion(index, { options: [...question.options, { option_text: '', is_correct: false }] })}
                />
              ) : null}
              {quiz.questions.length > 1 ? (
                <TouchableOpacity style={styles.removeButton} onPress={() => setQuiz((current) => ({ ...current, questions: current.questions.filter((_, questionIndex) => questionIndex !== index) }))}>
                  <Text style={styles.removeText}>Remove question</Text>
                </TouchableOpacity>
              ) : null}
            </LmsCard>
          ))}
          {quiz.questions.length < 50 ? <LmsButton title="Add question" secondary onPress={() => setQuiz((current) => ({ ...current, questions: [...current.questions, emptyQuestion()] }))} /> : null}
          <LmsButton title={saving ? 'Creating quiz...' : 'Create quiz'} disabled={saving || !courses.length} onPress={createQuiz} />
          <Text style={styles.sectionTitle}>Your quizzes ({quizzes.length})</Text>
          {quizzes.map((item) => (
            <LmsCard key={item.quiz_id}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <LmsText>{item.course_title} · {item.question_count} questions · {item.total_marks} marks</LmsText>
              <LmsText>{item.open_time || 'Available now'} – {item.close_time || 'No closing time'}</LmsText>
            </LmsCard>
          ))}
        </>
      ) : null}

      {activeTab === 'Quiz Marks' ? (
        <>
          <Text style={styles.sectionTitle}>Completed quiz submissions ({quizResults.length})</Text>
          {quizResults.map((item) => (
            <LmsCard key={item.attempt_id}>
              <Text style={styles.cardTitle}>{item.first_name} {item.last_name}</Text>
              <LmsText>{item.quiz_title} · {item.course_title}</LmsText>
              <LmsText>Score: {item.score ?? 'Not graded'} / {item.total_marks} · Attempt {item.attempt_no}</LmsText>
              <LmsText>{item.submitted_at || item.attempt_status}</LmsText>
            </LmsCard>
          ))}
          {!loading && !quizResults.length ? <LmsText>No completed quiz attempts are available yet.</LmsText> : null}
        </>
      ) : null}
    </ScrollView>
  );
}

function Metric({ label, value }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 18, paddingBottom: 36, backgroundColor: '#EFFAF8' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  back: { alignSelf: 'flex-start', marginBottom: 10, paddingVertical: 5 },
  logoutButton: { borderRadius: 9, paddingVertical: 9, paddingHorizontal: 13 },
  logoutButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  backText: { color: '#087F8C', fontWeight: '700', fontSize: 14 },
  title: { color: '#073B4C', fontSize: 25, fontWeight: 'bold' },
  subtitle: { color: '#596579', fontSize: 14, lineHeight: 21, marginTop: 6, marginBottom: 16 },
  tabs: { flexGrow: 0, marginBottom: 14 },
  tab: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E8F0', borderRadius: 18, paddingVertical: 9, paddingHorizontal: 13, marginRight: 7 },
  activeTab: { backgroundColor: '#087F8C', borderColor: '#087F8C' },
  tabText: { color: '#596579', fontSize: 12, fontWeight: '600' },
  activeTabText: { color: '#FFFFFF' },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { color: '#073B4C', fontSize: 18, fontWeight: 'bold', marginTop: 15, marginBottom: 10 },
  refresh: { color: '#087F8C', fontWeight: '700', padding: 7 },
  error: { color: '#B42318', backgroundColor: '#FDECEA', padding: 12, borderRadius: 8, marginBottom: 10, lineHeight: 19 },
  success: { color: '#16794A', backgroundColor: '#E7F5ED', padding: 12, borderRadius: 8, marginBottom: 10, lineHeight: 19 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginVertical: 6 },
  metric: { width: '48.5%', backgroundColor: '#FFFFFF', borderWidth: 1, borderTopWidth: 4, borderColor: '#D6F4ED', borderRadius: 12, padding: 15, marginBottom: 10 },
  metricValue: { color: '#087F8C', fontSize: 25, fontWeight: 'bold' },
  metricLabel: { color: '#596579', fontSize: 12, marginTop: 4 },
  cardTitle: { color: '#26364D', fontSize: 15, fontWeight: '700', marginBottom: 6 },
  label: { color: '#26364D', fontSize: 13, fontWeight: '600', marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#D8E1EF', backgroundColor: '#FFFFFF', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 10, color: '#172B4D', fontSize: 14, marginBottom: 6 },
  options: { flexDirection: 'row', flexWrap: 'wrap' },
  option: { borderWidth: 1, borderColor: '#D8E1EF', backgroundColor: '#F8FAFD', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10, marginRight: 6, marginBottom: 6 },
  selectedOption: { borderColor: '#087F8C', backgroundColor: '#D6F4ED' },
  optionText: { color: '#26364D', fontSize: 12 },
  checkbox: { paddingVertical: 10 },
  answerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  correctToggle: { padding: 10 },
  answerInput: { flex: 1 },
  removeButton: { alignSelf: 'flex-start', padding: 10 },
  removeText: { color: '#B42318', fontWeight: '700', fontSize: 13 },
});
