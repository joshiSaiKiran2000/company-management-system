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

import {createNativeStackNavigator} from '@react-navigation/native-stack';

import {SafeAreaView} from 'react-native-safe-area-context';

import Icon from 'react-native-vector-icons/Feather';

import LoginScreen from '../screens/auth/LoginScreen';

import AdminNavigator from './admin/AdminNavigator';

import CompanyNavigator from './company/CompanyNavigator';

import EmployeeNavigator from './employee/EmployeeNavigator';

import {useAuth} from '../context/AuthContext';


// ==================================================
// ROOT STACK
// ==================================================

const Stack = createNativeStackNavigator();


// ==================================================
// SESSION LOADING SCREEN
// ==================================================

const SessionLoadingScreen = () => {

  const {
    switchingCompany,
    addingCompany,
    logoutLoading,
    logoutAllLoading,
  } = useAuth();

  let title = 'Company Management';

  let subtitle = 'Preparing your workspace';

  let loadingMessage = 'Restoring your session...';

  let iconName = 'users';


  // ==================================================
  // LOGOUT ALL ACCOUNTS
  // ==================================================

  if (logoutAllLoading) {

    title = 'Logging Out All Accounts';

    subtitle = 'Securely removing saved company accounts';

    loadingMessage = 'Please wait...';

    iconName = 'log-out';

  }


  // ==================================================
  // LOGOUT CURRENT ACCOUNT
  // ==================================================

  else if (logoutLoading) {

    title = 'Logging Out';

    subtitle = 'Closing your current workspace';

    loadingMessage = 'Please wait...';

    iconName = 'log-out';

  }


  // ==================================================
  // ADD COMPANY ACCOUNT
  // ==================================================

  else if (addingCompany) {

    title = 'Adding Company';

    subtitle = 'Verifying your company account';

    loadingMessage = 'Preparing your new workspace...';

    iconName = 'user-plus';

  }


  // ==================================================
  // SWITCH COMPANY
  // ==================================================

  else if (switchingCompany) {

    title = 'Switching Company';

    subtitle = 'Preparing your selected company workspace';

    loadingMessage = 'Switching company account...';

    iconName = 'repeat';

  }


  return (

    <SafeAreaView style={styles.container}>

      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F8FAFC"
      />

      <View style={styles.centerContent}>

        <View style={styles.logoContainer}>

          <Icon
            name={iconName}
            size={36}
            color="#2563EB"
          />

        </View>

        <Text style={styles.title}>
          {title}
        </Text>

        <Text style={styles.subtitle}>
          {subtitle}
        </Text>

        <ActivityIndicator
          size="large"
          color="#2563EB"
          style={styles.loader}
        />

        <Text style={styles.loadingText}>
          {loadingMessage}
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
    logoutAllAccounts,
    logoutAllLoading,
    authenticationBusy,
  } = useAuth();


  // ==================================================
  // RETRY SESSION RESTORATION
  // ==================================================

  const handleRetry = async () => {

    try {

      await restoreSession();

    } catch (err) {

      Alert.alert(
        'Session Restoration Failed',
        err?.message ||
          'Unable to restore your session',
      );

    }

  };


  // ==================================================
  // RETURN TO LOGIN
  // ==================================================

  const handleLogout = async () => {

    try {

      await logout();

    } catch (err) {

      Alert.alert(
        'Logout Failed',
        err?.message || 'Unable to logout',
      );

    }

  };


  // ==================================================
  // LOGOUT ALL SAVED ACCOUNTS
  // ==================================================

  const handleLogoutAll = () => {

    Alert.alert(
      'Logout All Accounts',
      'All saved company accounts on this device will be removed. You will need to login again.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout All',
          style: 'destructive',

          onPress: async () => {

            try {

              const result =
                await logoutAllAccounts();

              if (result?.failedRevocations > 0) {

                Alert.alert(
                  'Accounts Removed',
                  result.message,
                );

              }

            } catch (err) {

              Alert.alert(
                'Logout Failed',
                err?.message ||
                  'Unable to logout all accounts',
              );

            }

          },
        },
      ],
      {
        cancelable: true,
      },
    );

  };


  const isBusy =
    authenticationBusy ||
    logoutLoading ||
    logoutAllLoading;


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


        {/* ==========================================
            TRY AGAIN
        ========================================== */}

        <TouchableOpacity
          style={[
            styles.primaryButton,
            isBusy && styles.disabledButton,
          ]}
          activeOpacity={0.8}
          onPress={handleRetry}
          disabled={isBusy}>

          <Icon
            name="refresh-cw"
            size={18}
            color="#FFFFFF"
          />

          <Text style={styles.primaryButtonText}>
            Try Again
          </Text>

        </TouchableOpacity>


        {/* ==========================================
            RETURN TO LOGIN
        ========================================== */}

        <TouchableOpacity
          style={[
            styles.secondaryButton,
            isBusy && styles.disabledButton,
          ]}
          activeOpacity={0.8}
          onPress={handleLogout}
          disabled={isBusy}>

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


        {/* ==========================================
            LOGOUT ALL ACCOUNTS
        ========================================== */}

        <TouchableOpacity
          style={[
            styles.dangerButton,
            isBusy && styles.disabledButton,
          ]}
          activeOpacity={0.8}
          onPress={handleLogoutAll}
          disabled={isBusy}>

          {logoutAllLoading ? (

            <ActivityIndicator
              size="small"
              color="#DC2626"
            />

          ) : (

            <Icon
              name="log-out"
              size={18}
              color="#DC2626"
            />

          )}

          <Text style={styles.dangerButtonText}>

            {logoutAllLoading
              ? 'Please wait...'
              : 'Logout All Accounts'}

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
    user,
    company,

    loading,
    error,

    isAuthenticated,
    isSuperAdmin,
    isCompanyAdmin,
    isEmployee,

    switchingCompany,
    addingCompany,
    logoutLoading,
    logoutAllLoading,

    navigationVersion,
  } = useAuth();


  // ==================================================
  // AUTHENTICATION TRANSITION
  // ==================================================

  const isSessionTransition =
    loading ||
    switchingCompany ||
    addingCompany ||
    logoutLoading ||
    logoutAllLoading;


  // ==================================================
  // SESSION LOADING SCREEN
  // ==================================================

  if (isSessionTransition) {

    return <SessionLoadingScreen />;

  }


  // ==================================================
  // SESSION RESTORATION ERROR
  // ==================================================

  if (error && !isAuthenticated) {

    return <SessionErrorScreen />;

  }


  // ==================================================
  // GENERATE UNIQUE NAVIGATION KEY
  // ==================================================

  let navigatorKey =
    `login-${navigationVersion}`;

  if (isAuthenticated) {

    if (isSuperAdmin) {

      navigatorKey =
        `admin-${user?.id}-${navigationVersion}`;

    } else if (isCompanyAdmin) {

      navigatorKey =
        `company-${company?.id}-${user?.id}-${navigationVersion}`;

    } else if (isEmployee) {

      navigatorKey =
        `employee-${user?.id}-${navigationVersion}`;

    }

  }


  // ==================================================
  // ROLE BASED NAVIGATION
  // ==================================================

  return (

    <Stack.Navigator
      key={navigatorKey}
      screenOptions={{
        headerShown: false,

        animation: 'slide_from_right',

        contentStyle: {
          backgroundColor: '#F8FAFC',
        },
      }}>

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
          component={EmployeeNavigator}
        />

      ) : (

        // ============================================
        // FALLBACK
        // ============================================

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

  dangerButton: {
    width: '100%',
    minHeight: 54,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    paddingHorizontal: 16,
  },

  dangerButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#DC2626',
    marginLeft: 10,
  },

  disabledButton: {
    opacity: 0.6,
  },

});

export default RootNavigator;