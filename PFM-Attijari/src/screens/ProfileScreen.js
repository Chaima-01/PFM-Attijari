import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Modal, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';
import { Alert } from '../utils/alert';
import { THEME } from '../constants/theme';
import { PROFIL, nomComplet } from '../constants/profile';

const NIVEAUX = {
  BRONZE:  { label: 'Bronze',  color: '#A0612B' },
  ARGENT:  { label: 'Argent',  color: '#6B6B6B' },
  OR:      { label: 'Or',      color: '#9A7400' },
  PLATINE: { label: 'Platine', color: '#007C8A' },
};

function Ligne({ icon, label, value, onPress, right, last }) {
  const Contenu = (
    <View style={[styles.ligne, last && styles.ligneLast]}>
      <View style={styles.ligneIcon}>
        <Ionicons name={icon} size={18} color={THEME.primaryText} />
      </View>
      <View style={styles.ligneTexte}>
        <Text style={styles.ligneLabel}>{label}</Text>
        {value ? <Text style={styles.ligneValue}>{value}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={THEME.textMuted} /> : null)}
    </View>
  );
  return onPress
    ? <TouchableOpacity onPress={onPress} activeOpacity={0.6} accessibilityRole="button">{Contenu}</TouchableOpacity>
    : Contenu;
}

function Section({ titre, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitre}>{titre}</Text>
      <View style={styles.carte}>{children}</View>
    </View>
  );
}

export default function ProfileScreen({ navigation }) {
  const [gamif, setGamif]         = useState(null);
  const [score, setScore]         = useState(null);
  const [loading, setLoading]     = useState(true);
  const [notifs, setNotifs]       = useState(true);
  const [masquer, setMasquer]     = useState(true);
  const [showLogout, setShowLogout] = useState(false);

  useEffect(() => {
    // Les deux appels sont indépendants : si l'un échoue, l'autre s'affiche quand même.
    Promise.allSettled([api.getGamification(), api.getScore()]).then(([g, s]) => {
      if (g.status === 'fulfilled') setGamif(g.value);
      if (s.status === 'fulfilled') setScore(s.value);
      setLoading(false);
    });
  }, []);

  const profil  = gamif?.profil || {};
  const niveau  = NIVEAUX[profil.niveau] || NIVEAUX.BRONZE;
  const bientot = (fonction) => Alert.alert(fonction, 'Cette fonction sera disponible dans une prochaine version.');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* En-tête */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Retour"
        >
          <Ionicons name="arrow-back" size={22} color={THEME.textH1} />
        </TouchableOpacity>
        <Text style={styles.headerTitre}>Mon profil</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Carte identité */}
        <View style={styles.hero}>
          <View style={styles.avatar}>
            <Text style={styles.avatarTexte}>{PROFIL.initiales}</Text>
          </View>
          <Text style={styles.heroNom}>{nomComplet}</Text>
          <Text style={styles.heroSub}>Client depuis {PROFIL.clientDepuis} · {PROFIL.agence}</Text>

          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              {loading ? <ActivityIndicator color="#fff" /> :
                <Text style={styles.heroStatValeur}>{score?.score ?? '—'}<Text style={styles.heroStatUnite}>/100</Text></Text>}
              <Text style={styles.heroStatLabel}>Score financier</Text>
            </View>
            <View style={styles.heroSep} />
            <View style={styles.heroStat}>
              {loading ? <ActivityIndicator color="#fff" /> :
                <Text style={styles.heroStatValeur}>{gamif ? niveau.label : '—'}</Text>}
              <Text style={styles.heroStatLabel}>Niveau</Text>
            </View>
            <View style={styles.heroSep} />
            <View style={styles.heroStat}>
              {loading ? <ActivityIndicator color="#fff" /> :
                <Text style={styles.heroStatValeur}>{profil.pointsTotal ?? '—'}</Text>}
              <Text style={styles.heroStatLabel}>Points</Text>
            </View>
          </View>
        </View>

        <Section titre="Mes informations">
          <Ligne icon="mail-outline"     label="E-mail"    value={PROFIL.email} />
          <Ligne icon="call-outline"     label="Téléphone" value={PROFIL.telephone} />
          <Ligne icon="card-outline"     label="Compte principal" value={`${PROFIL.typeCompte} · ${PROFIL.compte}`} />
          <Ligne icon="business-outline" label="Agence"    value={PROFIL.agence} last />
        </Section>

        <Section titre="Mon activité">
          <Ligne icon="trophy-outline"  label="Défis & récompenses"
                 value={gamif ? `${gamif.defisCompletes ?? 0} défi(s) complété(s) · ${gamif.badgesObtenus ?? 0} badge(s)` : undefined}
                 onPress={() => navigation.navigate('Gamification')} />
          <Ligne icon="wallet-outline"  label="Budgets & objectifs" onPress={() => navigation.navigate('Main', { screen: 'Budget' })} />
          <Ligne icon="chatbubbles-outline" label="Assistant financier IA" onPress={() => navigation.navigate('Chat')} last />
        </Section>

        <Section titre="Préférences">
          <Ligne icon="notifications-outline" label="Notifications" value="Alertes de budget et défis"
                 right={<Switch value={notifs} onValueChange={setNotifs}
                   trackColor={{ true: THEME.primary, false: '#D6D6D6' }} thumbColor="#fff" activeThumbColor="#fff" />} />
          <Ligne icon="eye-off-outline" label="Masquer le solde à l'ouverture"
                 right={<Switch value={masquer} onValueChange={setMasquer}
                   trackColor={{ true: THEME.primary, false: '#D6D6D6' }} thumbColor="#fff" activeThumbColor="#fff" />} />
          <Ligne icon="language-outline" label="Langue" value="Français" last />
        </Section>

        <Section titre="Sécurité">
          <Ligne icon="lock-closed-outline"  label="Changer mon code d'accès" onPress={() => bientot("Code d'accès")} />
          <Ligne icon="phone-portrait-outline" label="Appareils connectés"   onPress={() => bientot('Appareils connectés')} last />
        </Section>

        <Section titre="Aide">
          <Ligne icon="help-circle-outline" label="Centre d'aide"  onPress={() => bientot("Centre d'aide")} />
          <Ligne icon="information-circle-outline" label="À propos" value="PFM Attijari · version 1.0" last />
        </Section>

        <TouchableOpacity style={styles.logout} onPress={() => setShowLogout(true)} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={20} color={THEME.dangerText} />
          <Text style={styles.logoutTexte}>Se déconnecter</Text>
        </TouchableOpacity>
        <Text style={styles.demo}>Profil de démonstration — aucune donnée personnelle réelle.</Text>
      </ScrollView>

      {/* Confirmation de déconnexion */}
      <Modal visible={showLogout} transparent animationType="fade" onRequestClose={() => setShowLogout(false)}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <View style={styles.dialogIcon}>
              <Ionicons name="log-out-outline" size={26} color={THEME.dangerText} />
            </View>
            <Text style={styles.dialogTitre}>Se déconnecter ?</Text>
            <Text style={styles.dialogTexte}>Vous devrez vous identifier à nouveau pour accéder à vos comptes.</Text>
            <View style={styles.dialogBtns}>
              <TouchableOpacity style={[styles.dialogBtn, styles.dialogAnnuler]} onPress={() => setShowLogout(false)}>
                <Text style={styles.dialogAnnulerTexte}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.dialogBtn, styles.dialogConfirmer]}
                onPress={() => { setShowLogout(false); navigation.navigate('Main', { screen: 'Accueil' }); }}
              >
                <Text style={styles.dialogConfirmerTexte}>Se déconnecter</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: THEME.surface },

  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: THEME.surface },
  backBtn:     { width: 40, height: 40, borderRadius: 20, backgroundColor: THEME.background, alignItems: 'center', justifyContent: 'center' },
  headerTitre: { fontSize: 18, fontWeight: '700', color: THEME.textH1 },

  hero:        { backgroundColor: THEME.dark, marginHorizontal: 16, borderRadius: 20, padding: 20, alignItems: 'center' },
  avatar:      { width: 72, height: 72, borderRadius: 36, backgroundColor: THEME.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderWidth: 3, borderColor: 'rgba(255,255,255,0.15)' },
  avatarTexte: { color: '#fff', fontSize: 26, fontWeight: '700' },
  heroNom:     { color: '#fff', fontSize: 20, fontWeight: '700' },
  heroSub:     { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 4, textAlign: 'center' },
  heroStats:   { flexDirection: 'row', alignItems: 'center', marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', alignSelf: 'stretch' },
  heroStat:    { flex: 1, alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  heroStatValeur: { color: '#fff', fontSize: 18, fontWeight: '700' },
  heroStatUnite:  { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '500' },
  heroStatLabel:  { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 },
  heroSep:     { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.12)' },

  section:     { marginTop: 20, paddingHorizontal: 16 },
  sectionTitre:{ fontSize: 13, fontWeight: '700', color: THEME.textMuted, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 8, marginLeft: 4 },
  carte:       { backgroundColor: THEME.background, borderRadius: 16, borderWidth: 1, borderColor: THEME.border, overflow: 'hidden' },

  ligne:       { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 56, borderBottomWidth: 1, borderBottomColor: THEME.border },
  ligneLast:   { borderBottomWidth: 0 },
  ligneIcon:   { width: 36, height: 36, borderRadius: 10, backgroundColor: THEME.primaryLight, alignItems: 'center', justifyContent: 'center' },
  ligneTexte:  { flex: 1 },
  ligneLabel:  { fontSize: 15, fontWeight: '600', color: THEME.textH2 },
  ligneValue:  { fontSize: 13, color: THEME.textMuted, marginTop: 2 },

  logout:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: 16, marginTop: 24, paddingVertical: 14, borderRadius: 14, backgroundColor: THEME.dangerLight },
  logoutTexte: { fontSize: 15, fontWeight: '700', color: THEME.dangerText },
  demo:        { fontSize: 12, color: THEME.textMuted, textAlign: 'center', marginTop: 12 },

  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog:      { backgroundColor: THEME.background, borderRadius: 20, padding: 24, width: '100%', maxWidth: 360, alignItems: 'center' },
  dialogIcon:  { width: 56, height: 56, borderRadius: 28, backgroundColor: THEME.dangerLight, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  dialogTitre: { fontSize: 18, fontWeight: '700', color: THEME.textH1, marginBottom: 6 },
  dialogTexte: { fontSize: 14, color: THEME.textMuted, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  dialogBtns:  { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  dialogBtn:   { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  dialogAnnuler:  { backgroundColor: THEME.surface },
  dialogAnnulerTexte: { fontSize: 15, fontWeight: '600', color: THEME.textH2 },
  dialogConfirmer:    { backgroundColor: THEME.dangerText },
  dialogConfirmerTexte: { fontSize: 15, fontWeight: '700', color: '#fff' },
});
