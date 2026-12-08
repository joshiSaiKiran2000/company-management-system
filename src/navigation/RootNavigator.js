import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { SafeAreaView } from 'react-native-safe-area-context';

import Icon from 'react-native-vector-icons/Feather';

import LoginScreen from '../screens/auth/LoginScreen';

import AdminNavigator from './admin/AdminNavigator';

import CompanyNavigator from './company/CompanyNavigator';

import { useAuth } from '../context/AuthContext';

// ==================================================
// ROOT STACK
// ==================================================

const Stack = createNativeStackNavigator();

// ==================================================
// SESSION LOADING SCREEN
// ==================================================

const SessionLoadingScreen = () => {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F8FAFC"
      />

      <View style={styles.centerContent}>
        <View style={styles.logoContainer}>
          <Icon
            name="users"
            size={36}
            color="#2563EB"
          />
        </View>

        <Text style={styles.title}>
          Company Management
        </Text>

        <Text style={styles.subtitle}>
          Preparing your workspace
        </Text>

        <ActivityIndicator
          size="large"
          color="#2563EB"
          style={styles.loader}
        />

        <Text style={styles.loadingText}>
          Restoring your session...
        </Text>
      </View>
    </SafeAreaView>
  );
};

// ==================================================
// SESSION ERROR SCREEN
// ==================================================

const SessionErrorScreen = () => {
  const {
    error,
    restoreSession,
    logout,
    logoutLoading,
  } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      Alert.alert(
        'Logout Failed',
        error?.message || 'Unable to logout',
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F8FAFC"
      />

      <View style={styles.centerContent}>
        <View style={styles.errorIconContainer}>
          <Icon
            name="alert-circle"
            size={36}
            color="#DC2626"
          />
        </View>

        <Text style={styles.title}>
          Unable to Restore Session
        </Text>

        <Text style={styles.subtitle}>
          {error || 'Something went wrong'}
        </Text>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            logoutLoading && styles.disabledButton,
          ]}
          activeOpacity={0.8}
          onPress={restoreSession}
          disabled={logoutLoading}
        >
          <Icon
            name="refresh-cw"
            size={18}
            color="#FFFFFF"
          />

          <Text style={styles.primaryButtonText}>
            Try Again
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.secondaryButton,
            logoutLoading && styles.disabledButton,
          ]}
          activeOpacity={0.8}
          onPress={handleLogout}
          disabled={logoutLoading}
        >
          {logoutLoading ? (
            <ActivityIndicator
              size="small"
              color="#64748B"
            />
          ) : (
            <Icon
              name="log-in"
              size={18}
              color="#64748B"
            />
          )}

          <Text style={styles.secondaryButtonText}>
            {logoutLoading
              ? 'Please wait...'
              : 'Return to Login'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

// ==================================================
// EMPLOYEE MODULE PLACEHOLDER
// ==================================================

const EmployeePendingScreen = () => {
  const {
    employee,
    logout,
    logoutLoading,
  } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      Alert.alert(
        'Logout Failed',
        error?.message || 'Unable to logout',
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F8FAFC"
      />

      <View style={styles.centerContent}>
        <View style={styles.logoContainer}>
          <Icon
            name="user"
            size={36}
            color="#2563EB"
          />
        </View>

        <Text style={styles.title}>
          Welcome, {employee?.employee_name || 'Employee'}
        </Text>

        <Text style={styles.subtitle}>
          The employee workspace is currently under
          development.
        </Text>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            logoutLoading && styles.disabledButton,
          ]}
          activeOpacity={0.8}
          onPress={handleLogout}
          disabled={logoutLoading}
        >
          {logoutLoading ? (
            <ActivityIndicator
              size="small"
              color="#FFFFFF"
            />
          ) : (
            <Icon
              name="log-out"
              size={18}
              color="#FFFFFF"
            />
          )}

          <Text style={styles.primaryButtonText}>
            {logoutLoading ? 'Logging out...' : 'Logout'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

// ==================================================
// ROOT NAVIGATOR
// ==================================================

const RootNavigator = () => {
  const {
    loading,
    error,
    isAuthenticated,
    isSuperAdmin,
    isCompanyAdmin,
    isEmployee,
  } = useAuth();

  // ==================================================
  // RESTORING SAVED SESSION
  // ==================================================

  if (loading) {
    return <SessionLoadingScreen />;
  }

  // ==================================================
  // SESSION RESTORATION ERROR
  // ==================================================

  if (error && !isAuthenticated) {
    return <SessionErrorScreen />;
  }

  // ==================================================
  // ROLE BASED NAVIGATION
  // ==================================================

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: {
          backgroundColor: '#F8FAFC',
        },
      }}
    >
      {!isAuthenticated ? (
        // ============================================
        // NOT AUTHENTICATED
        // ============================================

        <Stack.Screen
          name="Login"
          component={LoginScreen}
        />
      ) : isSuperAdmin ? (
        // ============================================
        // SUPER ADMIN
        // ============================================

        <Stack.Screen
          name="Admin"
          component={AdminNavigator}
        />
      ) : isCompanyAdmin ? (
        // ============================================
        // COMPANY ADMIN
        // ============================================

        <Stack.Screen
          name="Company"
          component={CompanyNavigator}
        />
      ) : isEmployee ? (
        // ============================================
        // EMPLOYEE
        // ============================================

        <Stack.Screen
          name="Employee"
          component={EmployeePendingScreen}
        />
      ) : (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
        />
      )}
    </Stack.Navigator>
  );
};

// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },

  logoContainer: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },

  errorIconContainer: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 10,
  },

  subtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
  },

  loader: {
    marginTop: 32,
  },

  loadingText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 14,
    textAlign: 'center',
  },

  primaryButton: {
    width: '100%',
    minHeight: 54,
    backgroundColor: '#2563EB',
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
    paddingHorizontal: 16,
  },

  primaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 10,
  },

  secondaryButton: {
    width: '100%',
    minHeight: 54,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    paddingHorizontal: 16,
  },

  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748B',
    marginLeft: 10,
  },

  disabledButton: {
    opacity: 0.6,
  },
});

export default RootNavigator;