import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Image,
  Alert,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';

import Icon from 'react-native-vector-icons/Feather';

import {useAuth} from '../../context/AuthContext';

// ==================================================
// COLORS
// ==================================================

const COLORS = {
  primary: '#2563EB',
  primaryLight: '#EFF6FF',
  background: '#F8FAFC',
  white: '#FFFFFF',
  text: '#0F172A',
  secondaryText: '#64748B',
  border: '#E2E8F0',
  success: '#16A34A',
  successLight: '#DCFCE7',
  danger: '#DC2626',
  dangerLight: '#FEF2F2',
};

// ==================================================
// HELPER FUNCTIONS
// ==================================================

const getInitials = name => {
  if (!name?.trim()) {
    return 'E';
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0).toUpperCase())
    .join('');
};

const formatDate = value => {
  if (!value) {
    return 'Not available';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateTime = value => {
  if (!value) {
    return 'Not available';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

// ==================================================
// INFORMATION ROW COMPONENT
// ==================================================

const InfoRow = ({
  icon,
  label,
  value,
  last = false,
}) => {
  return (
    <View
      style={[
        styles.infoRow,
        !last && styles.infoRowBorder,
      ]}>
      <View style={styles.infoIconContainer}>
        <Icon
          name={icon}
          size={18}
          color={COLORS.primary}
        />
      </View>

      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>
          {label}
        </Text>

        <Text style={styles.infoValue}>
          {value || 'Not available'}
        </Text>
      </View>
    </View>
  );
};

// ==================================================
// SECTION CARD COMPONENT
// ==================================================

const SectionCard = ({
  title,
  icon,
  children,
}) => {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <Icon
          name={icon}
          size={19}
          color={COLORS.primary}
        />

        <Text style={styles.sectionTitle}>
          {title}
        </Text>
      </View>

      {children}
    </View>
  );
};

// ==================================================
// STATUS BADGE COMPONENT
// ==================================================

const StatusBadge = ({status}) => {
  const isActive = status === 'active';

  return (
    <View
      style={[
        styles.statusBadge,
        {
          backgroundColor: isActive
            ? COLORS.successLight
            : COLORS.dangerLight,
        },
      ]}>
      <View
        style={[
          styles.statusDot,
          {
            backgroundColor: isActive
              ? COLORS.success
              : COLORS.danger,
          },
        ]}
      />

      <Text
        style={[
          styles.statusText,
          {
            color: isActive
              ? COLORS.success
              : COLORS.danger,
          },
        ]}>
        {isActive
          ? 'Active'
          : status === 'inactive'
          ? 'Inactive'
          : 'Unknown'}
      </Text>
    </View>
  );
};

// ==================================================
// EMPLOYEE PROFILE SCREEN
// ==================================================

const ProfileScreen = () => {
  const {
    user,
    profile,
    employee,
    company,
    logout,
    logoutLoading,
  } = useAuth();

  const [logoError, setLogoError] =
    React.useState(false);

  React.useEffect(() => {
    setLogoError(false);
  }, [company?.logo_url]);

  // ==================================================
  // LOGOUT FUNCTION
  // ==================================================

  const performLogout = async () => {
    if (logoutLoading) {
      return;
    }

    try {
      await logout();
    } catch (error) {
      Alert.alert(
        'Logout Failed',
        error?.message || 'Unable to logout',
      );
    }
  };

  // ==================================================
  // LOGOUT CONFIRMATION
  // ==================================================

  const handleLogout = () => {
    if (logoutLoading) {
      return;
    }

    Alert.alert(
      'Logout',
      'Are you sure you want to logout from your employee account?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: performLogout,
        },
      ],
      {
        cancelable: true,
      },
    );
  };

  // ==================================================
  // EMPLOYEE DETAILS
  // ==================================================

  const employeeName =
    employee?.employee_name || 'Employee';

  const employeeCode =
    employee?.employee_code || 'Not available';

  const designation =
    employee?.designation || 'Not assigned';

  const companyName =
    company?.company_name || 'Company';

  const employeeStatus =
    employee?.status || null;

  const accountStatus =
    profile?.status || null;

  // ==================================================
  // PROFILE SCREEN UI
  // ==================================================

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}>

      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.white}
      />

      {/* HEADER */}

      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>
            My Profile
          </Text>

          <Text style={styles.headerSubtitle}>
            Manage your account information
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.headerLogoutButton,
            logoutLoading && styles.disabledButton,
          ]}
          onPress={handleLogout}
          disabled={logoutLoading}
          accessibilityRole="button"
          accessibilityLabel="Logout"
          activeOpacity={0.7}>

          {logoutLoading ? (
            <ActivityIndicator
              size="small"
              color={COLORS.danger}
            />
          ) : (
            <Icon
              name="log-out"
              size={21}
              color={COLORS.danger}
            />
          )}

        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>

        {/* EMPLOYEE PROFILE CARD */}

        <View style={styles.profileCard}>

          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>
              {getInitials(employeeName)}
            </Text>
          </View>

          <Text style={styles.employeeName}>
            {employeeName}
          </Text>

          <Text style={styles.designation}>
            {designation}
          </Text>

          <View style={styles.employeeCodeContainer}>
            <Icon
              name="hash"
              size={14}
              color="#DBEAFE"
            />

            <Text style={styles.employeeCode}>
              {employeeCode}
            </Text>
          </View>

          <View style={styles.profileStatusContainer}>
            <StatusBadge status={employeeStatus} />
          </View>

        </View>

        {/* EMPLOYEE INFORMATION */}

        <SectionCard
          title="Employee Information"
          icon="user">

          <InfoRow
            icon="user"
            label="Employee Name"
            value={employee?.employee_name}
          />

          <InfoRow
            icon="hash"
            label="Employee ID"
            value={employee?.employee_code}
          />

          <InfoRow
            icon="briefcase"
            label="Designation"
            value={employee?.designation}
          />

          <InfoRow
            icon="phone"
            label="Phone Number"
            value={employee?.phone_number}
          />

          <InfoRow
            icon="mail"
            label="Email Address"
            value={user?.email}
          />

          <InfoRow
            icon="calendar"
            label="Employee Registered On"
            value={formatDate(employee?.created_at)}
            last
          />

        </SectionCard>

        {/* COMPANY INFORMATION */}

        <SectionCard
          title="Company Information"
          icon="briefcase">

          <View style={styles.companyOverview}>

            <View style={styles.companyLogoContainer}>

              {company?.logo_url && !logoError ? (
                <Image
                  source={{
                    uri: company.logo_url,
                  }}
                  style={styles.companyLogo}
                  resizeMode="contain"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <Text style={styles.companyInitials}>
                  {getInitials(companyName)}
                </Text>
              )}

            </View>

            <View style={styles.companyOverviewContent}>
              <Text style={styles.companyName}>
                {companyName}
              </Text>

              <Text style={styles.companyCode}>
                {company?.company_code ||
                  'Not available'}
              </Text>

              <View style={styles.companyStatus}>
                <StatusBadge
                  status={company?.status}
                />
              </View>
            </View>

          </View>

          <InfoRow
            icon="phone"
            label="Company Phone Number"
            value={company?.phone_number}
          />

          <InfoRow
            icon="map-pin"
            label="Company Address"
            value={company?.address}
            last
          />

        </SectionCard>

        {/* ACCOUNT INFORMATION */}

        <SectionCard
          title="Account Information"
          icon="shield">


          <View
            style={[
              styles.infoRow,
              styles.infoRowBorder,
            ]}>

            <View style={styles.infoIconContainer}>
              <Icon
                name="shield"
                size={18}
                color={COLORS.primary}
              />
            </View>

            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>
                Account Status
              </Text>

              <View style={styles.accountStatus}>
                <StatusBadge
                  status={accountStatus}
                />
              </View>
            </View>

          </View>

          <InfoRow
            icon="calendar"
            label="Account Created On"
            value={formatDate(profile?.created_at)}
          />

          <InfoRow
            icon="clock"
            label="Last Sign In"
            value={formatDateTime(
              user?.last_sign_in_at,
            )}
            last
          />

        </SectionCard>

        {/* PROFILE MANAGEMENT NOTE */}

        <View style={styles.noteCard}>
          <Icon
            name="info"
            size={19}
            color={COLORS.primary}
          />

          <View style={styles.noteContent}>
            <Text style={styles.noteTitle}>
              Profile Management
            </Text>

            <Text style={styles.noteText}>
              Contact your company administrator
              to update your personal information,
              designation or account details.
            </Text>
          </View>
        </View>

        {/* LOGOUT BUTTON */}

        <TouchableOpacity
          style={[
            styles.logoutButton,
            logoutLoading && styles.disabledButton,
          ]}
          onPress={handleLogout}
          disabled={logoutLoading}
          accessibilityRole="button"
          activeOpacity={0.8}>

          {logoutLoading ? (
            <ActivityIndicator
              size="small"
              color={COLORS.danger}
            />
          ) : (
            <Icon
              name="log-out"
              size={20}
              color={COLORS.danger}
            />
          )}

          <Text style={styles.logoutButtonText}>
            {logoutLoading
              ? 'Logging out...'
              : 'Logout'}
          </Text>

        </TouchableOpacity>

        <Text style={styles.footerText}>
          Company Management System
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
};

export default ProfileScreen;

// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // HEADER

  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  headerContent: {
    flex: 1,
    marginRight: 12,
  },

  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
  },

  headerSubtitle: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 4,
  },

  headerLogoutButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.dangerLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // SCROLL VIEW

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },

  // PROFILE CARD

  profileCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 26,
    alignItems: 'center',
    marginBottom: 18,
  },

  avatarContainer: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 4,
    borderColor: '#BFDBFE',
  },

  avatarText: {
    fontSize: 29,
    fontWeight: '700',
    color: COLORS.primary,
  },

  employeeName: {
    fontSize: 23,
    fontWeight: '700',
    color: COLORS.white,
    textAlign: 'center',
  },

  designation: {
    fontSize: 14,
    fontWeight: '500',
    color: '#DBEAFE',
    marginTop: 6,
    textAlign: 'center',
  },

  employeeCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },

  employeeCode: {
    fontSize: 12,
    fontWeight: '500',
    color: '#DBEAFE',
    marginLeft: 4,
  },

  profileStatusContainer: {
    marginTop: 16,
  },

  // STATUS BADGE

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },

  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },

  // SECTION CARD

  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 4,
    marginBottom: 16,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  sectionTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 9,
  },

  // INFORMATION ROW

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },

  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  infoContent: {
    flex: 1,
  },

  infoLabel: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginBottom: 5,
  },

  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    lineHeight: 20,
  },

  // COMPANY INFORMATION

  companyOverview: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  companyLogoContainer: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginRight: 14,
  },

  companyLogo: {
    width: '100%',
    height: '100%',
  },

  companyInitials: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.primary,
  },

  companyOverviewContent: {
    flex: 1,
  },

  companyName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },

  companyCode: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 4,
  },

  companyStatus: {
    marginTop: 8,
  },

  accountStatus: {
    marginTop: 2,
  },

  // PROFILE MANAGEMENT NOTE

  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },

  noteContent: {
    flex: 1,
    marginLeft: 10,
  },

  noteTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E40AF',
    marginBottom: 5,
  },

  noteText: {
    fontSize: 12,
    color: '#1E40AF',
    lineHeight: 19,
  },

  // LOGOUT BUTTON

  logoutButton: {
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: COLORS.dangerLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },

  logoutButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.danger,
    marginLeft: 10,
  },

  disabledButton: {
    opacity: 0.6,
  },

  footerText: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 20,
  },
});