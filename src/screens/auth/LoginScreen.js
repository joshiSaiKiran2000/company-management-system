import React, {
  useState,
  useEffect,
  useRef,
} from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
  Keyboard,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

import {SafeAreaView} from 'react-native-safe-area-context';

import {useAuth} from '../../context/AuthContext';


// ==================================================
// LOGIN SCREEN
// ==================================================

const LoginScreen = () => {

  // ==================================================
  // AUTH CONTEXT
  // ==================================================

  const {
    login,
    loginLoading: loading,
  } = useAuth();


  // ==================================================
  // LOCAL STATE
  // ==================================================

  const [selectedRole, setSelectedRole] =
    useState('employee');

  const [username, setUsername] =
    useState('');

  const [password, setPassword] =
    useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [keyboardVisible, setKeyboardVisible] =
    useState(false);


  // ==================================================
  // REFERENCES
  // ==================================================

  const scrollViewRef = useRef(null);

  const passwordInputRef = useRef(null);

  const passwordFocusedRef = useRef(false);

  const scrollTimeoutRef = useRef(null);

  const loginInProgressRef = useRef(false);


  // ==================================================
  // SCROLL TO PASSWORD FIELD
  // ==================================================

  const scrollToPassword = () => {

    clearTimeout(scrollTimeoutRef.current);

    scrollTimeoutRef.current = setTimeout(() => {

      scrollViewRef.current?.scrollToEnd({
        animated: true,
      });

    }, 150);

  };


  // ==================================================
  // KEYBOARD LISTENERS
  // ==================================================

  useEffect(() => {

    const showSubscription = Keyboard.addListener(
      'keyboardDidShow',
      () => {

        setKeyboardVisible(true);

        if (passwordFocusedRef.current) {

          scrollToPassword();

        }

      },
    );

    const hideSubscription = Keyboard.addListener(
      'keyboardDidHide',
      () => {

        setKeyboardVisible(false);

        clearTimeout(scrollTimeoutRef.current);

        scrollViewRef.current?.scrollTo({
          y: 0,
          animated: true,
        });

      },
    );

    return () => {

      showSubscription.remove();

      hideSubscription.remove();

      clearTimeout(scrollTimeoutRef.current);

    };

  }, []);


  // ==================================================
  // LOGIN ROLES
  // ==================================================

  const roles = [
    {
      id: 'super_admin',
      title: 'Super Admin',
      icon: 'shield',
    },
    {
      id: 'company_admin',
      title: 'Company',
      icon: 'briefcase',
    },
    {
      id: 'employee',
      title: 'Employee',
      icon: 'user',
    },
  ];


  // ==================================================
  // HANDLE LOGIN
  // ==================================================

  const handleLogin = async () => {

    if (
      !username.trim() ||
      !password ||
      loading ||
      loginInProgressRef.current
    ) {
      return;
    }

    loginInProgressRef.current = true;

    Keyboard.dismiss();

    try {

      await login(
        username.trim(),
        password,
        selectedRole,
      );

    } catch (error) {

      Alert.alert(
        'Login Failed',
        error?.message ||
          'Something went wrong',
      );

    } finally {

      loginInProgressRef.current = false;

    }

  };


  // ==================================================
  // FORGOT PASSWORD
  // ==================================================

  const handleForgotPassword = () => {

    Keyboard.dismiss();

    Alert.alert(
      'Forgot Password',
      'Password recovery will be available soon.',
    );

  };


  // ==================================================
  // RENDER SCREEN
  // ==================================================

  return (

    <SafeAreaView style={styles.container}>

      <StatusBar
        backgroundColor="#F8FAFC"
        barStyle="dark-content"
      />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : 'height'
        }
        keyboardVerticalOffset={0}>

        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContainer,

            keyboardVisible &&
              styles.keyboardScrollContainer,
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          bounces={false}>


          {/* ======================================== */}
          {/* HEADER */}
          {/* ======================================== */}

          <View
            style={[
              styles.header,

              keyboardVisible &&
                styles.keyboardHeader,
            ]}>

            <View style={styles.logoContainer}>

              <Icon
                name="users"
                size={30}
                color="#FFFFFF"
              />

            </View>

            <Text style={styles.title}>

              Welcome Back

            </Text>

            <Text style={styles.subtitle}>

              Sign in to your workspace

            </Text>

          </View>


          {/* ======================================== */}
          {/* ROLE SELECTION */}
          {/* ======================================== */}

          <Text style={styles.sectionTitle}>

            Login as

          </Text>

          <View style={styles.roleContainer}>

            {roles.map(role => {

              const isSelected =
                selectedRole === role.id;

              return (

                <TouchableOpacity
                  key={role.id}
                  activeOpacity={0.8}
                  disabled={loading}
                  onPress={() =>
                    setSelectedRole(role.id)
                  }
                  style={[
                    styles.roleCard,

                    isSelected &&
                      styles.selectedRole,
                  ]}>

                  <Icon
                    name={role.icon}
                    size={23}
                    color={
                      isSelected
                        ? '#FFFFFF'
                        : '#64748B'
                    }
                  />

                  <Text
                    style={[
                      styles.roleText,

                      isSelected &&
                        styles.selectedRoleText,
                    ]}>

                    {role.title}

                  </Text>

                </TouchableOpacity>

              );

            })}

          </View>


          {/* ======================================== */}
          {/* USERNAME */}
          {/* ======================================== */}

          <View style={styles.inputSection}>

            <Text style={styles.label}>

              UserId or Email

            </Text>

            <View style={styles.inputContainer}>

              <Icon
                name="user"
                size={19}
                color="#94A3B8"
              />

              <TextInput
                style={styles.input}
                placeholder="Enter UserId or email"
                placeholderTextColor="#94A3B8"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                returnKeyType="next"
                blurOnSubmit={false}
                onSubmitEditing={() => {

                  passwordInputRef.current?.focus();

                }}
              />

            </View>

          </View>


          {/* ======================================== */}
          {/* PASSWORD */}
          {/* ======================================== */}

          <View style={styles.inputSection}>

            <Text style={styles.label}>

              Password

            </Text>

            <View style={styles.inputContainer}>

              <Icon
                name="lock"
                size={19}
                color="#94A3B8"
              />

              <TextInput
                ref={passwordInputRef}
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor="#94A3B8"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                returnKeyType="done"
                onFocus={() => {

                  passwordFocusedRef.current = true;

                  scrollToPassword();

                }}
                onBlur={() => {

                  passwordFocusedRef.current = false;

                  clearTimeout(
                    scrollTimeoutRef.current,
                  );

                }}
                onSubmitEditing={handleLogin}
              />

              <TouchableOpacity
                style={styles.passwordToggle}
                disabled={loading}
                onPress={() =>
                  setShowPassword(
                    previous => !previous,
                  )
                }
                accessibilityLabel={
                  showPassword
                    ? 'Hide password'
                    : 'Show password'
                }>

                <Icon
                  name={
                    showPassword
                      ? 'eye-off'
                      : 'eye'
                  }
                  size={19}
                  color="#64748B"
                />

              </TouchableOpacity>

            </View>

          </View>


          {/* ======================================== */}
          {/* FORGOT PASSWORD */}
          {/* ======================================== */}

          <TouchableOpacity
            style={styles.forgotContainer}
            onPress={handleForgotPassword}
            disabled={loading}>

            <Text style={styles.forgotText}>

              Forgot Password?

            </Text>

          </TouchableOpacity>


          {/* ======================================== */}
          {/* LOGIN BUTTON */}
          {/* ======================================== */}

          <TouchableOpacity
            style={[
              styles.loginButton,

              (
                !username.trim() ||
                !password ||
                loading
              ) && styles.disabledButton,
            ]}
            activeOpacity={0.85}
            onPress={handleLogin}
            disabled={
              !username.trim() ||
              !password ||
              loading
            }>

            {loading ? (

              <>

                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />

                <Text style={styles.loginButtonText}>

                  Logging in...

                </Text>

              </>

            ) : (

              <>

                <Text style={styles.loginButtonText}>

                  Login as{' '}

                  {
                    roles.find(
                      role =>
                        role.id === selectedRole,
                    )?.title
                  }

                </Text>

                <Icon
                  name="arrow-right"
                  size={20}
                  color="#FFFFFF"
                />

              </>

            )}

          </TouchableOpacity>


          {/* ======================================== */}
          {/* FOOTER */}
          {/* ======================================== */}

          <View style={styles.footer}>

            <Icon
              name="shield"
              size={15}
              color="#64748B"
            />

            <Text style={styles.footerText}>

              Secure Employee Management System

            </Text>

          </View>

        </ScrollView>

      </KeyboardAvoidingView>

    </SafeAreaView>

  );

};


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  // ==================================================
  // CONTAINER
  // ==================================================

  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  keyboardContainer: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 35,
  },

  keyboardScrollContainer: {
    justifyContent: 'flex-start',
    paddingTop: 20,
    paddingBottom: 24,
  },


  // ==================================================
  // HEADER
  // ==================================================

  header: {
    alignItems: 'center',
    marginBottom: 38,
  },

  keyboardHeader: {
    marginBottom: 24,
  },

  logoContainer: {
    width: 65,
    height: 65,
    backgroundColor: '#2563EB',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
  },

  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 8,
  },


  // ==================================================
  // ROLE SELECTION
  // ==================================================

  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 14,
  },

  roleContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 30,
  },

  roleCard: {
    flex: 1,
    minHeight: 95,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },

  selectedRole: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  roleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },

  selectedRoleText: {
    color: '#FFFFFF',
  },


  // ==================================================
  // INPUT FIELDS
  // ==================================================

  inputSection: {
    marginBottom: 20,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 9,
  },

  inputContainer: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 15,
  },

  input: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    marginLeft: 12,
    paddingVertical: 0,
  },

  passwordToggle: {
    padding: 5,
  },


  // ==================================================
  // FORGOT PASSWORD
  // ==================================================

  forgotContainer: {
    alignSelf: 'flex-end',
    marginTop: -5,
    marginBottom: 25,
  },

  forgotText: {
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '600',
  },


  // ==================================================
  // LOGIN BUTTON
  // ==================================================

  loginButton: {
    height: 55,
    backgroundColor: '#2563EB',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

  disabledButton: {
    opacity: 0.5,
  },

  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },


  // ==================================================
  // FOOTER
  // ==================================================

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    marginTop: 35,
  },

  footerText: {
    fontSize: 12,
    color: '#64748B',
  },

});


// ==================================================
// EXPORT SCREEN
// ==================================================

export default LoginScreen;