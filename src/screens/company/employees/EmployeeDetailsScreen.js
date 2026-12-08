import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const EmployeesScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Employees</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
  },
});

export default EmployeesScreen;