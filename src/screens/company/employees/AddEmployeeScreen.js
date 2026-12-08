
import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
  Alert,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

import { SafeAreaView } from 'react-native-safe-area-context';

import { createEmployee } from '../../../services/employeeService';

// ==================================================
// INITIAL FORM
// ==================================================

const INITIAL_FORM = {
  employeeName: '',
  designation: '',
  phoneNumber: '',
  email: '',
  password: '',
  confirmPassword: '',
};

// ==================================================
// ADD EMPLOYEE SCREEN
// ==================================================

const AddEmployeeScreen = ({ navigation }) => {
  const [form, setForm] = useState(INITIAL_FORM);

  const [errors, setErrors] = useState({});

  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  // ==================================================
  // HANDLE INPUT CHANGE
  // ==================================================

  const handleChange = (field, value) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));

    setErrors(previous => ({
      ...previous,
      [field]: '',
    }));
  };

  // ==================================================
  // VALIDATE FORM
  // ==================================================

  const validateForm = () => {
    const newErrors = {};

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const phoneRegex = /^\+?\d{7,15}$/;

    const phoneNumber = form.phoneNumber
      .trim()
      .replace(/[\s()-]/g, '');

    // Employee name
    if (!form.employeeName.trim()) {
      newErrors.employeeName = 'Employee name is required';
    }

    // Designation
    if (!form.designation.trim()) {
      newErrors.designation = 'Designation is required';
    }

    // Phone number
    if (!phoneNumber) {
      newErrors.phoneNumber = 'Phone number is required';
    } else if (!phoneRegex.test(phoneNumber)) {
      newErrors.phoneNumber = 'Enter a valid phone number';
    }

    // Email
    if (!form.email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!emailRegex.test(form.email.trim())) {
      newErrors.email = 'Enter a valid email address';
    }

    // Password
    if (!form.password) {
      newErrors.password = 'Password is required';
    } else if (form.password.length < 8) {
      newErrors.password =
        'Password must contain at least 8 characters';
    }

    // Confirm password
    if (!form.confirmPassword) {
      newErrors.confirmPassword =
        'Please confirm your password';
    } else if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // ==================================================
  // CREATE EMPLOYEE
  // ==================================================

  const handleCreateEmployee = async () => {
    if (loading) return;

    if (!validateForm()) {
      Alert.alert(
        'Validation Error',
        'Please check the required fields.',
      );

      return;
    }

    setLoading(true);

    try {
      const employeeData = {
        employee_name: form.employeeName.trim(),

        designation: form.designation.trim(),

        phone_number: form.phoneNumber
          .trim()
          .replace(/[\s()-]/g, ''),

        email: form.email.trim().toLowerCase(),

        password: form.password,
      };

      const employee = await createEmployee(employeeData);

      // Reset form
      setForm(INITIAL_FORM);

      setErrors({});

      setShowPassword(false);

      setShowConfirmPassword(false);

      // Success message
      Alert.alert(
        'Success',
        `Employee created successfully.\n\nEmployee ID: ${employee.employee_code}`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ],
        {
          cancelable: false,
        },
      );
    } catch (error) {
      Alert.alert(
        'Error',
        error.message || 'Unable to create employee',
      );
    } finally {
      setLoading(false);
    }
  };

  // ==================================================
  // HANDLE BACK
  // ==================================================

  const handleBack = () => {
    if (!loading) {
      navigation.goBack();
    }
  };

  // ==================================================
  // RENDER SCREEN
  // ==================================================

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F8FAFC"
      />

      {/* HEADER */}

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          disabled={loading}
          activeOpacity={0.7}
        >
          <Icon
            name="arrow-left"
            size={22}
            color="#0F172A"
          />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>
            Add Employee
          </Text>

          <Text style={styles.headerSubtitle}>
            Register a new employee
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {/* INFORMATION BANNER */}

          <View style={styles.infoBanner}>
            <View style={styles.infoIcon}>
              <Icon
                name="user-plus"
                size={24}
                color="#2563EB"
              />
            </View>

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>
                New Employee Registration
              </Text>

              <Text style={styles.infoDescription}>
                Enter employee details and login credentials.
                Employee ID will be generated automatically.
              </Text>
            </View>
          </View>

          {/* EMPLOYEE INFORMATION */}

          <View style={styles.section}>
            <SectionHeader
              icon="user"
              title="Employee Information"
              subtitle="Basic details of the employee"
            />

            <FormInput
              label="Employee Name"
              icon="user"
              placeholder="Enter employee name"
              value={form.employeeName}
              onChangeText={value =>
                handleChange('employeeName', value)
              }
              error={errors.employeeName}
              editable={!loading}
              autoCapitalize="words"
              required
            />

            <FormInput
              label="Designation"
              icon="briefcase"
              placeholder="Enter designation"
              value={form.designation}
              onChangeText={value =>
                handleChange('designation', value)
              }
              error={errors.designation}
              editable={!loading}
              autoCapitalize="words"
              required
            />

            <FormInput
              label="Phone Number"
              icon="phone"
              placeholder="Enter phone number"
              value={form.phoneNumber}
              onChangeText={value =>
                handleChange('phoneNumber', value)
              }
              error={errors.phoneNumber}
              keyboardType="phone-pad"
              editable={!loading}
              required
            />
          </View>

          {/* LOGIN CREDENTIALS */}

          <View style={styles.section}>
            <SectionHeader
              icon="lock"
              title="Login Credentials"
              subtitle="Create employee login access"
            />

            <FormInput
              label="Email Address"
              icon="mail"
              placeholder="Enter email address"
              value={form.email}
              onChangeText={value =>
                handleChange('email', value)
              }
              error={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!loading}
              required
            />

            <FormInput
              label="Password"
              icon="lock"
              placeholder="Enter password"
              value={form.password}
              onChangeText={value =>
                handleChange('password', value)
              }
              error={errors.password}
              secureTextEntry={!showPassword}
              isPassword
              showPassword={showPassword}
              onTogglePassword={() =>
                setShowPassword(previous => !previous)
              }
              autoCapitalize="none"
              editable={!loading}
              required
            />

            <FormInput
              label="Confirm Password"
              icon="lock"
              placeholder="Re-enter password"
              value={form.confirmPassword}
              onChangeText={value =>
                handleChange('confirmPassword', value)
              }
              error={errors.confirmPassword}
              secureTextEntry={!showConfirmPassword}
              isPassword
              showPassword={showConfirmPassword}
              onTogglePassword={() =>
                setShowConfirmPassword(previous => !previous)
              }
              autoCapitalize="none"
              editable={!loading}
              required
            />

            <View style={styles.passwordHint}>
              <Icon
                name="info"
                size={15}
                color="#64748B"
              />

              <Text style={styles.passwordHintText}>
                Password must contain at least 8 characters.
              </Text>
            </View>
          </View>

          {/* ACCOUNT STATUS */}

          <View style={styles.statusCard}>
            <View style={styles.statusIcon}>
              <Icon
                name="check-circle"
                size={22}
                color="#16A34A"
              />
            </View>

            <View style={styles.statusContent}>
              <Text style={styles.statusTitle}>
                Account Status
              </Text>

              <Text style={styles.statusDescription}>
                New employees are active by default.
              </Text>
            </View>

            <View style={styles.statusBadge}>
              <View style={styles.statusDot} />

              <Text style={styles.statusBadgeText}>
                Active
              </Text>
            </View>
          </View>

          {/* CREATE EMPLOYEE BUTTON */}

          <TouchableOpacity
            style={[
              styles.submitButton,
              loading && styles.disabledButton,
            ]}
            onPress={handleCreateEmployee}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <>
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />

                <Text style={styles.submitButtonText}>
                  Creating Employee...
                </Text>
              </>
            ) : (
              <>
                <Icon
                  name="user-plus"
                  size={20}
                  color="#FFFFFF"
                />

                <Text style={styles.submitButtonText}>
                  Create Employee
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* CANCEL BUTTON */}

          <TouchableOpacity
            style={[
              styles.cancelButton,
              loading && styles.disabledButton,
            ]}
            onPress={handleBack}
            disabled={loading}
            activeOpacity={0.7}
          >
            <Text style={styles.cancelButtonText}>
              Cancel
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// ==================================================
// REUSABLE SECTION HEADER
// ==================================================

const SectionHeader = ({ icon, title, subtitle }) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionIcon}>
      <Icon
        name={icon}
        size={20}
        color="#2563EB"
      />
    </View>

    <View style={styles.sectionHeaderContent}>
      <Text style={styles.sectionTitle}>
        {title}
      </Text>

      <Text style={styles.sectionSubtitle}>
        {subtitle}
      </Text>
    </View>
  </View>
);

// ==================================================
// REUSABLE FORM INPUT
// ==================================================

const FormInput = ({
  label,
  icon,
  placeholder,
  value,
  onChangeText,
  error,
  required = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  editable = true,
  secureTextEntry = false,
  isPassword = false,
  showPassword = false,
  onTogglePassword,
}) => {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>
        {label}

        {required && (
          <Text style={styles.requiredText}> *</Text>
        )}
      </Text>

      <View
        style={[
          styles.inputContainer,
          focused && styles.focusedInput,
          error && styles.errorInput,
          !editable && styles.disabledInput,
        ]}
      >
        <Icon
          name={icon}
          size={19}
          color={
            error
              ? '#DC2626'
              : focused
                ? '#2563EB'
                : '#94A3B8'
          }
        />

        <TextInput
          style={styles.textInput}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          editable={editable}
          secureTextEntry={secureTextEntry}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />

        {isPassword && (
          <TouchableOpacity
            onPress={onTogglePassword}
            disabled={!editable}
            style={styles.passwordToggle}
            accessibilityRole="button"
            accessibilityLabel={
              showPassword ? 'Hide password' : 'Show password'
            }
          >
            <Icon
              name={showPassword ? 'eye-off' : 'eye'}
              size={20}
              color="#64748B"
            />
          </TouchableOpacity>
        )}
      </View>

      {!!error && (
        <View style={styles.errorContainer}>
          <Icon
            name="alert-circle"
            size={13}
            color="#DC2626"
          />

          <Text style={styles.errorText}>
            {error}
          </Text>
        </View>
      )}
    </View>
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

  keyboardContainer: {
    flex: 1,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 18,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },

  headerContent: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
  },

  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 28,
  },

  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },

  infoIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  infoContent: {
    flex: 1,
  },

  infoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E40AF',
    marginBottom: 5,
  },

  infoDescription: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 19,
  },

  section: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 16,
    marginBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  sectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  sectionHeaderContent: {
    flex: 1,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },

  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },

  inputGroup: {
    marginBottom: 18,
  },

  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 9,
  },

  requiredText: {
    color: '#DC2626',
  },

  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
  },

  focusedInput: {
    borderColor: '#2563EB',
    backgroundColor: '#FFFFFF',
  },

  errorInput: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },

  disabledInput: {
    opacity: 0.6,
  },

  textInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    marginLeft: 10,
    paddingVertical: 12,
  },

  passwordToggle: {
    padding: 5,
    marginLeft: 5,
  },

  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },

  errorText: {
    flex: 1,
    fontSize: 11,
    color: '#DC2626',
    marginLeft: 5,
  },

  passwordHint: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  passwordHintText: {
    flex: 1,
    fontSize: 12,
    color: '#64748B',
    marginLeft: 7,
    lineHeight: 18,
  },

  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 15,
    marginBottom: 24,
  },

  statusIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#DCFCE7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  statusContent: {
    flex: 1,
  },

  statusTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },

  statusDescription: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 17,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    marginLeft: 8,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
    marginRight: 5,
  },

  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#15803D',
  },

  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 12,
    minHeight: 54,
    paddingHorizontal: 16,
    marginBottom: 12,
  },

  submitButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 10,
  },

  cancelButton: {
    minHeight: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },

  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },

  disabledButton: {
    opacity: 0.6,
  },
});

export default AddEmployeeScreen;
