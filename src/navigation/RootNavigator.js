import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from '../screens/auth/LoginScreen';
import AdminNavigator from './admin/AdminNavigator';
import CompanyNavigator from './company/CompanyNavigator';

const Stack = createNativeStackNavigator();

const RootNavigator = () => {
    return (
        <Stack.Navigator
            initialRouteName="Login"
            screenOptions={{
                headerShown: false,
                animation: 'slide_from_right',
            }}
        >
            <Stack.Screen
                name="Login"
                component={LoginScreen}
            />

            <Stack.Screen
                name="Admin"
                component={AdminNavigator}
            />

            {/* Company Admin Navigation */}
            <Stack.Screen
                name="Company"
                component={CompanyNavigator}
            />
        </Stack.Navigator>
    );
};

export default RootNavigator;