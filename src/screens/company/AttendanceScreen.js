import React, {
  useState,
  useCallback,
  useEffect,
  useRef,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Feather';

import { useAuth } from '../../context/AuthContext';

import {
  getCompanyAttendance,
  getAttendanceDate,
  getAttendanceStatus,
  formatAttendanceTime,
  calculateWorkingMinutes,
  formatWorkingDuration,
} from '../../services/attendanceService';


// ==================================================
// CONSTANTS
// ==================================================

const PAGE_SIZE = 50;

const COLORS = {
  primary: '#2563EB',
  background: '#F8FAFC',
  white: '#FFFFFF',
  text: '#0F172A',
  secondaryText: '#64748B',
  border: '#E2E8F0',

  success: '#16A34A',
  successLight: '#DCFCE7',

  danger: '#DC2626',
  dangerLight: '#FEE2E2',

  warning: '#D97706',
  warningLight: '#FEF3C7',

  primaryLight: '#DBEAFE',
};


// ==================================================
// HELPER FUNCTIONS
// ==================================================

const formatDisplayDate = date => {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString(
    'en-IN',
    {
      timeZone: 'UTC',
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }
  );
};


const changeDate = (date, amount) => {
  const value = new Date(`${date}T12:00:00Z`);

  value.setUTCDate(
    value.getUTCDate() + amount
  );

  return value.toISOString().slice(0, 10);
};


const getInitials = name => {
  if (!name) {
    return 'E';
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0).toUpperCase())
    .join('');
};


const getStatusConfig = (attendance, selectedDate) => {
  const status = getAttendanceStatus(attendance);

  if (status === 'completed') {
    return {
      label: 'Completed',
      color: COLORS.success,
      backgroundColor: COLORS.successLight,
      icon: 'check-circle',
    };
  }

  if (status === 'checked_in') {
    if (selectedDate < getAttendanceDate()) {
      return {
        label: 'Missed Check Out',
        color: COLORS.danger,
        backgroundColor: COLORS.dangerLight,
        icon: 'alert-circle',
      };
    }

    return {
      label: 'Checked In',
      color: COLORS.primary,
      backgroundColor: COLORS.primaryLight,
      icon: 'log-in',
    };
  }

  return {
    label: 'Not Checked In',
    color: COLORS.warning,
    backgroundColor: COLORS.warningLight,
    icon: 'clock',
  };
};


// ==================================================
// ATTENDANCE STATUS BADGE
// ==================================================

const AttendanceStatusBadge = ({
  attendance,
  selectedDate,
}) => {
  const config = getStatusConfig(
    attendance,
    selectedDate
  );

  return (
    <View
      style={[
        styles.statusBadge,
        {
          backgroundColor: config.backgroundColor,
        },
      ]}
    >
      <Icon
        name={config.icon}
        size={12}
        color={config.color}
      />

      <Text
        style={[
          styles.statusBadgeText,
          {
            color: config.color,
          },
        ]}
      >
        {config.label}
      </Text>
    </View>
  );
};


// ==================================================
// ATTENDANCE TIME ITEM
// ==================================================

const AttendanceTimeItem = ({
  icon,
  label,
  value,
  color,
}) => {
  return (
    <View style={styles.timeItem}>
      <Icon
        name={icon}
        size={16}
        color={color}
      />

      <Text style={styles.timeLabel}>
        {label}
      </Text>

      <Text
        style={[
          styles.timeValue,
          { color },
        ]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
};


// ==================================================
// EMPLOYEE ATTENDANCE CARD
// ==================================================

const EmployeeAttendanceCard = ({
  employee,
  selectedDate,
  onPress,
}) => {
  const attendance = employee.attendance;

  const checkInTime = formatAttendanceTime(
    attendance?.check_in
  );

  const checkOutTime = formatAttendanceTime(
    attendance?.check_out
  );

  const workingDuration =
    attendance?.check_in && attendance?.check_out
      ? formatWorkingDuration(
          calculateWorkingMinutes(
            attendance.check_in,
            attendance.check_out
          )
        )
      : '--';

  return (
    <TouchableOpacity
      style={styles.employeeCard}
      activeOpacity={0.75}
      onPress={onPress}
    >
      {/* Employee Information */}

      <View style={styles.employeeHeader}>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {getInitials(employee.employee_name)}
          </Text>
        </View>

        <View style={styles.employeeInfo}>

          <Text
            style={styles.employeeName}
            numberOfLines={1}
          >
            {employee.employee_name}
          </Text>

          <Text
            style={styles.employeeCode}
            numberOfLines={1}
          >
            {employee.employee_code}
          </Text>

          {!!employee.designation && (
            <Text
              style={styles.designation}
              numberOfLines={1}
            >
              {employee.designation}
            </Text>
          )}

        </View>

        <Icon
          name="chevron-right"
          size={21}
          color="#94A3B8"
        />

      </View>


      {/* Attendance Status */}

      <View style={styles.badgeContainer}>

        <AttendanceStatusBadge
          attendance={attendance}
          selectedDate={selectedDate}
        />

        {employee.status === 'inactive' && (
          <View style={styles.inactiveBadge}>
            <Text style={styles.inactiveBadgeText}>
              Inactive Employee
            </Text>
          </View>
        )}

      </View>


      <View style={styles.cardDivider} />


      {/* Attendance Timings */}

      <View style={styles.attendanceTimes}>

        <AttendanceTimeItem
          icon="log-in"
          label="Check In"
          value={checkInTime}
          color={COLORS.success}
        />

        <View style={styles.verticalDivider} />

        <AttendanceTimeItem
          icon="log-out"
          label="Check Out"
          value={checkOutTime}
          color={COLORS.danger}
        />

        <View style={styles.verticalDivider} />

        <AttendanceTimeItem
          icon="clock"
          label="Working Hours"
          value={workingDuration}
          color={COLORS.text}
        />

      </View>

    </TouchableOpacity>
  );
};


// ==================================================
// MAIN ATTENDANCE SCREEN
// ==================================================

const AttendanceScreen = ({ navigation }) => {

  const { company } = useAuth();

  const companyId = company?.id;


  // ==================================================
  // STATE
  // ==================================================

  const [employees, setEmployees] = useState([]);

  const [selectedDate, setSelectedDate] = useState(
    () => getAttendanceDate()
  );

  const [today, setToday] = useState(
    () => getAttendanceDate()
  );

  const [search, setSearch] = useState('');

  const [debouncedSearch, setDebouncedSearch] =
    useState('');

  const [attendanceStatus, setAttendanceStatus] =
    useState('all');

  const [page, setPage] = useState(1);

  const [total, setTotal] = useState(0);

  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState(null);

  const [loadedQueryKey, setLoadedQueryKey] =
    useState(null);


  // ==================================================
  // REFS
  // ==================================================

  const requestIdRef = useRef(0);

  const listRef = useRef(null);


  // ==================================================
  // FILTER OPTIONS
  // ==================================================

  const filters = [
    {
      label: 'All',
      value: 'all',
    },
    {
      label:
        selectedDate < today
          ? 'Missed Check Out'
          : 'Checked In',
      value: 'checked_in',
    },
    {
      label: 'Completed',
      value: 'completed',
    },
    {
      label: 'Not Checked In',
      value: 'not_checked_in',
    },
  ];


  // ==================================================
  // CURRENT QUERY
  // ==================================================

  const queryKey = JSON.stringify([
    companyId,
    selectedDate,
    page,
    debouncedSearch,
    attendanceStatus,
  ]);

  const isSearching =
    search.trim() !== debouncedSearch;

  const isCurrentResult =
    loadedQueryKey === queryKey;

  const showLoading =
    isSearching ||
    !isCurrentResult ||
    loading;


  // ==================================================
  // SEARCH DEBOUNCE
  // ==================================================

  useEffect(() => {

    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(search.trim());
    }, 400);

    return () => clearTimeout(timer);

  }, [search]);


  // ==================================================
  // FETCH COMPANY ATTENDANCE
  // ==================================================

  const fetchAttendance = useCallback(
    async (isRefresh = false) => {

      const requestId = ++requestIdRef.current;

      setError(null);

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setRefreshing(false);
      }

      try {

        if (!companyId) {
          throw new Error(
            'Company information is unavailable'
          );
        }

        const response = await getCompanyAttendance(
          companyId,
          selectedDate,
          page,
          PAGE_SIZE,
          debouncedSearch,
          attendanceStatus
        );

        if (
          requestId !== requestIdRef.current
        ) {
          return;
        }

        // Handle a page becoming unavailable
        // after an employee is removed.

        if (
          page > Math.max(1, response.totalPages)
        ) {
          setPage(
            Math.max(1, response.totalPages)
          );
          return;
        }

        setEmployees(response.employees);

        setTotal(response.total);

        setTotalPages(response.totalPages);

        setLoadedQueryKey(queryKey);

      } catch (err) {

        if (
          requestId !== requestIdRef.current
        ) {
          return;
        }

        setEmployees([]);

        setTotal(0);

        setTotalPages(0);

        setLoadedQueryKey(queryKey);

        setError(
          err?.message ||
          'Unable to fetch attendance'
        );

      } finally {

        if (
          requestId === requestIdRef.current
        ) {
          setLoading(false);
          setRefreshing(false);
        }

      }

    },
    [
      companyId,
      selectedDate,
      page,
      debouncedSearch,
      attendanceStatus,
      queryKey,
    ]
  );


  // ==================================================
  // FETCH ON SCREEN FOCUS
  // ==================================================

  useFocusEffect(
    useCallback(() => {

      fetchAttendance();

      return () => {
        requestIdRef.current += 1;
      };

    }, [fetchAttendance])
  );


  // ==================================================
  // UPDATE CURRENT DATE
  // ==================================================

  useFocusEffect(
    useCallback(() => {

      const updateToday = () => {

        const currentDate = getAttendanceDate();

        setToday(currentDate);

      };

      updateToday();

      const timer = setInterval(
        updateToday,
        30000
      );

      return () => clearInterval(timer);

    }, [])
  );


  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {

    if (loading || refreshing || isSearching) {
      return;
    }

    setToday(getAttendanceDate());

    fetchAttendance(true);

  };


  // ==================================================
  // DATE NAVIGATION
  // ==================================================

  const handlePreviousDate = () => {

    setPage(1);

    setSelectedDate(currentDate =>
      changeDate(currentDate, -1)
    );

  };


  const handleNextDate = () => {

    const nextDate = changeDate(
      selectedDate,
      1
    );

    const currentDate = getAttendanceDate();

    if (nextDate > currentDate) {
      return;
    }

    setPage(1);

    setSelectedDate(nextDate);

  };


  const handleToday = () => {

    const currentDate = getAttendanceDate();

    setToday(currentDate);

    setPage(1);

    setSelectedDate(currentDate);

  };


  // ==================================================
  // SEARCH
  // ==================================================

  const handleSearch = value => {
    setSearch(value);
  };


  const handleClearSearch = () => {

    setSearch('');

    setDebouncedSearch('');

    setPage(1);

  };


  // ==================================================
  // STATUS FILTER
  // ==================================================

  const handleFilter = value => {

    if (value === attendanceStatus) {
      return;
    }

    setPage(1);

    setAttendanceStatus(value);

  };


  // ==================================================
  // RESET FILTERS
  // ==================================================

  const handleResetFilters = () => {

    setSearch('');

    setDebouncedSearch('');

    setAttendanceStatus('all');

    setPage(1);

  };


  // ==================================================
  // PAGINATION
  // ==================================================

  const handlePreviousPage = () => {

    if (page <= 1 || showLoading || refreshing) {
      return;
    }

    setPage(previousPage => previousPage - 1);

    listRef.current?.scrollToOffset({
      offset: 0,
      animated: false,
    });

  };


  const handleNextPage = () => {

    if (
      page >= totalPages ||
      showLoading ||
      refreshing
    ) {
      return;
    }

    setPage(previousPage => previousPage + 1);

    listRef.current?.scrollToOffset({
      offset: 0,
      animated: false,
    });

  };


  // ==================================================
  // OPEN EMPLOYEE ATTENDANCE HISTORY
  // ==================================================

  const handleEmployeePress = employee => {

    navigation.navigate('EmployeeAttendance', {
      employeeId: employee.id,
      selectedDate,
    });

  };


  // ==================================================
  // RENDER EMPLOYEE CARD
  // ==================================================

  const renderEmployee = ({ item }) => {

    return (
      <EmployeeAttendanceCard
        employee={item}
        selectedDate={selectedDate}
        onPress={() =>
          handleEmployeePress(item)
        }
      />
    );

  };


  // ==================================================
  // EMPTY STATE
  // ==================================================

  const renderEmpty = () => {

    const hasFilters =
      !!debouncedSearch ||
      attendanceStatus !== 'all';

    return (
      <View style={styles.emptyContainer}>

        <View style={styles.emptyIconContainer}>
          <Icon
            name={hasFilters ? 'search' : 'users'}
            size={32}
            color={COLORS.secondaryText}
          />
        </View>

        <Text style={styles.emptyTitle}>
          {hasFilters
            ? 'No Matching Employees'
            : 'No Employees Found'}
        </Text>

        <Text style={styles.emptyDescription}>
          {hasFilters
            ? 'Try changing your search or attendance filters.'
            : 'Employees registered under your company will appear here.'}
        </Text>

        {hasFilters && (
          <TouchableOpacity
            style={styles.resetButton}
            onPress={handleResetFilters}
          >
            <Text style={styles.resetButtonText}>
              Clear Filters
            </Text>
          </TouchableOpacity>
        )}

      </View>
    );

  };


  // ==================================================
  // ERROR STATE
  // ==================================================

  const renderError = () => {

    return (
      <View style={styles.errorContainer}>

        <View style={styles.errorIconContainer}>
          <Icon
            name="alert-circle"
            size={32}
            color={COLORS.danger}
          />
        </View>

        <Text style={styles.emptyTitle}>
          Unable to Load Attendance
        </Text>

        <Text style={styles.emptyDescription}>
          {error}
        </Text>

        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => fetchAttendance()}
        >
          <Icon
            name="refresh-cw"
            size={16}
            color={COLORS.white}
          />

          <Text style={styles.retryButtonText}>
            Try Again
          </Text>
        </TouchableOpacity>

      </View>
    );

  };


  // ==================================================
  // PAGINATION FOOTER
  // ==================================================

  const renderPagination = () => {

    if (totalPages <= 1) {
      return null;
    }

    const previousDisabled =
      page <= 1 ||
      showLoading ||
      refreshing;

    const nextDisabled =
      page >= totalPages ||
      showLoading ||
      refreshing;

    return (
      <View style={styles.paginationContainer}>

        <TouchableOpacity
          style={[
            styles.paginationButton,
            previousDisabled &&
              styles.paginationButtonDisabled,
          ]}
          disabled={previousDisabled}
          onPress={handlePreviousPage}
        >
          <Icon
            name="chevron-left"
            size={18}
            color={
              previousDisabled
                ? '#CBD5E1'
                : COLORS.primary
            }
          />

          <Text
            style={[
              styles.paginationButtonText,
              previousDisabled &&
                styles.disabledText,
            ]}
          >
            Previous
          </Text>
        </TouchableOpacity>


        <View style={styles.pageInfo}>

          <Text style={styles.pageText}>
            Page {page} of {totalPages}
          </Text>

        </View>


        <TouchableOpacity
          style={[
            styles.paginationButton,
            nextDisabled &&
              styles.paginationButtonDisabled,
          ]}
          disabled={nextDisabled}
          onPress={handleNextPage}
        >
          <Text
            style={[
              styles.paginationButtonText,
              nextDisabled &&
                styles.disabledText,
            ]}
          >
            Next
          </Text>

          <Icon
            name="chevron-right"
            size={18}
            color={
              nextDisabled
                ? '#CBD5E1'
                : COLORS.primary
            }
          />
        </TouchableOpacity>

      </View>
    );

  };


  // ==================================================
  // DERIVED VALUES
  // ==================================================

  const isToday = selectedDate === today;

  const disableNextDate = selectedDate >= today;

  const firstEmployee =
    total === 0
      ? 0
      : (page - 1) * PAGE_SIZE + 1;

  const lastEmployee =
    Math.min(page * PAGE_SIZE, total);


  // ==================================================
  // SCREEN UI
  // ==================================================

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >

      {/* Screen Header */}

      <View style={styles.header}>

        <View style={styles.headerInfo}>

          <Text style={styles.headerTitle}>
            Attendance
          </Text>

          <Text style={styles.headerSubtitle}>
            View employee attendance
          </Text>

        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
          disabled={
            showLoading || refreshing
          }
        >
          {refreshing ? (
            <ActivityIndicator
              size="small"
              color={COLORS.primary}
            />
          ) : (
            <Icon
              name="refresh-cw"
              size={20}
              color={
                showLoading
                  ? '#CBD5E1'
                  : COLORS.primary
              }
            />
          )}
        </TouchableOpacity>

      </View>


      {/* Date Selector */}

      <View style={styles.dateCard}>

        <View style={styles.dateSelector}>

          <TouchableOpacity
            style={styles.dateArrowButton}
            onPress={handlePreviousDate}
          >
            <Icon
              name="chevron-left"
              size={24}
              color={COLORS.primary}
            />
          </TouchableOpacity>


          <View style={styles.dateInformation}>

            <View style={styles.dateLabelRow}>

              <Icon
                name="calendar"
                size={14}
                color={COLORS.secondaryText}
              />

              <Text style={styles.dateLabel}>
                Selected Date
              </Text>

            </View>

            <Text style={styles.selectedDate}>
              {formatDisplayDate(selectedDate)}
            </Text>

          </View>


          <TouchableOpacity
            style={[
              styles.dateArrowButton,
              disableNextDate &&
                styles.dateArrowDisabled,
            ]}
            onPress={handleNextDate}
            disabled={disableNextDate}
          >
            <Icon
              name="chevron-right"
              size={24}
              color={
                disableNextDate
                  ? '#CBD5E1'
                  : COLORS.primary
              }
            />
          </TouchableOpacity>

        </View>


        <TouchableOpacity
          style={[
            styles.todayButton,
            isToday && styles.todayButtonActive,
          ]}
          onPress={handleToday}
          disabled={isToday}
        >
          <Text style={styles.todayButtonText}>
            {isToday ? 'Today' : 'Go to Today'}
          </Text>
        </TouchableOpacity>

      </View>


      {/* Search Input */}

      <View style={styles.searchContainer}>

        <Icon
          name="search"
          size={20}
          color={COLORS.secondaryText}
        />

        <TextInput
          style={styles.searchInput}
          placeholder="Search employee name or ID"
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={handleSearch}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          maxLength={100}
        />

        {!!search && (
          <TouchableOpacity
            onPress={handleClearSearch}
            style={styles.clearSearchButton}
          >
            <Icon
              name="x-circle"
              size={18}
              color={COLORS.secondaryText}
            />
          </TouchableOpacity>
        )}

      </View>


      {/* Attendance Filters */}

      <View style={styles.filterContainer}>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={
            styles.filterScrollContent
          }
        >

          {filters.map(filter => {

            const isActive =
              attendanceStatus === filter.value;

            return (
              <TouchableOpacity
                key={filter.value}
                style={[
                  styles.filterButton,
                  isActive &&
                    styles.filterButtonActive,
                ]}
                onPress={() =>
                  handleFilter(filter.value)
                }
              >
                <Text
                  style={[
                    styles.filterText,
                    isActive &&
                      styles.filterTextActive,
                  ]}
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            );

          })}

        </ScrollView>

      </View>


      {/* Loading / Error / Attendance List */}

      {showLoading ? (

        <View style={styles.loadingContainer}>

          <ActivityIndicator
            size="large"
            color={COLORS.primary}
          />

          <Text style={styles.loadingText}>
            {isSearching
              ? 'Searching employees...'
              : 'Loading attendance...'}
          </Text>

        </View>

      ) : error ? (

        renderError()

      ) : (

        <>

          {/* List Information */}

          <View style={styles.listInformation}>

            <Text style={styles.listTitle}>
              Employee Attendance
            </Text>

            <Text style={styles.resultCount}>
              {total} {total === 1
                ? 'Employee'
                : 'Employees'}
            </Text>

          </View>


          {total > 0 && (
            <Text style={styles.showingText}>
              Showing {firstEmployee}–{lastEmployee} of {total}
            </Text>
          )}


          {/* Employee Attendance List */}

          <FlatList
            ref={listRef}
            data={employees}
            renderItem={renderEmployee}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"

            contentContainerStyle={[
              styles.listContent,
              employees.length === 0 &&
                styles.emptyListContent,
            ]}

            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={[COLORS.primary]}
                tintColor={COLORS.primary}
              />
            }

            ListEmptyComponent={renderEmpty}

            ListFooterComponent={
              renderPagination
            }

            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={5}
          />

        </>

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
    backgroundColor: COLORS.background,
  },


  // HEADER

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 18,
  },

  headerInfo: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.text,
  },

  headerSubtitle: {
    fontSize: 13,
    color: COLORS.secondaryText,
    marginTop: 4,
  },

  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },


  // DATE SELECTOR

  dateCard: {
    marginHorizontal: 16,
    marginBottom: 14,
    padding: 12,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  dateArrowButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  dateArrowDisabled: {
    backgroundColor: '#F1F5F9',
  },

  dateInformation: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 6,
  },

  dateLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  dateLabel: {
    fontSize: 11,
    color: COLORS.secondaryText,
    fontWeight: '500',
  },

  selectedDate: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 5,
    textAlign: 'center',
  },

  todayButton: {
    alignSelf: 'center',
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
  },

  todayButtonActive: {
    backgroundColor: COLORS.primaryLight,
  },

  todayButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },


  // SEARCH

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },

  clearSearchButton: {
    padding: 4,
  },


  // FILTERS

  filterContainer: {
    marginBottom: 16,
  },

  filterScrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },

  filterButton: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
  },

  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondaryText,
  },

  filterTextActive: {
    color: COLORS.white,
  },


  // LIST INFORMATION

  listInformation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 5,
  },

  listTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },

  resultCount: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.secondaryText,
  },

  showingText: {
    fontSize: 11,
    color: COLORS.secondaryText,
    paddingHorizontal: 16,
    marginBottom: 12,
  },

  listContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 20,
  },


  // EMPLOYEE CARD

  employeeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 12,
  },

  employeeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  avatarText: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.primary,
  },

  employeeInfo: {
    flex: 1,
    paddingRight: 6,
  },

  employeeName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },

  employeeCode: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.secondaryText,
    marginTop: 4,
  },

  designation: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 3,
  },


  // STATUS BADGES

  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },

  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },

  inactiveBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },

  inactiveBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.secondaryText,
  },


  // CARD DIVIDERS

  cardDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },

  verticalDivider: {
    width: 1,
    backgroundColor: COLORS.border,
    alignSelf: 'stretch',
    marginHorizontal: 6,
  },


  // ATTENDANCE TIMINGS

  attendanceTimes: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  timeItem: {
    flex: 1,
    alignItems: 'center',
  },

  timeLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: COLORS.secondaryText,
    marginTop: 6,
    textAlign: 'center',
  },

  timeValue: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 5,
    textAlign: 'center',
  },


  // PAGINATION

  paginationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingVertical: 12,
    gap: 8,
  },

  paginationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  paginationButtonDisabled: {
    backgroundColor: '#F1F5F9',
  },

  paginationButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },

  disabledText: {
    color: '#94A3B8',
  },

  pageInfo: {
    flex: 1,
    alignItems: 'center',
  },

  pageText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondaryText,
    textAlign: 'center',
  },


  // LOADING

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },

  loadingText: {
    fontSize: 13,
    color: COLORS.secondaryText,
    marginTop: 12,
  },


  // EMPTY STATE

  emptyListContent: {
    flexGrow: 1,
  },

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },

  emptyIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },

  emptyDescription: {
    fontSize: 13,
    color: COLORS.secondaryText,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
  },

  resetButton: {
    marginTop: 18,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 9,
  },

  resetButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },


  // ERROR STATE

  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  errorIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },

  retryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
  },

});

export default AttendanceScreen;