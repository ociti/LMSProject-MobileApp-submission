
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

export default function InformationScreen({ navigation, route }) {
  const about = route.name === 'About';

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>My LMS</Text>

      <Text style={styles.title}>
        {about ? 'About Us' : 'Contact Us'}
      </Text>

      <Text style={styles.description}>
        {about
          ? 'My LMS helps students access courses, learning resources, quizzes, assignments, and discussion forums in one place.'
          : 'For assistance with courses, learning materials, assignments, or account access, please contact your school administrator.'}
      </Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('Register')}
      >
        <Text style={styles.buttonText}>Join Now</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('Login')}
      >
        <Text style={styles.buttonText}>Login</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Home')}>
        <Text style={styles.backText}>← Back to Home</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F3F6FB',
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
    marginBottom: 14,
  },
  description: {
    color: '#596579',
    fontSize: 15,
    lineHeight: 24,
    marginBottom: 25,
  },
  button: {
    backgroundColor: '#173B72',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  backText: {
    color: '#245BB5',
    textAlign: 'center',
    marginTop: 16,
    fontSize: 14,
  },
});
