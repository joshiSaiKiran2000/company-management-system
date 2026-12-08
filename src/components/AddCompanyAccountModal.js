import React, {
  useState,
  useEffect,
  useRef,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  Keyboard,
} from 'react-native';

import Feather from 'react-native-vector-icons/Feather';

import {useAuth} from '../context/AuthContext';


// ==================================================
// COLORS
// ==================================================

const COLORS = {
  primary: '#2563EB',
  primaryLight: '#EFF6FF',
  primaryDark: '#1E40AF',

  white: '#FFFFFF',

  text: '#0F172A',
  textSecondary: '#64748B',

  border: '#E2E8F0',
  inputBorder: '#CBD5E1',
  placeholder: '#94A3B8',

  background: '#F8FAFC',

  danger: '#DC2626',
  dangerLight: '#FEF2F2',
};


// ==================================================
// EMAIL VALIDATION
// ==================================================

const isValidEmail = email => {

  const emailPattern =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  return emailPattern.test(email.trim());

};


// ==================================================
// ADD COMPANY ACCOUNT MODAL
// ==================================================

const AddCompanyAccountModal = ({
  visible,
  onClose,
  onBack,
  onSuccess,
}) => {

  // ==================================================
  // AUTH CONTEXT
  // ==================================================

  const {
    addCompanyAccount,
    addingCompany,
    switchingCompany,
    logoutLoading,
    logoutAllLoading,
  } = useAuth();


  // ==================================================
  // FORM STATES
  // ==================================================

  const [email, setEmail] =
    useState('');

  const [password, setPassword] =
    useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState('');

  const [focusedField, setFocusedField] =
    useState(null);


  // ==================================================
  // REFERENCES
  // ==================================================

  const mountedRef = useRef(false);

  const submittingRef = useRef(false);

  const passwordInputRef = useRef(null);


  // ==================================================
  // COMPONENT LIFECYCLE
  // ==================================================

  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

    };

  }, []);


  // ==================================================
  // RESET FORM
  // ==================================================

  const resetForm = () => {

    setEmail('');

    setPassword('');

    setShowPassword(false);

    setError('');

    setFocusedField(null);

  };


  // ==================================================
  // RESET WHEN MODAL OPENS OR CLOSES
  // ==================================================

  useEffect(() => {

    resetForm();

  }, [visible]);


  // ==================================================
  // BUSY STATUS
  // ==================================================

  const isBusy =
    submitting ||
    addingCompany ||
    switchingCompany ||
    logoutLoading ||
    logoutAllLoading;


  // ==================================================
  // HANDLE CLOSE
  // ==================================================

  const handleClose = () => {

    if (
      isBusy ||
      submittingRef.current
    ) {
      return;
    }

    Keyboard.dismiss();

    resetForm();

    onClose?.();

  };


  // ==================================================
  // BACK TO SAVED COMPANIES
  // ==================================================

  const handleBack = () => {

    if (
      isBusy ||
      submittingRef.current
    ) {
      return;
    }

    Keyboard.dismiss();

    resetForm();

    if (onBack) {

      onBack();

    } else {

      onClose?.();

    }

  };


  // ==================================================
  // HANDLE EMAIL CHANGE
  // ==================================================

  const handleEmailChange = value => {

    setEmail(value);

    if (error) {

      setError('');

    }

  };


  // ==================================================
  // HANDLE PASSWORD CHANGE
  // ==================================================

  const handlePasswordChange = value => {

    setPassword(value);

    if (error) {

      setError('');

    }

  };


  // ==================================================
  // VALIDATE FORM
  // ==================================================

  const validateForm = () => {

    if (!email.trim()) {

      setError(
        'Please enter your company email address.',
      );

      return false;

    }

    if (!isValidEmail(email)) {

      setError(
        'Please enter a valid email address.',
      );

      return false;

    }

    if (!password) {

      setError(
        'Please enter your password.',
      );

      return false;

    }

    return true;

  };


  // ==================================================
  // HANDLE ADD COMPANY
  // ==================================================

  const handleAddCompany = async () => {

    // Prevent duplicate authentication requests.

    if (
      isBusy ||
      submittingRef.current
    ) {
      return;
    }

    setError('');

    if (!validateForm()) {
      return;
    }

    submittingRef.current = true;

    setSubmitting(true);

    Keyboard.dismiss();

    try {

      // Authenticate and validate the company
      // using our existing AuthContext.

      const result =
        await addCompanyAccount(
          email.trim(),
          password,
        );

      // AuthContext automatically saves the new
      // company and activates its session.

      if (mountedRef.current) {

        resetForm();

        onClose?.();

        onSuccess?.(result);

      }

    } catch (err) {

      if (mountedRef.current) {

        setPassword('');

        setShowPassword(false);

        setError(
          err?.message ||
            'Unable to add company account. Please try again.',
        );

      }

    } finally {

      submittingRef.current = false;

      if (mountedRef.current) {

        setSubmitting(false);

      }

    }

  };


  // ==================================================
  // MODAL UI
  // ==================================================

  return (

    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}>

      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }>

        <View style={styles.modalContainer}>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bounces={false}>


            {/* ==================================== */}
            {/* MODAL HEADER */}
            {/* ==================================== */}

            <View style={styles.header}>

              <View style={styles.headerIcon}>

                <Feather
                  name="briefcase"
                  size={23}
                  color={COLORS.primary}
                />

              </View>

              <View style={styles.headerContent}>

                <Text style={styles.headerTitle}>

                  Add Company

                </Text>

                <Text style={styles.headerSubtitle}>

                  Login to another company account

                </Text>

              </View>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={handleClose}
                disabled={isBusy}
                accessibilityRole="button"
                accessibilityLabel="Close add company">

                <Feather
                  name="x"
                  size={23}
                  color={
                    isBusy
                      ? COLORS.placeholder
                      : COLORS.textSecondary
                  }
                />

              </TouchableOpacity>

            </View>


            {/* ==================================== */}
            {/* DIVIDER */}
            {/* ==================================== */}

            <View style={styles.divider} />


            {/* ==================================== */}
            {/* INFORMATION MESSAGE */}
            {/* ==================================== */}

            <View style={styles.infoContainer}>

              <Feather
                name="info"
                size={19}
                color={COLORS.primary}
              />

              <Text style={styles.infoText}>

                Your current company account will
                remain saved. You can switch back
                while its session is valid.

              </Text>

            </View>


            {/* ==================================== */}
            {/* ERROR MESSAGE */}
            {/* ==================================== */}

            {error ? (

              <View
                style={styles.errorContainer}
                accessibilityLiveRegion="polite">

                <Feather
                  name="alert-circle"
                  size={19}
                  color={COLORS.danger}
                />

                <Text style={styles.errorText}>

                  {error}

                </Text>

              </View>

            ) : null}


            {/* ==================================== */}
            {/* EMAIL ADDRESS */}
            {/* ==================================== */}

            <View style={styles.formGroup}>

              <Text style={styles.label}>

                Email Address

                <Text style={styles.required}>

                  {' *'}

                </Text>

              </Text>

              <View
                style={[
                  styles.inputContainer,

                  focusedField === 'email' &&
                    styles.focusedInput,

                  isBusy &&
                    styles.disabledInput,
                ]}>

                <Feather
                  name="mail"
                  size={19}
                  color={
                    focusedField === 'email'
                      ? COLORS.primary
                      : COLORS.textSecondary
                  }
                />

                <TextInput
                  style={styles.input}
                  placeholder="Enter company email"
                  placeholderTextColor={
                    COLORS.placeholder
                  }
                  value={email}
                  onChangeText={handleEmailChange}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  editable={!isBusy}
                  returnKeyType="next"
                  accessibilityLabel="Company email address"
                  onFocus={() =>
                    setFocusedField('email')
                  }
                  onBlur={() =>
                    setFocusedField(null)
                  }
                  onSubmitEditing={() =>
                    passwordInputRef.current?.focus()
                  }
                />

              </View>

            </View>


            {/* ==================================== */}
            {/* PASSWORD */}
            {/* ==================================== */}

            <View style={styles.formGroup}>

              <Text style={styles.label}>

                Password

                <Text style={styles.required}>

                  {' *'}

                </Text>

              </Text>

              <View
                style={[
                  styles.inputContainer,

                  focusedField === 'password' &&
                    styles.focusedInput,

                  isBusy &&
                    styles.disabledInput,
                ]}>

                <Feather
                  name="lock"
                  size={19}
                  color={
                    focusedField === 'password'
                      ? COLORS.primary
                      : COLORS.textSecondary
                  }
                />

                <TextInput
                  ref={passwordInputRef}
                  style={styles.input}
                  placeholder="Enter password"
                  placeholderTextColor={
                    COLORS.placeholder
                  }
                  value={password}
                  onChangeText={handlePasswordChange}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="current-password"
                  editable={!isBusy}
                  returnKeyType="done"
                  accessibilityLabel="Company password"
                  onFocus={() =>
                    setFocusedField('password')
                  }
                  onBlur={() =>
                    setFocusedField(null)
                  }
                  onSubmitEditing={handleAddCompany}
                />

                <TouchableOpacity
                  style={styles.passwordToggle}
                  disabled={isBusy}
                  onPress={() =>
                    setShowPassword(
                      previous => !previous,
                    )
                  }
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }>

                  <Feather
                    name={
                      showPassword
                        ? 'eye'
                        : 'eye-off'
                    }
                    size={20}
                    color={COLORS.textSecondary}
                  />

                </TouchableOpacity>

              </View>

            </View>


            {/* ==================================== */}
            {/* LOGIN AND ADD COMPANY */}
            {/* ==================================== */}

            <TouchableOpacity
              style={[
                styles.submitButton,

                isBusy &&
                  styles.disabledButton,
              ]}
              activeOpacity={0.8}
              disabled={isBusy}
              onPress={handleAddCompany}
              accessibilityRole="button">

              {isBusy ? (

                <ActivityIndicator
                  size="small"
                  color={COLORS.white}
                />

              ) : (

                <Feather
                  name="log-in"
                  size={20}
                  color={COLORS.white}
                />

              )}

              <Text style={styles.submitButtonText}>

                {isBusy
                  ? 'Authenticating...'
                  : 'Login & Add Company'}

              </Text>

            </TouchableOpacity>


            {/* ==================================== */}
            {/* BACK TO SAVED COMPANIES */}
            {/* ==================================== */}

            <TouchableOpacity
              style={[
                styles.backButton,

                isBusy &&
                  styles.disabledButton,
              ]}
              activeOpacity={0.7}
              disabled={isBusy}
              onPress={handleBack}
              accessibilityRole="button">

              <Feather
                name="arrow-left"
                size={17}
                color={COLORS.textSecondary}
              />

              <Text style={styles.backButtonText}>

                Back to Saved Companies

              </Text>

            </TouchableOpacity>


            {/* ==================================== */}
            {/* SECURITY INFORMATION */}
            {/* ==================================== */}

            <View style={styles.footerDivider} />

            <View style={styles.securityContainer}>

              <Feather
                name="shield"
                size={15}
                color={COLORS.textSecondary}
              />

              <Text style={styles.securityText}>

                Your password is never stored

              </Text>

            </View>

          </ScrollView>

        </View>

      </KeyboardAvoidingView>

    </Modal>

  );

};


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  // ==================================================
  // MODAL CONTAINER
  // ==================================================

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },

  modalContainer: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '90%',
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },


  // ==================================================
  // HEADER
  // ==================================================

  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerContent: {
    flex: 1,
    marginLeft: 12,
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.text,
  },

  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 17,
  },

  closeButton: {
    width: 34,
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 18,
  },


  // ==================================================
  // INFORMATION MESSAGE
  // ==================================================

  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    padding: 12,
    borderRadius: 11,
    marginBottom: 20,
  },

  infoText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.primaryDark,
    lineHeight: 19,
    marginLeft: 9,
  },


  // ==================================================
  // FORM
  // ==================================================

  formGroup: {
    marginBottom: 18,
  },

  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },

  required: {
    color: COLORS.danger,
  },

  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 51,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    paddingHorizontal: 13,
  },

  focusedInput: {
    borderColor: COLORS.primary,
  },

  disabledInput: {
    backgroundColor: COLORS.background,
    opacity: 0.7,
  },

  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    paddingVertical: 13,
    marginLeft: 10,
  },

  passwordToggle: {
    padding: 5,
    marginLeft: 5,
  },


  // ==================================================
  // ERROR MESSAGE
  // ==================================================

  errorContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.dangerLight,
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },

  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.danger,
    lineHeight: 18,
    marginLeft: 8,
  },


  // ==================================================
  // SUBMIT BUTTON
  // ==================================================

  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    minHeight: 49,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 14,
    marginTop: 4,
  },

  submitButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
    marginLeft: 9,
  },

  disabledButton: {
    opacity: 0.6,
  },


  // ==================================================
  // BACK BUTTON
  // ==================================================

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    marginTop: 3,
  },

  backButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
    marginLeft: 7,
  },


  // ==================================================
  // SECURITY INFORMATION
  // ==================================================

  footerDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginTop: 3,
    marginBottom: 14,
  },

  securityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  securityText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginLeft: 6,
  },

});


// ==================================================
// EXPORT COMPONENT
// ==================================================

export default AddCompanyAccountModal;