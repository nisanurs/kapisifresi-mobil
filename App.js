import React, { useState } from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { SvgUri } from 'react-native-svg';

import { colors } from './src/styles/theme';
import LoginScreen from './src/screens/LoginScreen';
import PasswordsScreen from './src/screens/PasswordsScreen';
import UsersScreen from './src/screens/UsersScreen';
import LogsScreen from './src/screens/LogsScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const Tab = createBottomTabNavigator();

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);

  if (!currentUser) {
    return (
      <>
        <StatusBar barStyle="light-content" />
        <LoginScreen onLoginSuccess={setCurrentUser} />
      </>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar barStyle="light-content" />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: colors.bgDark, borderBottomColor: colors.cardBorder, borderBottomWidth: 1 },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '800', fontSize: 16 },
          tabBarStyle: {
            backgroundColor: '#0D1424',
            borderTopColor: colors.cardBorder,
            height: 60,
            paddingBottom: 6,
            paddingTop: 6,
          },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textDim,
          tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
          tabBarIcon: ({ color, size, focused }) => {
            // Şifreler sekmesi için SVG Iconify ikonu:
            if (route.name === 'Şifreler') {
              const svgColor = encodeURIComponent(color);
              return (
                <SvgUri
                  width={22}
                  height={22}
                  uri={`https://api.iconify.design/emojione-monotone/locked-with-key.svg?color=${svgColor}`}
                />
              );
            }

            // Diğer sekmeler için Ionicons ikonları:
            let iconName;
            if (route.name === 'Kullanıcılar') iconName = focused ? 'people' : 'people-outline';
            else if (route.name === 'Geçişler') iconName = focused ? 'pulse' : 'pulse-outline';
            else if (route.name === 'Ayarlar') iconName = focused ? 'settings' : 'settings-outline';

            return <Ionicons name={iconName} size={22} color={color} />;
          },
        })}
      >
        <Tab.Screen name="Şifreler">
          {() => <PasswordsScreen user={currentUser} />}
        </Tab.Screen>

        {currentUser.role === 'admin' && (
          <Tab.Screen name="Kullanıcılar">
            {() => <UsersScreen currentUser={currentUser} />}
          </Tab.Screen>
        )}

        <Tab.Screen name="Geçişler">
          {() => <LogsScreen user={currentUser} />}
        </Tab.Screen>

        <Tab.Screen name="Ayarlar">
          {() => <SettingsScreen user={currentUser} onLogout={() => setCurrentUser(null)} />}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}