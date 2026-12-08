import React, { useState, useCallback } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Alert,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

import { SafeAreaView } from 'react-native-safe-area-context';

import { useFocusEffect } from '@react-navigation/native';

import { getCompanyProfile } from '../../services/companyService';

import { useAuth } from '../../context/AuthContext';

// ==================================================
// DEFAULT COMPANY COLORS
// ==================================================

const DEFAULT_PRIMARY_COLOR = '#2563EB';

const DEFAULT_SECONDARY_COLOR = '#0F172A';

// ==================================================
// VALIDATE HEX COLOR
// ==================================================

const getValidColor = (color, fallback) => {
  return /^#[0-9A-Fa-f]{6}$/.test(color || '')
    ? color
    : fallback;
};

// ==================================================
// GET CONTRAST COLOR
// ==================================================

const getContrastColor = hex => {
  const rgb = hex
    .slice(1)
    .match(/.{2}/g)
    .map(value => parseInt(value, 16) / 255)
    .map(value =>
      value <= 0.04045
        ? value / 12.92
        : Math.pow((value + 0.055) / 1.055, 2.4),
    );

  const luminance =
    0.2126 * rgb[0] +
    0.7152 * rgb[1] +
    0.0722 * rgb[2];

  return luminance > 0.179
    ? '#000000'
    : '#FFFFFF';
};

// ==================================================
// COMPANY PROFILE SCREEN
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

  const [company, setCompany] = useState(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [imageError, setImageError] = useState(false);

  const [error, setError] = useState('');

  // ==================================================
  // DYNAMIC COMPANY COLORS
  // ==================================================

  const primaryColor = getValidColor(
    company?.primary_color,
    DEFAULT_PRIMARY_COLOR,
  );

  const secondaryColor = getValidColor(
    company?.secondary_color,
    DEFAULT_SECONDARY_COLOR,
  );

  const secondaryTextColor =
    getContrastColor(secondaryColor);

  const primaryTextColor =
    getContrastColor(primaryColor);

  const isActive = company?.status === 'active';

  // ==================================================
  // FETCH COMPANY PROFILE
  // ==================================================

  const fetchProfile = useCallback(async () => {
    setError('');

    try {
      const data = await getCompanyProfile();

      setCompany(data);

      setImageError(false);

    } catch (error) {
      setError(
        error?.message || 'Unable to load company profile',
      );

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ==================================================
  // REFRESH ON SCREEN FOCUS
  // ==================================================

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [fetchProfile]),
  );

  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {
    if (loggingOut) return;

    setRefreshing(true);

    fetchProfile();
  };

  // ==================================================
  // GET COMPANY INITIALS
  // ==================================================

  const getInitials = name => {
    return (name || 'Company')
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

  // ==================================================
  // FORMAT DATE AND TIME
  // ==================================================

  const formatDateTime = date => {
    if (!date) return 'Not available';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Not available';
    }

    return parsedDate.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  // ==================================================
  // LOGOUT COMPANY
  // ==================================================

  const performLogout = async () => {
    if (loggingOut) return;

    try {
      await logout();

      // AuthContext clears the stored session.
      // RootNavigator automatically displays LoginScreen.

    } catch (error) {
      Alert.alert(
        'Logout Failed',
        error?.message || 'Unable to logout',
      );
    }
  };

  // ==================================================
  // CONFIRM LOGOUT
  // ==================================================

  const handleLogout = () => {
    if (loggingOut) return;

    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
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



  const handleSwitchCompany = () => {
    if (loggingOut) return;

    Alert.alert(
      'Switch Company',
      'Switching companies will log you out of your current account. You can log in to another company from the login screen.',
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

      {/* ============================================ */}
      {/* HEADER */}
      {/* ============================================ */}

      <View style={styles.header}>

        <View style={styles.headerContent}>

          <Text style={styles.headerTitle}>
            Profile
          </Text>

          <Text style={styles.headerSubtitle}>
            Manage your company account
          </Text>

        </View>

        <TouchableOpacity
          style={[
            styles.headerLogoutButton,
            loggingOut && styles.disabledButton,
          ]}
          onPress={handleLogout}
          disabled={loggingOut}
          activeOpacity={0.7}
          accessibilityLabel="Logout"
        >
          {loggingOut ? (

            <ActivityIndicator
              size="small"
              color="#DC2626"
            />

          ) : (

            <Icon
              name="log-out"
              size={21}
              color="#DC2626"
            />

          )}
        </TouchableOpacity>

      </View>

      {/* ============================================ */}
      {/* LOADING STATE */}
      {/* ============================================ */}

      {loading ? (

        <View style={styles.centerContainer}>

          <ActivityIndicator
            size="large"
            color={primaryColor}
          />

          <Text style={styles.loadingText}>
            Loading company profile...
          </Text>

        </View>

      ) : error || !company ? (

        /* ========================================== */
        /* ERROR STATE */
        /* ========================================== */

        <View style={styles.centerContainer}>

          <View style={styles.errorIcon}>
            <Icon
              name="alert-circle"
              size={32}
              color="#DC2626"
            />
          </View>

          <Text style={styles.errorTitle}>
            Unable to load profile
          </Text>

          <Text style={styles.errorDescription}>
            {error || 'Company profile not found'}
          </Text>

          <TouchableOpacity
            style={[
              styles.retryButton,
              { backgroundColor: primaryColor },
              loggingOut && styles.disabledButton,
            ]}
            onPress={() => {
              setLoading(true);
              fetchProfile();
            }}
            disabled={loggingOut}
          >

            <Icon
              name="refresh-cw"
              size={17}
              color={primaryTextColor}
            />

            <Text
              style={[
                styles.retryButtonText,
                { color: primaryTextColor },
              ]}
            >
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
              colors={[primaryColor]}
              tintColor={primaryColor}
              enabled={!loggingOut}
            />
          }
        >

          {/* ======================================== */}
          {/* COMPANY PROFILE CARD */}
          {/* ======================================== */}

          <View
            style={[
              styles.profileCard,
              { backgroundColor: secondaryColor },
            ]}
          >

            <View style={styles.companyLogo}>

              {company.logo_url && !imageError ? (

                <Image
                  source={{
                    uri: company.logo_url,
                  }}
                  style={styles.logoImage}
                  resizeMode="contain"
                  onError={() => setImageError(true)}
                />

              ) : (

                <Text
                  style={[
                    styles.companyInitials,
                    { color: '#0F172A' },
                  ]}
                >
                  {getInitials(company.company_name)}
                </Text>

              )}

            </View>

            <Text
              style={[
                styles.companyName,
                { color: secondaryTextColor },
              ]}
            >
              {company.company_name}
            </Text>

            <Text
              style={[
                styles.companyCode,
                { color: secondaryTextColor },
              ]}
            >
              {company.company_code}
            </Text>

            <View style={styles.roleContainer}>

              <Icon
                name="shield"
                size={15}
                color={secondaryTextColor}
              />

              <Text
                style={[
                  styles.roleText,
                  { color: secondaryTextColor },
                ]}
              >
                Company Admin
              </Text>

            </View>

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

          {/* ======================================== */}
          {/* COMPANY INFORMATION */}
          {/* ======================================== */}

          <View style={styles.section}>

            <SectionHeader
              icon="briefcase"
              title="Company Information"
              subtitle="Registered company details"
              primaryColor={primaryColor}
              primaryTextColor={primaryTextColor}
            />

            <DetailRow
              icon="hash"
              label="Company ID"
              value={company.company_code}
            />

            <DetailRow
              icon="briefcase"
              label="Company Name"
              value={company.company_name}
            />

            <DetailRow
              icon="phone"
              label="Phone Number"
              value={company.phone_number}
            />

            <DetailRow
              icon="map-pin"
              label="Address"
              value={company.address}
            />

            <DetailRow
              icon="calendar"
              label="Registered On"
              value={formatDate(company.created_at)}
              last
            />

          </View>

          {/* ======================================== */}
          {/* COMPANY BRANDING */}
          {/* ======================================== */}

          <View style={styles.section}>

            <SectionHeader
              icon="droplet"
              title="Company Branding"
              subtitle="Your company theme colors"
              primaryColor={primaryColor}
              primaryTextColor={primaryTextColor}
            />

            <View style={styles.colorsRow}>

              <ColorCard
                title="Primary Color"
                color={primaryColor}
              />

              <View style={styles.colorSpacing} />

              <ColorCard
                title="Secondary Color"
                color={secondaryColor}
              />

            </View>

            {/* ====================================== */}
            {/* THEME PREVIEW */}
            {/* ====================================== */}

            <Text style={styles.previewTitle}>
              Theme Preview
            </Text>

            <View style={styles.themePreview}>

              <View
                style={[
                  styles.previewHeader,
                  {
                    backgroundColor: secondaryColor,
                  },
                ]}
              >

                <Icon
                  name="briefcase"
                  size={18}
                  color={secondaryTextColor}
                />

                <Text
                  style={[
                    styles.previewHeaderText,
                    { color: secondaryTextColor },
                  ]}
                  numberOfLines={1}
                >
                  {company.company_name}
                </Text>

              </View>

              <View style={styles.previewBody}>

                <Text style={styles.previewBodyText}>
                  Your company workspace
                </Text>

                <View
                  style={[
                    styles.previewButton,
                    {
                      backgroundColor: primaryColor,
                    },
                  ]}
                >

                  <Text
                    style={[
                      styles.previewButtonText,
                      { color: primaryTextColor },
                    ]}
                  >
                    Primary Button
                  </Text>

                </View>

              </View>

            </View>

          </View>

          {/* ======================================== */}
          {/* ACCOUNT INFORMATION */}
          {/* ======================================== */}

          <View style={styles.section}>

            <SectionHeader
              icon="shield"
              title="Account Information"
              subtitle="Login and account details"
              primaryColor={primaryColor}
              primaryTextColor={primaryTextColor}
            />

            <DetailRow
              icon="mail"
              label="Email Address"
              value={company.email}
            />

            <DetailRow
              icon="user"
              label="Account Role"
              value="Company Admin"
            />

            <DetailRow
              icon="activity"
              label="Company Status"
              value={isActive ? 'Active' : 'Inactive'}
              valueColor={
                isActive ? '#15803D' : '#DC2626'
              }
            />

            <DetailRow
              icon="clock"
              label="Last Login"
              value={formatDateTime(
                company.last_sign_in_at,
              )}
              last
            />
            <TouchableOpacity
              style={[
                styles.switchCompanyButton,
                { borderColor: primaryColor },
                loggingOut && styles.disabledButton,
              ]}
              onPress={handleSwitchCompany}
              disabled={loggingOut}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Switch Company"
            >
              <Icon
                name="repeat"
                size={21}
                color={primaryColor}
              />

              <Text
                style={[
                  styles.switchCompanyText,
                  { color: primaryColor },
                ]}
              >
                Switch Company
              </Text>
            </TouchableOpacity>          </View>

          {/* ======================================== */}
          {/* PROFILE MANAGEMENT INFORMATION */}
          {/* ======================================== */}

          <View style={styles.infoCard}>

            <View
              style={[
                styles.infoIcon,
                { backgroundColor: primaryColor },
              ]}
            >

              <Icon
                name="info"
                size={21}
                color={primaryTextColor}
              />

            </View>

            <View style={styles.infoContent}>

              <Text style={styles.infoTitle}>
                Profile Management
              </Text>

              <Text style={styles.infoDescription}>
                Company information and branding are
                managed by the Super Admin. Contact your
                administrator to update company details.
              </Text>

            </View>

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
                  size={21}
                  color="#DC2626"
                />

                <Text style={styles.logoutButtonText}>
                  Logout
                </Text>

              </>

            )}

          </TouchableOpacity>

          <Text style={styles.logoutHint}>
            Securely sign out of your company account.
          </Text>

        </ScrollView>

      )}

    </SafeAreaView>
  );
};

// ==================================================
// REUSABLE SECTION HEADER
// ==================================================

const SectionHeader = ({
  icon,
  title,
  subtitle,
  primaryColor,
  primaryTextColor,
}) => (
  <View style={styles.sectionHeader}>

    <View
      style={[
        styles.sectionIcon,
        { backgroundColor: primaryColor },
      ]}
    >

      <Icon
        name={icon}
        size={20}
        color={primaryTextColor}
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
// REUSABLE COLOR CARD
// ==================================================

const ColorCard = ({ title, color }) => (
  <View style={styles.colorCard}>

    <View
      style={[
        styles.colorSwatch,
        { backgroundColor: color },
      ]}
    />

    <Text style={styles.colorLabel}>
      {title}
    </Text>

    <Text
      style={styles.colorValue}
      selectable
    >
      {color.toUpperCase()}
    </Text>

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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 20,
  },

  headerContent: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
  },

  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 5,
  },

  headerLogoutButton: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },

  // ==================================================
  // COMPANY PROFILE CARD
  // ==================================================

  profileCard: {
    borderRadius: 20,
    padding: 26,
    alignItems: 'center',
    marginBottom: 22,
  },

  companyLogo: {
    width: 90,
    height: 90,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 16,
  },

  // ==================================================
// SWITCH COMPANY BUTTON
// ==================================================

switchCompanyButton: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 54,
  borderRadius: 12,
  backgroundColor: '#FFFFFF',
  borderWidth: 1,
  borderColor: '#2563EB',
  marginBottom: 14,
},

switchCompanyText: {
  fontSize: 15,
  fontWeight: '600',
  color: '#2563EB',
  marginLeft: 10,
},

  logoImage: {
    width: '100%',
    height: '100%',
  },

  companyInitials: {
    fontSize: 30,
    fontWeight: '700',
  },

  companyName: {
    fontSize: 23,
    fontWeight: '700',
    textAlign: 'center',
  },

  companyCode: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 7,
  },

  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },

  roleText: {
    fontSize: 13,
    fontWeight: '500',
    marginLeft: 6,
  },

  // ==================================================
  // STATUS BADGE
  // ==================================================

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

  // ==================================================
  // SECTION CARDS
  // ==================================================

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

  // ==================================================
  // DETAIL ROWS
  // ==================================================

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

  // ==================================================
  // COMPANY BRANDING
  // ==================================================

  colorsRow: {
    flexDirection: 'row',
    marginTop: 16,
    marginBottom: 20,
  },

  colorSpacing: {
    width: 14,
  },

  colorCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
  },

  colorSwatch: {
    height: 65,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },

  colorLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },

  colorValue: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 6,
  },

  // ==================================================
  // THEME PREVIEW
  // ==================================================

  previewTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 12,
  },

  themePreview: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    overflow: 'hidden',
  },

  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },

  previewHeaderText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 8,
  },

  previewBody: {
    padding: 16,
    backgroundColor: '#F8FAFC',
  },

  previewBodyText: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 12,
  },

  previewButton: {
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },

  previewButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // ==================================================
  // PROFILE MANAGEMENT INFORMATION
  // ==================================================

  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 16,
    marginBottom: 24,
  },

  infoIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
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
    color: '#0F172A',
    marginBottom: 6,
  },

  infoDescription: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 19,
  },

  // ==================================================
  // LOGOUT BUTTON
  // ==================================================

  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },

  logoutButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#DC2626',
    marginLeft: 10,
  },

  logoutHint: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 12,
  },

  disabledButton: {
    opacity: 0.6,
  },

  // ==================================================
  // LOADING AND ERROR STATES
  // ==================================================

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
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
  },

  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },

});

export default ProfileScreen;