
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
} from 'react-native';

const features = [
  {
    icon: '📚',
    title: 'My Courses',
    description: 'Access your courses and learning topics.',
  },
  {
    icon: '📖',
    title: 'Learning Materials',
    description: 'Explore notes, resources, and study materials.',
  },
  {
    icon: '📝',
    title: 'Quizzes & Assignments',
    description: 'Practise your knowledge and complete tasks.',
  },
  {
    icon: '💬',
    title: 'Discussion Forums',
    description: 'Share ideas and learn with other students.',
  },
];

export default function HomeScreen({ navigation }) {
  function FeatureCard({ icon, title, description }) {
    return (
      <View style={styles.featureCard}>
        <Text style={styles.featureIcon}>{icon}</Text>
        <View style={styles.featureInfo}>
          <Text style={styles.featureTitle}>{title}</Text>
          <Text style={styles.featureDescription}>
            {description}
          </Text>
        </View>
      </View>
    );
  }

  function ActionButton({ title, onPress, secondary = false }) {
    return (
      <TouchableOpacity
        style={secondary ? styles.secondaryButton : styles.primaryButton}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <Text
          style={
            secondary
              ? styles.secondaryButtonText
              : styles.primaryButtonText
          }
        >
          {title}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <View style={styles.nav}>
          <TouchableOpacity onPress={() => navigation.navigate('Home')}>
            <Text style={styles.navText}>Home</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('About')}>
            <Text style={styles.navText}>About Us</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Contact')}>
            <Text style={styles.navText}>Contact</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.brand}>My LMS</Text>

        <Text style={styles.heroTitle}>
          Learn Anywhere, Anytime!
        </Text>

        <Text style={styles.heroDescription}>
          Access your courses, explore learning materials,
          complete assignments, and grow your knowledge
          in one place.
        </Text>

        <ActionButton
          title="Join Now"
          onPress={() => navigation.navigate('Register')}
        />

        <ActionButton
          title="Login to Your Account"
          onPress={() => navigation.navigate('Login')}
          secondary
        />

        <Text style={styles.heroNote}>
          Your learning journey starts here.
        </Text>
      </View>

      <View style={styles.contentSection}>
        <Text style={styles.sectionTitle}>
          Welcome to My LMS
        </Text>

        <Text style={styles.sectionDescription}>
          Our Learning Management System helps students
          access educational resources and manage their
          learning activities from one place.
        </Text>

        <Text style={styles.sectionTitle}>
          Explore Your Learning Space
        </Text>

        {features.map((feature) => (
          <FeatureCard
            key={feature.title}
            icon={feature.icon}
            title={feature.title}
            description={feature.description}
          />
        ))}

        <View style={styles.aboutBox}>
          <Text style={styles.sectionTitle}>
            Learn. Practise. Grow.
          </Text>

          <Text style={styles.sectionDescription}>
            Study at your own pace, keep track of your
            learning activities, and build your skills
            for a brighter future.
          </Text>

          <ActionButton
            title="Create Your Account"
            onPress={() => navigation.navigate('Register')}
          />
        </View>

        <View style={styles.contactBox}>
          <Text style={styles.contactTitle}>Contact Us</Text>

          <Text style={styles.contactText}>
            Need help with the LMS? Contact your school
            administrator for assistance.
          </Text>

          <TouchableOpacity
            onPress={() => navigation.navigate('Contact')}
          >
            <Text style={styles.linkText}>
              More contact information
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          © 2026 My LMS. All rights reserved.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: '#173B72',
    paddingHorizontal: 24,
    paddingTop: 25,
    paddingBottom: 35,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 40,
  },
  navText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  brand: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 31,
    lineHeight: 39,
    fontWeight: 'bold',
    marginBottom: 14,
  },
  heroDescription: {
    color: '#E0E9F8',
    fontSize: 15,
    lineHeight: 24,
    marginBottom: 25,
  },
  primaryButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: '#173B72',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  secondaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  heroNote: {
    color: '#D4E2F7',
    textAlign: 'center',
    fontSize: 12,
    marginTop: 8,
  },
  contentSection: {
    padding: 20,
  },
  sectionTitle: {
    color: '#173B72',
    fontSize: 21,
    lineHeight: 28,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  sectionDescription: {
    color: '#596579',
    fontSize: 15,
    lineHeight: 24,
    marginBottom: 25,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 14,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: '#E1E8F0',
  },
  featureIcon: {
    fontSize: 29,
    marginRight: 15,
  },
  featureInfo: {
    flex: 1,
  },
  featureTitle: {
    color: '#173B72',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  featureDescription: {
    color: '#596579',
    fontSize: 13,
    lineHeight: 20,
  },
  aboutBox: {
    backgroundColor: '#E7EEF9',
    padding: 20,
    borderRadius: 14,
    marginTop: 18,
    marginBottom: 20,
  },
  contactBox: {
    paddingVertical: 15,
  },
  contactTitle: {
    color: '#173B72',
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  contactText: {
    color: '#596579',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  linkText: {
    color: '#245BB5',
    fontWeight: 'bold',
    fontSize: 14,
  },
  footer: {
    color: '#7A8494',
    textAlign: 'center',
    fontSize: 12,
    paddingVertical: 25,
  },
});
