import { Platform } from 'react-native';

// Comportement de KeyboardAvoidingView pour les formulaires en bas d'écran.
// Sur le web, c'est le navigateur qui réduit la page quand le clavier s'ouvre
// (interactive-widget=resizes-content dans public/index.html) : rien à faire ici.
export const CLAVIER = Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined;
