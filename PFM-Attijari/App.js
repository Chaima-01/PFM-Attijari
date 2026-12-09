import React, { useRef } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppNavigator, { linking } from './src/navigation/AppNavigator';
import { THEME, finChargementTheme } from './src/constants/theme';
import { useReglages } from './src/hooks/useReglages';
import { useSession } from './src/hooks/useSession';
import LoginScreen from './src/screens/LoginScreen';

// Tous les écrans sont chargés : THEME peut maintenant suivre le mode choisi.
finChargementTheme();

export default function App() {
  // Quand la langue ou l'apparence change, toute l'interface est redessinée
  // (clé `version`) en gardant l'écran où se trouve l'utilisateur.
  const { version, langue, mode } = useReglages();
  const navState = useRef(undefined);
  const { session, mode: acces } = useSession();

  const sombre = mode === 'sombre';
  const base = sombre ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: THEME.primary, background: THEME.background, card: THEME.background,
      text: THEME.textH1, border: THEME.border,
    },
  };

  // Vérification de l'API en cours
  if (acces === null && !session) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: THEME.background }}>
        <ActivityIndicator color={THEME.primary} size="large" />
      </View>
    );
  }

  // Connexion requise (API Vercel) et aucun client connecté
  if (acces !== 'demo' && !session) {
    navState.current = undefined;        // après connexion : retour à l'accueil
    return (
      <SafeAreaProvider>
        <StatusBar style={sombre ? 'light' : 'dark'} />
        <LoginScreen key={`${version}-${langue}-${mode}`} />
      </SafeAreaProvider>
    );
  }

  // Changement de client = nouvel arbre (les écrans rechargent ses données)
  const clientId = session?.client?.clientId || 'demo';
  return (
    <NavigationContainer
      key={`${version}-${langue}-${mode}-${clientId}`}
      theme={navTheme}
      linking={linking}
      initialState={navState.current}
      onStateChange={st => { navState.current = st; }}
      documentTitle={{ formatter: () => 'PFM Attijari' }}
    >
      <StatusBar style={sombre ? 'light' : 'dark'} />
      <AppNavigator />
    </NavigationContainer>
  );
}
