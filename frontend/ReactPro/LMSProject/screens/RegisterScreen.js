
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { postLmsRequest } from '../services/lmsApi';

export default function RegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [schoolLevel, setSchoolLevel] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleRegister() {
    if (
      !name.trim() ||
      !username.trim() ||
      !password ||
      !dateOfBirth.trim() ||
      !gender ||
      !schoolLevel
    ) {
      setError('Please complete all fields.');
      return;
    }

    if (!/^[A-Za-z0-9_.-]+$/.test(username.trim())) {
      setError(
        'Username may contain letters, numbers, dots, underscores, and hyphens.'
      );
      return;
    }

    if (password.length < 8) {
      setError('Your password must contain at least 8 characters.');
      return;
    }

    const [year, month, day] = dateOfBirth.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day ||
      date > today
    ) {
      setError('Enter a valid date of birth in YYYY-MM-DD format.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const result = await postLmsRequest('register', {
        full_name: name.trim(),
        username: username.trim(),
        password,
        date_of_birth: dateOfBirth,
        gender,
        school_level: schoolLevel,
      });

      Alert.alert(
        'Registration successful',
        `Your account has been created. Admission number: ${result.admission_no}`,
        [{ text: 'Continue to Login', onPress: () => navigation.navigate('Login') }]
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoiding}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
      <View style={styles.card}>
        <Text style={styles.brand}>My LMS</Text>

        <Text style={styles.title}>Create Account</Text>

        <Text style={styles.description}>
          Register to begin your learning journey.
        </Text>

        <Text style={styles.label}>Full Name</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter your full name"
          placeholderTextColor="#8792A5"
          value={name}
          onChangeText={setName}
          maxLength={100}
          autoCapitalize="words"
          autoCorrect={false}
        />

        <Text style={styles.label}>Username</Text>

        <TextInput
          style={styles.input}
          placeholder="Choose a username"
          placeholderTextColor="#8792A5"
          value={username}
          onChangeText={setUsername}
          maxLength={50}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Text style={styles.label}>Date of Birth</Text>

        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#8792A5"
          value={dateOfBirth}
          onChangeText={setDateOfBirth}
          maxLength={10}
          keyboardType="numbers-and-punctuation"
        />

        <Text style={styles.label}>Gender</Text>
        <View style={styles.options}>
          {['Male', 'Female'].map((option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.option,
                gender === option && styles.selectedOption,
              ]}
              onPress={() => setGender(option)}
              accessibilityRole="radio"
              accessibilityState={{ selected: gender === option }}
            >
              <Text
                style={[
                  styles.optionText,
                  gender === option && styles.selectedOptionText,
                ]}
              >
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>School Level</Text>
        <View style={styles.options}>
          {['Nursery', 'Primary', 'Secondary'].map((option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.option,
                schoolLevel === option && styles.selectedOption,
              ]}
              onPress={() => setSchoolLevel(option)}
              accessibilityRole="radio"
              accessibilityState={{ selected: schoolLevel === option }}
            >
              <Text
                style={[
                  styles.optionText,
                  schoolLevel === option && styles.selectedOptionText,
                ]}
              >
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Password</Text>

        <TextInput
          style={styles.input}
          placeholder="Create a password"
          placeholderTextColor="#8792A5"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          maxLength={4096}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.registerButton, loading && styles.disabledButton]}
          onPress={handleRegister}
          activeOpacity={0.8}
          disabled={loading}
        >
          <Text style={styles.registerButtonText}>
            {loading ? 'Creating account...' : 'Register'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.link}>
            Already have an account? Login
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate('Home')}
        >
          <Text style={styles.backLink}>← Back to Home</Text>
        </TouchableOpacity>
      </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoiding: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 22,
    backgroundColor: '#F3F6FB',
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E1E8F0',
  },
  brand: {
    color: '#245BB5',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 22,
  },
  title: {
    color: '#173B72',
    fontSize: 27,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  description: {
    color: '#596579',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 25,
  },
  label: {
    color: '#26364D',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F8FAFD',
    borderWidth: 1,
    borderColor: '#D8E1EF',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: '#172B4D',
    fontSize: 15,
    marginBottom: 18,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 18,
  },
  option: {
    borderWidth: 1,
    borderColor: '#D8E1EF',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginRight: 8,
    marginBottom: 8,
  },
  selectedOption: {
    backgroundColor: '#E7EEF9',
    borderColor: '#245BB5',
  },
  optionText: {
    color: '#26364D',
    fontSize: 14,
  },
  selectedOptionText: {
    color: '#173B72',
    fontWeight: '600',
  },
  registerButton: {
    backgroundColor: '#173B72',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 5,
  },
  registerButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.6,
  },
  error: {
    color: '#B42318',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  link: {
    color: '#245BB5',
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '600',
    marginTop: 20,
    lineHeight: 22,
  },
  backLink: {
    color: '#596579',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 22,
  },
});
