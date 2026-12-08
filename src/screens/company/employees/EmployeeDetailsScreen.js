
import React, {
  useState,
  useCallback,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Alert
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

import { SafeAreaView } from 'react-native-safe-area-context';

import { useFocusEffect } from '@react-navigation/native';

import { getEmployeeById, deleteEmployee } from '../../../services/employeeService';

// ==================================================
// EMPLOYEE DETAILS SCREEN
// ==================================================

const EmployeeDetailsScreen = ({ navigation, route }) => {
  const employeeId = route.params?.employeeId;

  const [employee, setEmployee] = useState(null);

  const [deleting, setDeleting] = useState(false);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState('');

  // ==================================================
  // FETCH EMPLOYEE DETAILS
  // ==================================================

  const fetchEmployeeDetails = useCallback(async () => {
    setError('');

    try {
      const data = await getEmployeeById(employeeId);

      setEmployee(data);
    } catch (error) {
      setError(
        error.message || 'Unable to fetch employee details',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [employeeId]);

  // ==================================================
  // REFRESH WHEN SCREEN IS FOCUSED
  // ==================================================

  useFocusEffect(
    useCallback(() => {
      fetchEmployeeDetails();
    }, [fetchEmployeeDetails]),
  );

  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {
    setRefreshing(true);
    fetchEmployeeDetails();
  };

  // ==================================================
  // NAVIGATE TO EDIT EMPLOYEE
  // ==================================================

  const handleEditEmployee = () => {
    if (!employee) return;

    navigation.navigate('EditEmployee', {
      employeeId: employee.id,
    });
  };

  // ==================================================
  // DELETE EMPLOYEE
  // ==================================================

  const performDeleteEmployee = async () => {
    if (deleting || !employee) return;

    setDeleting(true);

    try {
      await deleteEmployee(employee.id);

      Alert.alert(
        'Success',
        'Employee deleted successfully.',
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
        'Delete Failed',
        error.message || 'Unable to delete employee',
      );

      setDeleting(false);
    }
  };

  // ==================================================
  // CONFIRM DELETE EMPLOYEE
  // ==================================================

  const handleDeleteEmployee = () => {
    if (deleting || !employee) return;

    Alert.alert(
      'Delete Employee',
      `Are you sure you want to delete ${employee.employee_name}?\n\nThis will permanently delete the employee and their login account. This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: performDeleteEmployee,
        },
      ],
      {
        cancelable: true,
      },
    );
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
  // FORMAT DATE
  // ==================================================

  const formatDate = date => {
    if (!date) return 'Not available';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Not available';
    }

    return parsedDate.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const isActive = employee?.status === 'active';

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
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
          accessibilityLabel="Go back"
        >
          <Icon
            name="arrow-left"
            size={22}
            color="#0F172A"
          />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>
            Employee Details
          </Text>

          <Text style={styles.headerSubtitle}>
            View employee information
          </Text>
        </View>

        {!loading && !error && employee && (
          <TouchableOpacity
            style={styles.headerEditButton}
            onPress={handleEditEmployee}
            activeOpacity={0.8}
            accessibilityLabel="Edit employee"
          >
            <Icon
              name="edit-2"
              size={19}
              color="#2563EB"
            />
          </TouchableOpacity>
        )}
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
            onPress={() => {
              setLoading(true);
              fetchEmployeeDetails();
            }}
            activeOpacity={0.8}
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
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#2563EB']}
              tintColor="#2563EB"
            />
          }
        >
          {/* EMPLOYEE OVERVIEW CARD */}

          <View style={styles.overviewCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {getInitials(employee.employee_name)}
              </Text>
            </View>

            <Text style={styles.employeeName}>
              {employee.employee_name}
            </Text>

            <Text style={styles.employeeCode}>
              {employee.employee_code}
            </Text>

            <Text style={styles.designation}>
              {employee.designation || 'Not specified'}
            </Text>

            <View
              style={[
                styles.statusBadge,
                isActive
                  ? styles.activeBadge
                  : styles.inactiveBadge,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: isActive
                      ? '#16A34A'
                      : '#DC2626',
                  },
                ]}
              />

              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color: isActive
                      ? '#15803D'
                      : '#DC2626',
                  },
                ]}
              >
                {isActive ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>

          {/* EMPLOYEE INFORMATION */}

          <View style={styles.section}>
            <SectionHeader
              icon="user"
              title="Employee Information"
              subtitle="Personal and professional details"
            />

            <DetailRow
              icon="hash"
              label="Employee ID"
              value={employee.employee_code}
            />

            <DetailRow
              icon="user"
              label="Employee Name"
              value={employee.employee_name}
            />

            <DetailRow
              icon="briefcase"
              label="Designation"
              value={employee.designation}
            />

            <DetailRow
              icon="phone"
              label="Phone Number"
              value={employee.phone_number}
              last
            />
          </View>

          {/* ACCOUNT INFORMATION */}

          <View style={styles.section}>
            <SectionHeader
              icon="shield"
              title="Account Information"
              subtitle="Account status and registration details"
            />

            <DetailRow
              icon="users"
              label="Account Role"
              value="Employee"
            />

            <DetailRow
              icon="activity"
              label="Account Status"
              value={isActive ? 'Active' : 'Inactive'}
              valueColor={
                isActive ? '#16A34A' : '#DC2626'
              }
            />

            <DetailRow
              icon="calendar"
              label="Registered On"
              value={formatDate(employee.created_at)}
            />

            <DetailRow
              icon="clock"
              label="Last Updated"
              value={formatDate(employee.updated_at)}
              last
            />
          </View>

          {/* ACCOUNT ACCESS INFORMATION */}

          <View
            style={[
              styles.accessCard,
              isActive
                ? styles.activeAccessCard
                : styles.inactiveAccessCard,
            ]}
          >
            <View
              style={[
                styles.accessIcon,
                {
                  backgroundColor: isActive
                    ? '#DCFCE7'
                    : '#FEE2E2',
                },
              ]}
            >
              <Icon
                name={
                  isActive
                    ? 'check-circle'
                    : 'slash'
                }
                size={23}
                color={
                  isActive ? '#16A34A' : '#DC2626'
                }
              />
            </View>

            <View style={styles.accessContent}>
              <Text
                style={[
                  styles.accessTitle,
                  {
                    color: isActive
                      ? '#15803D'
                      : '#B91C1C',
                  },
                ]}
              >
                {isActive
                  ? 'Employee Enabled'
                  : 'Employee Disabled'}
              </Text>

              <Text style={styles.accessDescription}>
                {isActive
                  ? 'Employee access is enabled, subject to company and profile status.'
                  : 'This employee cannot access protected application data.'}
              </Text>
            </View>
          </View>

          {/* ACTIONS */}

          <Text style={styles.actionsTitle}>
            Employee Actions
          </Text>

          <TouchableOpacity
            style={styles.editButton}
            onPress={handleEditEmployee}
            activeOpacity={0.8}
          >
            <Icon
              name="edit-2"
              size={19}
              color="#FFFFFF"
            />

            <Text style={styles.editButtonText}>
              Edit Employee
            </Text>
          </TouchableOpacity>

          {/* DELETE EMPLOYEE */}

          <TouchableOpacity
            style={[
              styles.deleteButton,
              deleting && styles.disabledButton,
            ]}
            onPress={handleDeleteEmployee}
            disabled={deleting}
            activeOpacity={0.8}
          >
            {deleting ? (
              <>
                <ActivityIndicator
                  size="small"
                  color="#DC2626"
                />

                <Text style={styles.deleteButtonText}>
                  Deleting Employee...
                </Text>
              </>
            ) : (
              <>
                <Icon
                  name="trash-2"
                  size={19}
                  color="#DC2626"
                />

                <Text style={styles.deleteButtonText}>
                  Delete Employee
                </Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={styles.deleteHint}>
            Permanently delete this employee and their login account.
          </Text>

          <Text style={styles.comingSoonText}>
            Employee deletion will be available later.
          </Text>
        </ScrollView>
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
// REUSABLE DETAIL ROW
// ==================================================

const DetailRow = ({
  icon,
  label,
  value,
  valueColor = '#0F172A',
  last = false,
}) => (
  <View
    style={[
      styles.detailRow,
      !last && styles.detailRowBorder,
    ]}
  >
    <View style={styles.detailIcon}>
      <Icon
        name={icon}
        size={18}
        color="#64748B"
      />
    </View>

    <View style={styles.detailContent}>
      <Text style={styles.detailLabel}>
        {label}
      </Text>

      <Text
        style={[
          styles.detailValue,
          { color: valueColor },
        ]}
        selectable
      >
        {value || 'Not available'}
      </Text>
    </View>
  </View>
);

// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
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
    marginRight: 12,
  },

  headerContent: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 23,
    fontWeight: '700',
    color: '#0F172A',
  },

  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },

  headerEditButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 28,
  },

  overviewCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },

  avatar: {
    width: 86,
    height: 86,
    borderRadius: 24,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },

  avatarText: {
    fontSize: 30,
    fontWeight: '700',
    color: '#2563EB',
  },

  employeeName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },

  employeeCode: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
    marginTop: 7,
    textAlign: 'center',
  },

  designation: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 7,
    textAlign: 'center',
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 16,
  },

  activeBadge: {
    backgroundColor: '#DCFCE7',
  },

  inactiveBadge: {
    backgroundColor: '#FEE2E2',
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 7,
  },

  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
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
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 4,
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
    lineHeight: 18,
  },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },

  detailRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  detailIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  detailContent: {
    flex: 1,
  },

  detailLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 5,
  },

  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 21,
  },

  accessCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 15,
    marginBottom: 24,
  },

  activeAccessCard: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },

  inactiveAccessCard: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },

  accessIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  accessContent: {
    flex: 1,
  },

  accessTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 5,
  },

  accessDescription: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 19,
  },

  actionsTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },

  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 12,
    minHeight: 54,
    marginBottom: 12,
  },

  editButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 10,
  },

  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    minHeight: 52,
  },

  deleteButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
    marginLeft: 10,
  },

  comingSoonText: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 10,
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

export default EmployeeDetailsScreen;
