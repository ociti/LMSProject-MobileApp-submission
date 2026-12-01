import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,  
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { LmsButton, LmsCard, LmsSection, LmsText } from '../components/LmsUI';
import DashboardShell from '../components/DashboardShell';
import { DASHBOARD_THEMES, LMS_COLORS } from '../components/lmsTheme';
import { useAuth } from '../services/AuthContext';
import { getLmsRequest, postLmsRequest } from '../services/lmsApi';

const sections = ['Overview', 'Students', 'Staff', 'Courses', 'Classes', 'Subjects', 'Academic Terms', 'Enrolments', 'Reports'];
const EMPTY_ACADEMIC_FORM = {
  name: '',
  title: '',
  code: '',
  level: '',
  stream: '',
  capacity: '',
  teacher_id: '',
  is_core: true,
  description: '',
  class_id: '',
  subject_id: '',
  term_id: '',
  status: 'Draft',
  academic_year: '',
  start_date: '',
  end_date: '',
};
const EMPTY_STAFF = {
  full_name: '',
  username: '',
  password: '',
  gender: '',
  phone: '',
  email: '',
  staff_type: 'Teaching',
  account_role: 'Teacher',
};

function isActive(user) {
  return Number(user.account_is_active) === 1;
}

function ChoiceField({ label, options, value, onChange }) {
  return (
    <>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.choiceRow}>
        {options.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[styles.choice, String(value) === String(option.value) && styles.choiceSelected]}
            onPress={() => onChange(option.value)}
          >
            <Text style={styles.choiceText}>{option.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </>
  );
}

export default function AdminDashboardScreen({ navigation }) {
  const { user, setUser } = useAuth();
  const { width } = useWindowDimensions();
  const theme = DASHBOARD_THEMES.administrator;
  const [activeSection, setActiveSection] = useState('Overview');
  const [students, setStudents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [enrolments, setEnrolments] = useState([]);
  const [academicData, setAcademicData] = useState({
    staff: [], courses: [], classes: [], subjects: [], terms: [], term_dates_supported: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [staffForm, setStaffForm] = useState(EMPTY_STAFF);
  const [savingStaff, setSavingStaff] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [classId, setClassId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [classes, setClasses] = useState([]);
  const [courses, setCourses] = useState([]);
  const [savingEnrolment, setSavingEnrolment] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [academicForm, setAcademicForm] = useState(EMPTY_ACADEMIC_FORM);
  const [editingAcademicId, setEditingAcademicId] = useState(null);
  const [academicFormOpen, setAcademicFormOpen] = useState(false);
  const [savingAcademic, setSavingAcademic] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [studentData, staffData, enrolmentData, academicResult] = await Promise.all([
        getLmsRequest('admin_students'),
        getLmsRequest('admin_staff'),
        getLmsRequest('admin_enrolments'),
        getLmsRequest('admin_academic_data'),
      ]);
      setStudents(Array.isArray(studentData.students) ? studentData.students : []);
      setStaff(Array.isArray(staffData.staff) ? staffData.staff : []);
      setEnrolments(Array.isArray(enrolmentData.enrolments) ? enrolmentData.enrolments : []);
      setAcademicData({
        staff: Array.isArray(academicResult.staff) ? academicResult.staff : [],
        courses: Array.isArray(academicResult.courses) ? academicResult.courses : [],
        classes: Array.isArray(academicResult.classes) ? academicResult.classes : [],
        subjects: Array.isArray(academicResult.subjects) ? academicResult.subjects : [],
        terms: Array.isArray(academicResult.terms) ? academicResult.terms : [],
        term_dates_supported: Boolean(academicResult.term_dates_supported),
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
    if (String(user.role || '').toLowerCase() !== 'administrator') {
      navigation.replace('StudentDashboard');
      return;
    }
    loadData();
  }, [loadData, navigation, user]);

  useEffect(() => {
    if (!studentId) {
      setClasses([]);
      setClassId('');
      setCourses([]);
      setCourseId('');
      return;
    }
    let active = true;
    setClasses([]);
    setClassId('');
    setCourses([]);
    setCourseId('');
    getLmsRequest(`admin_enrolment_classes?student_id=${encodeURIComponent(studentId)}`)
      .then((result) => {
        if (active) setClasses(Array.isArray(result.classes) ? result.classes : []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => { active = false; };
  }, [studentId]);

  useEffect(() => {
    if (!studentId || !classId) {
      setCourses([]);
      setCourseId('');
      return;
    }
    let active = true;
    setCourses([]);
    setCourseId('');
    const query = new URLSearchParams({ student_id: String(studentId), class_id: String(classId) });
    getLmsRequest(`admin_available_courses?${query}`)
      .then((result) => {
        if (active) setCourses(Array.isArray(result.courses) ? result.courses : []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => { active = false; };
  }, [classId, studentId]);

  if (!user || String(user.role || '').toLowerCase() !== 'administrator') return null;

  async function updateStatus(member, active) {
    if (!member.user_id) return;
    const name = [member.first_name, member.last_name].filter(Boolean).join(' ') || member.username;
    const performUpdate = async () => {
      setError('');
      setMessage('');
      setUpdatingId(Number(member.user_id));
      try {
        const result = await postLmsRequest('admin_set_account_status', {
          user_id: member.user_id,
          is_active: active ? 1 : 0,
        });
        const updateList = (items) => items.map((item) => (
          Number(item.user_id) === Number(member.user_id)
            ? { ...item, account_is_active: result.is_active }
            : item
        ));
        setStudents(updateList);
        setStaff(updateList);
        setMessage(result.message || 'Account status updated.');
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setUpdatingId(null);
      }
    };

    if (active) {
      performUpdate();
    } else {
      Alert.alert('Deactivate account?', `${name} will no longer be able to sign in.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Deactivate', style: 'destructive', onPress: performUpdate },
      ]);
    }
  }

  async function createStaff() {
    setSavingStaff(true);
    setError('');
    setMessage('');
    try {
      const result = await postLmsRequest('admin_create_staff', staffForm);
      setStaff((current) => [result.staff, ...current]);
      setMessage(`${result.message || 'Staff account created.'}${result.staff?.staff_no ? ` Staff number: ${result.staff.staff_no}.` : ''}`);
      setStaffForm(EMPTY_STAFF);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingStaff(false);
    }
  }

  async function enrolStudent() {
    setSavingEnrolment(true);
    setError('');
    setMessage('');
    try {
      const result = await postLmsRequest('admin_enrol_student', {
        student_id: studentId,
        class_id: classId,
        course_id: courseId,
      });
      setMessage(result.message || 'Student enrolled.');
      await loadData();
      setCourseId('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingEnrolment(false);
    }
  }

  function deEnrol(enrolment) {
    const name = [enrolment.first_name, enrolment.last_name].filter(Boolean).join(' ') || 'this student';
    Alert.alert('De-enrol student?', `Remove ${name} from ${enrolment.course_title}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'De-enrol',
        style: 'destructive',
        onPress: async () => {
          setError('');
          setMessage('');
          setUpdatingId(Number(enrolment.enrolment_id));
          try {
            const result = await postLmsRequest('admin_deenrol_student', { enrolment_id: enrolment.enrolment_id });
            setMessage(result.message || 'Student de-enrolled.');
            await loadData();
          } catch (requestError) {
            setError(requestError.message);
          } finally {
            setUpdatingId(null);
          }
        },
      },
    ]);
  }

  function resetAcademicForm() {
    setAcademicForm(EMPTY_ACADEMIC_FORM);
    setEditingAcademicId(null);
    setAcademicFormOpen(false);
  }

  function beginEditAcademic(entity, item) {
    const forms = {
      Classes: {
        name: item.class_name,
        level: item.school_level,
        stream: item.stream || '',
        capacity: item.capacity ? String(item.capacity) : '',
        teacher_id: item.class_teacher_id ? String(item.class_teacher_id) : '',
      },
      Subjects: {
        name: item.subject_name,
        code: item.subject_code,
        level: item.school_level,
        is_core: Number(item.is_core) === 1,
      },
      Courses: {
        title: item.course_title,
        code: item.course_code,
        description: item.description || '',
        class_id: String(item.class_id),
        subject_id: String(item.subject_id),
        term_id: String(item.term_id),
        teacher_id: item.teacher_id ? String(item.teacher_id) : '',
        status: item.course_status || 'Draft',
      },
      'Academic Terms': {
        name: item.term_name,
        academic_year: String(item.academic_year || ''),
        start_date: item.start_date || '',
        end_date: item.end_date || '',
      },
    };
    setAcademicForm({ ...EMPTY_ACADEMIC_FORM, ...forms[entity] });
    setAcademicFormOpen(true);
    setEditingAcademicId(String(
      entity === 'Classes' ? item.class_id
        : entity === 'Subjects' ? item.subject_id
          : entity === 'Courses' ? item.course_id
            : item.term_id
    ));
  }

  async function saveAcademicRecord() {
    const entityBySection = { Classes: 'class', Subjects: 'subject', Courses: 'course', 'Academic Terms': 'term' };
    const entity = entityBySection[activeSection];
    if (entity === 'course' && !academicForm.teacher_id) {
      setError('Select an instructor before saving the course.');
      return;
    }
    const record = {
      action: editingAcademicId ? 'update' : 'create',
      entity,
      id: editingAcademicId,
      ...academicForm,
    };
    setSavingAcademic(true);
    setError('');
    setMessage('');
    try {
      const result = await postLmsRequest('admin_manage_academic', record);
      setMessage(result.message || 'Academic record saved.');
      resetAcademicForm();
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingAcademic(false);
    }
  }

  function deleteAcademicRecord(entity, item) {
    const isCourse = entity === 'Courses';
    const title = isCourse ? item.course_title : entity === 'Classes' ? item.class_name : entity === 'Subjects' ? item.subject_name : item.term_name;
    Alert.alert(
      isCourse ? 'Archive course?' : `Delete ${entity.toLowerCase()}?`,
      isCourse
        ? `Archive ${title}? Its enrolment and learning history will be preserved.`
        : `Delete ${title}? Records that are still in use cannot be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: isCourse ? 'Archive' : 'Delete',
          style: 'destructive',
          onPress: async () => {
            const id = entity === 'Classes' ? item.class_id
              : entity === 'Subjects' ? item.subject_id
                : entity === 'Courses' ? item.course_id : item.term_id;
            setUpdatingId(Number(id));
            setError('');
            setMessage('');
            try {
              const result = await postLmsRequest('admin_manage_academic', {
                action: 'delete',
                entity: entityBySection[entity],
                id,
              });
              setMessage(result.message || 'Academic record updated.');
              await loadData();
            } catch (requestError) {
              setError(requestError.message);
            } finally {
              setUpdatingId(null);
            }
          },
        },
      ]
    );
  }

  const entityBySection = {
    Classes: 'class',
    Subjects: 'subject',
    Courses: 'course',
    'Academic Terms': 'term',
  };

  function staffName(staffId) {
    const member = academicData.staff.find((item) => String(item.staff_id) === String(staffId));
    return member
      ? [member.first_name, member.last_name].filter(Boolean).join(' ')
      : 'Not assigned';
  }

  function updateStaffField(field, value) {
    setStaffForm((current) => ({
      ...current,
      [field]: value,
      ...(field === 'staff_type' ? {
        account_role: value === 'Teaching' ? 'Teacher' : 'Staff',
      } : {}),
    }));
  }

  const normalizedSearch = search.trim().toLowerCase();
  const visibleStudents = students.filter((student) => (
    [student.admission_no, student.first_name, student.last_name, student.username, student.school_level]
      .filter(Boolean).some((value) => String(value).toLowerCase().includes(normalizedSearch))
  ));
  const visibleStaff = staff.filter((member) => (
    [member.staff_no, member.first_name, member.last_name, member.username, member.account_role, member.email]
      .filter(Boolean).some((value) => String(value).toLowerCase().includes(normalizedSearch))
  ));
  const visibleEnrolments = enrolments.filter((item) => (
    [item.admission_no, item.first_name, item.last_name, item.course_title, item.subject_name, item.class_name, item.enrolment_status]
      .filter(Boolean).some((value) => String(value).toLowerCase().includes(normalizedSearch))
  ));
  const academicSectionRows = {
    Courses: academicData.courses,
    Classes: academicData.classes,
    Subjects: academicData.subjects,
    'Academic Terms': academicData.terms,
  }[activeSection] || [];
  const visibleAcademicRows = academicSectionRows.filter((item) => (
    Object.values(item).filter((value) => value !== null && value !== undefined)
      .some((value) => String(value).toLowerCase().includes(normalizedSearch))
  ));
  const activeStudents = students.filter(isActive).length;
  const activeStaff = staff.filter(isActive).length;
  const metricStyle = [
    width >= 1400 ? styles.metricWide : null,
    { borderTopWidth: 4, borderTopColor: theme.primary },
  ];
  const menuIcons = {
    Overview: '⌂',
    Students: '♙',
    Staff: '♧',
    Enrolments: '▣',
    Reports: '▥',
    Courses: '▤',
    Classes: '▦',
    Subjects: '◈',
    'Academic Terms': '▦',
  };
  const menuItems = [
    ...sections.map((section) => ({
      label: section,
      icon: menuIcons[section],
      active: activeSection === section,
      onPress: () => { setActiveSection(section); setSearch(''); setError(''); setMessage(''); resetAcademicForm(); },
    })),
    { label: 'Home', icon: '⌂', onPress: () => navigation.navigate('Home') },
    { label: 'Account settings', icon: '⚙', onPress: () => navigation.navigate('AccountSettings') },
  ];

  function InputField({ label, value, onChangeText, ...props }) {
    return (
      <>
        <Text style={styles.fieldLabel}>{label}</Text>
        <TextInput style={styles.input} value={value || ''} onChangeText={onChangeText} placeholderTextColor={LMS_COLORS.textMuted} {...props} />
      </>
    );
  }

  return (
    <DashboardShell
      role="Administrator"
      user={user}
      title={activeSection === 'Overview' ? 'Administrator dashboard' : activeSection}
      subtitle="Manage school users, academic setup, and enrolments"
      menuItems={menuItems}
      onLogout={() => {
        postLmsRequest('logout', {}).catch((logoutError) => {
          console.error('LMS logout failed:', logoutError);
        });
        setUser(null);
        navigation.replace('Login');
      }}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.container, { backgroundColor: theme.ground }]} keyboardShouldPersistTaps="handled">
        <View style={styles.actionRow}>
          <Text style={[styles.sectionTitle, { color: theme.heading }]}>{activeSection}</Text>
          <TouchableOpacity onPress={loadData} disabled={loading} style={[styles.refresh, { backgroundColor: theme.tint }]}>
            <Text style={[styles.refreshText, { color: theme.primary }]}>{loading ? 'Loading...' : 'Refresh'}</Text>
          </TouchableOpacity>
        </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {message ? <Text style={styles.success}>{message}</Text> : null}
      {loading ? <ActivityIndicator size="large" color={theme.primary} style={styles.spinner} /> : null}

      {activeSection === 'Overview' || activeSection === 'Reports' ? (
        <>
          <View style={styles.metrics}>
            <Metric label="Students" value={students.length} detail={`${activeStudents} active accounts`} style={metricStyle} />
            <Metric label="Staff" value={staff.length} detail={`${activeStaff} active accounts`} style={metricStyle} />
            <Metric label="Enrolments" value={enrolments.length} detail="Course records" style={metricStyle} />
            <Metric label="Active enrolments" value={enrolments.filter((item) => item.enrolment_status === 'Active').length} detail="Current status" style={metricStyle} />
          </View>
          {activeSection === 'Overview' ? (
            <LmsSection title="Quick access">
              <LmsButton title="Review students" secondary onPress={() => setActiveSection('Students')} />
              <LmsButton title="Create staff login" secondary onPress={() => setActiveSection('Staff')} />
              <LmsButton title="View classes and courses" secondary onPress={() => setActiveSection('Classes')} />
              <LmsButton title="Manage course enrolments" secondary onPress={() => setActiveSection('Enrolments')} />
            </LmsSection>
          ) : null}
          {activeSection === 'Reports' ? (
            <LmsSection title="Academic year report">
              <LmsText>Enrolment records are grouped by the academic term assigned to each course.</LmsText>
              {academicData.terms.map((term) => {
                const termEnrolments = enrolments.filter((item) => String(item.term_id) === String(term.term_id));
                const studentCount = new Set(termEnrolments.map((item) => item.student_id)).size;
                const classCount = new Set(termEnrolments.map((item) => item.class_name).filter(Boolean)).size;
                const subjectCount = new Set(termEnrolments.map((item) => item.subject_name).filter(Boolean)).size;
                const staffCount = new Set(termEnrolments.map((item) => item.teacher_name).filter(Boolean)).size;
                return (
                  <LmsCard key={term.term_id}>
                    <Text style={styles.cardTitle}>{term.term_name} · {term.academic_year}</Text>
                    <LmsText>{studentCount} students · {classCount} classes · {subjectCount} subjects · {staffCount} staff</LmsText>
                    {termEnrolments.slice(0, 20).map((item) => (
                      <LmsText key={item.enrolment_id}>
                        {[item.first_name, item.last_name].filter(Boolean).join(' ') || 'Student'} · {item.class_name || 'Class'} · {item.subject_name || item.course_title}
                      </LmsText>
                    ))}
                    {termEnrolments.length > 20 ? <LmsText>Showing 20 of {termEnrolments.length} enrolments.</LmsText> : null}
                  </LmsCard>
                );
              })}
              {!academicData.terms.length ? <LmsText>No academic terms are configured.</LmsText> : null}
            </LmsSection>
          ) : null}
          <LmsText style={styles.note}>Academic setup records shown in this app are loaded from the LMS database.</LmsText>
        </>
      ) : null}

      {activeSection === 'Students' ? (
        <>
          <TextInput style={styles.input} value={search} onChangeText={setSearch} placeholder="Search name, admission no., username, or level" placeholderTextColor="#8792A5" />
          <LmsText style={styles.count}>{visibleStudents.length} students</LmsText>
          {visibleStudents.map((student) => {
            const active = isActive(student);
            return (
              <LmsCard key={student.student_id}>
                <Text style={styles.cardTitle}>{[student.first_name, student.last_name].filter(Boolean).join(' ') || 'Student record'}</Text>
                <LmsText>Admission no.: {student.admission_no || '—'}</LmsText>
                <LmsText>Username: {student.username || 'Not linked'}</LmsText>
                <LmsText>Level: {student.school_level || '—'} · Class: {student.class_id || 'Not assigned'}</LmsText>
                <Text style={active ? styles.active : styles.inactive}>{student.username ? active ? 'Account active' : 'Account inactive' : 'No login linked'}</Text>
                {student.user_id ? <LmsButton title={updatingId === Number(student.user_id) ? 'Saving...' : active ? 'Deactivate account' : 'Activate account'} secondary disabled={updatingId === Number(student.user_id)} onPress={() => updateStatus(student, !active)} /> : null}
              </LmsCard>
            );
          })}
          {!loading && !visibleStudents.length ? <LmsText>No students match this search.</LmsText> : null}
        </>
      ) : null}

      {activeSection === 'Staff' ? (
        <>
          <LmsSection title="Register staff member">
            <LmsCard>
              <InputField label="Full name" value={staffForm.full_name} onChangeText={(value) => updateStaffField('full_name', value)} maxLength={100} />
              <InputField label="Username" value={staffForm.username} onChangeText={(value) => updateStaffField('username', value)} maxLength={50} autoCapitalize="none" />
              <InputField label="Initial password (8+ characters)" value={staffForm.password} onChangeText={(value) => updateStaffField('password', value)} secureTextEntry autoCapitalize="none" />
              <InputField label="Gender (Male or Female)" value={staffForm.gender} onChangeText={(value) => updateStaffField('gender', value)} />
              <Text style={styles.fieldLabel}>Staff type</Text>
              <View style={styles.choiceRow}>
                {['Teaching', 'Non-Teaching', 'Administration'].map((type) => (
                  <TouchableOpacity key={type} onPress={() => updateStaffField('staff_type', type)} style={[styles.choice, staffForm.staff_type === type && styles.choiceSelected]}>
                    <Text style={styles.choiceText}>{type}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.fieldLabel}>Login role</Text>
              <View style={styles.choiceRow}>
                {(staffForm.staff_type === 'Teaching' ? ['Teacher', 'Head Teacher'] : ['Staff']).map((role) => (
                  <TouchableOpacity key={role} onPress={() => updateStaffField('account_role', role)} style={[styles.choice, staffForm.account_role === role && styles.choiceSelected]}>
                    <Text style={styles.choiceText}>{role}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <InputField label="Email (optional)" value={staffForm.email} onChangeText={(value) => updateStaffField('email', value)} keyboardType="email-address" autoCapitalize="none" />
              <InputField label="Phone (optional)" value={staffForm.phone} onChangeText={(value) => updateStaffField('phone', value)} keyboardType="phone-pad" />
              <LmsButton title={savingStaff ? 'Creating account...' : 'Create staff account'} disabled={savingStaff || !staffForm.full_name.trim() || !staffForm.username.trim() || staffForm.password.length < 8 || !staffForm.gender} onPress={createStaff} />
            </LmsCard>
          </LmsSection>
          <LmsSection title={`Registered staff (${staff.length})`}>
            <TextInput style={styles.input} value={search} onChangeText={setSearch} placeholder="Search staff..." placeholderTextColor="#8792A5" />
            {visibleStaff.map((member) => {
              const active = isActive(member);
              return (
                <LmsCard key={member.staff_id}>
                  <Text style={styles.cardTitle}>{[member.first_name, member.last_name].filter(Boolean).join(' ')}</Text>
                  <LmsText>{member.staff_no || 'Staff'} · {member.account_role || member.staff_type}</LmsText>
                  <LmsText>{member.username || 'No login linked'}{member.email ? ` · ${member.email}` : ''}</LmsText>
                  <Text style={active ? styles.active : styles.inactive}>{member.user_id ? active ? 'Account active' : 'Account inactive' : 'No login linked'}</Text>
                  {member.user_id ? <LmsButton title={updatingId === Number(member.user_id) ? 'Saving...' : active ? 'Deactivate account' : 'Activate account'} secondary disabled={updatingId === Number(member.user_id)} onPress={() => updateStatus(member, !active)} /> : null}
                </LmsCard>
              );
            })}
          </LmsSection>
        </>
      ) : null}

      {activeSection === 'Enrolments' ? (
        <>
          <LmsSection title="Enrol a student">
            <LmsCard>
              <Text style={styles.fieldLabel}>Student</Text>
              <View style={styles.optionList}>
                {students.slice(0, 100).map((student) => (
                  <TouchableOpacity key={student.student_id} onPress={() => setStudentId(String(student.student_id))} style={[styles.option, studentId === String(student.student_id) && styles.optionSelected]}>
                    <Text style={styles.optionText}>{[student.first_name, student.last_name].filter(Boolean).join(' ') || 'Student'} · {student.admission_no || student.username || student.student_id}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {studentId ? (
                <>
                  <Text style={styles.fieldLabel}>Class</Text>
                  <View style={styles.optionList}>
                    {classes.map((schoolClass) => (
                      <TouchableOpacity key={schoolClass.class_id} onPress={() => setClassId(String(schoolClass.class_id))} style={[styles.option, classId === String(schoolClass.class_id) && styles.optionSelected]}>
                        <Text style={styles.optionText}>{schoolClass.class_name}{schoolClass.stream ? ` · ${schoolClass.stream}` : ''}</Text>
                      </TouchableOpacity>
                    ))}
                    {!classes.length ? <LmsText>No classes are available for this student.</LmsText> : null}
                  </View>
                </>
              ) : null}
              {classId ? (
                <>
                  <Text style={styles.fieldLabel}>Course</Text>
                  <View style={styles.optionList}>
                    {courses.filter((course) => Number(course.is_enrolled) !== 1).map((course) => (
                      <TouchableOpacity key={course.course_id} onPress={() => setCourseId(String(course.course_id))} style={[styles.option, courseId === String(course.course_id) && styles.optionSelected]}>
                        <Text style={styles.optionText}>{course.course_title} · {course.subject_name}</Text>
                      </TouchableOpacity>
                    ))}
                    {!courses.filter((course) => Number(course.is_enrolled) !== 1).length ? <LmsText>No new published courses are available for this class.</LmsText> : null}
                  </View>
                </>
              ) : null}
              <LmsButton title={savingEnrolment ? 'Enrolling...' : 'Enrol student'} disabled={!studentId || !classId || !courseId || savingEnrolment} onPress={enrolStudent} />
            </LmsCard>
          </LmsSection>
          <LmsSection title={`Course enrolments (${enrolments.length})`}>
            <TextInput style={styles.input} value={search} onChangeText={setSearch} placeholder="Search by student, course, subject, or class" placeholderTextColor="#8792A5" />
            {visibleEnrolments.map((item) => (
              <LmsCard key={item.enrolment_id}>
                <Text style={styles.cardTitle}>{[item.first_name, item.last_name].filter(Boolean).join(' ') || item.username || 'Student'}</Text>
                <LmsText>{item.course_title || 'Course'} · {item.subject_name || 'Subject'}</LmsText>
                <LmsText>{item.class_name || 'Class'}{item.stream ? ` · ${item.stream}` : ''} · {Number(item.progress_percent) || 0}% progress</LmsText>
                <Text style={item.enrolment_status === 'Active' ? styles.active : styles.inactive}>{item.enrolment_status || 'Unknown'}</Text>
                {item.enrolment_status === 'Active' ? <LmsButton title={updatingId === Number(item.enrolment_id) ? 'Saving...' : 'De-enrol'} secondary disabled={updatingId === Number(item.enrolment_id)} onPress={() => deEnrol(item)} /> : null}
              </LmsCard>
            ))}
            {!loading && !visibleEnrolments.length ? <LmsText>No enrolments match this search.</LmsText> : null}
          </LmsSection>
        </>
      ) : null}

      {['Courses', 'Classes', 'Subjects', 'Academic Terms'].includes(activeSection) ? (
        <>
          <LmsButton
            title={editingAcademicId ? 'Edit academic record' : `Add ${entityBySection[activeSection]}`}
            onPress={() => {
              resetAcademicForm();
              setAcademicFormOpen(true);
            }}
          />
          {academicFormOpen ? (
            <LmsSection title={editingAcademicId ? `Edit ${activeSection}` : `New ${activeSection}`}>
              <LmsCard>
                {activeSection === 'Classes' ? (
                  <>
                    <TextField label="Class name" value={academicForm.name} onChangeText={(value) => setAcademicForm((current) => ({ ...current, name: value }))} maxLength={30} />
                    <ChoiceField
                      label="School level"
                      value={academicForm.level}
                      options={['Nursery', 'Primary', 'Secondary'].map((level) => ({ value: level, label: level }))}
                      onChange={(value) => setAcademicForm((current) => ({ ...current, level: value }))}
                    />
                    <TextField label="Stream (optional)" value={academicForm.stream} onChangeText={(value) => setAcademicForm((current) => ({ ...current, stream: value }))} maxLength={20} />
                    <TextField label="Capacity (optional)" value={academicForm.capacity} onChangeText={(value) => setAcademicForm((current) => ({ ...current, capacity: value }))} keyboardType="number-pad" />
                    <ChoiceField
                      label="Class teacher"
                      value={academicForm.teacher_id}
                      options={[
                        { value: '', label: 'Not assigned' },
                        ...academicData.staff.map((member) => ({ value: String(member.staff_id), label: `${member.first_name} ${member.last_name}` })),
                      ]}
                      onChange={(value) => setAcademicForm((current) => ({ ...current, teacher_id: value }))}
                    />
                  </>
                ) : null}
                {activeSection === 'Subjects' ? (
                  <>
                    <TextField label="Subject name" value={academicForm.name} onChangeText={(value) => setAcademicForm((current) => ({ ...current, name: value }))} maxLength={60} />
                    <TextField label="Subject code" value={academicForm.code} onChangeText={(value) => setAcademicForm((current) => ({ ...current, code: value.toUpperCase() }))} maxLength={15} autoCapitalize="characters" />
                    <ChoiceField
                      label="School level"
                      value={academicForm.level}
                      options={['Nursery', 'Primary', 'Secondary'].map((level) => ({ value: level, label: level }))}
                      onChange={(value) => setAcademicForm((current) => ({ ...current, level: value }))}
                    />
                    <ChoiceField
                      label="Subject type"
                      value={academicForm.is_core ? '1' : '0'}
                      options={[{ value: '1', label: 'Core' }, { value: '0', label: 'Elective' }]}
                      onChange={(value) => setAcademicForm((current) => ({ ...current, is_core: value === '1' }))}
                    />
                  </>
                ) : null}
                {activeSection === 'Courses' ? (
                  <>
                    <TextField label="Course title" value={academicForm.title} onChangeText={(value) => setAcademicForm((current) => ({ ...current, title: value }))} maxLength={120} />
                    <TextField label="Course code" value={academicForm.code} onChangeText={(value) => setAcademicForm((current) => ({ ...current, code: value.toUpperCase() }))} maxLength={20} autoCapitalize="characters" />
                    <ChoiceField
                      label="Class"
                      value={academicForm.class_id}
                      options={[
                        { value: '', label: 'Select class' },
                        ...academicData.classes.map((schoolClass) => ({
                          value: String(schoolClass.class_id),
                          label: `${schoolClass.class_name}${schoolClass.stream ? ` · ${schoolClass.stream}` : ''}`,
                        })),
                      ]}
                      onChange={(value) => setAcademicForm((current) => ({ ...current, class_id: value, subject_id: '' }))}
                    />
                    <ChoiceField
                      label="Subject"
                      value={academicForm.subject_id}
                      options={[
                        { value: '', label: 'Select subject' },
                        ...academicData.subjects
                          .filter((subject) => !academicForm.class_id || subject.school_level === academicData.classes.find((schoolClass) => String(schoolClass.class_id) === String(academicForm.class_id))?.school_level)
                          .map((subject) => ({ value: String(subject.subject_id), label: `${subject.subject_name} (${subject.school_level})` })),
                      ]}
                      onChange={(value) => setAcademicForm((current) => ({ ...current, subject_id: value }))}
                    />
                    <ChoiceField
                      label="Academic term"
                      value={academicForm.term_id}
                      options={[
                        { value: '', label: 'Select term' },
                        ...academicData.terms.map((term) => ({ value: String(term.term_id), label: `${term.term_name} ${term.academic_year}` })),
                      ]}
                      onChange={(value) => setAcademicForm((current) => ({ ...current, term_id: value }))}
                    />
                    <ChoiceField
                      label="Instructor"
                      value={academicForm.teacher_id}
                      options={[
                        { value: '', label: 'Select instructor' },
                        ...academicData.staff.map((member) => ({ value: String(member.staff_id), label: `${member.first_name} ${member.last_name}` })),
                      ]}
                      onChange={(value) => setAcademicForm((current) => ({ ...current, teacher_id: value }))}
                    />
                    <ChoiceField
                      label="Status"
                      value={academicForm.status}
                      options={['Draft', 'Published', 'Archived'].map((status) => ({ value: status, label: status }))}
                      onChange={(value) => setAcademicForm((current) => ({ ...current, status: value }))}
                    />
                    <TextField label="Description" value={academicForm.description} onChangeText={(value) => setAcademicForm((current) => ({ ...current, description: value }))} multiline maxLength={2000} />
                  </>
                ) : null}
                {activeSection === 'Academic Terms' ? (
                  <>
                    <TextField label="Term name" value={academicForm.name} onChangeText={(value) => setAcademicForm((current) => ({ ...current, name: value }))} maxLength={50} />
                    <TextField label="Academic year" value={academicForm.academic_year} onChangeText={(value) => setAcademicForm((current) => ({ ...current, academic_year: value }))} maxLength={20} />
                    {academicData.term_dates_supported ? (
                      <>
                        <TextField label="Start date" value={academicForm.start_date} onChangeText={(value) => setAcademicForm((current) => ({ ...current, start_date: value }))} placeholder="YYYY-MM-DD" />
                        <TextField label="End date" value={academicForm.end_date} onChangeText={(value) => setAcademicForm((current) => ({ ...current, end_date: value }))} placeholder="YYYY-MM-DD" />
                      </>
                    ) : null}
                  </>
                ) : null}
                <LmsButton title={savingAcademic ? 'Saving...' : editingAcademicId ? 'Save changes' : 'Create record'} disabled={savingAcademic} onPress={saveAcademicRecord} />
                <LmsButton title="Cancel" secondary disabled={savingAcademic} onPress={resetAcademicForm} />
              </LmsCard>
            </LmsSection>
          ) : null}
          <TextInput
            style={styles.input}
            value={search}
            onChangeText={setSearch}
            placeholder={`Search ${activeSection.toLowerCase()}...`}
            placeholderTextColor={LMS_COLORS.textMuted}
          />
          <LmsText style={styles.count}>{visibleAcademicRows.length} {activeSection.toLowerCase()}</LmsText>
          {activeSection === 'Courses' ? visibleAcademicRows.map((course) => (
            <LmsCard key={course.course_id}>
              <Text style={styles.cardTitle}>{course.course_title || 'Untitled course'}</Text>
              <LmsText>{course.course_code || 'No course code'} · {course.subject_name || 'No subject'}</LmsText>
              <LmsText>{course.class_name || 'No class'}{course.stream ? ` · ${course.stream}` : ''} · {course.academic_year || ''} {course.term_name || ''}</LmsText>
              <LmsText>Teacher: {course.teacher_name || 'Unassigned'} · Status: {course.course_status || 'Unknown'}</LmsText>
              <LmsButton title="Edit course" secondary onPress={() => beginEditAcademic('Courses', course)} />
              <LmsButton title={updatingId === Number(course.course_id) ? 'Archiving...' : 'Archive course'} secondary disabled={updatingId === Number(course.course_id) || course.course_status === 'Archived'} onPress={() => deleteAcademicRecord('Courses', course)} />
            </LmsCard>
          )) : null}
          {activeSection === 'Classes' ? visibleAcademicRows.map((schoolClass) => (
            <LmsCard key={schoolClass.class_id}>
              <Text style={styles.cardTitle}>{schoolClass.class_name || 'Unnamed class'}{schoolClass.stream ? ` · ${schoolClass.stream}` : ''}</Text>
              <LmsText>{schoolClass.school_level || 'Level not set'} · Capacity: {schoolClass.capacity || 'Not set'}</LmsText>
              <LmsText>Class teacher: {staffName(schoolClass.class_teacher_id)}</LmsText>
              <LmsButton title="Edit class" secondary onPress={() => beginEditAcademic('Classes', schoolClass)} />
              <LmsButton title="Delete class" secondary onPress={() => deleteAcademicRecord('Classes', schoolClass)} />
            </LmsCard>
          )) : null}
          {activeSection === 'Subjects' ? visibleAcademicRows.map((subject) => (
            <LmsCard key={subject.subject_id}>
              <Text style={styles.cardTitle}>{subject.subject_name || 'Unnamed subject'}</Text>
              <LmsText>{subject.subject_code || 'No code'} · {subject.school_level || 'Level not set'}</LmsText>
              <LmsText>{Number(subject.is_core) === 1 ? 'Core subject' : 'Elective subject'}</LmsText>
              <LmsButton title="Edit subject" secondary onPress={() => beginEditAcademic('Subjects', subject)} />
              <LmsButton title="Delete subject" secondary onPress={() => deleteAcademicRecord('Subjects', subject)} />
            </LmsCard>
          )) : null}
          {activeSection === 'Academic Terms' ? visibleAcademicRows.map((term) => (
            <LmsCard key={term.term_id}>
              <Text style={styles.cardTitle}>{term.term_name || 'Unnamed term'}</Text>
              <LmsText>Academic year: {term.academic_year || 'Not set'}</LmsText>
              {academicData.term_dates_supported ? <LmsText>{term.start_date} – {term.end_date}</LmsText> : null}
              <LmsButton title="Edit term" secondary onPress={() => beginEditAcademic('Academic Terms', term)} />
              <LmsButton title="Delete term" secondary onPress={() => deleteAcademicRecord('Academic Terms', term)} />
            </LmsCard>
          )) : null}
          {!loading && !visibleAcademicRows.length ? <LmsText>No {activeSection.toLowerCase()} match this search.</LmsText> : null}
        </>
      ) : null}

      </ScrollView>
    </DashboardShell>
  );
}

function Metric({ label, value, detail, style }) {
  return (
    <View style={[styles.metric, style]}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricDetail}>{detail}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  container: { flexGrow: 1, padding: 26, paddingBottom: 40, backgroundColor: LMS_COLORS.ground },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  sectionTitle: { color: LMS_COLORS.ink, fontSize: 19, fontWeight: '800' },
  refresh: { padding: 9, borderRadius: 8, backgroundColor: LMS_COLORS.cobaltTint },
  refreshText: { color: LMS_COLORS.cobaltDeep, fontWeight: '700', fontSize: 12 },
  spinner: { marginVertical: 18 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 8 },
  metric: { width: '48.5%', backgroundColor: LMS_COLORS.surface, borderWidth: 1, borderColor: LMS_COLORS.line, borderRadius: 14, padding: 16, marginBottom: 12 },
  metricWide: { width: '23.8%' },
  metricValue: { color: LMS_COLORS.ink, fontSize: 26, fontWeight: '800' },
  metricLabel: { color: LMS_COLORS.text, fontSize: 13, fontWeight: '700', marginTop: 4 },
  metricDetail: { color: LMS_COLORS.textMuted, fontSize: 11, marginTop: 5 },
  note: { marginTop: 18, fontSize: 12, lineHeight: 18 },
  input: { backgroundColor: LMS_COLORS.surface, borderWidth: 1, borderColor: LMS_COLORS.lineStrong, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 12, color: LMS_COLORS.text, fontSize: 14, marginBottom: 10 },
  cardTitle: { color: LMS_COLORS.text, fontSize: 15, fontWeight: '700', marginBottom: 6 },
  error: { color: LMS_COLORS.danger, backgroundColor: LMS_COLORS.dangerTint, padding: 12, borderRadius: 10, lineHeight: 19, marginVertical: 8 },
  success: { color: LMS_COLORS.success, backgroundColor: LMS_COLORS.successTint, padding: 12, borderRadius: 10, lineHeight: 19, marginVertical: 8 },
  active: { color: LMS_COLORS.success, fontSize: 12, fontWeight: '700', marginTop: 8 },
  inactive: { color: LMS_COLORS.danger, fontSize: 12, fontWeight: '700', marginTop: 8 },
  count: { color: LMS_COLORS.textMuted, marginBottom: 10, fontSize: 12, fontWeight: '600' },
  fieldLabel: { color: LMS_COLORS.text, fontSize: 13, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  choice: { backgroundColor: LMS_COLORS.ground, borderWidth: 1, borderColor: LMS_COLORS.lineStrong, borderRadius: 9, paddingVertical: 9, paddingHorizontal: 10, marginRight: 6, marginBottom: 6 },
  choiceSelected: { backgroundColor: LMS_COLORS.cobaltTint, borderColor: LMS_COLORS.cobalt },
  choiceText: { color: LMS_COLORS.text, fontSize: 12 },
  optionList: { maxHeight: 230, marginBottom: 8 },
  option: { borderWidth: 1, borderColor: LMS_COLORS.line, borderRadius: 9, padding: 11, marginBottom: 6, backgroundColor: LMS_COLORS.surface },
  optionSelected: { backgroundColor: LMS_COLORS.cobaltTint, borderColor: LMS_COLORS.cobalt },
  optionText: { color: LMS_COLORS.text, fontSize: 13 },
});
