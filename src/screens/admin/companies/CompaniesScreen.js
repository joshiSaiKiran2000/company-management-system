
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
  Image,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { getCompanies } from '../../../services/companyService';

const FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
];

const CompaniesScreen = ({ navigation }) => {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [error, setError] = useState('');

  // Fetch companies from Supabase
  const fetchCompanies = useCallback(async () => {
    try {
      setError('');

      const data = await getCompanies();

      setCompanies(data);
    } catch (err) {
      setError(err.message || 'Unable to fetch companies');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Refresh when the screen becomes active
  useFocusEffect(
    useCallback(() => {
      fetchCompanies();
    }, [fetchCompanies]),
  );

  // Pull to refresh
  const handleRefresh = () => {
    setRefreshing(true);
    fetchCompanies();
  };

  // Search and filter companies
  const filteredCompanies = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return companies.filter(company => {
      const matchesSearch =
        (company.company_name || '')
          .toLowerCase()
          .includes(searchText) ||
        (company.company_code || '')
          .toLowerCase()
          .includes(searchText) ||
        (company.phone_number || '')
          .toLowerCase()
          .includes(searchText);

      const matchesFilter =
        selectedFilter === 'all' ||
        company.status === selectedFilter;

      return matchesSearch && matchesFilter;
    });
  }, [companies, search, selectedFilter]);

  // Generate company initials
  const getInitials = name => {
    return (name || 'Company')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase();
  };

  // Navigate to Add Company
  const handleAddCompany = () => {
    navigation.navigate('AddCompany');
  };

  // Navigate to Company Details
  const handleCompanyPress = company => {
    navigation.navigate('CompanyDetails', {
      companyId: company.id,
    });
  };

  // Clear search and filters
  const handleClearFilters = () => {
    setSearch('');
    setSelectedFilter('all');
  };

  // Render company card
  const renderCompany = ({ item }) => {
    const isActive = item.status === 'active';

    const companyColor =
      /^#[0-9A-Fa-f]{6}$/.test(item.primary_color || '')
        ? item.primary_color
        : '#2563EB';

    return (
      <TouchableOpacity
        style={styles.companyCard}
        activeOpacity={0.75}
        onPress={() => handleCompanyPress(item)}
      >
        <View style={styles.companyHeader}>
          <CompanyLogo
            logoUrl={item.logo_url}
            initials={getInitials(item.company_name)}
            color={companyColor}
          />

          <View style={styles.companyInfo}>
            <Text
              style={styles.companyName}
              numberOfLines={1}
            >
              {item.company_name}
            </Text>

            <Text style={styles.companyCode}>
              {item.company_code}
            </Text>
          </View>

          <Icon
            name="chevron-right"
            size={22}
            color="#94A3B8"
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.companyFooter}>
          <View style={styles.phoneContainer}>
            <Icon
              name="phone"
              size={14}
              color="#64748B"
            />

            <Text
              style={styles.phoneText}
              numberOfLines={1}
            >
              {item.phone_number || 'Not available'}
            </Text>
          </View>

          <View
            style={[
              styles.statusContainer,
              {
                backgroundColor: isActive
                  ? '#F0FDF4'
                  : '#FEF2F2',
              },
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
                    ? '#16A34A'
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

  // Empty state
  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <Icon
          name={
            companies.length === 0
              ? 'briefcase'
              : 'search'
          }
          size={36}
          color="#94A3B8"
        />
      </View>

      <Text style={styles.emptyTitle}>
        {companies.length === 0
          ? 'No companies yet'
          : 'No companies found'}
      </Text>

      <Text style={styles.emptyDescription}>
        {companies.length === 0
          ? 'Create your first company to get started.'
          : 'Try changing your search or selected filter.'}
      </Text>

      {companies.length === 0 ? (
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleAddCompany}
          activeOpacity={0.8}
        >
          <Icon
            name="plus"
            size={18}
            color="#FFFFFF"
          />

          <Text style={styles.primaryButtonText}>
            Add Company
          </Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={styles.clearFilterButton}
          onPress={handleClearFilters}
          activeOpacity={0.8}
        >
          <Text style={styles.clearFilterText}>
            Clear Filters
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F8FAFC"
      />

      {/* Screen Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>
            Companies
          </Text>

          <Text style={styles.headerSubtitle}>
            Manage registered companies
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          activeOpacity={0.8}
          onPress={handleAddCompany}
          accessibilityRole="button"
          accessibilityLabel="Add company"
        >
          <Icon
            name="plus"
            size={26}
            color="#FFFFFF"
          />
        </TouchableOpacity>
      </View>

      {/* Search and Filters */}
      <View style={styles.controlsContainer}>
        {/* Search Input */}
        <View style={styles.searchContainer}>
          <Icon
            name="search"
            size={20}
            color="#64748B"
          />

          <TextInput
            style={styles.searchInput}
            placeholder="Search companies..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
          />

          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch('')}
              accessibilityLabel="Clear search"
              hitSlop={10}
            >
              <Icon
                name="x"
                size={19}
                color="#64748B"
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Status Filters */}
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
                    styles.activeFilterButton,
                ]}
                onPress={() =>
                  setSelectedFilter(filter.value)
                }
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.filterText,
                    isSelected &&
                      styles.activeFilterText,
                  ]}
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* List Title */}
        <Text style={styles.listTitle}>
          Company List
        </Text>
      </View>

      {/* Loading State */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.loadingText}>
            Loading companies...
          </Text>
        </View>
      ) : error ? (
        /* Error State */
        <View style={styles.centerContainer}>
          <View style={styles.errorIconContainer}>
            <Icon
              name="alert-circle"
              size={36}
              color="#DC2626"
            />
          </View>

          <Text style={styles.emptyTitle}>
            Something went wrong
          </Text>

          <Text style={styles.emptyDescription}>
            {error}
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.8}
            onPress={() => {
              setLoading(true);
              fetchCompanies();
            }}
          >
            <Icon
              name="refresh-cw"
              size={16}
              color="#FFFFFF"
            />

            <Text style={styles.primaryButtonText}>
              Try Again
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* Company List */
        <FlatList
          data={filteredCompanies}
          keyExtractor={item => item.id}
          renderItem={renderCompany}
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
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

// Company Logo Component
const CompanyLogo = ({ logoUrl, initials, color }) => {
  const [failedUrl, setFailedUrl] = useState(null);

  return (
    <View
      style={[
        styles.logoContainer,
        { backgroundColor: color },
      ]}
    >
      {logoUrl && failedUrl !== logoUrl ? (
        <Image
          source={{ uri: logoUrl }}
          style={styles.companyLogo}
          resizeMode="cover"
          onError={() => setFailedUrl(logoUrl)}
        />
      ) : (
        <Text style={styles.logoText}>
          {initials}
        </Text>
      )}
    </View>
  );
};

export default CompaniesScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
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
    letterSpacing: -0.7,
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
    elevation: 3,
    shadowColor: '#2563EB',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },

  // Search and Filters
  controlsContainer: {
    paddingHorizontal: 20,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 50,
    marginBottom: 16,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    paddingHorizontal: 10,
    paddingVertical: 12,
  },

  filterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 22,
  },

  filterButton: {
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  activeFilterButton: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  filterText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },

  activeFilterText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },

  // Company List
  listTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },

  listContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },

  // Company Card
  companyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 15,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#0F172A',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.03,
    shadowRadius: 5,
  },

  companyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  logoContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  companyLogo: {
    width: '100%',
    height: '100%',
  },

  logoText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  companyInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },

  companyName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },

  companyCode: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
  },

  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },

  companyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  phoneContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginRight: 8,
  },

  phoneText: {
    flexShrink: 1,
    fontSize: 12,
    color: '#64748B',
  },

  // Company Status
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 5,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },

  // Loading and Error
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },

  loadingText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 14,
  },

  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 55,
    paddingHorizontal: 20,
  },

  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },

  emptyDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
  },

  // Buttons
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 22,
  },

  primaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  clearFilterButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 12,
  },

  clearFilterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563EB',
  },
});
