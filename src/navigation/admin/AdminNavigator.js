
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Feather';

// Screens
import DashboardScreen from '../../screens/admin/DashboardScreen';
import ProfileScreen from '../../screens/admin/ProfileScreen';

// Stack Navigators
import CompanyStack from './CompanyStack';
// import EmployeeStack from './EmployeeStack';

const Tab = createBottomTabNavigator();

const AdminNavigator = () => {
    return (
        <Tab.Navigator
            initialRouteName="Dashboard"
            screenOptions={({ route }) => ({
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

                tabBarIcon: ({ color, size }) => {
                    const icons = {
                        Dashboard: 'home',
                        Companies: 'briefcase',
                        Employees: 'users',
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
                name="Companies"
                component={CompanyStack}
            />

            {/* <Tab.Screen
                name="Employees"
                component={EmployeeStack}
            /> */}

            <Tab.Screen
                name="Profile"
                component={ProfileScreen}
            />
        </Tab.Navigator>
    );
};

export default AdminNavigator;
