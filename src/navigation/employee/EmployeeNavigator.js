import React from 'react';
import {StyleSheet} from 'react-native';

import {
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';

import Feather from 'react-native-vector-icons/Feather';

import DashboardScreen from '../../screens/employee/DashboardScreen';
import AttendanceScreen from '../../screens/employee/AttendanceScreen';
import LeavesScreen from '../../screens/employee/LeavesScreen';
import ProfileScreen from '../../screens/employee/ProfileScreen';

const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Dashboard: 'home',
  Attendance: 'clock',
  Leaves: 'calendar',
  Profile: 'user',
};

const EmployeeNavigator = () => {
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={({route}) => ({
        headerShown: false,

        tabBarActiveTintColor: '#2563EB',

        tabBarInactiveTintColor: '#64748B',

        tabBarHideOnKeyboard: true,

        tabBarStyle: styles.tabBar,

        tabBarLabelStyle: styles.tabBarLabel,

        tabBarIcon: ({color, size}) => (
          <Feather
            name={TAB_ICONS[route.name]}
            size={size}
            color={color}
          />
        ),
      })}>
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
      />

      <Tab.Screen
        name="Attendance"
        component={AttendanceScreen}
      />

      <Tab.Screen
        name="Leaves"
        component={LeavesScreen}
      />

      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
      />
    </Tab.Navigator>
  );
};

export default EmployeeNavigator;

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
});