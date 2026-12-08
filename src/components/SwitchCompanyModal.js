import React, {
  useState,
  useEffect,
  useRef,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Image,
} from 'react-native';

import Feather from 'react-native-vector-icons/Feather';

import {useAuth} from '../context/AuthContext';


// ==================================================
// COLORS
// ==================================================

const COLORS = {
  primary: '#2563EB',
  primaryLight: '#EFF6FF',
  primaryBorder: '#93C5FD',

  white: '#FFFFFF',

  text: '#0F172A',
  textSecondary: '#64748B',

  border: '#E2E8F0',
  background: '#F8FAFC',

  success: '#16A34A',
  successLight: '#DCFCE7',

  danger: '#DC2626',
  dangerLight: '#FEF2F2',
};


// ==================================================
// GET COMPANY INITIALS
// ==================================================

const getCompanyInitials = companyName => {

  if (!companyName?.trim()) {
    return 'CO';
  }

  return companyName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase();

};


// ==================================================
// COMPANY LOGO COMPONENT
// ==================================================

const CompanyLogo = ({
  companyName,
  logoUrl,
  isActive,
}) => {

  const [imageError, setImageError] =
    useState(false);

  useEffect(() => {

    setImageError(false);

  }, [logoUrl]);

  return (

    <View
      style={[
        styles.companyLogo,
        isActive && styles.activeCompanyLogo,
      ]}>

      {logoUrl && !imageError ? (

        <Image
          source={{uri: logoUrl}}
          style={styles.logoImage}
          resizeMode="contain"
          onError={() => setImageError(true)}
        />

      ) : (

        <Text
          style={[
            styles.companyInitials,
            isActive &&
              styles.activeCompanyInitials,
          ]}>

          {getCompanyInitials(companyName)}

        </Text>

      )}

    </View>

  );

};


// ==================================================
// SWITCH COMPANY MODAL
// ==================================================

const SwitchCompanyModal = ({
  visible,
  onClose,
  onAddCompany,
}) => {

  // ==================================================
  // AUTH CONTEXT
  // ==================================================

  const {
    savedCompanies,
    activeCompanyId,
    accountsLoading,
    refreshSavedCompanies,
    switchCompany,
    switchingCompany,
    addingCompany,
    logoutLoading,
    logoutAllLoading,
  } = useAuth();


  // ==================================================
  // LOCAL STATES
  // ==================================================

  const [error, setError] =
    useState('');

  const [selectedCompanyId, setSelectedCompanyId] =
    useState(null);


  // ==================================================
  // REFERENCES
  // ==================================================

  const mountedRef = useRef(false);

  const requestIdRef = useRef(0);

  const switchingRef = useRef(false);


  // ==================================================
  // COMPONENT LIFECYCLE
  // ==================================================

  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

      requestIdRef.current += 1;

    };

  }, []);


  // ==================================================
  // LOAD SAVED COMPANIES
  // ==================================================

  const loadSavedCompanies = async () => {

    const requestId =
      ++requestIdRef.current;

    setError('');

    try {

      await refreshSavedCompanies();

    } catch (err) {

      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {

        setError(
          err?.message ||
            'Unable to load saved companies.',
        );

      }

    }

  };


  // ==================================================
  // REFRESH WHEN MODAL OPENS
  // ==================================================

  useEffect(() => {

    if (visible) {

      setError('');

      setSelectedCompanyId(null);

      loadSavedCompanies();

    } else {

      requestIdRef.current += 1;

    }

  }, [visible]);


  // ==================================================
  // BUSY STATUS
  // ==================================================

  const isBusy =
    Boolean(selectedCompanyId) ||
    switchingCompany ||
    addingCompany ||
    logoutLoading ||
    logoutAllLoading;


  // ==================================================
  // CLOSE MODAL
  // ==================================================

  const handleClose = () => {

    if (
      isBusy ||
      switchingRef.current
    ) {
      return;
    }

    setError('');

    onClose?.();

  };


  // ==================================================
  // ADD ANOTHER COMPANY
  // ==================================================

  const handleAddCompany = () => {

    if (
      isBusy ||
      switchingRef.current
    ) {
      return;
    }

    setError('');

    // The parent screen will close this modal
    // and open AddCompanyAccountModal.

    onAddCompany?.();

  };


  // ==================================================
  // HANDLE COMPANY SWITCH
  // ==================================================

  const handleSwitchCompany = async account => {

    if (
      isBusy ||
      switchingRef.current ||
      !account?.companyId
    ) {
      return;
    }

    // Do not switch to the currently active company.

    if (
      account.companyId === activeCompanyId
    ) {
      return;
    }

    switchingRef.current = true;

    setSelectedCompanyId(
      account.companyId,
    );

    setError('');

    try {

      await switchCompany(
        account.companyId,
      );

      // AuthContext resets the navigation
      // after successful company activation.

      if (mountedRef.current) {

        onClose?.();

      }

    } catch (err) {

      if (mountedRef.current) {

        setError(
          err?.message ||
            'Unable to switch company. Please try again.',
        );

      }

    } finally {

      switchingRef.current = false;

      if (mountedRef.current) {

        setSelectedCompanyId(null);

      }

    }

  };


  // ==================================================
  // RENDER COMPANY ACCOUNT
  // ==================================================

  const renderCompany = ({item}) => {

    const isActive =
      item.companyId === activeCompanyId;

    const isSelected =
      item.companyId === selectedCompanyId;

    return (

      <TouchableOpacity
        style={[
          styles.companyCard,

          isActive &&
            styles.activeCompanyCard,

          isBusy &&
            !isSelected &&
            !isActive &&
            styles.disabledCompanyCard,
        ]}
        activeOpacity={0.7}
        disabled={
          isActive ||
          isBusy ||
          accountsLoading
        }
        onPress={() =>
          handleSwitchCompany(item)
        }
        accessibilityRole="button"
        accessibilityLabel={
          isActive
            ? `${item.companyName}, active company`
            : `Switch to ${item.companyName}`
        }>

        {/* COMPANY LOGO */}

        <CompanyLogo
          companyName={item.companyName}
          logoUrl={item.logoUrl}
          isActive={isActive}
        />


        {/* COMPANY INFORMATION */}

        <View style={styles.companyInfo}>

          <Text
            style={styles.companyName}
            numberOfLines={1}>

            {item.companyName || 'Company'}

          </Text>

          <Text
            style={styles.companyCode}
            numberOfLines={1}>

            {item.companyCode || 'No company code'}

          </Text>


          {/* ACTIVE STATUS */}

          {isActive ? (

            <View style={styles.activeBadge}>

              <View style={styles.activeDot} />

              <Text style={styles.activeBadgeText}>
                Active Company
              </Text>

            </View>

          ) : (

            <Text style={styles.switchHint}>

              {isSelected
                ? 'Switching company...'
                : 'Tap to switch'}

            </Text>

          )}

        </View>


        {/* RIGHT SIDE ICON */}

        {isSelected ? (

          <ActivityIndicator
            size="small"
            color={COLORS.primary}
          />

        ) : isActive ? (

          <View style={styles.activeCheckIcon}>

            <Feather
              name="check"
              size={15}
              color={COLORS.white}
            />

          </View>

        ) : (

          <Feather
            name="chevron-right"
            size={20}
            color={COLORS.textSecondary}
          />

        )}

      </TouchableOpacity>

    );

  };


  // ==================================================
  // RENDER EMPTY STATE
  // ==================================================

  const renderEmptyState = () => (

    <View style={styles.emptyContainer}>

      <View style={styles.emptyIcon}>

        <Feather
          name="briefcase"
          size={28}
          color={COLORS.textSecondary}
        />

      </View>

      <Text style={styles.emptyTitle}>

        No Saved Companies

      </Text>

      <Text style={styles.emptyDescription}>

        Add another company account to switch
        between your companies.

      </Text>

    </View>

  );


  // ==================================================
  // RENDER LOADING STATE
  // ==================================================

  const renderLoading = () => (

    <View style={styles.loadingContainer}>

      <ActivityIndicator
        size="large"
        color={COLORS.primary}
      />

      <Text style={styles.loadingText}>

        Loading saved companies...

      </Text>

    </View>

  );


  // ==================================================
  // RENDER ERROR
  // ==================================================

  const renderError = () => {

    if (!error) {
      return null;
    }

    return (

      <View style={styles.errorContainer}>

        <Feather
          name="alert-circle"
          size={19}
          color={COLORS.danger}
        />

        <Text style={styles.errorText}>

          {error}

        </Text>

        <TouchableOpacity
          onPress={loadSavedCompanies}
          disabled={isBusy || accountsLoading}
          style={styles.retryButton}>

          <Feather
            name="refresh-cw"
            size={17}
            color={COLORS.danger}
          />

        </TouchableOpacity>

      </View>

    );

  };


  // ==================================================
  // MODAL UI
  // ==================================================

  return (

    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}>

      <View style={styles.overlay}>

        <View style={styles.modalContainer}>


          {/* ====================================== */}
          {/* MODAL HEADER */}
          {/* ====================================== */}

          <View style={styles.header}>

            <View style={styles.headerIcon}>

              <Feather
                name="repeat"
                size={23}
                color={COLORS.primary}
              />

            </View>

            <View style={styles.headerContent}>

              <Text style={styles.headerTitle}>

                Switch Company

              </Text>

              <Text style={styles.headerSubtitle}>

                Manage your company accounts

              </Text>

            </View>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleClose}
              disabled={isBusy}
              accessibilityLabel="Close switch company">

              <Feather
                name="x"
                size={23}
                color={
                  isBusy
                    ? '#CBD5E1'
                    : COLORS.textSecondary
                }
              />

            </TouchableOpacity>

          </View>


          {/* ====================================== */}
          {/* DIVIDER */}
          {/* ====================================== */}

          <View style={styles.divider} />


          {/* ====================================== */}
          {/* SAVED COMPANIES HEADER */}
          {/* ====================================== */}

          <View style={styles.sectionHeader}>

            <Text style={styles.sectionTitle}>

              Saved Companies

            </Text>

            <Text style={styles.accountCount}>

              {savedCompanies.length}{' '}
              {savedCompanies.length === 1
                ? 'Account'
                : 'Accounts'}

            </Text>

          </View>


          {/* ====================================== */}
          {/* ERROR MESSAGE */}
          {/* ====================================== */}

          {renderError()}


          {/* ====================================== */}
          {/* SAVED COMPANY LIST */}
          {/* ====================================== */}

          {accountsLoading &&
          savedCompanies.length === 0 ? (

            renderLoading()

          ) : (

            <FlatList
              data={savedCompanies}
              keyExtractor={item =>
                item.companyId
              }
              renderItem={renderCompany}
              ListEmptyComponent={
                renderEmptyState
              }
              showsVerticalScrollIndicator={false}
              style={styles.companyList}
              contentContainerStyle={
                styles.companyListContent
              }
              keyboardShouldPersistTaps="handled"
            />

          )}


          {/* ====================================== */}
          {/* ADD ANOTHER COMPANY */}
          {/* ====================================== */}

          <TouchableOpacity
            style={[
              styles.addButton,

              (isBusy || accountsLoading) &&
                styles.disabledButton,
            ]}
            activeOpacity={0.8}
            disabled={
              isBusy || accountsLoading
            }
            onPress={handleAddCompany}>

            <Feather
              name="plus-circle"
              size={20}
              color={COLORS.white}
            />

            <Text style={styles.addButtonText}>

              Add Another Company

            </Text>

          </TouchableOpacity>


          {/* ====================================== */}
          {/* SECURITY INFORMATION */}
          {/* ====================================== */}

          <View style={styles.securityContainer}>

            <Feather
              name="shield"
              size={14}
              color={COLORS.textSecondary}
            />

            <Text style={styles.securityText}>

              Your accounts are securely stored

            </Text>

          </View>

        </View>

      </View>

    </Modal>

  );

};


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  // ==================================================
  // MODAL CONTAINER
  // ==================================================

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },

  modalContainer: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '85%',
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },


  // ==================================================
  // HEADER
  // ==================================================

  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerContent: {
    flex: 1,
    marginLeft: 12,
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.text,
  },

  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },

  closeButton: {
    width: 34,
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 18,
  },


  // ==================================================
  // SECTION HEADER
  // ==================================================

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },

  accountCount: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },


  // ==================================================
  // COMPANY LIST
  // ==================================================

  companyList: {
    flexGrow: 0,
    flexShrink: 1,
  },

  companyListContent: {
    paddingBottom: 2,
  },

  companyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    marginBottom: 10,
  },

  activeCompanyCard: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primaryBorder,
  },

  disabledCompanyCard: {
    opacity: 0.6,
  },


  // ==================================================
  // COMPANY LOGO
  // ==================================================

  companyLogo: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  activeCompanyLogo: {
    backgroundColor: COLORS.primary,
  },

  logoImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.white,
  },

  companyInitials: {
    fontSize: 17,
    fontWeight: '700',
    color: '#475569',
  },

  activeCompanyInitials: {
    color: COLORS.white,
  },


  // ==================================================
  // COMPANY INFORMATION
  // ==================================================

  companyInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },

  companyName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },

  companyCode: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },

  switchHint: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 6,
  },


  // ==================================================
  // ACTIVE COMPANY BADGE
  // ==================================================

  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 7,
  },

  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
    marginRight: 5,
  },

  activeBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.success,
  },

  activeCheckIcon: {
    width: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },


  // ==================================================
  // ADD COMPANY BUTTON
  // ==================================================

  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    minHeight: 48,
    borderRadius: 12,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 13,
  },

  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
    marginLeft: 9,
  },

  disabledButton: {
    opacity: 0.55,
  },


  // ==================================================
  // SECURITY INFORMATION
  // ==================================================

  securityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15,
  },

  securityText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginLeft: 6,
  },


  // ==================================================
  // LOADING STATE
  // ==================================================

  loadingContainer: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 12,
  },


  // ==================================================
  // EMPTY STATE
  // ==================================================

  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 12,
  },

  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },

  emptyDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 7,
  },


  // ==================================================
  // ERROR STATE
  // ==================================================

  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerLight,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },

  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.danger,
    lineHeight: 18,
    marginLeft: 8,
  },

  retryButton: {
    padding: 5,
    marginLeft: 5,
  },

});


// ==================================================
// EXPORT COMPONENT
// ==================================================

export default SwitchCompanyModal;