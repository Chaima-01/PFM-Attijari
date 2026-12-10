import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput,
  Keyboard, KeyboardAvoidingView, Platform, Pressable,
} from 'react-native';
import { Ionicons } from './Icon';
import DateTimePicker from '@react-native-community/datetimepicker';
import { api } from '../services/api';
import { Alert } from '../utils/alert';
import { formatMontant, formatDate } from '../utils/format';
import { THEME, themed } from '../constants/theme';
import { getMode } from '../settings';
import { CLAVIER } from '../utils/clavier';

import { t, tr } from '../i18n';
const CATEGORIES = ['Alimentation', 'Restaurants', 'Shopping', 'Transport', 'Factures', 'Abonnements', 'Santé', 'Loisirs', 'Éducation', 'Autres'];


const aujourdhui = () => new Date().toISOString().split('T')[0];
const VIDE = { merchant: '', category: 'Alimentation', amount: '', date: aujourdhui(), description: '', type: 'depense' };

// Fenêtre « Nouvelle transaction ». `solde` sert à refuser une dépense supérieure au solde disponible.
export default function AddTransactionModal({ visible, onClose, onAdded, solde }) {
  const [tx, setTx] = useState(VIDE);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  const fermer = () => { Keyboard.dismiss(); setShowDatePicker(false); onClose(); };

  const changerMontant = (value) => {
    let clean = value.replace(',', '.').replace(/[^0-9.]/g, '');
    if ((clean.match(/\./g) || []).length > 1) return;
    const [, dec] = clean.split('.');
    if (dec && dec.length > 3) clean = clean.slice(0, -1);
    setTx(t => ({ ...t, amount: clean }));
  };

  const changerMarchand = async (v) => {
    setTx(t => ({ ...t, merchant: v }));
    if (v.length > 3 && tx.type === 'depense') {
      try {
        const result = await api.predictCategory(v);
        if (result?.confidence > 60) setTx(t => ({ ...t, merchant: v, category: result.category }));
      } catch (e) { /* la catégorie reste modifiable à la main */ }
    }
  };

  const ajouter = async () => {
    Keyboard.dismiss();
    if (!tx.merchant || !tx.amount) return Alert.alert(t('Champs requis'), t('Veuillez saisir le montant et le marchand.'));

    const montant = parseFloat(tx.amount);
    if (isNaN(montant) || montant <= 0) return Alert.alert(t('Montant invalide'), t('Veuillez saisir un montant valide.'));

    const max = tx.type === 'depense' ? 100000 : 1000000;
    if (montant > max) return Alert.alert(t('Montant trop élevé'), t('Maximum autorisé : {m}', { m: formatMontant(max) }));

    if (tx.type === 'depense' && typeof solde === 'number' && montant > solde) {
      return Alert.alert(t('Solde insuffisant'), t('Votre solde est de {m}', { m: formatMontant(solde) }));
    }

    try {
      setEnvoi(true);
      await api.createTransaction({
        merchant: tx.merchant,
        category: tx.category,
        amount: tx.type === 'depense' ? -montant : montant,
        date: tx.date,
        description: tx.description,
      });
      setTx({ ...VIDE, date: aujourdhui() });
      onClose();
      onAdded?.();
      Alert.alert(t('Transaction ajoutée'), `${tx.merchant} · ${formatMontant(tx.type === 'depense' ? -montant : montant, { signe: true })}`);
    } catch (err) {
      Alert.alert(t('Erreur'), t("Impossible d'ajouter la transaction. Vérifiez votre connexion."));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={fermer}>
      <KeyboardAvoidingView behavior={CLAVIER} style={{ flex: 1 }}>
        <View style={styles.overlay}>
          {/* Le fond sombre ferme le clavier. Il est à côté du formulaire, pas autour :
              sinon, sur téléphone, toucher un champ fermait aussitôt le clavier. */}
          <Pressable style={StyleSheet.absoluteFill} onPress={Keyboard.dismiss} accessible={false} />
          <View style={styles.sheet}>
           <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.titre}>{t("Nouvelle transaction")}</Text>
              <TouchableOpacity onPress={fermer} accessibilityRole="button" accessibilityLabel={t("Fermer")}>
                <Ionicons name="close" size={24} color={THEME.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.typeToggle}>
              <TouchableOpacity
                style={[styles.typeBtn, tx.type === 'depense' && styles.typeDepense]}
                onPress={() => setTx(t => ({ ...t, type: 'depense', category: t.category === 'Revenu' ? 'Alimentation' : t.category }))}
              >
                <Ionicons name="arrow-up-outline" size={14} color={tx.type === 'depense' ? '#fff' : THEME.textMuted} />
                <Text style={[styles.typeTexte, tx.type === 'depense' && { color: '#fff' }]}>{t("Dépense")}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeBtn, tx.type === 'revenu' && styles.typeRevenu]}
                onPress={() => setTx(t => ({ ...t, type: 'revenu', category: 'Revenu' }))}
              >
                <Ionicons name="arrow-down-outline" size={14} color={tx.type === 'revenu' ? '#fff' : THEME.textMuted} />
                <Text style={[styles.typeTexte, tx.type === 'revenu' && { color: '#fff' }]}>{t("Revenu")}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.montantBox}>
              <Text style={styles.devise}>{t("DT")}</Text>
              <TextInput
                style={styles.montant}
                placeholder="0,000"
                placeholderTextColor="#B0B0B0"
                keyboardType="decimal-pad"
                value={tx.amount}
                onChangeText={changerMontant}
              />
            </View>

            <Text style={styles.label}>{t("Marchand")}</Text>
            <TextInput
              style={styles.champ}
              placeholder={t("Ex : Monoprix, STEG…")}
              placeholderTextColor="#8A8A8A"
              value={tx.merchant}
              onChangeText={changerMarchand}
            />

            {tx.type === 'depense' && (
              <>
                <Text style={styles.label}>{t("Catégorie")} <Text style={styles.auto}>{t("proposée automatiquement")}</Text></Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} keyboardShouldPersistTaps="handled">
                  {CATEGORIES.map(cat => (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.chip, tx.category === cat && styles.chipActif]}
                      onPress={() => setTx(t => ({ ...t, category: cat }))}
                    >
                      <Text style={[styles.chipTexte, tx.category === cat && styles.chipTexteActif]}>{tr(cat)}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            <Text style={styles.label}>{t("Date")}</Text>
            {Platform.OS === 'web' ? (
              // Le sélecteur de date natif n'existe pas sur le web : on utilise celui du navigateur.
              React.createElement('input', {
                type: 'date',
                value: tx.date,
                max: aujourdhui(),
                'aria-label': t('Date'),
                onChange: (e) => { if (e.target.value) setTx(v => ({ ...v, date: e.target.value })); },
                style: {
                  border: `1px solid ${THEME.border}`, borderRadius: 12, padding: '12px 14px',
                  fontSize: 16, color: THEME.textH1, backgroundColor: THEME.surface,
                  fontFamily: 'inherit', width: '100%', boxSizing: 'border-box', marginBottom: 12,
                  colorScheme: getMode() === 'sombre' ? 'dark' : 'light',
                },
              })
            ) : (
              <>
                <TouchableOpacity style={[styles.champ, styles.dateChamp]} onPress={() => setShowDatePicker(true)}>
                  <Text style={{ fontSize: 15, color: THEME.textH1 }}>{formatDate(tx.date, { annee: true })}</Text>
                  <Ionicons name="calendar-outline" size={18} color={THEME.primary} />
                </TouchableOpacity>
                {showDatePicker && (
                  <DateTimePicker
                    value={new Date(tx.date)}
                    mode="date"
                    display="default"
                    onChange={(event, date) => {
                      setShowDatePicker(false);
                      if (date) setTx(t => ({ ...t, date: date.toISOString().split('T')[0] }));
                    }}
                  />
                )}
              </>
            )}

            <TouchableOpacity style={[styles.submit, envoi && { opacity: 0.6 }]} onPress={ajouter} disabled={envoi}>
              <Text style={styles.submitTexte}>{t(envoi ? 'Ajout en cours…' : 'Ajouter la transaction')}</Text>
            </TouchableOpacity>
           </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = themed(StyleSheet.create({
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet:       { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40, maxHeight: '92%' },
  handle:      { width: 36, height: 4, backgroundColor: '#E6E6E6', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  titre:       { fontSize: 18, fontWeight: '700', color: THEME.textH1 },

  typeToggle:  { flexDirection: 'row', backgroundColor: THEME.surface, borderRadius: 12, padding: 4, marginBottom: 16, gap: 4 },
  typeBtn:     { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  typeDepense: { backgroundColor: THEME.dangerText },
  typeRevenu:  { backgroundColor: THEME.successText },
  typeTexte:   { fontSize: 14, fontWeight: '600', color: THEME.textMuted },

  montantBox:  { flexDirection: 'row', alignItems: 'center', backgroundColor: THEME.surface, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 14, gap: 8 },
  devise:      { fontSize: 16, fontWeight: '600', color: THEME.textMuted },
  montant:     { flex: 1, fontSize: 26, fontWeight: '700', color: THEME.textH1 },

  label:       { fontSize: 12, fontWeight: '600', color: THEME.textMuted, marginBottom: 8, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  auto:        { fontSize: 11, color: THEME.primaryText, fontWeight: '600', textTransform: 'none', letterSpacing: 0 },
  champ:       { backgroundColor: THEME.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: THEME.textH1, marginBottom: 12, borderWidth: 1, borderColor: THEME.border },
  dateChamp:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  chips:       { marginBottom: 12, flexGrow: 0 },
  chip:        { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: THEME.surface, marginRight: 8, borderWidth: 1, borderColor: THEME.border },
  chipActif:   { backgroundColor: THEME.primary, borderColor: THEME.primary },
  chipTexte:   { fontSize: 13, fontWeight: '500', color: THEME.textMuted },
  chipTexteActif: { color: '#fff', fontWeight: '600' },

  submit:      { backgroundColor: THEME.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 6 },
  submitTexte: { fontSize: 16, fontWeight: '700', color: '#fff' },
}));
