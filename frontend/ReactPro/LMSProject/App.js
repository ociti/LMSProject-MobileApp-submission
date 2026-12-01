
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from './screens/HomeScreen';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import InformationScreen from './screens/InformationScreen';
import TeacherDashboardScreen from './screens/TeacherDashboardScreen';
import StudentDashboardScreen from './screens/StudentDashboardScreen';
import * as StudentScreens from './screens/StudentScreens';
import AdminDashboardScreen from './screens/AdminDashboardScreen';
import StaffWorkspaceScreen from './screens/StaffWorkspaceScreen';
import { AuthProvider } from './services/AuthContext';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Home">
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{ title: 'My LMS', headerShown: false }}
          />
          <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Login' }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Register' }} />
          <Stack.Screen name="StudentDashboard" component={StudentDashboardScreen} options={{ title: 'Student Dashboard', headerShown: false }} />
          <Stack.Screen name="TeacherDashboard" component={TeacherDashboardScreen} options={{ title: 'Staff Dashboard', headerShown: false }} />
          <Stack.Screen name="StaffWorkspace" component={StaffWorkspaceScreen} options={{ title: 'Teaching Workspace' }} />
          <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} options={{ title: 'Administrator Dashboard', headerShown: false }} />
          <Stack.Screen name="MyCourses" component={StudentScreens.MyCoursesScreen} options={{ title: 'My Courses' }} />
          <Stack.Screen name="CourseDetails" component={StudentScreens.CourseDetailsScreen} options={{ title: 'Course Details' }} />
          <Stack.Screen name="EnrolCourses" component={StudentScreens.EnrolCoursesScreen} options={{ title: 'Enrol in Courses' }} />
          <Stack.Screen name="LearningMaterials" component={StudentScreens.LearningMaterialsScreen} options={{ title: 'Learning Materials' }} />
          <Stack.Screen name="Activities" component={StudentScreens.ActivitiesScreen} options={{ title: 'Assignments & Quizzes' }} />
          <Stack.Screen name="QuizAttempt" component={StudentScreens.QuizAttemptScreen} options={{ title: 'Quiz' }} />
          <Stack.Screen name="DiscussionForums" component={StudentScreens.DiscussionForumsScreen} options={{ title: 'Discussion Forums' }} />
          <Stack.Screen name="AccountSettings" component={StudentScreens.AccountSettingsScreen} options={{ title: 'Account Settings' }} />
          <Stack.Screen name="About" component={InformationScreen} options={{ title: 'About Us' }} />
          <Stack.Screen name="Contact" component={InformationScreen} options={{ title: 'Contact Us' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </AuthProvider>
  );
}
