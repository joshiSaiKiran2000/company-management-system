
import React, {
  useState,
  useCallback,
  useMemo,
} from 'react';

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
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

import { SafeAreaView } from 'react-native-safe-area-context';

import { useFocusEffect } from '@react-navigation/native';

import { getEmployeeStats } from '../../services/employeeService';

import { getCurrentCompany } from '../../services/companyService';

// ==================================================
// INITIAL STATISTICS
// ==================================================

const INITIAL_STATS = {
  totalEmployees: 0,
  activeEmployees: 0,
  inactiveEmployees: 0,
};

// ==================================================
// DEFAULT THEME COLORS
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
// GET CONTRAST TEXT COLOR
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
// COMPANY DASHBOARD
// ==================================================

const DashboardScreen = ({ navigation }) => {
  const [company, setCompany] = useState(null);

  const [stats, setStats] = useState(INITIAL_STATS);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState('');

  const [imageError, setImageError] = useState(false);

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

  const primaryTextColor =
    getContrastColor(primaryColor);

  const secondaryTextColor =
    getContrastColor(secondaryColor);

  // ==================================================
  // FETCH DASHBOARD DATA
  // ==================================================

  const fetchDashboard = useCallback(async () => {
    setError('');

    try {
      const [companyData, employeeStats] =
        await Promise.all([
          getCurrentCompany(),
          getEmployeeStats(),
        ]);

      setCompany(companyData);

      setStats(employeeStats);

      setImageError(false);
    } catch (error) {
      setError(
        error.message || 'Unable to load dashboard',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ==================================================
  // REFRESH WHEN SCREEN IS FOCUSED
  // ==================================================

  useFocusEffect(
    useCallback(() => {
      fetchDashboard();
    }, [fetchDashboard]),
  );

  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboard();
  };

  // ==================================================
  // COMPANY INITIALS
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
  // EMPLOYEE STATUS PERCENTAGES
  // ==================================================

  const { activePercentage, inactivePercentage } =
    useMemo(() => {
      if (stats.totalEmployees === 0) {
        return {
          activePercentage: 0,
          inactivePercentage: 0,
        };
      }

      const active = Math.round(
        (stats.activeEmployees /
          stats.totalEmployees) *
          100,
      );

      return {
        activePercentage: active,
        inactivePercentage: 100 - active,
      };
    }, [stats]);

  // ==================================================
  // NAVIGATE TO EMPLOYEES
  // ==================================================

  const handleViewEmployees = () => {
    navigation.navigate('Employees', {
      screen: 'EmployeesList',
    });
  };

  // ==================================================
  // NAVIGATE TO ADD EMPLOYEE
  // ==================================================

  const handleAddEmployee = () => {
    navigation.navigate('Employees', {
      screen: 'AddEmployee',
      initial: false,
    });
  };

  // ==================================================
  // FORMAT COUNT
  // ==================================================

  const formatCount = count => {
    return Number(count || 0).toLocaleString('en-IN');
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
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>
            Dashboard
          </Text>

          <Text style={styles.headerSubtitle}>
            Company management overview
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
          disabled={loading || refreshing}
          activeOpacity={0.7}
          accessibilityLabel="Refresh dashboard"
        >
          {refreshing ? (
            <ActivityIndicator
              size="small"
              color={primaryColor}
            />
          ) : (
            <Icon
              name="refresh-cw"
              size={20}
              color={primaryColor}
            />
          )}
        </TouchableOpacity>
      </View>

      {/* LOADING STATE */}

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator
            size="large"
            color={primaryColor}
          />

          <Text style={styles.loadingText}>
            Loading dashboard...
          </Text>
        </View>
      ) : error ? (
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
            Unable to load dashboard
          </Text>

          <Text style={styles.errorDescription}>
            {error}
          </Text>

          <TouchableOpacity
            style={[
              styles.retryButton,
              { backgroundColor: primaryColor },
            ]}
            onPress={() => {
              setLoading(true);
              fetchDashboard();
            }}
          >
            <Icon
              name="refresh-cw"
              size={18}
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
            />
          }
        >
          {/* COMPANY BRANDING CARD */}

          <View
            style={[
              styles.companyCard,
              { backgroundColor: secondaryColor },
            ]}
          >
            <View style={styles.companyHeader}>
              <View style={styles.companyLogo}>
                {company?.logo_url && !imageError ? (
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
                      { color: secondaryColor },
                    ]}
                  >
                    {getInitials(company?.company_name)}
                  </Text>
                )}
              </View>

              <View style={styles.companyInformation}>
                <Text
                  style={[
                    styles.welcomeText,
                    { color: secondaryTextColor },
                  ]}
                >
                  Welcome Back
                </Text>

                <Text
                  style={[
                    styles.companyName,
                    { color: secondaryTextColor },
                  ]}
                >
                  {company?.company_name}
                </Text>

                <Text
                  style={[
                    styles.companyCode,
                    { color: secondaryTextColor },
                  ]}
                >
                  {company?.company_code}
                </Text>
              </View>
            </View>

            <View style={styles.companyDivider} />

            <View style={styles.companyFooter}>
              <View style={styles.roleContainer}>
                <Icon
                  name="shield"
                  size={16}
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
                  styles.companyStatusBadge,
                  {
                    backgroundColor:
                      company?.status === 'active'
                        ? '#DCFCE7'
                        : '#FEE2E2',
                  },
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor:
                        company?.status === 'active'
                          ? '#16A34A'
                          : '#DC2626',
                    },
                  ]}
                />

                <Text
                  style={[
                    styles.companyStatusText,
                    {
                      color:
                        company?.status === 'active'
                          ? '#15803D'
                          : '#DC2626',
                    },
                  ]}
                >
                  {company?.status === 'active'
                    ? 'Active'
                    : 'Inactive'}
                </Text>
              </View>
            </View>
          </View>

          {/* EMPLOYEE OVERVIEW TITLE */}

          <Text style={styles.sectionTitle}>
            Employee Overview
          </Text>

          <Text style={styles.sectionSubtitle}>
            Monitor your workforce statistics
          </Text>

          {/* TOTAL EMPLOYEES */}

          <View
            style={[
              styles.totalCard,
              { backgroundColor: primaryColor },
            ]}
          >
            <View style={styles.totalCardHeader}>
              <View style={styles.totalIcon}>
                <Icon
                  name="users"
                  size={26}
                  color={primaryTextColor}
                />
              </View>

              <Icon
                name="bar-chart-2"
                size={24}
                color={primaryTextColor}
              />
            </View>

            <Text
              style={[
                styles.totalLabel,
                { color: primaryTextColor },
              ]}
            >
              Total Employees
            </Text>

            <Text
              style={[
                styles.totalCount,
                { color: primaryTextColor },
              ]}
            >
              {formatCount(stats.totalEmployees)}
            </Text>

            <Text
              style={[
                styles.totalDescription,
                { color: primaryTextColor },
              ]}
            >
              All registered employees
            </Text>
          </View>

          {/* ACTIVE AND INACTIVE EMPLOYEES */}

          <View style={styles.statsRow}>
            <StatCard
              title="Active Employees"
              count={formatCount(stats.activeEmployees)}
              icon="user-check"
              color="#15803D"
              backgroundColor="#DCFCE7"
              description="Enabled accounts"
            />

            <View style={styles.statsSpacing} />

            <StatCard
              title="Inactive Employees"
              count={formatCount(stats.inactiveEmployees)}
              icon="user-x"
              color="#DC2626"
              backgroundColor="#FEE2E2"
              description="Disabled accounts"
            />
          </View>

          {/* EMPLOYEE STATUS DISTRIBUTION */}

          <View style={styles.distributionCard}>
            <View style={styles.distributionHeader}>
              <View
                style={[
                  styles.distributionIcon,
                  {
                    backgroundColor:
                      primaryColor + '15',
                  },
                ]}
              >
                <Icon
                  name="pie-chart"
                  size={21}
                  color={primaryColor}
                />
              </View>

              <View style={styles.distributionContent}>
                <Text style={styles.distributionTitle}>
                  Employee Status
                </Text>

                <Text style={styles.distributionSubtitle}>
                  Active and inactive distribution
                </Text>
              </View>
            </View>

            {/* PROGRESS BAR */}

            <View style={styles.progressBar}>
              {stats.totalEmployees > 0 && (
                <>
                  <View
                    style={[
                      styles.activeProgress,
                      {
                        width: `${activePercentage}%`,
                      },
                    ]}
                  />

                  <View
                    style={[
                      styles.inactiveProgress,
                      {
                        width: `${inactivePercentage}%`,
                      },
                    ]}
                  />
                </>
              )}
            </View>

            {/* ACTIVE LEGEND */}

            <View style={styles.legendRow}>
              <View style={styles.legendLabelContainer}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: '#16A34A' },
                  ]}
                />

                <Text style={styles.legendLabel}>
                  Active Employees
                </Text>
              </View>

              <Text style={styles.legendValue}>
                {formatCount(stats.activeEmployees)}
                {'  '}
                ({activePercentage}%)
              </Text>
            </View>

            {/* INACTIVE LEGEND */}

            <View style={styles.legendRow}>
              <View style={styles.legendLabelContainer}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: '#DC2626' },
                  ]}
                />

                <Text style={styles.legendLabel}>
                  Inactive Employees
                </Text>
              </View>

              <Text style={styles.legendValue}>
                {formatCount(stats.inactiveEmployees)}
                {'  '}
                ({inactivePercentage}%)
              </Text>
            </View>
          </View>

          {/* QUICK ACTIONS */}

          <Text style={styles.sectionTitle}>
            Quick Actions
          </Text>

          <Text style={styles.sectionSubtitle}>
            Manage your company employees
          </Text>

          <View style={styles.actionsCard}>
            <ActionRow
              icon="user-plus"
              title="Add Employee"
              description="Register a new employee"
              primaryColor={primaryColor}
              onPress={handleAddEmployee}
            />

            <View style={styles.actionDivider} />

            <ActionRow
              icon="users"
              title="View Employees"
              description="Manage registered employees"
              primaryColor={primaryColor}
              onPress={handleViewEmployees}
            />
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

// ==================================================
// REUSABLE STAT CARD
// ==================================================

const StatCard = ({
  title,
  count,
  icon,
  color,
  backgroundColor,
  description,
}) => (
  <View style={styles.statCard}>
    <View
      style={[
        styles.statIcon,
        { backgroundColor },
      ]}
    >
      <Icon
        name={icon}
        size={23}
        color={color}
      />
    </View>

    <Text style={styles.statLabel}>
      {title}
    </Text>

    <Text
      style={[
        styles.statCount,
        { color },
      ]}
    >
      {count}
    </Text>

    <Text style={styles.statDescription}>
      {description}
    </Text>
  </View>
);

// ==================================================
// REUSABLE QUICK ACTION ROW
// ==================================================

const ActionRow = ({
  icon,
  title,
  description,
  primaryColor,
  onPress,
}) => (
  <TouchableOpacity
    style={styles.actionRow}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <View
      style={[
        styles.actionIcon,
        {
          backgroundColor: primaryColor + '15',
        },
      ]}
    >
      <Icon
        name={icon}
        size={23}
        color={primaryColor}
      />
    </View>

    <View style={styles.actionContent}>
      <Text style={styles.actionTitle}>
        {title}
      </Text>

      <Text style={styles.actionDescription}>
        {description}
      </Text>
    </View>

    <Icon
      name="chevron-right"
      size={21}
      color="#94A3B8"
    />
  </TouchableOpacity>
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

  refreshButton: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 28,
  },

  companyCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 26,
  },

  companyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  companyLogo: {
    width: 68,
    height: 68,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginRight: 15,
  },

  logoImage: {
    width: '100%',
    height: '100%',
  },

  companyInitials: {
    fontSize: 24,
    fontWeight: '700',
  },

  companyInformation: {
    flex: 1,
  },

  welcomeText: {
    fontSize: 12,
    opacity: 0.8,
    marginBottom: 5,
  },

  companyName: {
    fontSize: 20,
    fontWeight: '700',
  },

  companyCode: {
    fontSize: 12,
    fontWeight: '500',
    opacity: 0.8,
    marginTop: 6,
  },

  companyDivider: {
    height: 1,
    backgroundColor: '#94A3B8',
    opacity: 0.3,
    marginVertical: 18,
  },

  companyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  roleText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 7,
  },

  companyStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },

  companyStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#0F172A',
  },

  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
    marginBottom: 16,
  },

  totalCard: {
    borderRadius: 18,
    padding: 20,
    marginBottom: 14,
  },

  totalCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },

  totalIcon: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#FFFFFF25',
    justifyContent: 'center',
    alignItems: 'center',
  },

  totalLabel: {
    fontSize: 14,
    fontWeight: '500',
  },

  totalCount: {
    fontSize: 38,
    fontWeight: '700',
    marginTop: 6,
  },

  totalDescription: {
    fontSize: 12,
    opacity: 0.85,
    marginTop: 5,
  },

  statsRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },

  statsSpacing: {
    width: 14,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 15,
  },

  statIcon: {
    width: 45,
    height: 45,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },

  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },

  statCount: {
    fontSize: 28,
    fontWeight: '700',
    marginTop: 8,
  },

  statDescription: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 6,
  },

  distributionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 18,
    marginBottom: 26,
  },

  distributionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },

  distributionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  distributionContent: {
    flex: 1,
  },

  distributionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },

  distributionSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },

  progressBar: {
    flexDirection: 'row',
    height: 12,
    backgroundColor: '#E2E8F0',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 20,
  },

  activeProgress: {
    backgroundColor: '#16A34A',
    height: '100%',
  },

  inactiveProgress: {
    backgroundColor: '#DC2626',
    height: '100%',
  },

  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },

  legendLabelContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },

  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginRight: 9,
  },

  legendLabel: {
    fontSize: 12,
    color: '#64748B',
  },

  legendValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },

  actionsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingHorizontal: 16,
  },

  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
  },

  actionIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },

  actionContent: {
    flex: 1,
  },

  actionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },

  actionDescription: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
  },

  actionDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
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

export default DashboardScreen;
