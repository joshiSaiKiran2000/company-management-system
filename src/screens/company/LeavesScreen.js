import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';

import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';

import {useFocusEffect} from '@react-navigation/native';

import Icon from 'react-native-vector-icons/Feather';

import {useAuth} from '../../context/AuthContext';

import CompanyLeaveDetailsModal from '../../components/CompanyLeaveDetailsModal';

import {
  LEAVE_STATUSES,
  getCompanyLeaves,
  getLeaveById,
  getLeaveTypeLabel,
  getLeaveStatusConfig,
  formatLeaveDate,
  formatLeaveDateTime,
} from '../../services/leaveService';


// ==================================================
// CONSTANTS
// ==================================================

const PAGE_SIZE = 20;

const SEARCH_DELAY = 400;

const LEAVE_TYPE_ICONS = {
  sick_leave: 'activity',
  emergency_leave: 'alert-circle',
};


// ==================================================
// GET EMPLOYEE INITIALS
// ==================================================

const getInitials = name => {

  if (!name?.trim()) {
    return 'EM';
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase();

};


// ==================================================
// LEAVE REQUEST CARD
// ==================================================

const LeaveRequestCard = ({
  leave,
  onPress,
  disabled,
}) => {

  const employee = leave.employee;

  const employeeName =
    employee?.employee_name || 'Unknown Employee';

  const employeeCode =
    employee?.employee_code || '--';

  const designation =
    employee?.designation || 'Not specified';

  const statusConfig = getLeaveStatusConfig(
    leave.status,
  );

  const leaveTypeLabel = getLeaveTypeLabel(
    leave.leave_type,
  );

  const leaveTypeIcon =
    LEAVE_TYPE_ICONS[leave.leave_type] ||
    'calendar';

  const totalDays = leave.total_days ?? 0;

  const dateRange =
    leave.start_date === leave.end_date

      ? formatLeaveDate(leave.start_date)

      : `${formatLeaveDate(
          leave.start_date,
        )} - ${formatLeaveDate(
          leave.end_date,
        )}`;


  return (

    <TouchableOpacity

      style={styles.leaveCard}

      activeOpacity={0.7}

      disabled={disabled}

      onPress={() => onPress(leave)}

      accessibilityRole="button"

      accessibilityLabel={`View leave request for ${employeeName}`}

    >


      {/* EMPLOYEE INFORMATION */}

      <View style={styles.cardHeader}>

        <View style={styles.avatar}>

          <Text style={styles.avatarText}>

            {getInitials(employeeName)}

          </Text>

        </View>


        <View style={styles.employeeContent}>

          <Text
            style={styles.employeeName}
            numberOfLines={2}
          >

            {employeeName}

          </Text>


          <Text style={styles.employeeCode}>

            {employeeCode}

          </Text>


          <Text
            style={styles.designation}
            numberOfLines={1}
          >

            {designation}

          </Text>


          {employee?.status === 'inactive' && (

            <Text style={styles.inactiveText}>

              Inactive Employee

            </Text>

          )}

        </View>


        {/* LEAVE STATUS */}

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                statusConfig.background,
            },
          ]}
        >

          <Icon
            name={statusConfig.icon}
            size={12}
            color={statusConfig.color}
          />

          <Text
            style={[
              styles.statusText,
              {
                color: statusConfig.color,
              },
            ]}
          >

            {statusConfig.label}

          </Text>

        </View>

      </View>


      {/* LEAVE INFORMATION */}

      <View style={styles.leaveInformation}>

        <View style={styles.leaveTypeRow}>

          <View style={styles.leaveTypeContent}>

            <Icon
              name={leaveTypeIcon}
              size={18}
              color="#2563EB"
            />

            <Text style={styles.leaveTypeText}>

              {leaveTypeLabel}

            </Text>

          </View>


          <View style={styles.daysBadge}>

            <Text style={styles.daysText}>

              {totalDays}{' '}

              {totalDays === 1
                ? 'Day'
                : 'Days'}

            </Text>

          </View>

        </View>


        {/* LEAVE DATE RANGE */}

        <View style={styles.dateRow}>

          <Icon
            name="calendar"
            size={16}
            color="#64748B"
          />

          <Text style={styles.dateText}>

            {dateRange}

          </Text>

        </View>

      </View>


      {/* CARD FOOTER */}

      <View style={styles.cardFooter}>

        <View style={styles.appliedContent}>

          <Text style={styles.appliedLabel}>

            Applied On

          </Text>

          <Text style={styles.appliedDate}>

            {formatLeaveDateTime(
              leave.created_at,
            )}

          </Text>

        </View>


        <View style={styles.detailsButton}>

          <Text style={styles.detailsButtonText}>

            {leave.status === 'pending'
              ? 'Review Request'
              : 'View Details'}

          </Text>

          <Icon
            name="chevron-right"
            size={17}
            color="#2563EB"
          />

        </View>

      </View>

    </TouchableOpacity>

  );

};


// ==================================================
// COMPANY LEAVES SCREEN
// ==================================================

const LeavesScreen = () => {

  const {company} = useAuth();

  const companyId = company?.id;


  // ==================================================
  // LEAVE REQUEST STATES
  // ==================================================

  const [leaves, setLeaves] = useState([]);

  const [selectedStatus, setSelectedStatus] =
    useState('all');

  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);

  const [hasMore, setHasMore] =
    useState(false);


  // ==================================================
  // SEARCH STATES
  // ==================================================

  const [search, setSearch] =
    useState('');

  const [debouncedSearch, setDebouncedSearch] =
    useState('');


  // ==================================================
  // LOADING STATES
  // ==================================================

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [detailsLoading, setDetailsLoading] =
    useState(false);


  // ==================================================
  // ERROR STATES
  // ==================================================

  const [error, setError] =
    useState('');

  const [paginationError, setPaginationError] =
    useState('');


  // ==================================================
  // MODAL STATES
  // ==================================================

  const [detailsModalVisible, setDetailsModalVisible] =
    useState(false);

  const [selectedLeave, setSelectedLeave] =
    useState(null);


  // ==================================================
  // REQUEST CONTROL REFERENCES
  // ==================================================

  const requestIdRef = useRef(0);

  const detailsRequestIdRef = useRef(0);

  const requestInProgressRef = useRef(false);

  const detailsInProgressRef = useRef(false);

  const focusedRef = useRef(false);

  const loadedQueryRef = useRef(null);

  const [loadedQueryKey, setLoadedQueryKey] =
    useState(null);

  const queryKey = JSON.stringify([
    companyId,
    selectedStatus,
    debouncedSearch,
  ]);

  const isSearchPending =
    search.trim() !== debouncedSearch;


  // ==================================================
  // DEBOUNCE EMPLOYEE SEARCH
  // ==================================================

  useEffect(() => {

    const timer = setTimeout(() => {

      setDebouncedSearch(search.trim());

    }, SEARCH_DELAY);


    return () => {

      clearTimeout(timer);

    };

  }, [search]);


  // ==================================================
  // FETCH COMPANY LEAVE REQUESTS
  // ==================================================

  const fetchLeaveRequests = useCallback(

    async ({
      requestedPage = 1,
      mode = 'initial',
      throwOnError = false,
    } = {}) => {

      if (!focusedRef.current) {
        return;
      }


      if (!companyId) {

        const message =
          'Company information is unavailable.';

        setLeaves([]);

        setTotal(0);

        setHasMore(false);

        setError(message);

        setLoading(false);

        setRefreshing(false);

        setLoadingMore(false);

        if (throwOnError) {
          throw new Error(message);
        }

        return;

      }


      // Prevent duplicate pagination requests

      if (
        mode === 'more' &&
        requestInProgressRef.current
      ) {
        return;
      }


      const currentRequestId =
        ++requestIdRef.current;

      requestInProgressRef.current = true;


      setError('');

      setPaginationError('');


      // Configure loading states

      setLoading(mode === 'initial');

      setRefreshing(mode === 'refresh');

      setLoadingMore(mode === 'more');


      if (mode === 'initial') {

        setLeaves([]);

        setTotal(0);

        setPage(1);

        setHasMore(false);

        loadedQueryRef.current = null;

        setLoadedQueryKey(null);

      }


      try {

        const result = await getCompanyLeaves(

          companyId,

          selectedStatus,

          requestedPage,

          PAGE_SIZE,

          debouncedSearch,

        );


        // Ignore outdated requests

        if (
          currentRequestId !== requestIdRef.current ||
          !focusedRef.current
        ) {
          return;
        }


        if (mode === 'more') {

          setLeaves(previousLeaves => {

            const existingIds = new Set(

              previousLeaves.map(
                item => item.id,
              ),

            );

            const newLeaves = result.leaves.filter(

              item => !existingIds.has(item.id),

            );

            return [
              ...previousLeaves,
              ...newLeaves,
            ];

          });

        } else {

          setLeaves(result.leaves);

        }


        setTotal(result.total);

        setPage(result.page);

        setHasMore(result.hasMore);

        loadedQueryRef.current = queryKey;

        setLoadedQueryKey(queryKey);


      } catch (err) {

        if (
          currentRequestId !== requestIdRef.current ||
          !focusedRef.current
        ) {
          return;
        }


        const message =
          err.message ||
          'Unable to fetch leave requests.';


        if (mode === 'more') {

          setPaginationError(message);

        } else {

          setError(message);

        }


        if (throwOnError) {
          throw err;
        }


      } finally {

        if (
          currentRequestId === requestIdRef.current &&
          focusedRef.current
        ) {

          requestInProgressRef.current = false;

          setLoading(false);

          setRefreshing(false);

          setLoadingMore(false);

        }

      }

    },

    [
      companyId,
      selectedStatus,
      debouncedSearch,
      queryKey,
    ],

  );


  // ==================================================
  // FETCH DATA WHEN SCREEN IS FOCUSED
  // ==================================================

  useFocusEffect(

    useCallback(() => {

      focusedRef.current = true;

      setDetailsLoading(false);


      const sameQuery =
        loadedQueryRef.current === queryKey;


      fetchLeaveRequests({

        requestedPage: 1,

        mode: sameQuery
          ? 'refresh'
          : 'initial',

      });


      return () => {

        focusedRef.current = false;

        requestIdRef.current += 1;

        detailsRequestIdRef.current += 1;

        requestInProgressRef.current = false;

        detailsInProgressRef.current = false;

      };

    }, [
      fetchLeaveRequests,
      queryKey,
    ]),

  );


  // ==================================================
  // HANDLE SEARCH
  // ==================================================

  const handleSearchChange = value => {

    if (detailsInProgressRef.current) {
      return;
    }

    setSearch(value);

  };


  const handleClearSearch = () => {

    if (detailsInProgressRef.current) {
      return;
    }

    setSearch('');

    setDebouncedSearch('');

  };


  // ==================================================
  // HANDLE STATUS FILTER
  // ==================================================

  const handleStatusChange = status => {

    if (
      status === selectedStatus ||
      detailsInProgressRef.current
    ) {
      return;
    }


    requestIdRef.current += 1;

    requestInProgressRef.current = false;

    loadedQueryRef.current = null;


    setLoadedQueryKey(null);

    setSelectedStatus(status);

    setLeaves([]);

    setTotal(0);

    setPage(1);

    setHasMore(false);

    setError('');

    setPaginationError('');

    setLoading(true);

  };


  // ==================================================
  // PULL TO REFRESH
  // ==================================================

  const handleRefresh = () => {

    return fetchLeaveRequests({

      requestedPage: 1,

      mode: 'refresh',

    });

  };


  // ==================================================
  // LOAD MORE REQUESTS
  // ==================================================

  const handleLoadMore = () => {

    if (
      loading ||
      refreshing ||
      loadingMore ||
      isSearchPending ||
      !hasMore ||
      requestInProgressRef.current ||
      loadedQueryRef.current !== queryKey
    ) {
      return;
    }


    fetchLeaveRequests({

      requestedPage: page + 1,

      mode: 'more',

    });

  };


  // ==================================================
  // OPEN LEAVE DETAILS MODAL
  // ==================================================

  const handleLeavePress = async leave => {

    if (
      !leave?.id ||
      !companyId ||
      isSearchPending ||
      detailsInProgressRef.current ||
      !focusedRef.current
    ) {
      return;
    }


    const currentRequestId =
      ++detailsRequestIdRef.current;

    detailsInProgressRef.current = true;

    setDetailsLoading(true);


    try {

      // Fetch latest request details

      const latestLeave = await getLeaveById(
        leave.id,
      );


      if (
        currentRequestId !== detailsRequestIdRef.current ||
        !focusedRef.current
      ) {
        return;
      }


      // Verify company ownership

      if (latestLeave.company_id !== companyId) {

        throw new Error(
          'Unable to access this leave request.',
        );

      }


      setSelectedLeave(latestLeave);

      setDetailsModalVisible(true);


    } catch (err) {

      if (
        currentRequestId !== detailsRequestIdRef.current ||
        !focusedRef.current
      ) {
        return;
      }


      Alert.alert(

        'Error',

        err.message ||
        'Unable to fetch leave request details.',

      );


    } finally {

      if (
        currentRequestId === detailsRequestIdRef.current &&
        focusedRef.current
      ) {

        detailsInProgressRef.current = false;

        setDetailsLoading(false);

      }

    }

  };


  // ==================================================
  // CLOSE LEAVE DETAILS MODAL
  // ==================================================

  const handleCloseDetailsModal = () => {

    setDetailsModalVisible(false);

    setSelectedLeave(null);

  };


  // ==================================================
  // AFTER APPROVAL OR REJECTION
  // ==================================================

  const handleLeaveSuccess = async () => {

    setDetailsModalVisible(false);

    setSelectedLeave(null);


    // Refresh the current search and status filter

    await fetchLeaveRequests({

      requestedPage: 1,

      mode: 'refresh',

      throwOnError: true,

    });

  };


  // ==================================================
  // VISIBLE LEAVE REQUESTS
  // ==================================================

  const isCurrentQuery =
    loadedQueryKey === queryKey;

  const visibleLeaves =
    isCurrentQuery && !isSearchPending
      ? leaves
      : [];

  const visibleTotal =
    isCurrentQuery && !isSearchPending
      ? total
      : 0;

  const showLoading =
    loading || isSearchPending;


  // ==================================================
  // RENDER LEAVE REQUEST CARD
  // ==================================================

  const renderLeaveCard = ({item}) => (

    <LeaveRequestCard

      leave={item}

      onPress={handleLeavePress}

      disabled={detailsLoading}

    />

  );


  // ==================================================
  // RENDER EMPTY STATE
  // ==================================================

  const renderEmptyState = () => {

    if (
      showLoading ||
      refreshing ||
      error
    ) {
      return null;
    }


    const statusLabel = LEAVE_STATUSES.find(

      item => item.value === selectedStatus,

    )?.label;


    let title = 'No Leave Requests';

    let description =
      'Employee leave requests will appear here when employees apply for leave.';


    if (debouncedSearch) {

      title = 'No Matching Requests';

      description =
        'No leave requests match your employee search and selected status.';

    } else if (selectedStatus !== 'all') {

      title = `No ${statusLabel} Requests`;

      description =
        `There are no ${statusLabel?.toLowerCase()} leave requests.`;

    }


    return (

      <View style={styles.emptyContainer}>

        <View style={styles.emptyIcon}>

          <Icon

            name={
              debouncedSearch
                ? 'search'
                : 'calendar'
            }

            size={36}

            color="#94A3B8"

          />

        </View>


        <Text style={styles.emptyTitle}>

          {title}

        </Text>


        <Text style={styles.emptyDescription}>

          {description}

        </Text>


        {!!debouncedSearch && (

          <TouchableOpacity

            style={styles.clearSearchButton}

            onPress={handleClearSearch}

            activeOpacity={0.7}

          >

            <Text style={styles.clearSearchText}>

              Clear Search

            </Text>

          </TouchableOpacity>

        )}

      </View>

    );

  };


  // ==================================================
  // RENDER LIST FOOTER
  // ==================================================

  const renderListFooter = () => {

    if (loadingMore) {

      return (

        <View style={styles.listFooter}>

          <ActivityIndicator

            size="small"

            color="#2563EB"

          />

          <Text style={styles.footerText}>

            Loading more requests...

          </Text>

        </View>

      );

    }


    if (paginationError) {

      return (

        <View style={styles.listFooter}>

          <Text style={styles.paginationErrorText}>

            {paginationError}

          </Text>


          <TouchableOpacity

            style={styles.retryButton}

            onPress={handleLoadMore}

            activeOpacity={0.7}

          >

            <Text style={styles.retryButtonText}>

              Retry

            </Text>

          </TouchableOpacity>

        </View>

      );

    }


    if (hasMore && isCurrentQuery) {

      return (

        <TouchableOpacity

          style={styles.loadMoreButton}

          activeOpacity={0.7}

          onPress={handleLoadMore}

          disabled={refreshing}

        >

          <Text style={styles.loadMoreText}>

            Load More

          </Text>

          <Icon

            name="chevron-down"

            size={17}

            color="#2563EB"

          />

        </TouchableOpacity>

      );

    }


    if (visibleLeaves.length > 0) {

      return (

        <View style={styles.listFooter}>

          <Text style={styles.footerText}>

            Showing {visibleLeaves.length} of {visibleTotal} requests

          </Text>

        </View>

      );

    }


    return null;

  };


  // ==================================================
  // RENDER SCREEN
  // ==================================================

  return (

    <SafeAreaView

      style={styles.container}

      edges={['top', 'left', 'right']}

    >


      {/* ======================================== */}
      {/* SCREEN HEADER */}
      {/* ======================================== */}

      <View style={styles.header}>

        <View style={styles.headerContent}>

          <Text style={styles.title}>

            Leave Requests

          </Text>

          <Text style={styles.subtitle}>

            Manage employee leave requests

          </Text>

        </View>


        <TouchableOpacity

          style={[
            styles.refreshButton,

            (refreshing || showLoading || detailsLoading) &&
              styles.disabledButton,
          ]}

          onPress={handleRefresh}

          disabled={
            refreshing ||
            showLoading ||
            detailsLoading
          }

          activeOpacity={0.7}

          accessibilityLabel="Refresh leave requests"

        >

          {refreshing ? (

            <ActivityIndicator

              size="small"

              color="#2563EB"

            />

          ) : (

            <Icon

              name="refresh-cw"

              size={20}

              color="#2563EB"

            />

          )}

        </TouchableOpacity>

      </View>


      {/* ======================================== */}
      {/* EMPLOYEE SEARCH */}
      {/* ======================================== */}

      <View style={styles.searchContainer}>

        <View style={styles.searchInputContainer}>

          <Icon

            name="search"

            size={20}

            color="#94A3B8"

          />


          <TextInput

            style={styles.searchInput}

            value={search}

            onChangeText={handleSearchChange}

            placeholder="Search employee name or code"

            placeholderTextColor="#94A3B8"

            autoCorrect={false}

            autoCapitalize="none"

            returnKeyType="search"

            maxLength={100}

            editable={!detailsLoading}

          />


          {!!search && (

            <TouchableOpacity

              onPress={handleClearSearch}

              disabled={detailsLoading}

              accessibilityLabel="Clear employee search"

              activeOpacity={0.7}

            >

              <Icon

                name="x-circle"

                size={19}

                color="#94A3B8"

              />

            </TouchableOpacity>

          )}

        </View>

      </View>


      {/* ======================================== */}
      {/* STATUS FILTERS */}
      {/* ======================================== */}

      <View style={styles.filterContainer}>

        <ScrollView

          horizontal

          showsHorizontalScrollIndicator={false}

          contentContainerStyle={
            styles.filterContent
          }

        >

          {LEAVE_STATUSES.map(item => {

            const selected =
              selectedStatus === item.value;


            return (

              <TouchableOpacity

                key={item.value}

                style={[

                  styles.filterButton,

                  selected &&
                    styles.selectedFilterButton,

                ]}

                activeOpacity={0.7}

                disabled={detailsLoading}

                onPress={() =>
                  handleStatusChange(item.value)
                }

                accessibilityRole="button"

                accessibilityState={{
                  selected,
                }}

              >

                <Text

                  style={[

                    styles.filterText,

                    selected &&
                      styles.selectedFilterText,

                  ]}

                >

                  {item.label}

                </Text>

              </TouchableOpacity>

            );

          })}

        </ScrollView>

      </View>


      {/* ======================================== */}
      {/* REQUEST LIST HEADER */}
      {/* ======================================== */}

      <View style={styles.listHeader}>

        <Text style={styles.listTitle}>

          {selectedStatus === 'all'
            ? 'All Requests'
            : `${LEAVE_STATUSES.find(
                item => item.value === selectedStatus,
              )?.label} Requests`}

        </Text>


        <Text style={styles.requestCount}>

          {visibleTotal}{' '}

          {visibleTotal === 1
            ? 'Request'
            : 'Requests'}

        </Text>

      </View>


      {/* ======================================== */}
      {/* LOADING STATE */}
      {/* ======================================== */}

      {showLoading ? (

        <View style={styles.centerContainer}>

          <ActivityIndicator

            size="large"

            color="#2563EB"

          />

          <Text style={styles.loadingText}>

            {isSearchPending
              ? 'Searching employees...'
              : 'Loading leave requests...'}

          </Text>

        </View>

      ) : error && visibleLeaves.length === 0 ? (


        /* ERROR STATE */

        <View style={styles.centerContainer}>

          <View style={styles.errorIcon}>

            <Icon

              name="alert-circle"

              size={34}

              color="#DC2626"

            />

          </View>


          <Text style={styles.errorTitle}>

            Unable to Load Requests

          </Text>


          <Text style={styles.errorDescription}>

            {error}

          </Text>


          <TouchableOpacity

            style={styles.retryButton}

            activeOpacity={0.7}

            onPress={() =>
              fetchLeaveRequests({

                requestedPage: 1,

                mode: 'initial',

              })
            }

          >

            <Icon

              name="refresh-cw"

              size={16}

              color="#FFFFFF"

            />

            <Text style={styles.retryButtonText}>

              Try Again

            </Text>

          </TouchableOpacity>

        </View>

      ) : (


        /* ====================================== */
        /* LEAVE REQUESTS LIST */
        /* ====================================== */

        <FlatList

          data={visibleLeaves}

          keyExtractor={item => item.id}

          renderItem={renderLeaveCard}

          showsVerticalScrollIndicator={false}

          keyboardShouldPersistTaps="handled"

          keyboardDismissMode="on-drag"

          contentContainerStyle={[

            styles.listContent,

            visibleLeaves.length === 0 &&
              styles.emptyListContent,

          ]}

          ListHeaderComponent={

            error ? (

              <View style={styles.inlineError}>

                <Icon

                  name="alert-circle"

                  size={18}

                  color="#DC2626"

                />


                <Text style={styles.inlineErrorText}>

                  {error}

                </Text>


                <TouchableOpacity
                  onPress={handleRefresh}
                >

                  <Text style={styles.inlineRetryText}>

                    Retry

                  </Text>

                </TouchableOpacity>

              </View>

            ) : null

          }

          ListEmptyComponent={renderEmptyState}

          ListFooterComponent={renderListFooter}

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


      {/* ======================================== */}
      {/* DETAILS LOADING OVERLAY */}
      {/* ======================================== */}

      {detailsLoading && (

        <View style={styles.detailsLoadingOverlay}>

          <View style={styles.detailsLoadingCard}>

            <ActivityIndicator

              size="large"

              color="#2563EB"

            />

            <Text style={styles.detailsLoadingText}>

              Loading leave details...

            </Text>

          </View>

        </View>

      )}


      {/* ======================================== */}
      {/* COMPANY LEAVE DETAILS MODAL */}
      {/* ======================================== */}

      <CompanyLeaveDetailsModal

        visible={detailsModalVisible}

        leaveRequest={selectedLeave}

        onClose={handleCloseDetailsModal}

        onSuccess={handleLeaveSuccess}

      />

    </SafeAreaView>

  );

};


export default LeavesScreen;


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },


  // HEADER

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
  },

  headerContent: {
    flex: 1,
    marginRight: 10,
  },

  title: {
    fontSize: 25,
    fontWeight: '700',
    color: '#0F172A',
  },

  subtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
  },

  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  disabledButton: {
    opacity: 0.6,
  },


  // SEARCH

  searchContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },

  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
  },

  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    marginHorizontal: 10,
    paddingVertical: 0,
  },


  // STATUS FILTERS

  filterContainer: {
    backgroundColor: '#FFFFFF',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },

  filterContent: {
    paddingHorizontal: 20,
    alignItems: 'center',
  },

  filterButton: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    marginRight: 8,
  },

  selectedFilterButton: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  filterText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },

  selectedFilterText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },


  // LIST HEADER

  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
  },

  listTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },

  requestCount: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },


  // LIST

  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },

  emptyListContent: {
    flexGrow: 1,
  },


  // LEAVE REQUEST CARD

  leaveCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },


  // EMPLOYEE INFORMATION

  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  avatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563EB',
  },

  employeeContent: {
    flex: 1,
  },

  employeeName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },

  employeeCode: {
    fontSize: 10,
    fontWeight: '500',
    color: '#2563EB',
    marginTop: 5,
  },

  designation: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },

  inactiveText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#DC2626',
    marginTop: 5,
  },


  // STATUS BADGE

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 7,
    marginLeft: 5,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 4,
  },


  // LEAVE INFORMATION

  leaveInformation: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginTop: 15,
    paddingTop: 14,
  },

  leaveTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  leaveTypeContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },

  leaveTypeText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginLeft: 8,
  },

  daysBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },

  daysText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },


  // DATE RANGE

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 13,
  },

  dateText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
    marginLeft: 8,
  },


  // CARD FOOTER

  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginTop: 15,
    paddingTop: 13,
  },

  appliedContent: {
    flex: 1,
  },

  appliedLabel: {
    fontSize: 10,
    color: '#94A3B8',
  },

  appliedDate: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 4,
  },

  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },

  detailsButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },


  // LOADING STATE

  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingBottom: 40,
  },

  loadingText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 15,
  },


  // EMPTY STATE

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 50,
  },

  emptyIcon: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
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
    lineHeight: 21,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 10,
  },

  clearSearchButton: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },

  clearSearchText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
  },


  // ERROR STATE

  errorIcon: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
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
    lineHeight: 21,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 10,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 16,
  },

  retryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    marginHorizontal: 4,
  },

  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },

  inlineErrorText: {
    flex: 1,
    fontSize: 12,
    color: '#DC2626',
    marginHorizontal: 8,
  },

  inlineRetryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },


  // PAGINATION

  listFooter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },

  footerText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 8,
  },

  paginationErrorText: {
    fontSize: 12,
    color: '#DC2626',
    textAlign: 'center',
  },

  loadMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 4,
    marginBottom: 10,
  },

  loadMoreText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
    marginRight: 6,
  },


  // DETAILS LOADING OVERLAY

  detailsLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },

  detailsLoadingCard: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 28,
    paddingVertical: 25,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 8,
  },

  detailsLoadingText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
    marginTop: 14,
  },

});