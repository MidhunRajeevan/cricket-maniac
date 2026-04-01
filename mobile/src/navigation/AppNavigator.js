import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { isLoggedIn } from '../store/authStore';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const [loggedIn, setLoggedIn] = useState(null);

  useEffect(() => {
    isLoggedIn().then(setLoggedIn);
  }, []);

  if (loggedIn === null) return <LoadingSpinner />;

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={loggedIn ? 'Main' : 'Auth'}
        screenOptions={{ headerShown: false, gestureEnabled: false }}
      >
        <Stack.Screen name="Auth" component={AuthNavigator} />
        <Stack.Screen name="Main" component={MainNavigator} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
