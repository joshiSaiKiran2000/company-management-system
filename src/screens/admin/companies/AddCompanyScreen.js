
import React, { useState } from 'react';

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Image,
    Alert,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    StatusBar,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';
import { SafeAreaView } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import { createCompany } from '../../../services/companyService';
const COLORS = [
    '#2563EB',
    '#0D9488',
    '#7C3AED',
    '#DC2626',
    '#EA580C',
    '#16A34A',
    '#DB2777',
    '#0F172A',
];

const INITIAL_FORM = {
    companyName: '',
    phoneNumber: '',
    address: '',
    email: '',
    password: '',
    confirmPassword: '',
    primaryColor: '#2563EB',
    secondaryColor: '#0F172A',
};

const AddCompanyScreen = ({ navigation }) => {
    const [form, setForm] = useState(INITIAL_FORM);
    const [logo, setLogo] = useState(null);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    const [showPassword, setShowPassword] =
        useState(false);

    const [showConfirmPassword, setShowConfirmPassword] =
        useState(false);

    // Update form values
    const handleChange = (field, value) => {
        setForm(previous => ({
            ...previous,
            [field]: value,
        }));

        setErrors(previous => ({
            ...previous,
            [field]: '',
        }));
    };

    // Select company logo
    const handleSelectLogo = async () => {
        try {
            const result = await launchImageLibrary({
                mediaType: 'photo',
                selectionLimit: 1,
                quality: 0.8,
                maxWidth: 1024,
                maxHeight: 1024,
                includeBase64: false,
            });

            if (result.didCancel) {
                return;
            }

            if (result.errorCode) {
                Alert.alert(
                    'Image Error',
                    result.errorMessage ||
                    'Unable to select image',
                );
                return;
            }

            const selectedImage = result.assets?.[0];

            if (!selectedImage?.uri) {
                return;
            }

            const allowedTypes = [
                'image/jpeg',
                'image/png',
            ];

            if (!allowedTypes.includes(selectedImage.type)) {
                Alert.alert(
                    'Invalid Image',
                    'Please select a JPG or PNG image.',
                );
                return;
            }

            if (selectedImage.fileSize > 5 * 1024 * 1024) {
                Alert.alert(
                    'Image Too Large',
                    'Please select an image smaller than 5 MB.',
                );
                return;
            }

            setLogo(selectedImage);
        } catch (error) {
            Alert.alert(
                'Error',
                error.message || 'Unable to select logo',
            );
        }
    };

    // Remove selected logo
    const handleRemoveLogo = () => {
        setLogo(null);
    };

    // Validate form
    const validateForm = () => {
        const newErrors = {};

        const emailRegex =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        const colorRegex = /^#[0-9A-Fa-f]{6}$/;

        const phone = form.phoneNumber
            .trim()
            .replace(/[\s()-]/g, '');

        if (!form.companyName.trim()) {
            newErrors.companyName =
                'Company name is required';
        }

        if (!form.phoneNumber.trim()) {
            newErrors.phoneNumber =
                'Phone number is required';
        } else if (!/^\+?\d{7,15}$/.test(phone)) {
            newErrors.phoneNumber =
                'Enter a valid phone number';
        }

        if (!form.address.trim()) {
            newErrors.address =
                'Company address is required';
        }

        if (!form.email.trim()) {
            newErrors.email =
                'Email address is required';
        } else if (!emailRegex.test(form.email.trim())) {
            newErrors.email =
                'Enter a valid email address';
        }

        if (!form.password) {
            newErrors.password =
                'Password is required';
        } else if (form.password.length < 8) {
            newErrors.password =
                'Password must contain at least 8 characters';
        }

        if (!form.confirmPassword) {
            newErrors.confirmPassword =
                'Confirm your password';
        } else if (
            form.password !== form.confirmPassword
        ) {
            newErrors.confirmPassword =
                'Passwords do not match';
        }

        if (!colorRegex.test(form.primaryColor)) {
            newErrors.primaryColor =
                'Enter a valid HEX color';
        }

        if (!colorRegex.test(form.secondaryColor)) {
            newErrors.secondaryColor =
                'Enter a valid HEX color';
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    // Create company
    const handleCreateCompany = async () => {
        if (loading) {
            return;
        }

        if (!validateForm()) {
            Alert.alert(
                'Validation Error',
                'Please check the required fields.',
            );
            return;
        }

        setLoading(true);

        try {
            const companyData = {
                company_name: form.companyName.trim(),
                phone_number: form.phoneNumber.trim(),
                address: form.address.trim(),
                email: form.email.trim().toLowerCase(),
                password: form.password,
                primary_color: form.primaryColor.toUpperCase(),
                secondary_color: form.secondaryColor.toUpperCase(),
            };

            const company = await createCompany(companyData, logo);

            setForm(INITIAL_FORM);
            setLogo(null);
            setErrors({});
            setShowPassword(false);
            setShowConfirmPassword(false);

            Alert.alert(
                'Success',
                `Company created successfully.\n\nCompany ID: ${company.company_code}`,
                [
                    {
                        text: 'OK',
                        onPress: () => navigation.goBack(),
                    },
                ],
                { cancelable: false },
            );
        } catch (error) {
            Alert.alert(
                'Error',
                error.message || 'Unable to create company',
            );
        } finally {
            setLoading(false);
        }
    };

    // Handle back navigation
    const handleBack = () => {
        if (!loading) {
            navigation.goBack();
        }
    };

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
                    onPress={handleBack}
                    disabled={loading}
                    activeOpacity={0.7}
                    accessibilityLabel="Go back"
                >
                    <Icon
                        name="arrow-left"
                        size={23}
                        color="#0F172A"
                    />
                </TouchableOpacity>

                <View style={styles.headerContent}>
                    <Text style={styles.headerTitle}>
                        Add Company
                    </Text>

                    <Text style={styles.headerSubtitle}>
                        Register a new company
                    </Text>
                </View>
            </View>

            <KeyboardAvoidingView
                style={styles.keyboardContainer}
                behavior={
                    Platform.OS === 'ios'
                        ? 'padding'
                        : undefined
                }
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Company Information */}
                    <View style={styles.sectionCard}>
                        <SectionHeader
                            icon="briefcase"
                            title="Company Information"
                            subtitle="Enter basic company details"
                        />

                        {/* Logo Upload */}
                        <View style={styles.logoSection}>
                            <View style={styles.logoWrapper}>
                                <TouchableOpacity
                                    style={styles.logoContainer}
                                    onPress={handleSelectLogo}
                                    disabled={loading}
                                    activeOpacity={0.8}
                                >
                                    {logo ? (
                                        <Image
                                            source={{ uri: logo.uri }}
                                            style={styles.logoImage}
                                            resizeMode="cover"
                                        />
                                    ) : (
                                        <Icon
                                            name="image"
                                            size={36}
                                            color="#2563EB"
                                        />
                                    )}
                                </TouchableOpacity>

                                {logo && (
                                    <TouchableOpacity
                                        style={styles.removeLogoButton}
                                        onPress={handleRemoveLogo}
                                        disabled={loading}
                                        accessibilityLabel="Remove logo"
                                    >
                                        <Icon
                                            name="x"
                                            size={14}
                                            color="#FFFFFF"
                                        />
                                    </TouchableOpacity>
                                )}
                            </View>

                            <TouchableOpacity
                                onPress={handleSelectLogo}
                                disabled={loading}
                            >
                                <Text style={styles.uploadText}>
                                    {logo
                                        ? 'Change Company Logo'
                                        : 'Upload Company Logo'}
                                </Text>
                            </TouchableOpacity>

                            <Text style={styles.uploadHint}>
                                Optional · JPG or PNG · Max 5 MB
                            </Text>
                        </View>

                        <FormInput
                            label="Company Name"
                            icon="briefcase"
                            placeholder="Enter company name"
                            value={form.companyName}
                            onChangeText={value =>
                                handleChange('companyName', value)
                            }
                            error={errors.companyName}
                            editable={!loading}
                            autoCapitalize="words"
                        />

                        <FormInput
                            label="Phone Number"
                            icon="phone"
                            placeholder="Enter phone number"
                            value={form.phoneNumber}
                            onChangeText={value =>
                                handleChange('phoneNumber', value)
                            }
                            error={errors.phoneNumber}
                            keyboardType="phone-pad"
                            editable={!loading}
                            maxLength={22}
                        />

                        <FormInput
                            label="Address"
                            icon="map-pin"
                            placeholder="Enter company address"
                            value={form.address}
                            onChangeText={value =>
                                handleChange('address', value)
                            }
                            error={errors.address}
                            editable={!loading}
                            multiline
                            autoCapitalize="sentences"
                        />
                    </View>

                    {/* Company Branding */}
                    <View style={styles.sectionCard}>
                        <SectionHeader
                            icon="droplet"
                            title="Company Branding"
                            subtitle="Customize the company theme"
                        />

                        <ColorInput
                            label="Primary Color"
                            value={form.primaryColor}
                            onChange={value =>
                                handleChange('primaryColor', value)
                            }
                            error={errors.primaryColor}
                            disabled={loading}
                        />

                        <ColorInput
                            label="Secondary Color"
                            value={form.secondaryColor}
                            onChange={value =>
                                handleChange('secondaryColor', value)
                            }
                            error={errors.secondaryColor}
                            disabled={loading}
                        />

                        {/* Theme Preview */}
                        <View style={styles.previewContainer}>
                            <Text style={styles.previewTitle}>
                                Theme Preview
                            </Text>

                            <View style={styles.previewRow}>
                                <View
                                    style={[
                                        styles.previewButton,
                                        {
                                            backgroundColor: getValidColor(
                                                form.primaryColor,
                                                '#2563EB',
                                            ),
                                        },
                                    ]}
                                >
                                    <Text style={styles.previewButtonText}>
                                        Primary
                                    </Text>
                                </View>

                                <View
                                    style={[
                                        styles.previewButton,
                                        {
                                            backgroundColor: getValidColor(
                                                form.secondaryColor,
                                                '#0F172A',
                                            ),
                                        },
                                    ]}
                                >
                                    <Text style={styles.previewButtonText}>
                                        Secondary
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* Login Credentials */}
                    <View style={styles.sectionCard}>
                        <SectionHeader
                            icon="lock"
                            title="Login Credentials"
                            subtitle="Create the Company Admin account"
                        />

                        <FormInput
                            label="Email Address"
                            icon="mail"
                            placeholder="Enter email address"
                            value={form.email}
                            onChangeText={value =>
                                handleChange('email', value)
                            }
                            error={errors.email}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            editable={!loading}
                        />

                        <FormInput
                            label="Password"
                            icon="lock"
                            placeholder="Enter password"
                            value={form.password}
                            onChangeText={value =>
                                handleChange('password', value)
                            }
                            error={errors.password}
                            secureTextEntry={!showPassword}
                            showToggle
                            passwordVisible={showPassword}
                            onToggle={() =>
                                setShowPassword(previous => !previous)
                            }
                            autoCapitalize="none"
                            editable={!loading}
                        />

                        <Text style={styles.passwordHint}>
                            Password must contain at least 8 characters.
                        </Text>

                        <FormInput
                            label="Confirm Password"
                            icon="lock"
                            placeholder="Confirm password"
                            value={form.confirmPassword}
                            onChangeText={value =>
                                handleChange('confirmPassword', value)
                            }
                            error={errors.confirmPassword}
                            secureTextEntry={!showConfirmPassword}
                            showToggle
                            passwordVisible={showConfirmPassword}
                            onToggle={() =>
                                setShowConfirmPassword(
                                    previous => !previous,
                                )
                            }
                            autoCapitalize="none"
                            editable={!loading}
                        />
                    </View>

                    {/* Information */}
                    <View style={styles.infoContainer}>
                        <Icon
                            name="info"
                            size={20}
                            color="#2563EB"
                        />

                        <Text style={styles.infoText}>
                            A unique company ID will be generated
                            automatically after registration.
                        </Text>
                    </View>

                    {/* Submit Button */}
                    <TouchableOpacity
                        style={[
                            styles.submitButton,
                            loading && styles.disabledButton,
                        ]}
                        activeOpacity={0.85}
                        onPress={handleCreateCompany}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator
                                size="small"
                                color="#FFFFFF"
                            />
                        ) : (
                            <Icon
                                name="plus-circle"
                                size={21}
                                color="#FFFFFF"
                            />
                        )}

                        <Text style={styles.submitButtonText}>
                            {loading
                                ? 'Creating Company...'
                                : 'Create Company'}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.cancelButton}
                        onPress={handleBack}
                        disabled={loading}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.cancelButtonText}>
                            Cancel
                        </Text>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

// Section Header Component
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

// Reusable Form Input
const FormInput = ({
    label,
    icon,
    error,
    multiline = false,
    showToggle = false,
    passwordVisible = false,
    onToggle,
    ...inputProps
}) => (
    <View style={styles.inputGroup}>
        <Text style={styles.label}>
            {label}
            <Text style={styles.required}> *</Text>
        </Text>

        <View
            style={[
                styles.inputContainer,
                multiline && styles.multilineContainer,
                error && styles.errorInput,
            ]}
        >
            <Icon
                name={icon}
                size={19}
                color={error ? '#DC2626' : '#64748B'}
                style={multiline && styles.multilineIcon}
            />

            <TextInput
                {...inputProps}
                style={[
                    styles.input,
                    multiline && styles.multilineInput,
                ]}
                placeholderTextColor="#94A3B8"
                multiline={multiline}
                autoCorrect={false}
                textAlignVertical={
                    multiline ? 'top' : 'center'
                }
                accessibilityLabel={label}
            />

            {showToggle && (
                <TouchableOpacity
                    onPress={onToggle}
                    disabled={inputProps.editable === false}
                    hitSlop={10}
                    accessibilityLabel={
                        passwordVisible
                            ? 'Hide password'
                            : 'Show password'
                    }
                >
                    <Icon
                        name={
                            passwordVisible
                                ? 'eye-off'
                                : 'eye'
                        }
                        size={20}
                        color="#64748B"
                    />
                </TouchableOpacity>
            )}
        </View>

        {!!error && (
            <Text style={styles.errorText}>
                {error}
            </Text>
        )}
    </View>
);

// Validate color before displaying
const getValidColor = (color, fallback) => {
    return /^#[0-9A-Fa-f]{6}$/.test(color)
        ? color
        : fallback;
};

// Reusable Color Input
const ColorInput = ({
    label,
    value,
    onChange,
    error,
    disabled,
}) => (
    <View style={styles.colorGroup}>
        <Text style={styles.label}>
            {label}
            <Text style={styles.required}> *</Text>
        </Text>

        <View
            style={[
                styles.colorInputContainer,
                error && styles.errorInput,
            ]}
        >
            <View
                style={[
                    styles.colorPreview,
                    {
                        backgroundColor: getValidColor(
                            value,
                            '#E2E8F0',
                        ),
                    },
                ]}
            />

            <TextInput
                style={styles.colorInput}
                value={value}
                onChangeText={onChange}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={7}
                editable={!disabled}
                placeholder="#2563EB"
                placeholderTextColor="#94A3B8"
                accessibilityLabel={label}
            />
        </View>

        <View style={styles.colorPalette}>
            {COLORS.map(color => {
                const isSelected =
                    value.toUpperCase() === color;

                return (
                    <TouchableOpacity
                        key={color}
                        style={[
                            styles.colorOption,
                            isSelected && styles.selectedColorOption,
                        ]}
                        onPress={() => onChange(color)}
                        disabled={disabled}
                        activeOpacity={0.8}
                        accessibilityLabel={`${label} ${color}`}
                        accessibilityState={{
                            selected: isSelected,
                        }}
                    >
                        <View
                            style={[
                                styles.colorCircle,
                                { backgroundColor: color },
                            ]}
                        >
                            {isSelected && (
                                <Icon
                                    name="check"
                                    size={17}
                                    color="#FFFFFF"
                                />
                            )}
                        </View>
                    </TouchableOpacity>
                );
            })}
        </View>

        {!!error && (
            <Text style={styles.errorText}>
                {error}
            </Text>
        )}
    </View>
);

export default AddCompanyScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },

    keyboardContainer: {
        flex: 1,
    },

    // Header
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 20,
        gap: 13,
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
        fontSize: 24,
        fontWeight: '700',
        color: '#0F172A',
        letterSpacing: -0.5,
    },

    headerSubtitle: {
        fontSize: 13,
        color: '#64748B',
        marginTop: 4,
    },

    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 30,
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
        gap: 12,
        marginBottom: 22,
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

    // Logo Upload
    logoSection: {
        alignItems: 'center',
        marginBottom: 26,
    },

    logoWrapper: {
        position: 'relative',
        marginBottom: 12,
    },

    logoContainer: {
        width: 100,
        height: 100,
        borderRadius: 22,
        backgroundColor: '#EFF6FF',
        borderWidth: 1.5,
        borderColor: '#BFDBFE',
        borderStyle: 'dashed',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },

    logoImage: {
        width: '100%',
        height: '100%',
    },

    removeLogoButton: {
        position: 'absolute',
        top: -7,
        right: -7,
        width: 25,
        height: 25,
        borderRadius: 13,
        backgroundColor: '#DC2626',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },

    uploadText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#2563EB',
    },

    uploadHint: {
        fontSize: 11,
        color: '#94A3B8',
        marginTop: 6,
    },

    // Form Inputs
    inputGroup: {
        marginBottom: 18,
    },

    label: {
        fontSize: 13,
        fontWeight: '600',
        color: '#334155',
        marginBottom: 9,
    },

    required: {
        color: '#DC2626',
    },

    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 52,
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        paddingHorizontal: 13,
        gap: 10,
    },

    input: {
        flex: 1,
        fontSize: 14,
        color: '#0F172A',
        paddingVertical: 13,
    },

    multilineContainer: {
        alignItems: 'flex-start',
        minHeight: 105,
    },

    multilineInput: {
        minHeight: 105,
    },

    multilineIcon: {
        marginTop: 15,
    },

    errorInput: {
        borderColor: '#DC2626',
        backgroundColor: '#FFF7F7',
    },

    errorText: {
        fontSize: 12,
        color: '#DC2626',
        marginTop: 6,
    },

    passwordHint: {
        fontSize: 11,
        color: '#64748B',
        marginTop: -9,
        marginBottom: 18,
        lineHeight: 17,
    },

    // Company Branding
    colorGroup: {
        marginBottom: 20,
    },

    colorInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        paddingHorizontal: 12,
        minHeight: 52,
        gap: 12,
    },

    colorPreview: {
        width: 30,
        height: 30,
        borderRadius: 8,
    },

    colorInput: {
        flex: 1,
        fontSize: 14,
        fontWeight: '500',
        color: '#0F172A',
        paddingVertical: 12,
    },

    colorPalette: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 7,
        marginTop: 12,
    },

    colorOption: {
        width: 34,
        height: 34,
        borderRadius: 17,
        borderWidth: 1.5,
        borderColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
    },

    selectedColorOption: {
        borderColor: '#94A3B8',
    },

    colorCircle: {
        width: 27,
        height: 27,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // Theme Preview
    previewContainer: {
        backgroundColor: '#F8FAFC',
        padding: 13,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },

    previewTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748B',
        marginBottom: 12,
    },

    previewRow: {
        flexDirection: 'row',
        gap: 10,
    },

    previewButton: {
        flex: 1,
        minHeight: 42,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
    },

    previewButtonText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#FFFFFF',
    },

    // Information
    infoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#EFF6FF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#DBEAFE',
        padding: 14,
        gap: 10,
        marginBottom: 22,
    },

    infoText: {
        flex: 1,
        fontSize: 12,
        lineHeight: 19,
        color: '#1E40AF',
    },

    // Buttons
    submitButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#2563EB',
        borderRadius: 13,
        minHeight: 54,
        gap: 10,
        elevation: 2,
        shadowColor: '#2563EB',
        shadowOffset: {
            width: 0,
            height: 3,
        },
        shadowOpacity: 0.2,
        shadowRadius: 5,
    },

    submitButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFFFFF',
    },

    disabledButton: {
        opacity: 0.6,
    },

    cancelButton: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        marginTop: 8,
    },

    cancelButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#64748B',
    },
});
