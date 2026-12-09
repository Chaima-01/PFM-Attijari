import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from './Icon';
import { THEME, themed } from '../constants/theme';

import { t } from '../i18n';
// Affiché quand le chargement échoue, pour ne pas confondre une erreur réseau avec « aucune donnée ».
export default function ErrorState({ onRetry, message }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.icon}>
        <Ionicons name="cloud-offline-outline" size={30} color={THEME.dangerText} />
      </View>
      <Text style={styles.title}>{t("Connexion impossible")}</Text>
      <Text style={styles.text}>{message || t('Impossible de charger les données.')} {t('Vérifiez votre connexion puis réessayez.')}</Text>
      {onRetry && (
        <TouchableOpacity style={styles.btn} onPress={onRetry} activeOpacity={0.85}>
          <Ionicons name="refresh" size={16} color="#fff" />
          <Text style={styles.btnText}>{t("Réessayer")}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = themed(StyleSheet.create({
  wrap:    { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: THEME.background },
  icon:    { width: 64, height: 64, borderRadius: 32, backgroundColor: THEME.dangerLight, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title:   { fontSize: 17, fontWeight: '700', color: THEME.textH1, marginBottom: 6 },
  text:    { fontSize: 14, color: THEME.textMuted, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  btn:     { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: THEME.primary, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12 },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
}));
