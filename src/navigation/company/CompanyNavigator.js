import React from 'react';

import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';

import Icon from 'react-native-vector-icons/Feather';

import DashboardScreen from '../../screens/company/DashboardScreen';

import ProfileScreen from '../../screens/company/ProfileScreen';

import LeavesScreen from '../../screens/company/LeavesScreen';

import EmployeeStack from './EmployeeStack';

import AttendanceStack from './AttendanceStack';


const Tab = createBottomTabNavigator();


const CompanyNavigator = () => {

  return (

    <Tab.Navigator

      initialRouteName="Dashboard"

      screenOptions={({route}) => ({

        headerShown: false,

        tabBarActiveTintColor: '#2563EB',

        tabBarInactiveTintColor: '#64748B',

        tabBarHideOnKeyboard: true,

        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E2E8F0',
          paddingTop: 6,
          elevation: 0,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },

        tabBarIcon: ({color, size}) => {

          const icons = {
            Dashboard: 'home',
            Employees: 'users',
            Attendance: 'clock',
            Leaves: 'calendar',
            Profile: 'user',
          };

          return (

            <Icon
              name={icons[route.name]}
              size={size}
              color={color}
            />

          );

        },

      })}

    >

      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
      />

      <Tab.Screen
        name="Employees"
        component={EmployeeStack}
      />

      <Tab.Screen
        name="Attendance"
        component={AttendanceStack}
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


export default CompanyNavigator;