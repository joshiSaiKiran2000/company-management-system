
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
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { getCompanyStats } from '../../services/companyService';

// ==================================================
// INITIAL STATISTICS
// ==================================================

const INITIAL_STATS = {
  totalCompanies: 0,
  activeCompanies: 0,
  inactiveCompanies: 0,
};

// ==================================================
// DASHBOARD SCREEN
// ==================================================

const DashboardScreen = ({ navigation }) => {
  const [stats, setStats] = useState(INITIAL_STATS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // ==================================================
  // FETCH DASHBOARD STATISTICS
  // ==================================================

  const fetchDashboardStats = useCallback(async () => {
    setError('');

    try {
      const data = await getCompanyStats();

      setStats(data);
    } catch (error) {
      setError(
        error.message || 'Unable to load dashboard',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Refresh whenever Dashboard gains focus
  useFocusEffect(
    useCallback(() => {
      fetchDashboardStats();
    }, [fetchDashboardStats]),
  );

  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardStats();
  };

  // ==================================================
  // NAVIGATION
  // ==================================================

  const handleAddCompany = () => {
    navigation.navigate('Companies', {
      screen: 'AddCompany',
      initial: false,
    });
  };

  const handleViewCompanies = () => {
    navigation.navigate('Companies', {
      screen: 'CompaniesList',
    });
  };

  // ==================================================
  // CALCULATE PERCENTAGES
  // ==================================================

  const activePercentage =
    stats.totalCompanies > 0
      ? (stats.activeCompanies /
          stats.totalCompanies) * 100
      : 0;

  const inactivePercentage =
    stats.totalCompanies > 0
      ? (stats.inactiveCompanies /
          stats.totalCompanies) * 100
      : 0;

  const formatNumber = number =>
    Number(number || 0).toLocaleString('en-IN');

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

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.welcomeText}>
            Welcome back, Super Admin
          </Text>

          <Text style={styles.headerTitle}>
            Dashboard
          </Text>

          <Text style={styles.headerSubtitle}>
            Company Management System
          </Text>
        </View>

        <View style={styles.adminIcon}>
          <Icon
            name="shield"
            size={26}
            color="#2563EB"
          />
        </View>
      </View>

      {/* Loading State */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.loadingText}>
            Loading dashboard...
          </Text>
        </View>

      ) : error ? (

        /* Error State */
        <View style={styles.centerContainer}>
          <Icon
            name="alert-circle"
            size={48}
            color="#DC2626"
          />

          <Text style={styles.errorTitle}>
            Unable to load dashboard
          </Text>

          <Text style={styles.errorText}>
            {error}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setLoading(true);
              fetchDashboardStats();
            }}
          >
            <Text style={styles.retryButtonText}>
              Try Again
            </Text>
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
            />
          }
        >

          {/* ========================================
              COMPANY OVERVIEW
          ======================================== */}

          <Text style={styles.sectionTitle}>
            Company Overview
          </Text>

          {/* Total Companies */}
          <TouchableOpacity
            style={styles.totalCard}
            activeOpacity={0.9}
            onPress={handleViewCompanies}
          >
            <View style={styles.totalCardHeader}>
              <View style={styles.totalIcon}>
                <Icon
                  name="briefcase"
                  size={25}
                  color="#FFFFFF"
                />
              </View>

              <Icon
                name="arrow-up-right"
                size={23}
                color="#FFFFFF"
              />
            </View>

            <Text style={styles.totalCount}>
              {formatNumber(stats.totalCompanies)}
            </Text>

            <Text style={styles.totalLabel}>
              Total Companies
            </Text>

            <Text style={styles.totalDescription}>
              All registered companies
            </Text>
          </TouchableOpacity>

          {/* Active and Inactive Companies */}
          <View style={styles.statsRow}>
            <StatCard
              title="Active Companies"
              count={formatNumber(
                stats.activeCompanies,
              )}
              icon="check-circle"
              color="#16A34A"
              backgroundColor="#DCFCE7"
            />

            <StatCard
              title="Inactive Companies"
              count={formatNumber(
                stats.inactiveCompanies,
              )}
              icon="x-circle"
              color="#DC2626"
              backgroundColor="#FEE2E2"
            />
          </View>

         
          {/* ========================================
              QUICK ACTIONS
          ======================================== */}

          <Text style={styles.sectionTitle}>
            Quick Actions
          </Text>

          <View style={styles.actionsRow}>
            <QuickAction
              title="Add Company"
              subtitle="Register a company"
              icon="plus-circle"
              onPress={handleAddCompany}
            />

            <QuickAction
              title="Companies"
              subtitle="Manage companies"
              icon="briefcase"
              onPress={handleViewCompanies}
            />
          </View>

        </ScrollView>
      )}
    </SafeAreaView>
  );
};

// ==================================================
// STAT CARD COMPONENT
// ==================================================

const StatCard = ({
  title,
  count,
  icon,
  color,
  backgroundColor,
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

    <Text
      style={[
        styles.statCount,
        { color },
      ]}
    >
      {count}
    </Text>

    <Text style={styles.statLabel}>
      {title}
    </Text>
  </View>
);

// ==================================================
// QUICK ACTION COMPONENT
// ==================================================

const QuickAction = ({
  title,
  subtitle,
  icon,
  onPress,
}) => (
  <TouchableOpacity
    style={styles.actionCard}
    onPress={onPress}
    activeOpacity={0.8}
  >
    <View style={styles.actionIcon}>
      <Icon
        name={icon}
        size={24}
        color="#2563EB"
      />
    </View>

    <Text style={styles.actionTitle}>
      {title}
    </Text>

    <Text style={styles.actionSubtitle}>
      {subtitle}
    </Text>

    <View style={styles.actionArrow}>
      <Icon
        name="arrow-right"
        size={17}
        color="#2563EB"
      />
    </View>
  </TouchableOpacity>
);

export default DashboardScreen;

// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  // Header

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 12,
  },

  headerContent: {
    flex: 1,
  },

  welcomeText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 5,
  },

  headerTitle: {
    fontSize: 30,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.7,
  },

  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
  },

  adminIcon: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },

  // Total Companies Card

  totalCard: {
    backgroundColor: '#2563EB',
    borderRadius: 20,
    padding: 22,
    marginBottom: 14,
  },

  totalCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },

  totalIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  totalCount: {
    fontSize: 38,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 5,
  },

  totalDescription: {
    fontSize: 12,
    color: '#BFDBFE',
    marginTop: 5,
  },

  // Statistics Cards

  statsRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 20,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
  },

  statIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  statCount: {
    fontSize: 29,
    fontWeight: '700',
  },

  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 7,
    lineHeight: 18,
  },

  // Company Status Overview

  overviewCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    padding: 17,
    marginBottom: 25,
  },

  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 22,
  },

  overviewIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  overviewHeaderContent: {
    flex: 1,
  },

  overviewTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },

  overviewSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },

  progressBar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 15,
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
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },

  legendText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
  },

  emptyText: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 14,
  },

  // Quick Actions

  actionsRow: {
    flexDirection: 'row',
    gap: 14,
  },

  actionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 15,
  },

  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },

  actionSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 5,
    lineHeight: 16,
  },

  actionArrow: {
    alignSelf: 'flex-end',
    marginTop: 14,
  },

  // Loading and Error States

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
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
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
