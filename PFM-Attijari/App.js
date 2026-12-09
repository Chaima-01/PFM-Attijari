import React, { useRef } from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';

import AppNavigator, { linking } from './src/navigation/AppNavigator';
import { THEME, finChargementTheme } from './src/constants/theme';
import { useReglages } from './src/hooks/useReglages';

// Tous les écrans sont chargés : THEME peut maintenant suivre le mode choisi.
finChargementTheme();

export default function App() {
  // Quand la langue ou l'apparence change, toute l'interface est redessinée
  // (clé `version`) en gardant l'écran où se trouve l'utilisateur.
  const { version, langue, mode } = useReglages();
  const navState = useRef(undefined);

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

  return (
    <NavigationContainer
      key={`${version}-${langue}-${mode}`}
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
