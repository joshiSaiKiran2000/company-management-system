
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';


import Icon from 'react-native-vector-icons/Feather';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../config/supabase';
import { Alert, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
const LoginScreen = () => {
  const navigation = useNavigation();
  const [selectedRole, setSelectedRole] = useState('employee');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const roles = [
    {
      id: 'super_admin',
      title: 'Super Admin',
      icon: 'shield',
    },
    {
      id: 'company_admin',
      title: 'Company',
      icon: 'briefcase',
    },
    {
      id: 'employee',
      title: 'Employee',
      icon: 'user',
    },
  ];

  const handleLogin = async () => {
    if (!username.trim() || !password || loading) {
      return;
    }

    setLoading(true);

    let authenticated = false;

    try {
      // Authenticate with Supabase
      const { data, error } = await supabase.auth.signInWithPassword({
        email: username.trim(),
        password: password,
      });

      if (error) {
        throw error;
      }

      authenticated = true;

      const userId = data.user.id;

      // Fetch user profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profileError || !profile) {
        throw new Error('User profile not found');
      }

      // Map UI roles to database roles
      const roleMapping = {
        super_admin: 'admin',
        company_admin: 'company',
        employee: 'employee',
      };

      // Validate selected role
      if (profile.role !== roleMapping[selectedRole]) {
        throw new Error('Please select the correct login role');
      }

      // Validate account status
      if (profile.status !== 'active') {
        throw new Error('Your account is inactive');
      }

      // Admin login
      if (profile.role === 'admin') {
        setPassword('');

        navigation.reset({
          index: 0,
          routes: [
            {
              name: 'Admin',
              params: {
                screen: 'Dashboard',
              },
            },
          ],
        });

        return;
      }

      // Company login
      else if (profile.role === 'company') {
        const { data: company, error: companyError } = await supabase
          .from('companies')
          .select('*')
          .eq('user_id', userId)
          .single();

        if (companyError || !company) {
          throw new Error(
            'Company account is inactive or unavailable',
          );
        }

        if (company.status !== 'active') {
          throw new Error('Company account is inactive');
        }

        setPassword('');

        navigation.reset({
          index: 0,
          routes: [
            {
              name: 'Company',
              params: {
                screen: 'Dashboard',
              },
            },
          ],
        });

        return;
      }

      // Employee login
      else if (profile.role === 'employee') {
        const { data: employee, error: employeeError } = await supabase
          .from('employees')
          .select('*, company:companies(*)')
          .eq('user_id', userId)
          .single();

        if (employeeError || !employee) {
          throw new Error('Employee details not found');
        }

        if (employee.status !== 'active') {
          throw new Error('Employee account is inactive');
        }

        if (employee.company?.status !== 'active') {
          throw new Error('Company account is inactive or unavailable');
        }

        Alert.alert('Success', 'Employee login successful');
      }

      setPassword('');

    } catch (error) {
      if (authenticated) {
        const { error: signOutError } = await supabase.auth.signOut({
          scope: 'local',
        });

        if (signOutError) {
          Alert.alert('Error', 'Unable to clear login session');
          return;
        }
      }

      Alert.alert(
        'Login Failed',
        error.message || 'Something went wrong',
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        backgroundColor="#F8FAFC"
        barStyle="dark-content"
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}

          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Icon name="users" size={30} color="#FFFFFF" />
            </View>

            <Text style={styles.title}>Welcome Back</Text>

            <Text style={styles.subtitle}>
              Sign in to your workspace
            </Text>
          </View>

          {/* Role Selection */}

          <Text style={styles.sectionTitle}>
            Login as
          </Text>

          <View style={styles.roleContainer}>
            {roles.map((role) => {
              const isSelected = selectedRole === role.id;

              return (
                <TouchableOpacity
                  key={role.id}
                  activeOpacity={0.8}
                  onPress={() => setSelectedRole(role.id)}
                  style={[
                    styles.roleCard,
                    isSelected && styles.selectedRole,
                  ]}
                >
                  <Icon
                    name={role.icon}
                    size={23}
                    color={isSelected ? '#FFFFFF' : '#64748B'}
                  />

                  <Text
                    style={[
                      styles.roleText,
                      isSelected && styles.selectedRoleText,
                    ]}
                  >
                    {role.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Username */}

          <View style={styles.inputSection}>
            <Text style={styles.label}>
              UserId or Email
            </Text>

            <View style={styles.inputContainer}>
              <Icon
                name="user"
                size={19}
                color="#94A3B8"
              />

              <TextInput
                style={styles.input}
                placeholder="Enter UserId or email"
                placeholderTextColor="#94A3B8"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          {/* Password */}

          <View style={styles.inputSection}>
            <Text style={styles.label}>
              Password
            </Text>

            <View style={styles.inputContainer}>
              <Icon
                name="lock"
                size={19}
                color="#94A3B8"
              />

              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor="#94A3B8"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />

              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
              >
                <Icon
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={19}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Forgot Password */}

          <TouchableOpacity
            style={styles.forgotContainer}
            onPress={() => console.log('Forgot Password')}
          >
            <Text style={styles.forgotText}>
              Forgot Password?
            </Text>
          </TouchableOpacity>

          {/* Login Button */}

          <TouchableOpacity
            style={[
              styles.loginButton,
              (!username.trim() || !password || loading) &&
              styles.disabledButton,
            ]}
            activeOpacity={0.85}
            onPress={handleLogin}
            disabled={!username.trim() || !password || loading}
          >
            {loading ? (
              <>
                <ActivityIndicator size="small" color="#FFFFFF" />

                <Text style={styles.loginButtonText}>
                  Logging in...
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.loginButtonText}>
                  Login as{' '}
                  {roles.find(r => r.id === selectedRole)?.title}
                </Text>

                <Icon
                  name="arrow-right"
                  size={20}
                  color="#FFFFFF"
                />
              </>
            )}
          </TouchableOpacity>

          {/* Footer */}

          <View style={styles.footer}>
            <Icon name="shield-check" size={15} color="#64748B" />

            <Text style={styles.footerText}>
              Secure Employee Management System
            </Text>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 35,
  },

  header: {
    alignItems: 'center',
    marginBottom: 38,
  },

  logoContainer: {
    width: 65,
    height: 65,
    backgroundColor: '#2563EB',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
  },

  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 8,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 14,
  },

  roleContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 30,
  },

  roleCard: {
    flex: 1,
    minHeight: 95,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },

  selectedRole: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  roleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },

  selectedRoleText: {
    color: '#FFFFFF',
  },

  inputSection: {
    marginBottom: 20,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 9,
  },

  inputContainer: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 15,
  },

  input: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    marginLeft: 12,
  },

  forgotContainer: {
    alignSelf: 'flex-end',
    marginTop: -5,
    marginBottom: 25,
  },

  forgotText: {
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '600',
  },

  loginButton: {
    height: 55,
    backgroundColor: '#2563EB',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

  disabledButton: {
    opacity: 0.5,
  },

  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    marginTop: 35,
  },

  footerText: {
    fontSize: 12,
    color: '#64748B',
  },
});

export default LoginScreen;
