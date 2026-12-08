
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

import { getCompanyById, deleteCompany } from '../../../services/companyService';

const CompanyDetailsScreen = ({ navigation, route }) => {
    const companyId = route.params?.companyId;
    const [deleting, setDeleting] = useState(false);
    const [company, setCompany] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [imageError, setImageError] = useState(false);

    // Fetch company details
    const fetchCompanyDetails = useCallback(async () => {
        setError('');

        try {
            const data = await getCompanyById(companyId);

            setCompany(data);
            setImageError(false);
        } catch (error) {
            setError(
                error.message || 'Unable to fetch company details',
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [companyId]);

    // Refresh whenever the screen is focused
    useFocusEffect(
        useCallback(() => {
            fetchCompanyDetails();
        }, [fetchCompanyDetails]),
    );

    // Pull to refresh
    const handleRefresh = () => {
        setRefreshing(true);
        fetchCompanyDetails();
    };

    // Navigate to edit company
    const handleEditCompany = () => {
        navigation.navigate('EditCompany', {
            companyId: company.id,
        });
    };

    const handleDeleteCompany = () => {
        console.log('[Company Details] Delete button clicked');

        if (!company || deleting) {
            console.log('[Company Details] Deletion blocked', {
                companyAvailable: !!company,
                deleting,
            });

            return;
        }

        Alert.alert(
            'Delete Company',
            `Are you sure you want to delete ${company.company_name}?\n\nAll associated employees and login accounts will be permanently deleted.`,
            [
                {
                    text: 'Cancel',
                    style: 'cancel',
                },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        console.log('[Company Details] Deletion confirmed');

                        setDeleting(true);

                        try {
                            console.log(
                                '[Company Details] Service function type:',
                                typeof deleteCompany,
                            );

                            const result = await deleteCompany(
                                company.id,
                                company.company_code,
                            );

                            console.log(
                                '[Company Details] Delete Result:',
                                result,
                            );

                            Alert.alert(
                                'Success',
                                'Company deleted successfully.',
                                [
                                    {
                                        text: 'OK',
                                        onPress: () => navigation.goBack(),
                                    },
                                ],
                                { cancelable: false },
                            );

                        } catch (error) {
                            console.log('[Company Details] Error:', error);
                            console.log('[Company Details] Message:', error?.message);
                            console.log('[Company Details] Stack:', error?.stack);

                            setDeleting(false);

                            Alert.alert(
                                'Delete Failed',
                                error?.message ||
                                String(error) ||
                                'Unable to delete company',
                            );
                        }
                    },
                },
            ],
            { cancelable: true },
        );
    };

    // Format registration date
    const formatDate = date => {
        if (!date) {
            return 'Not available';
        }

        return new Date(date).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
        });
    };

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

    const isActive = company?.status === 'active';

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
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                    activeOpacity={0.7}
                >
                    <Icon
                        name="arrow-left"
                        size={23}
                        color="#0F172A"
                    />
                </TouchableOpacity>

                <View style={styles.headerContent}>
                    <Text style={styles.headerTitle}>
                        Company Details
                    </Text>

                    <Text style={styles.headerSubtitle}>
                        View company information
                    </Text>
                </View>

                {company && !loading && !error && (
                    <TouchableOpacity
                        style={styles.headerEditButton}
                        onPress={handleEditCompany}
                        activeOpacity={0.7}
                    >
                        <Icon
                            name="edit-2"
                            size={20}
                            color="#2563EB"
                        />
                    </TouchableOpacity>
                )}
            </View>

            {/* Loading State */}
            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator
                        size="large"
                        color="#2563EB"
                    />

                    <Text style={styles.loadingText}>
                        Loading company details...
                    </Text>
                </View>
            ) : error || !company ? (
                /* Error State */
                <View style={styles.centerContainer}>
                    <Icon
                        name="alert-circle"
                        size={48}
                        color="#DC2626"
                    />

                    <Text style={styles.errorTitle}>
                        Unable to load company
                    </Text>

                    <Text style={styles.errorText}>
                        {error || 'Company not found'}
                    </Text>

                    <TouchableOpacity
                        style={styles.retryButton}
                        onPress={() => {
                            setLoading(true);
                            fetchCompanyDetails();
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
                    {/* Company Overview */}
                    <View style={styles.overviewCard}>
                        <View style={styles.logoContainer}>
                            {company.logo_url && !imageError ? (
                                <Image
                                    source={{
                                        uri: company.logo_url,
                                    }}
                                    style={styles.logoImage}
                                    resizeMode="contain"
                                    onError={() =>
                                        setImageError(true)
                                    }
                                />
                            ) : (
                                <Text style={styles.logoInitials}>
                                    {getInitials(
                                        company.company_name,
                                    )}
                                </Text>
                            )}
                        </View>

                        <Text style={styles.companyName}>
                            {company.company_name}
                        </Text>

                        <Text style={styles.companyCode}>
                            {company.company_code}
                        </Text>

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
                                            ? '#16A34A'
                                            : '#DC2626',
                                    },
                                ]}
                            >
                                {isActive ? 'Active' : 'Inactive'}
                            </Text>
                        </View>
                    </View>

                    {/* Company Information */}
                    <View style={styles.sectionCard}>
                        <SectionHeader
                            icon="briefcase"
                            title="Company Information"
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

                    {/* Company Branding */}
                    <View style={styles.sectionCard}>
                        <SectionHeader
                            icon="droplet"
                            title="Company Branding"
                        />

                        <View style={styles.colorsRow}>
                            <ColorCard
                                label="Primary Color"
                                color={company.primary_color}
                                fallback="#2563EB"
                            />

                            <ColorCard
                                label="Secondary Color"
                                color={company.secondary_color}
                                fallback="#0F172A"
                            />
                        </View>

                        {/* Theme Preview */}
                        <View style={styles.previewContainer}>
                            <Text style={styles.previewTitle}>
                                Theme Preview
                            </Text>

                            <View style={styles.colorsRow}>
                                <View
                                    style={[
                                        styles.previewButton,
                                        {
                                            backgroundColor:
                                                getValidColor(
                                                    company.primary_color,
                                                    '#2563EB',
                                                ),
                                        },
                                    ]}
                                >
                                    <Text style={styles.previewText}>
                                        Primary
                                    </Text>
                                </View>

                                <View
                                    style={[
                                        styles.previewButton,
                                        {
                                            backgroundColor:
                                                getValidColor(
                                                    company.secondary_color,
                                                    '#0F172A',
                                                ),
                                        },
                                    ]}
                                >
                                    <Text style={styles.previewText}>
                                        Secondary
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* Edit Company Button */}
                    <TouchableOpacity
                        style={styles.editButton}
                        onPress={handleEditCompany}
                        activeOpacity={0.85}
                    >
                        <Icon
                            name="edit-2"
                            size={20}
                            color="#FFFFFF"
                        />

                        <Text style={styles.editButtonText}>
                            Edit Company
                        </Text>
                    </TouchableOpacity>

                    {/* Delete Company  */}
                    <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={handleDeleteCompany}
                        disabled={deleting}
                    >
                        <Icon
                            name="trash-2"
                            size={19}
                            color="#DC2626"
                        />

                        <Text style={styles.deleteButtonText}>
                            {deleting ? 'Deleting...' : 'Delete Company'}
                        </Text>
                    </TouchableOpacity>

                    <Text style={styles.pendingText}>
                        Delete functionality coming soon
                    </Text>
                </ScrollView>
            )}
        </SafeAreaView>
    );
};

// Section Header Component
const SectionHeader = ({ icon, title }) => (
    <View style={styles.sectionHeader}>
        <View style={styles.sectionIcon}>
            <Icon
                name={icon}
                size={20}
                color="#2563EB"
            />
        </View>

        <Text style={styles.sectionTitle}>
            {title}
        </Text>
    </View>
);

// Reusable Detail Row
const DetailRow = ({ icon, label, value, last = false }) => (
    <View
        style={[
            styles.detailRow,
            !last && styles.detailBorder,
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

            <Text style={styles.detailValue}>
                {value || 'Not provided'}
            </Text>
        </View>
    </View>
);

// Validate HEX Color
const getValidColor = (color, fallback) => {
    return /^#[0-9A-Fa-f]{6}$/.test(color || '')
        ? color
        : fallback;
};

// Reusable Color Card
const ColorCard = ({ label, color, fallback }) => {
    const validColor = getValidColor(color, fallback);

    return (
        <View style={styles.colorCard}>
            <View
                style={[
                    styles.colorPreview,
                    { backgroundColor: validColor },
                ]}
            />

            <Text style={styles.colorLabel}>
                {label}
            </Text>

            <Text style={styles.colorValue}>
                {validColor.toUpperCase()}
            </Text>
        </View>
    );
};

export default CompanyDetailsScreen;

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
        paddingTop: 12,
        paddingBottom: 20,
        gap: 12,
    },

    backButton: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        alignItems: 'center',
        justifyContent: 'center',
    },

    headerContent: {
        flex: 1,
    },

    headerTitle: {
        fontSize: 23,
        fontWeight: '700',
        color: '#0F172A',
        letterSpacing: -0.5,
    },

    headerSubtitle: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 4,
    },

    headerEditButton: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#EFF6FF',
        alignItems: 'center',
        justifyContent: 'center',
    },

    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 30,
    },

    // Company Overview
    overviewCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        alignItems: 'center',
        padding: 24,
        marginBottom: 18,
    },

    logoContainer: {
        width: 90,
        height: 90,
        borderRadius: 22,
        backgroundColor: '#EFF6FF',
        borderWidth: 1,
        borderColor: '#DBEAFE',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        marginBottom: 16,
    },

    logoImage: {
        width: '100%',
        height: '100%',
    },

    logoInitials: {
        fontSize: 30,
        fontWeight: '700',
        color: '#2563EB',
    },

    companyName: {
        fontSize: 23,
        fontWeight: '700',
        color: '#0F172A',
        textAlign: 'center',
    },

    companyCode: {
        fontSize: 14,
        fontWeight: '500',
        color: '#64748B',
        marginTop: 6,
    },

    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 13,
        paddingVertical: 7,
        borderRadius: 20,
        gap: 6,
        marginTop: 14,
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
    },

    statusText: {
        fontSize: 12,
        fontWeight: '600',
    },

    // Section Cards
    sectionCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 18,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        padding: 16,
        marginBottom: 18,
    },

    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 11,
        marginBottom: 15,
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },

    sectionIcon: {
        width: 38,
        height: 38,
        borderRadius: 11,
        backgroundColor: '#EFF6FF',
        alignItems: 'center',
        justifyContent: 'center',
    },

    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0F172A',
    },

    // Detail Rows
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 14,
    },

    detailBorder: {
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },

    detailIcon: {
        width: 38,
        height: 38,
        borderRadius: 10,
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
        color: '#0F172A',
        lineHeight: 21,
    },

    // Branding
    colorsRow: {
        flexDirection: 'row',
        gap: 12,
    },

    colorCard: {
        flex: 1,
    },

    colorPreview: {
        height: 65,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginBottom: 10,
    },

    colorLabel: {
        fontSize: 12,
        color: '#64748B',
        marginBottom: 4,
    },

    colorValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#0F172A',
    },

    previewContainer: {
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        padding: 13,
        marginTop: 20,
    },

    previewTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748B',
        marginBottom: 12,
    },

    previewButton: {
        flex: 1,
        minHeight: 42,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
    },

    previewText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#FFFFFF',
    },

    // Action Buttons
    editButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        minHeight: 54,
        borderRadius: 13,
        backgroundColor: '#2563EB',
        marginBottom: 12,
    },

    editButtonText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#FFFFFF',
    },

    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        minHeight: 54,
        borderRadius: 13,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#FECACA',
    },

    deleteButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#DC2626',
    },

    pendingText: {
        fontSize: 11,
        color: '#94A3B8',
        textAlign: 'center',
        marginTop: 8,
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
