
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { postLmsRequest } from '../services/lmsApi';
import { useAuth } from '../services/AuthContext';

export default function LoginScreen({ navigation }) {
  const { setUser } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    if (!username.trim() || !password) {
      setError('Please enter your username and password.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const result = await postLmsRequest('login', {
        username: username.trim(),
        password,
      });

      setUser(result.user);
      const role = String(result.user?.role || '').toLowerCase();
      if (role === 'administrator') {
        navigation.replace('AdminDashboard');
      } else if (['teacher', 'head teacher', 'staff', 'instructor', 'lecturer'].some((staffRole) => role.includes(staffRole))) {
        navigation.replace('TeacherDashboard');
      } else {
        navigation.replace('StudentDashboard');
      }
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

        <Text style={styles.title}>Welcome Back!</Text>

        <Text style={styles.description}>
          Sign in to continue your learning journey.
        </Text>

        <Text style={styles.label}>Username</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter your username"
          placeholderTextColor="#8792A5"
          value={username}
          onChangeText={setUsername}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Text style={styles.label}>Password</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter your password"
          placeholderTextColor="#8792A5"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.loginButton, loading && styles.disabledButton]}
          onPress={handleLogin}
          activeOpacity={0.8}
          disabled={loading}
        >
          <Text style={styles.loginButtonText}>
            {loading ? 'Signing in...' : 'Login'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate('Register')}
        >
          <Text style={styles.link}>
            Don't have an account? Register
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
  loginButton: {
    backgroundColor: '#173B72',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 5,
  },
  loginButtonText: {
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
