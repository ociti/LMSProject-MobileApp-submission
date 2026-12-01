import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LmsButton, LmsCard, LmsSection, LmsState, LmsText, PageFrame } from '../components/LmsUI';
import { useAuth } from '../services/AuthContext';
import { getLmsRequest, postLmsRequest } from '../services/lmsApi';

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

function formatDate(value) {
  if (!value) return 'Not specified';
  const date = new Date(String(value).replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

export function ActivitiesScreen({ navigation }) {
  const user = useCurrentUser(navigation, true);
  const [assignments, setAssignments] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const userId = user?.id ?? user?.user_id;

  const loadActivities = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const [assignmentResult, quizResult] = await Promise.all([
        getLmsRequest(`assignments?user_id=${encodeURIComponent(userId)}`),
        getLmsRequest(`quizzes?user_id=${encodeURIComponent(userId)}`),
      ]);
      setAssignments(Array.isArray(assignmentResult.assignments) ? assignmentResult.assignments : []);
      setQuizzes(Array.isArray(quizResult.quizzes) ? quizResult.quizzes : []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { loadActivities(); }, [loadActivities]);
  if (!user) return null;

  function quizStatus(quiz) {
    const now = Date.now();
    const opens = quiz.open_time ? new Date(String(quiz.open_time).replace(' ', 'T')).getTime() : null;
    const closes = quiz.close_time ? new Date(String(quiz.close_time).replace(' ', 'T')).getTime() : null;
    if (opens && opens > now) return 'Upcoming';
    if (closes && closes < now) return 'Closed';
    return 'Available';
  }

  return (
    <PageFrame title="Assignments & Quizzes" subtitle="Review school tasks and take available assessments." navigation={navigation}>
      <LmsState loading={loading} error={error} onRetry={loadActivities} />
      {!loading && !error ? (
        <>
          <LmsSection title={`Assignments (${assignments.length})`}>
            {assignments.length ? assignments.map((item) => (
              <LmsCard key={item.assignment_id}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <LmsText>Course: {item.course_title || 'Course'}</LmsText>
                <LmsText>{item.instructions || 'No instructions provided.'}</LmsText>
                <LmsText>Due: {formatDate(item.due_date)}</LmsText>
                <LmsText>Maximum marks: {item.max_score ?? 'Not specified'}</LmsText>
              </LmsCard>
            )) : <LmsText>No assignments available.</LmsText>}
          </LmsSection>
          <LmsSection title={`Quizzes (${quizzes.length})`}>
            {quizzes.length ? quizzes.map((quiz) => {
              const status = quizStatus(quiz);
              return (
                <LmsCard key={quiz.quiz_id}>
                  <Text style={styles.cardTitle}>{quiz.title}</Text>
                  <LmsText>Course: {quiz.course_title || 'Course'}</LmsText>
                  <LmsText>Duration: {quiz.duration_minutes ? `${quiz.duration_minutes} minutes` : 'No time limit'}</LmsText>
                  <LmsText>Total marks: {quiz.total_marks ?? 'Not specified'}</LmsText>
                  <LmsText>Attempts allowed: {quiz.attempts_allowed ?? 'Not specified'}</LmsText>
                  <LmsText>Opens: {formatDate(quiz.open_time)}</LmsText>
                  <LmsText>Closes: {formatDate(quiz.close_time)}</LmsText>
                  <Text style={styles.status}>{status}</Text>
                  {status === 'Available' ? (
                    <LmsButton title="Attempt quiz" onPress={() => navigation.navigate('QuizAttempt', { quizId: quiz.quiz_id })} />
                  ) : null}
                </LmsCard>
              );
            }) : <LmsText>No quizzes available.</LmsText>}
          </LmsSection>
        </>
      ) : null}
    </PageFrame>
  );
}

export function QuizAttemptScreen({ navigation, route }) {
  const user = useCurrentUser(navigation, true);
  const userId = user?.id ?? user?.user_id;
  const quizId = route.params?.quizId;
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [attemptId, setAttemptId] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const started = useRef(false);
  const submitLock = useRef(false);

  useEffect(() => {
    if (!userId || !quizId || started.current) {
      if (!userId || !quizId) {
        setError('Your login or quiz information is missing.');
        setLoading(false);
      }
      return;
    }
    started.current = true;
    async function startQuiz() {
      try {
        const query = new URLSearchParams({ user_id: String(userId), quiz_id: String(quizId) });
        const questionResult = await getLmsRequest(`quiz_questions?${query}`);
        const quizQuestions = Array.isArray(questionResult.questions) ? questionResult.questions : [];
        if (!quizQuestions.length) throw new Error('This quiz has no questions yet.');
        setQuiz(questionResult.quiz);
        setQuestions(quizQuestions);
        const attempt = await postLmsRequest('start_quiz', { user_id: userId, quiz_id: Number(quizId) });
        setAttemptId(attempt.attempt_id);
        if (attempt.duration_minutes !== null && attempt.duration_minutes !== undefined) {
          setSecondsLeft(Number(attempt.duration_minutes) * 60);
        }
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setLoading(false);
      }
    }
    startQuiz();
  }, [quizId, userId]);

  const submitQuiz = useCallback(async (automatic = false) => {
    if (submitLock.current || !attemptId || !userId) return;
    submitLock.current = true;
    setSubmitting(true);
    setError('');
    try {
      const submittedAnswers = questions
        .filter((question) => answers[question.question_id])
        .map((question) => ({
          question_id: question.question_id,
          option_id: answers[question.question_id],
        }));
      const submitted = await postLmsRequest('submit_quiz', {
        user_id: userId,
        attempt_id: attemptId,
        answers: submittedAnswers,
      });
      setResult(submitted);
    } catch (requestError) {
      submitLock.current = false;
      setError(automatic ? `Time is up, but your submission failed: ${requestError.message}` : requestError.message);
    } finally {
      setSubmitting(false);
    }
  }, [answers, attemptId, questions, userId]);

  useEffect(() => {
    if (secondsLeft === null || loading || !attemptId || result) return undefined;
    if (secondsLeft <= 0) {
      submitQuiz(true);
      return undefined;
    }
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [attemptId, loading, result, secondsLeft, submitQuiz]);

  if (!user) return null;
  const timeLabel = secondsLeft === null
    ? ''
    : `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`;

  return (
    <PageFrame title={result ? 'Quiz Submitted' : quiz?.title || 'Online Assessment'} subtitle={result ? 'Your answers have been saved.' : quiz ? `${questions.length} questions · ${quiz.total_marks} marks${timeLabel ? ` · ${timeLabel} remaining` : ''}` : ''} navigation={navigation}>
      <LmsState loading={loading} error={error && !quiz ? error : ''} />
      {error && quiz ? <LmsCard><LmsText style={styles.error}>{error}</LmsText></LmsCard> : null}
      {result ? (
        <LmsCard>
          <Text style={styles.resultTitle}>Your score</Text>
          <Text style={styles.score}>{Number(result.score).toFixed(2)} / {Number(quiz?.total_marks || 0).toFixed(2)}</Text>
          <LmsText>{result.message}</LmsText>
          <LmsButton title="Back to assignments" onPress={() => navigation.navigate('Activities')} />
        </LmsCard>
      ) : !loading && quiz ? (
        <>
          <LmsText style={styles.instructions}>Select one answer for each question. Unanswered questions receive zero marks.</LmsText>
          {questions.map((question, index) => (
            <LmsCard key={question.question_id}>
              <Text style={styles.questionCount}>Question {index + 1} · {question.marks} marks</Text>
              <Text style={styles.question}>{question.question_text}</Text>
              {(question.options || []).map((option) => {
                const selected = Number(answers[question.question_id]) === Number(option.option_id);
                return (
                  <TouchableOpacity
                    key={option.option_id}
                    style={[styles.answerOption, selected && styles.selectedAnswer]}
                    onPress={() => setAnswers((current) => ({ ...current, [question.question_id]: option.option_id }))}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                  >
                    <Text style={[styles.answerText, selected && styles.selectedAnswerText]}>{selected ? '◉ ' : '○ '}{option.option_text}</Text>
                  </TouchableOpacity>
                );
              })}
            </LmsCard>
          ))}
          <LmsButton
            title={submitting ? 'Submitting...' : `Submit quiz (${Object.keys(answers).length}/${questions.length} answered)`}
            disabled={submitting || !attemptId}
            onPress={() => Alert.alert('Submit quiz?', 'Are you sure you want to submit your answers?', [
              { text: 'Keep working', style: 'cancel' },
              { text: 'Submit', onPress: () => submitQuiz(false) },
            ])}
          />
        </>
      ) : null}
    </PageFrame>
  );
}

export function DiscussionForumsScreen({ navigation, route }) {
  const user = useCurrentUser(navigation);
  const userId = user?.id ?? user?.user_id;
  const [forums, setForums] = useState([]);
  const [selectedForum, setSelectedForum] = useState(null);
  const [posts, setPosts] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const courseId = route.params?.courseId;

  const loadForums = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({ user_id: String(userId) });
      if (courseId) query.set('course_id', String(courseId));
      const result = await getLmsRequest(`forums?${query}`);
      setForums(Array.isArray(result.forums) ? result.forums : []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [courseId, userId]);

  const loadPosts = useCallback(async (forum) => {
    if (!userId || !forum) return;
    setError('');
    try {
      const query = new URLSearchParams({ user_id: String(userId), thread_id: String(forum.thread_id) });
      const result = await getLmsRequest(`forum_posts?${query}`);
      setPosts(Array.isArray(result.posts) ? result.posts : []);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [userId]);

  useEffect(() => { loadForums(); }, [loadForums]);
  useEffect(() => {
    if (!selectedForum) return undefined;
    loadPosts(selectedForum);
    const interval = setInterval(() => loadPosts(selectedForum), 5000);
    return () => clearInterval(interval);
  }, [loadPosts, selectedForum]);
  if (!user) return null;

  async function sendMessage() {
    if (!message.trim() || !selectedForum || sending) return;
    setSending(true);
    setError('');
    try {
      await postLmsRequest('post_forum_message', {
        user_id: userId,
        thread_id: selectedForum.thread_id,
        message: message.trim(),
      });
      setMessage('');
      await loadPosts(selectedForum);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <PageFrame title="Discussion Forums" subtitle="Share ideas, ask questions, and learn together." navigation={navigation}>
      <LmsState loading={loading} error={error && !forums.length ? error : ''} empty={!loading && !error && !forums.length ? 'No discussion topics are available.' : ''} onRetry={loadForums} />
      {error && forums.length ? <LmsCard><LmsText style={styles.error}>{error}</LmsText></LmsCard> : null}
      {forums.map((forum) => (
        <TouchableOpacity
          key={forum.thread_id}
          style={[styles.forumCard, String(selectedForum?.thread_id) === String(forum.thread_id) && styles.selectedForum]}
          onPress={() => { setSelectedForum(forum); setPosts([]); }}
        >
          <Text style={styles.cardTitle}>{forum.title}</Text>
          <LmsText>{forum.course_title || 'Course discussion'} · {forum.post_count || 0} messages</LmsText>
        </TouchableOpacity>
      ))}
      {selectedForum ? (
        <LmsSection title={selectedForum.title}>
          <View style={styles.chat}>
            {posts.length ? posts.map((post) => (
              <LmsCard key={post.post_id} style={Number(post.is_mine) === 1 ? styles.myPost : null}>
                <Text style={styles.postSender}>{post.sender_name || 'LMS member'} · {post.sender_role || 'User'}</Text>
                <LmsText>{post.message}</LmsText>
                <Text style={styles.postDate}>{formatDate(post.posted_at)}</Text>
              </LmsCard>
            )) : <LmsText>No messages yet. Start the conversation.</LmsText>}
          </View>
          {Number(selectedForum.is_closed) === 0 ? (
            <>
              <TextInput
                style={styles.input}
                value={message}
                onChangeText={setMessage}
                placeholder="Write your message..."
                placeholderTextColor="#8792A5"
                maxLength={10000}
                multiline
              />
              <LmsButton title={sending ? 'Sending...' : 'Send message'} disabled={sending || !message.trim()} onPress={sendMessage} />
            </>
          ) : <LmsText>This discussion is closed.</LmsText>}
        </LmsSection>
      ) : null}
    </PageFrame>
  );
}

const EMPTY_ACCOUNT = {
  full_name: '',
  username: '',
  role: '',
  date_of_birth: '',
  gender: '',
  email: '',
  phone: '',
};

export function AccountSettingsScreen({ navigation }) {
  const { user, setUser } = useAuth();
  const userId = user?.id ?? user?.user_id;
  useEffect(() => {
    if (!user) navigation.replace('Login');
  }, [navigation, user]);
  const [account, setAccount] = useState(EMPTY_ACCOUNT);
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getLmsRequest('account_profile');
      if (!result.user) throw new Error('The account response did not include user details.');
      setAccount({ ...EMPTY_ACCOUNT, ...result.user, ...(result.user.profile || {}) });
      setUser(result.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  useEffect(() => { if (userId) loadAccount(); }, [loadAccount, userId]);
  if (!user) return null;

  const role = String(account.role || user.role || '');
  const isStudent = role.toLowerCase() === 'student';
  const isStaff = ['teacher', 'head teacher'].includes(role.toLowerCase());

  async function saveProfile() {
    setSavingProfile(true);
    setError('');
    setMessage('');
    const payload = { full_name: account.full_name, username: account.username };
    if (isStudent) {
      payload.date_of_birth = account.date_of_birth;
      payload.gender = account.gender;
    } else if (isStaff) {
      payload.gender = account.gender;
      payload.email = account.email;
      payload.phone = account.phone;
    }
    try {
      const result = await postLmsRequest('update_profile', payload);
      if (!result.user) throw new Error('The profile response did not include updated user details.');
      setAccount((current) => ({ ...current, ...result.user, ...(result.user.profile || {}) }));
      setUser(result.user);
      setMessage(result.message || 'Account details updated.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword() {
    if (passwords.new_password !== passwords.confirm_password) {
      setError('The new passwords do not match.');
      return;
    }
    if (passwords.new_password.length < 8) {
      setError('The new password must contain at least 8 characters.');
      return;
    }
    setSavingPassword(true);
    setError('');
    setMessage('');
    try {
      const result = await postLmsRequest('change_password', {
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
      setMessage(result.message || 'Password changed successfully.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingPassword(false);
    }
  }

  function updateField(key, value) {
    setAccount((current) => ({ ...current, [key]: value }));
    setError('');
    setMessage('');
  }

  function Field({ label, value, onChangeText, ...props }) {
    return (
      <>
        <Text style={styles.fieldLabel}>{label}</Text>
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

  return (
    <PageFrame title="Account Settings" subtitle={`Update the details associated with your ${role.toLowerCase()} account.`} navigation={navigation}>
      <LmsState loading={loading} error={error && loading ? error : ''} onRetry={loadAccount} />
      {!loading ? (
        <>
          {error ? <LmsCard><LmsText style={styles.error}>{error}</LmsText></LmsCard> : null}
          {message ? <LmsCard><LmsText style={styles.success}>{message}</LmsText></LmsCard> : null}
          <LmsSection title="Profile">
            <LmsCard>
              <Field label="Full name" value={account.full_name} onChangeText={(value) => updateField('full_name', value)} maxLength={100} />
              <Field label="Username" value={account.username} onChangeText={(value) => updateField('username', value)} maxLength={50} autoCapitalize="none" />
              {isStudent ? (
                <>
                  <Field label="Date of birth (YYYY-MM-DD)" value={account.date_of_birth} onChangeText={(value) => updateField('date_of_birth', value)} />
                  <Field label="Gender" value={account.gender} onChangeText={(value) => updateField('gender', value)} />
                </>
              ) : null}
              {isStaff ? (
                <>
                  <Field label="Gender" value={account.gender} onChangeText={(value) => updateField('gender', value)} />
                  <Field label="Email" value={account.email} onChangeText={(value) => updateField('email', value)} keyboardType="email-address" autoCapitalize="none" />
                  <Field label="Phone" value={account.phone} onChangeText={(value) => updateField('phone', value)} keyboardType="phone-pad" />
                </>
              ) : null}
              <LmsButton title={savingProfile ? 'Saving...' : 'Save profile'} disabled={savingProfile} onPress={saveProfile} />
            </LmsCard>
          </LmsSection>
          <LmsSection title="Change password">
            <LmsCard>
              <Field label="Current password" value={passwords.current_password} onChangeText={(value) => setPasswords((current) => ({ ...current, current_password: value }))} secureTextEntry autoCapitalize="none" />
              <Field label="New password" value={passwords.new_password} onChangeText={(value) => setPasswords((current) => ({ ...current, new_password: value }))} secureTextEntry autoCapitalize="none" />
              <Field label="Confirm new password" value={passwords.confirm_password} onChangeText={(value) => setPasswords((current) => ({ ...current, confirm_password: value }))} secureTextEntry autoCapitalize="none" />
              <LmsButton title={savingPassword ? 'Changing...' : 'Change password'} disabled={savingPassword} onPress={changePassword} />
            </LmsCard>
          </LmsSection>
        </>
      ) : null}
    </PageFrame>
  );
}

const styles = StyleSheet.create({
  cardTitle: { color: '#26364D', fontSize: 16, fontWeight: '700', marginBottom: 8 },
  status: { alignSelf: 'flex-start', color: '#245BB5', fontSize: 12, fontWeight: '700', backgroundColor: '#E7EEF9', borderRadius: 12, paddingVertical: 5, paddingHorizontal: 10, marginTop: 10 },
  instructions: { marginVertical: 12 },
  questionCount: { color: '#245BB5', fontSize: 12, fontWeight: '700', marginBottom: 9 },
  question: { color: '#26364D', fontSize: 16, fontWeight: '600', lineHeight: 23, marginBottom: 12 },
  answerOption: { borderWidth: 1, borderColor: '#D8E1EF', borderRadius: 9, padding: 12, marginTop: 8 },
  selectedAnswer: { backgroundColor: '#E7EEF9', borderColor: '#245BB5' },
  answerText: { color: '#596579', fontSize: 14, lineHeight: 20 },
  selectedAnswerText: { color: '#173B72', fontWeight: '700' },
  error: { color: '#B42318' },
  resultTitle: { color: '#173B72', fontSize: 17, fontWeight: '700' },
  score: { color: '#245BB5', fontSize: 28, fontWeight: 'bold', marginVertical: 12 },
  forumCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E8F0', borderRadius: 11, padding: 14, marginBottom: 9 },
  selectedForum: { borderColor: '#245BB5', backgroundColor: '#F3F7FD' },
  chat: { marginBottom: 8 },
  myPost: { backgroundColor: '#EAF2FF', alignSelf: 'flex-end', width: '94%' },
  postSender: { color: '#173B72', fontSize: 12, fontWeight: '700', marginBottom: 6 },
  postDate: { color: '#7A8494', fontSize: 11, marginTop: 7 },
  input: { borderWidth: 1, borderColor: '#D8E1EF', backgroundColor: '#FFFFFF', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 11, marginTop: 7, marginBottom: 5, color: '#172B4D', fontSize: 14 },
  fieldLabel: { color: '#26364D', fontSize: 13, fontWeight: '600', marginTop: 8 },
  success: { color: '#16794A' },
});
