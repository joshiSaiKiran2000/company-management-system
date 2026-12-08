import React, { useState, useCallback } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Alert,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

import { SafeAreaView } from 'react-native-safe-area-context';

import { useFocusEffect } from '@react-navigation/native';

import { getAdminProfile } from '../../services/adminService';

import { useAuth } from '../../context/AuthContext';

// ==================================================
// ADMIN PROFILE SCREEN
// ==================================================

const ProfileScreen = () => {

  // ==================================================
  // AUTH CONTEXT
  // ==================================================

  const {
    logout,
    logoutLoading: loggingOut,
  } = useAuth();

  // ==================================================
  // LOCAL STATE
  // ==================================================

  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState('');

  // ==================================================
  // FETCH ADMIN PROFILE
  // ==================================================

  const fetchAdminProfile = useCallback(async () => {
    setError('');

    try {
      const data = await getAdminProfile();

      setProfile(data);

    } catch (error) {
      setError(
        error?.message || 'Unable to load admin profile',
      );

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ==================================================
  // REFRESH PROFILE ON SCREEN FOCUS
  // ==================================================

  useFocusEffect(
    useCallback(() => {
      fetchAdminProfile();
    }, [fetchAdminProfile]),
  );

  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {
    if (loggingOut) {
      return;
    }

    setRefreshing(true);

    fetchAdminProfile();
  };

  // ==================================================
  // FORMAT DATE
  // ==================================================

  const formatDate = date => {
    if (!date) {
      return 'Not available';
    }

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

  // ==================================================
  // LOGOUT ADMIN
  // ==================================================

  const performLogout = async () => {
    if (loggingOut) {
      return;
    }

    try {
      await logout();

      // RootNavigator automatically displays LoginScreen
      // after AuthContext clears the authentication state.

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
    if (loggingOut) {
      return;
    }

    Alert.alert(
      'Logout',
      'Are you sure you want to logout from your account?',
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
  // ACCOUNT STATUS
  // ==================================================

  const isActive = profile?.status === 'active';

  const statusColor = isActive
    ? '#16A34A'
    : '#DC2626';

  const statusBackground = isActive
    ? '#DCFCE7'
    : '#FEE2E2';

  // ==================================================
  // SCREEN UI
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

      {/* ============================================ */}
      {/* HEADER */}
      {/* ============================================ */}

      <View style={styles.header}>

        <Text style={styles.headerTitle}>
          Profile
        </Text>

        <Text style={styles.headerSubtitle}>
          Manage your administrator account
        </Text>

      </View>

      {/* ============================================ */}
      {/* LOADING STATE */}
      {/* ============================================ */}

      {loading ? (

        <View style={styles.centerContainer}>

          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.loadingText}>
            Loading profile...
          </Text>

        </View>

      ) : error || !profile ? (

        /* ========================================== */
        /* ERROR STATE */
        /* ========================================== */

        <View style={styles.centerContainer}>

          <Icon
            name="alert-circle"
            size={48}
            color="#DC2626"
          />

          <Text style={styles.errorTitle}>
            Unable to load profile
          </Text>

          <Text style={styles.errorText}>
            {error || 'Admin profile not found'}
          </Text>

          <TouchableOpacity
            style={[
              styles.retryButton,
              loggingOut && styles.disabledButton,
            ]}
            onPress={() => {
              setLoading(true);
              fetchAdminProfile();
            }}
            disabled={loggingOut}
            activeOpacity={0.8}
          >
            <Text style={styles.retryButtonText}>
              Try Again
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.errorLogoutButton}
            onPress={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? (

              <ActivityIndicator
                size="small"
                color="#DC2626"
              />

            ) : (

              <Text style={styles.logoutButtonText}>
                Logout
              </Text>

            )}
          </TouchableOpacity>

        </View>

      ) : (

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#2563EB']}
              tintColor="#2563EB"
              enabled={!loggingOut}
            />
          }
        >

          {/* ======================================== */}
          {/* PROFILE OVERVIEW */}
          {/* ======================================== */}

          <View style={styles.profileCard}>

            <View style={styles.avatarWrapper}>

              <View style={styles.avatar}>
                <Icon
                  name="user"
                  size={42}
                  color="#2563EB"
                />
              </View>

              <View style={styles.adminBadge}>
                <Icon
                  name="shield"
                  size={15}
                  color="#FFFFFF"
                />
              </View>

            </View>

            <Text style={styles.profileName}>
              Super Admin
            </Text>

            <Text style={styles.profileRole}>
              System Administrator
            </Text>

            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: statusBackground,
                },
              ]}
            >

              <Icon
                name={
                  isActive
                    ? 'check-circle'
                    : 'x-circle'
                }
                size={14}
                color={statusColor}
              />

              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color: statusColor,
                  },
                ]}
              >
                {isActive
                  ? 'Active Account'
                  : 'Inactive Account'}
              </Text>

            </View>

          </View>

          {/* ======================================== */}
          {/* ACCOUNT INFORMATION */}
          {/* ======================================== */}

          <View style={styles.sectionCard}>

            <SectionHeader
              icon="user"
              title="Account Information"
              subtitle="Your registered account details"
            />

            <DetailRow
              icon="mail"
              label="Email Address"
              value={
                profile.email || 'Not available'
              }
            />

            <DetailRow
              icon="shield"
              label="Account Role"
              value="Super Admin"
            />

            <DetailRow
              icon={
                isActive
                  ? 'check-circle'
                  : 'x-circle'
              }
              label="Account Status"
              value={
                isActive ? 'Active' : 'Inactive'
              }
              valueColor={statusColor}
            />

            <DetailRow
              icon="calendar"
              label="Member Since"
              value={formatDate(profile.created_at)}
            />

            <DetailRow
              icon="clock"
              label="Last Login"
              value={formatDate(
                profile.last_sign_in_at,
              )}
              last
            />

          </View>

          {/* ======================================== */}
          {/* LOGOUT BUTTON */}
          {/* ======================================== */}

          <TouchableOpacity
            style={[
              styles.logoutButton,
              loggingOut && styles.disabledButton,
            ]}
            onPress={handleLogout}
            disabled={loggingOut}
            activeOpacity={0.8}
          >

            {loggingOut ? (

              <>

                <ActivityIndicator
                  size="small"
                  color="#DC2626"
                />

                <Text style={styles.logoutButtonText}>
                  Logging Out...
                </Text>

              </>

            ) : (

              <>

                <Icon
                  name="log-out"
                  size={20}
                  color="#DC2626"
                />

                <Text style={styles.logoutButtonText}>
                  Logout
                </Text>

              </>

            )}

          </TouchableOpacity>

          {/* ======================================== */}
          {/* FOOTER */}
          {/* ======================================== */}

          <View style={styles.footer}>

            <Text style={styles.footerTitle}>
              Company Management System
            </Text>

            <Text style={styles.footerSubtitle}>
              Super Admin Portal
            </Text>

          </View>

        </ScrollView>

      )}

    </SafeAreaView>
  );
};

// ==================================================
// SECTION HEADER COMPONENT
// ==================================================

const SectionHeader = ({
  icon,
  title,
  subtitle,
}) => (
  <View style={styles.sectionHeader}>

    <View style={styles.sectionIcon}>

      <Icon
        name={icon}
        size={21}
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
      last && styles.lastDetailRow,
    ]}
  >

    <View style={styles.detailIcon}>

      <Icon
        name={icon}
        size={19}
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
          {
            color: valueColor,
          },
        ]}
        selectable
      >
        {value}
      </Text>

    </View>

  </View>
);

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

  // ==================================================
  // HEADER
  // ==================================================

  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },

  headerTitle: {
    fontSize: 30,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.7,
  },

  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 5,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },

  // ==================================================
  // PROFILE OVERVIEW
  // ==================================================

  profileCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 28,
    alignItems: 'center',
    marginBottom: 18,
  },

  avatarWrapper: {
    position: 'relative',
    marginBottom: 16,
  },

  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },

  adminBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#2563EB',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileName: {
    fontSize: 23,
    fontWeight: '700',
    color: '#0F172A',
  },

  profileRole: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 5,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 15,
  },

  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // ==================================================
  // SECTION CARDS
  // ==================================================

  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingBottom: 16,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  sectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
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

  // ==================================================
  // ACCOUNT DETAILS
  // ==================================================

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  lastDetailRow: {
    borderBottomWidth: 0,
    paddingBottom: 3,
  },

  detailIcon: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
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
    lineHeight: 20,
  },

  // ==================================================
  // ACCOUNT SECURITY
  // ==================================================

  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 16,
    paddingBottom: 4,
  },

  securityIcon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  securityContent: {
    flex: 1,
  },

  securityTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },

  securityDescription: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
    lineHeight: 18,
  },

  // ==================================================
  // LOGOUT
  // ==================================================

  logoutButton: {
    minHeight: 55,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 13,
    marginTop: 4,
  },

  logoutButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#DC2626',
  },

  disabledButton: {
    opacity: 0.6,
  },

  errorLogoutButton: {
    paddingHorizontal: 25,
    paddingVertical: 14,
    marginTop: 10,
  },

  // ==================================================
  // FOOTER
  // ==================================================

  footer: {
    alignItems: 'center',
    marginTop: 26,
    paddingBottom: 8,
  },

  footerTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },

  footerSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 5,
  },

  // ==================================================
  // LOADING AND ERROR STATES
  // ==================================================

  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
  },

  loadingText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 14,
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 16,
    textAlign: 'center',
  },

  errorText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },

  retryButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 20,
  },

  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },

});

export default ProfileScreen;