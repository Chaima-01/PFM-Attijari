import { Alert as RNAlert, Platform } from 'react-native';

// Alert.alert de React Native ne fait rien sur le web : sans ce relais, les confirmations
// de suppression et les messages de succès ou d'erreur n'apparaissent pas sur le site.
function alert(title, message, buttons) {
  if (Platform.OS !== 'web') return RNAlert.alert(title, message, buttons);

  const texte = [title, message].filter(Boolean).join('\n\n');
  const actions = (buttons || []).filter(b => b.style !== 'cancel');
  const annuler = (buttons || []).find(b => b.style === 'cancel');

  if (!buttons || buttons.length <= 1) {
    window.alert(texte);
    buttons?.[0]?.onPress?.();
    return;
  }
  if (window.confirm(texte)) actions[0]?.onPress?.();
  else annuler?.onPress?.();
}

export const Alert = { alert };
