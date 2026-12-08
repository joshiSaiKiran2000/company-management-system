
import React, {
  useState,
  useEffect,
  useCallback,
} from 'react';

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

import {
  getEmployeeById,
  updateEmployee,
} from '../../../services/employeeService';

// ==================================================
// INITIAL FORM
// ==================================================

const INITIAL_FORM = {
  employeeName: '',
  designation: '',
  phoneNumber: '',
  status: 'active',
};

// ==================================================
// EDIT EMPLOYEE SCREEN
// ==================================================

const EditEmployeeScreen = ({ navigation, route }) => {
  const employeeId = route.params?.employeeId;

  const [employee, setEmployee] = useState(null);

  const [form, setForm] = useState(INITIAL_FORM);

  const [errors, setErrors] = useState({});

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');

  // ==================================================
  // FETCH EMPLOYEE DETAILS
  // ==================================================

  const fetchEmployee = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await getEmployeeById(employeeId);

      setEmployee(data);

      setForm({
        employeeName: data.employee_name || '',
        designation: data.designation || '',
        phoneNumber: data.phone_number || '',
        status: data.status || 'active',
      });

      setErrors({});
    } catch (error) {
      setError(
        error.message || 'Unable to fetch employee details',
      );
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    fetchEmployee();
  }, [fetchEmployee]);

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
  // GET EMPLOYEE INITIALS
  // ==================================================

  const getInitials = name => {
    return (name || 'Employee')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase();
  };

  // ==================================================
  // CHECK UNSAVED CHANGES
  // ==================================================

  const hasChanges = () => {
    if (!employee) return false;

    return (
      form.employeeName.trim() !==
        (employee.employee_name || '') ||

      form.designation.trim() !==
        (employee.designation || '') ||

      form.phoneNumber.trim() !==
        (employee.phone_number || '') ||

      form.status !== employee.status
    );
  };

  // ==================================================
  // VALIDATE FORM
  // ==================================================

  const validateForm = () => {
    const newErrors = {};

    const phoneRegex = /^\+?\d{7,15}$/;

    const phoneNumber = form.phoneNumber
      .trim()
      .replace(/[\s()-]/g, '');

    if (!form.employeeName.trim()) {
      newErrors.employeeName =
        'Employee name is required';
    }

    if (!form.designation.trim()) {
      newErrors.designation =
        'Designation is required';
    }

    if (!phoneNumber) {
      newErrors.phoneNumber =
        'Phone number is required';
    } else if (!phoneRegex.test(phoneNumber)) {
      newErrors.phoneNumber =
        'Enter a valid phone number';
    }

    if (!['active', 'inactive'].includes(form.status)) {
      newErrors.status = 'Invalid account status';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // ==================================================
  // UPDATE EMPLOYEE
  // ==================================================

  const saveEmployee = async () => {
    if (saving) return;

    setSaving(true);

    try {
      const employeeData = {
        employee_name: form.employeeName.trim(),

        designation: form.designation.trim(),

        phone_number: form.phoneNumber
          .trim()
          .replace(/[\s()-]/g, ''),

        status: form.status,
      };

      const updatedEmployee = await updateEmployee(
        employeeId,
        employeeData,
      );

      setEmployee(updatedEmployee);

      setForm({
        employeeName: updatedEmployee.employee_name || '',
        designation: updatedEmployee.designation || '',
        phoneNumber: updatedEmployee.phone_number || '',
        status: updatedEmployee.status,
      });

      setErrors({});

      Alert.alert(
        'Success',
        'Employee updated successfully.',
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
        error.message || 'Unable to update employee',
      );
    } finally {
      setSaving(false);
    }
  };

  // ==================================================
  // HANDLE UPDATE BUTTON
  // ==================================================

  const handleUpdateEmployee = () => {
    if (saving || !employee) return;

    if (!validateForm()) {
      Alert.alert(
        'Validation Error',
        'Please check the required fields.',
      );

      return;
    }

    if (!hasChanges()) {
      Alert.alert(
        'No Changes',
        'No changes have been made to the employee.',
      );

      return;
    }

    // Confirm employee deactivation
    if (
      employee.status === 'active' &&
      form.status === 'inactive'
    ) {
      Alert.alert(
        'Deactivate Employee',
        'This employee will no longer be able to access the application. Do you want to continue?',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Deactivate',
            style: 'destructive',
            onPress: saveEmployee,
          },
        ],
      );

      return;
    }

    saveEmployee();
  };

  // ==================================================
  // HANDLE BACK
  // ==================================================

  const handleBack = () => {
    if (saving) return;

    if (hasChanges()) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. Do you want to discard them?',
        [
          {
            text: 'Keep Editing',
            style: 'cancel',
          },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.goBack(),
          },
        ],
      );

      return;
    }

    navigation.goBack();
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
          disabled={saving}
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
            Edit Employee
          </Text>

          <Text style={styles.headerSubtitle}>
            Update employee information
          </Text>
        </View>
      </View>

      {/* LOADING STATE */}

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.loadingText}>
            Loading employee details...
          </Text>
        </View>
      ) : error || !employee ? (
        // ERROR STATE

        <View style={styles.centerContainer}>
          <View style={styles.errorIcon}>
            <Icon
              name="alert-circle"
              size={32}
              color="#DC2626"
            />
          </View>

          <Text style={styles.errorTitle}>
            Unable to load employee
          </Text>

          <Text style={styles.errorDescription}>
            {error || 'Employee details not found'}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={fetchEmployee}
          >
            <Icon
              name="refresh-cw"
              size={17}
              color="#FFFFFF"
            />

            <Text style={styles.retryButtonText}>
              Try Again
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={
            Platform.OS === 'ios'
              ? 'padding'
              : undefined
          }
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {/* EMPLOYEE OVERVIEW */}

            <View style={styles.overviewCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {getInitials(employee.employee_name)}
                </Text>
              </View>

              <View style={styles.overviewContent}>
                <Text style={styles.overviewName}>
                  {employee.employee_name}
                </Text>

                <Text style={styles.overviewCode}>
                  {employee.employee_code}
                </Text>

                <Text style={styles.overviewDesignation}>
                  {employee.designation || 'Not specified'}
                </Text>
              </View>
            </View>

            {/* EMPLOYEE INFORMATION */}

            <View style={styles.section}>
              <SectionHeader
                icon="user"
                title="Employee Information"
                subtitle="Update basic employee details"
              />

              {/* READ-ONLY EMPLOYEE ID */}

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  Employee ID
                </Text>

                <View style={styles.readOnlyContainer}>
                  <Icon
                    name="hash"
                    size={19}
                    color="#94A3B8"
                  />

                  <Text style={styles.readOnlyText}>
                    {employee.employee_code}
                  </Text>

                  <Icon
                    name="lock"
                    size={16}
                    color="#94A3B8"
                  />
                </View>

                <Text style={styles.fieldHint}>
                  Employee ID cannot be modified.
                </Text>
              </View>

              <FormInput
                label="Employee Name"
                icon="user"
                placeholder="Enter employee name"
                value={form.employeeName}
                onChangeText={value =>
                  handleChange('employeeName', value)
                }
                error={errors.employeeName}
                editable={!saving}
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
                editable={!saving}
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
                editable={!saving}
                required
              />
            </View>

            {/* ACCOUNT STATUS */}

            <View style={styles.section}>
              <SectionHeader
                icon="shield"
                title="Account Status"
                subtitle="Manage employee access"
              />

              <TouchableOpacity
                style={[
                  styles.statusOption,
                  form.status === 'active' &&
                    styles.selectedActiveOption,
                ]}
                onPress={() =>
                  handleChange('status', 'active')
                }
                disabled={saving}
                activeOpacity={0.7}
              >
                <View style={styles.activeIcon}>
                  <Icon
                    name="check-circle"
                    size={23}
                    color="#16A34A"
                  />
                </View>

                <View style={styles.statusContent}>
                  <Text style={styles.statusTitle}>
                    Active
                  </Text>

                  <Text style={styles.statusDescription}>
                    Employee account is enabled
                  </Text>
                </View>

                <View
                  style={[
                    styles.radioOuter,
                    form.status === 'active' &&
                      styles.activeRadioOuter,
                  ]}
                >
                  {form.status === 'active' && (
                    <View style={styles.activeRadioInner} />
                  )}
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.statusOption,
                  form.status === 'inactive' &&
                    styles.selectedInactiveOption,
                ]}
                onPress={() =>
                  handleChange('status', 'inactive')
                }
                disabled={saving}
                activeOpacity={0.7}
              >
                <View style={styles.inactiveIcon}>
                  <Icon
                    name="slash"
                    size={23}
                    color="#DC2626"
                  />
                </View>

                <View style={styles.statusContent}>
                  <Text style={styles.statusTitle}>
                    Inactive
                  </Text>

                  <Text style={styles.statusDescription}>
                    Employee account is disabled
                  </Text>
                </View>

                <View
                  style={[
                    styles.radioOuter,
                    form.status === 'inactive' &&
                      styles.inactiveRadioOuter,
                  ]}
                >
                  {form.status === 'inactive' && (
                    <View style={styles.inactiveRadioInner} />
                  )}
                </View>
              </TouchableOpacity>

              {!!errors.status && (
                <Text style={styles.errorText}>
                  {errors.status}
                </Text>
              )}

              {form.status === 'inactive' && (
                <View style={styles.warningBanner}>
                  <Icon
                    name="alert-triangle"
                    size={18}
                    color="#D97706"
                  />

                  <Text style={styles.warningText}>
                    Inactive employees cannot access
                    protected application data.
                  </Text>
                </View>
              )}
            </View>

            {/* SAVE CHANGES BUTTON */}

            <TouchableOpacity
              style={[
                styles.submitButton,
                saving && styles.disabledButton,
              ]}
              onPress={handleUpdateEmployee}
              disabled={saving}
              activeOpacity={0.8}
            >
              {saving ? (
                <>
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />

                  <Text style={styles.submitButtonText}>
                    Saving Changes...
                  </Text>
                </>
              ) : (
                <>
                  <Icon
                    name="save"
                    size={20}
                    color="#FFFFFF"
                  />

                  <Text style={styles.submitButtonText}>
                    Save Changes
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* CANCEL BUTTON */}

            <TouchableOpacity
              style={[
                styles.cancelButton,
                saving && styles.disabledButton,
              ]}
              onPress={handleBack}
              disabled={saving}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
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
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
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

  overviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
  },

  avatar: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },

  avatarText: {
    fontSize: 23,
    fontWeight: '700',
    color: '#2563EB',
  },

  overviewContent: {
    flex: 1,
  },

  overviewName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },

  overviewCode: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
    marginTop: 5,
  },

  overviewDesignation: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 5,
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

  readOnlyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
  },

  readOnlyText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    marginLeft: 10,
  },

  fieldHint: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 7,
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

  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },

  selectedActiveOption: {
    backgroundColor: '#F0FDF4',
    borderColor: '#16A34A',
  },

  selectedInactiveOption: {
    backgroundColor: '#FEF2F2',
    borderColor: '#DC2626',
  },

  activeIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#DCFCE7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  inactiveIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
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
    marginTop: 5,
    lineHeight: 17,
  },

  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },

  activeRadioOuter: {
    borderColor: '#16A34A',
  },

  inactiveRadioOuter: {
    borderColor: '#DC2626',
  },

  activeRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#16A34A',
  },

  inactiveRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#DC2626',
  },

  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 10,
    padding: 12,
    marginTop: 4,
  },

  warningText: {
    flex: 1,
    fontSize: 12,
    color: '#92400E',
    lineHeight: 19,
    marginLeft: 9,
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

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },

  loadingText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 14,
  },

  errorIcon: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },

  errorDescription: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 20,
  },

  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
});

export default EditEmployeeScreen;
