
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
import supabase from '../../config/supabase';
import { Alert, ActivityIndicator } from 'react-native';
const LoginScreen = () => {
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

  const handleLogin = () => {
    if (!username.trim() || !password.trim()) {
      return;
    }

    console.log({
      username,
      password,
      role: selectedRole,
    });

    // Supabase authentication will be added here.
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
              (!username.trim() || !password.trim()) &&
                styles.disabledButton,
            ]}
            activeOpacity={0.85}
            onPress={handleLogin}
            disabled={!username.trim() || !password.trim()}
          >
            <Text style={styles.loginButtonText}>
              Login as{' '}
              {roles.find((r) => r.id === selectedRole)?.title}
            </Text>

            <Icon
              name="arrow-right"
              size={20}
              color="#FFFFFF"
            />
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
