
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
  TextInput,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

import { SafeAreaView } from 'react-native-safe-area-context';

import { useFocusEffect } from '@react-navigation/native';

import { getEmployees } from '../../../services/employeeService';

// ==================================================
// FILTER OPTIONS
// ==================================================

const FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
];

// ==================================================
// EMPLOYEES SCREEN
// ==================================================

const EmployeesScreen = ({ navigation }) => {
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState('');

  const [selectedFilter, setSelectedFilter] =
    useState('all');

  const [error, setError] = useState('');

  // ==================================================
  // FETCH EMPLOYEES
  // ==================================================

  const fetchEmployees = useCallback(async () => {
    setError('');

    try {
      const data = await getEmployees();

      setEmployees(data);
    } catch (error) {
      setError(
        error.message || 'Unable to fetch employees',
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
      fetchEmployees();
    }, [fetchEmployees]),
  );

  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {
    setRefreshing(true);
    fetchEmployees();
  };

  // ==================================================
  // SEARCH AND FILTER EMPLOYEES
  // ==================================================

  const filteredEmployees = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return employees.filter(employee => {
      const matchesSearch =
        (employee.employee_name || '')
          .toLowerCase()
          .includes(searchText) ||

        (employee.employee_code || '')
          .toLowerCase()
          .includes(searchText) ||

        (employee.designation || '')
          .toLowerCase()
          .includes(searchText) ||

        (employee.phone_number || '')
          .toLowerCase()
          .includes(searchText);

      const matchesFilter =
        selectedFilter === 'all' ||
        employee.status === selectedFilter;

      return matchesSearch && matchesFilter;
    });
  }, [employees, search, selectedFilter]);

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
  // NAVIGATE TO ADD EMPLOYEE
  // ==================================================

  const handleAddEmployee = () => {
    navigation.navigate('AddEmployee');
  };

  // ==================================================
  // NAVIGATE TO EMPLOYEE DETAILS
  // ==================================================

  const handleEmployeePress = employee => {
    navigation.navigate('EmployeeDetails', {
      employeeId: employee.id,
    });
  };

  // ==================================================
  // CLEAR FILTERS
  // ==================================================

  const handleClearFilters = () => {
    setSearch('');
    setSelectedFilter('all');
  };

  // ==================================================
  // RENDER EMPLOYEE CARD
  // ==================================================

  const renderEmployee = ({ item }) => {
    const isActive = item.status === 'active';

    return (
      <TouchableOpacity
        style={styles.employeeCard}
        activeOpacity={0.7}
        onPress={() => handleEmployeePress(item)}
      >
        {/* EMPLOYEE HEADER */}

        <View style={styles.employeeHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {getInitials(item.employee_name)}
            </Text>
          </View>

          <View style={styles.employeeInformation}>
            <Text
              style={styles.employeeName}
              numberOfLines={1}
            >
              {item.employee_name}
            </Text>

            <Text style={styles.employeeCode}>
              {item.employee_code}
            </Text>

            <Text
              style={styles.designation}
              numberOfLines={1}
            >
              {item.designation || 'Not specified'}
            </Text>
          </View>

          <Icon
            name="chevron-right"
            size={21}
            color="#94A3B8"
          />
        </View>

        <View style={styles.cardDivider} />

        {/* EMPLOYEE FOOTER */}

        <View style={styles.employeeFooter}>
          <View style={styles.phoneContainer}>
            <Icon
              name="phone"
              size={15}
              color="#64748B"
            />

            <Text
              style={styles.phoneNumber}
              numberOfLines={1}
            >
              {item.phone_number || 'Not available'}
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
                styles.statusText,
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
      </TouchableOpacity>
    );
  };

  // ==================================================
  // EMPTY STATE
  // ==================================================

  const renderEmptyState = () => {
    const hasEmployees = employees.length > 0;

    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIcon}>
          <Icon
            name={hasEmployees ? 'search' : 'users'}
            size={36}
            color="#94A3B8"
          />
        </View>

        <Text style={styles.emptyTitle}>
          {hasEmployees
            ? 'No employees found'
            : 'No employees yet'}
        </Text>

        <Text style={styles.emptyDescription}>
          {hasEmployees
            ? 'Try changing your search or filters.'
            : 'Register your first employee to start managing your workforce.'}
        </Text>

        <TouchableOpacity
          style={styles.emptyButton}
          onPress={
            hasEmployees
              ? handleClearFilters
              : handleAddEmployee
          }
          activeOpacity={0.8}
        >
          <Icon
            name={hasEmployees ? 'x' : 'plus'}
            size={18}
            color="#FFFFFF"
          />

          <Text style={styles.emptyButtonText}>
            {hasEmployees
              ? 'Clear Filters'
              : 'Add Employee'}
          </Text>
        </TouchableOpacity>
      </View>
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

      {/* HEADER */}

      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>
            Employees
          </Text>

          <Text style={styles.headerSubtitle}>
            Manage your company employees
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={handleAddEmployee}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Add employee"
        >
          <Icon
            name="plus"
            size={25}
            color="#FFFFFF"
          />
        </TouchableOpacity>
      </View>

      {/* SEARCH AND FILTERS */}

      <View style={styles.controlsContainer}>
        <View style={styles.searchContainer}>
          <Icon
            name="search"
            size={20}
            color="#94A3B8"
          />

          <TextInput
            style={styles.searchInput}
            placeholder="Search employees..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            autoCapitalize="none"
          />

          {!!search && (
            <TouchableOpacity
              onPress={() => setSearch('')}
              style={styles.clearSearchButton}
              accessibilityLabel="Clear search"
            >
              <Icon
                name="x"
                size={19}
                color="#64748B"
              />
            </TouchableOpacity>
          )}
        </View>

        {/* FILTER BUTTONS */}

        <View style={styles.filterContainer}>
          {FILTERS.map(filter => {
            const isSelected =
              selectedFilter === filter.value;

            return (
              <TouchableOpacity
                key={filter.value}
                style={[
                  styles.filterButton,
                  isSelected &&
                    styles.selectedFilterButton,
                ]}
                onPress={() =>
                  setSelectedFilter(filter.value)
                }
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.filterText,
                    isSelected &&
                      styles.selectedFilterText,
                  ]}
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.listTitle}>
          Employee List
        </Text>
      </View>

      {/* LOADING STATE */}

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.loadingText}>
            Loading employees...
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
            Unable to load employees
          </Text>

          <Text style={styles.errorDescription}>
            {error}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setLoading(true);
              fetchEmployees();
            }}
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
        // EMPLOYEE LIST

        <FlatList
          data={filteredEmployees}
          renderItem={renderEmployee}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.listContent,
            filteredEmployees.length === 0 &&
              styles.emptyListContent,
          ]}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#2563EB']}
              tintColor="#2563EB"
            />
          }
        />
      )}
    </SafeAreaView>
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

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 20,
  },

  headerContent: {
    flex: 1,
    marginRight: 12,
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

  addButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },

  controlsContainer: {
    paddingHorizontal: 20,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    marginLeft: 10,
    paddingVertical: 12,
  },

  clearSearchButton: {
    padding: 4,
  },

  filterContainer: {
    flexDirection: 'row',
    marginTop: 16,
    marginBottom: 22,
  },

  filterButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    marginRight: 10,
  },

  selectedFilterButton: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },

  selectedFilterText: {
    color: '#FFFFFF',
  },

  listTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },

  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },

  emptyListContent: {
    flexGrow: 1,
  },

  employeeCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },

  employeeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },

  avatarText: {
    fontSize: 19,
    fontWeight: '700',
    color: '#2563EB',
  },

  employeeInformation: {
    flex: 1,
    marginRight: 8,
  },

  employeeName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },

  employeeCode: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
    marginTop: 4,
  },

  designation: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },

  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },

  employeeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  phoneContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },

  phoneNumber: {
    flexShrink: 1,
    fontSize: 13,
    color: '#64748B',
    marginLeft: 7,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },

  activeBadge: {
    backgroundColor: '#DCFCE7',
  },

  inactiveBadge: {
    backgroundColor: '#FEE2E2',
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },

  statusText: {
    fontSize: 11,
    fontWeight: '600',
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

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },

  emptyIcon: {
    width: 82,
    height: 82,
    borderRadius: 24,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },

  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },

  emptyDescription: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
    maxWidth: 270,
  },

  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 13,
    marginTop: 22,
  },

  emptyButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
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

export default EmployeesScreen;
