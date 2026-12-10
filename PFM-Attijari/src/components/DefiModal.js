import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, StyleSheet, ActivityIndicator, KeyboardAvoidingView } from 'react-native';
import { CLAVIER } from '../utils/clavier';
import { Ionicons } from './Icon';
import { themed } from '../constants/theme';
import { t } from '../i18n';

// Fenêtre « Nouveau défi » / « Modifier le défi ».
// Les points ne se saisissent pas : ils découlent de la difficulté (calculés par l'API).
export const DIFFICULTES = [
  { cle: 'FACILE',    label: 'Facile',    points: 50 },
  { cle: 'MOYEN',     label: 'Moyen',     points: 100 },
  { cle: 'DIFFICILE', label: 'Difficile', points: 200 },
];
const TYPES = [
  { cle: 'BUDGET',  label: 'Budget' },
  { cle: 'EPARGNE', label: 'Épargne' },
  { cle: 'STREAK',  label: 'Régularité' },
];
const ICONES = ['trophy-outline', 'wallet-outline', 'restaurant-outline', 'cart-outline', 'car-outline',
                'flame-outline', 'leaf-outline', 'flag-outline', 'cafe-outline', 'bicycle-outline'];

const difficulteDe = (points) => (points <= 75 ? 'FACILE' : points <= 150 ? 'MOYEN' : 'DIFFICILE');
const finDuMois = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().slice(0, 10);
};
const vide = () => ({ titre: '', description: '', type: 'BUDGET', difficulte: 'MOYEN', dateEcheance: finDuMois(), icone: 'trophy-outline' });

export default function DefiModal({ visible, defi, onFermer, onEnregistrer }) {
  const [f, setF] = useState(vide());
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setErreur('');
    setEnvoi(false);
    setF(defi ? {
      titre: defi.titre || '', description: defi.description || '', type: defi.type || 'BUDGET',
      difficulte: difficulteDe(defi.pointsRecompense || 0), dateEcheance: defi.dateEcheance || finDuMois(),
      icone: defi.icone || 'trophy-outline',
    } : vide());
  }, [visible, defi]);

  const maj = (cle, v) => { setF(prev => ({ ...prev, [cle]: v })); setErreur(''); };

  const enregistrer = async () => {
    if (!f.titre.trim()) { setErreur(t('Donnez un titre au défi.')); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.dateEcheance) || isNaN(new Date(f.dateEcheance))) {
      setErreur(t('Date invalide : utilisez le format AAAA-MM-JJ.')); return;
    }
    setEnvoi(true);
    try {
      await onEnregistrer({ ...f, titre: f.titre.trim(), description: f.description.trim() });
    } catch {
      setErreur(t("L'opération n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez."));
      setEnvoi(false);
    }
  };

  const Chips = ({ options, valeur, cle, suffixe }) => (
    <View style={styles.chips}>
      {options.map(o => (
        <TouchableOpacity key={o.cle} style={[styles.chip, valeur === o.cle && styles.chipActive]}
          onPress={() => maj(cle, o.cle)} accessibilityRole="button" accessibilityState={{ selected: valeur === o.cle }}>
          <Text style={[styles.chipText, valeur === o.cle && styles.chipTextActive]}>
            {t(o.label)}{suffixe ? suffixe(o) : ''}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onFermer}>
      <KeyboardAvoidingView behavior={CLAVIER} style={styles.overlay}>
        <View style={styles.card}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.header}>
              <Text style={styles.titre}>{t(defi ? 'Modifier le défi' : 'Nouveau défi')}</Text>
              <TouchableOpacity onPress={onFermer} accessibilityRole="button" accessibilityLabel={t('Fermer')}>
                <Ionicons name="close-circle" size={26} color="#6B6B6B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>{t('Titre')}</Text>
            <TextInput style={styles.input} value={f.titre} onChangeText={v => maj('titre', v)} maxLength={100}
              placeholder={t('Ex : Pas de café à emporter cette semaine')} placeholderTextColor="#9E9E9E" />

            <Text style={styles.label}>{t('Description (facultatif)')}</Text>
            <TextInput style={styles.input} value={f.description} onChangeText={v => maj('description', v)} maxLength={255}
              placeholder={t('Ex : Économiser 30 DT en préparant mon café')} placeholderTextColor="#9E9E9E" />

            <Text style={styles.label}>{t('Type')}</Text>
            <Chips options={TYPES} valeur={f.type} cle="type" />

            <Text style={styles.label}>{t('Difficulté')}</Text>
            <Chips options={DIFFICULTES} valeur={f.difficulte} cle="difficulte" suffixe={o => ` · ${o.points} pts`} />

            <Text style={styles.label}>{t("Date d'échéance")}</Text>
            <TextInput style={styles.input} value={f.dateEcheance} onChangeText={v => maj('dateEcheance', v)}
              placeholder="2026-12-31" placeholderTextColor="#9E9E9E" maxLength={10} />

            <Text style={styles.label}>{t('Icône')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {ICONES.map(icone => (
                <TouchableOpacity key={icone} style={[styles.iconChip, f.icone === icone && styles.chipActive]}
                  onPress={() => maj('icone', icone)} accessibilityRole="button">
                  <Ionicons name={icone} size={20} color={f.icone === icone ? '#fff' : '#888'} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            {!!erreur && (
              <View style={styles.erreur} accessibilityRole="alert">
                <Ionicons name="alert-circle" size={16} color="#CC0000" />
                <Text style={styles.erreurText}>{erreur}</Text>
              </View>
            )}

            <View style={styles.btns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={onFermer}>
                <Text style={styles.cancelText}>{t('Annuler')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.confirmBtn, envoi && { opacity: 0.7 }]} onPress={enregistrer} disabled={envoi}>
                {envoi ? <ActivityIndicator color="#fff" /> : (
                  <>
                    <Ionicons name={defi ? 'checkmark' : 'add'} size={18} color="#fff" />
                    <Text style={styles.confirmText}>{t(defi ? 'Enregistrer' : 'Créer')}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = themed(StyleSheet.create({
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  card:        { backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, maxHeight: '92%' },
  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  titre:       { fontSize: 18, fontWeight: '700', color: '#0A0A0A' },
  label:       { fontSize: 11, fontWeight: '600', color: '#6B6B6B', marginBottom: 8, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.5 },
  input:       { backgroundColor: '#F8F8F8', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, color: '#0A0A0A', borderWidth: 1, borderColor: '#F0F0F0' },
  chips:       { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip:        { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F8F8F8', borderWidth: 1, borderColor: '#F0F0F0' },
  chipActive:  { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  chipText:    { fontSize: 13, fontWeight: '500', color: '#6B6B6B' },
  chipTextActive: { color: '#fff' },
  iconChip:    { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8F8F8', alignItems: 'center', justifyContent: 'center', marginRight: 8, borderWidth: 1, borderColor: '#F0F0F0' },
  erreur:      { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFEBEE', borderRadius: 12, padding: 12, marginTop: 16 },
  erreurText:  { flex: 1, fontSize: 13, color: '#CC0000' },
  btns:        { flexDirection: 'row', gap: 10, marginTop: 22 },
  cancelBtn:   { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: '#F8F8F8', alignItems: 'center' },
  cancelText:  { fontSize: 15, fontWeight: '600', color: '#6B6B6B' },
  confirmBtn:  { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14, borderRadius: 14, backgroundColor: '#FF6B00' },
  confirmText: { fontSize: 15, fontWeight: '700', color: '#fff' },
}));
