import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Modal, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../components/Icon';
import { api } from '../services/api';
import { Alert } from '../utils/alert';
import { THEME, themed } from '../constants/theme';
import { getProfil } from '../constants/profile';
import { fermerSession, getMode } from '../auth';
import { getReglages, setReglages } from '../settings';
import { t } from '../i18n';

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

// Choix sur une ligne (ex. Français | English).
function Segment({ options, valeur, onChange }) {
  return (
    <View style={styles.segment} accessibilityRole="radiogroup">
      {options.map(o => {
        const actif = o.valeur === valeur;
        return (
          <TouchableOpacity
            key={o.valeur}
            style={[styles.segmentBtn, actif && styles.segmentBtnActif]}
            onPress={() => onChange(o.valeur)}
            accessibilityRole="radio"
            accessibilityState={{ selected: actif }}
            activeOpacity={0.8}
          >
            {o.icon ? <Ionicons name={o.icon} size={14} color={actif ? '#FFFFFF' : THEME.textMuted} /> : null}
            <Text style={[styles.segmentTexte, actif && styles.segmentTexteActif]}>{o.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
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
  const PROFIL = getProfil();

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
  const bientot = (fonction) => Alert.alert(t(fonction), t('Cette fonction sera disponible dans une prochaine version.'));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* En-tête */}
      <View style={styles.header}>
        <Text style={styles.headerTitre}>{t("Mon profil")}</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Carte identité */}
        <View style={styles.hero}>
          <View style={styles.avatar}>
            <Text style={styles.avatarTexte}>{PROFIL.initiales}</Text>
          </View>
          <Text style={styles.heroNom}>{PROFIL.nomComplet}</Text>
          <Text style={styles.heroSub}>{t('Client depuis {a}', { a: PROFIL.clientDepuis })} · {PROFIL.agence}</Text>

          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              {loading ? <ActivityIndicator color="#fff" /> :
                <Text style={styles.heroStatValeur}>{score?.score ?? '—'}<Text style={styles.heroStatUnite}>/100</Text></Text>}
              <Text style={styles.heroStatLabel}>{t("Score financier")}</Text>
            </View>
            <View style={styles.heroSep} />
            <View style={styles.heroStat}>
              {loading ? <ActivityIndicator color="#fff" /> :
                <Text style={styles.heroStatValeur}>{gamif ? t(niveau.label) : '—'}</Text>}
              <Text style={styles.heroStatLabel}>{t("Niveau")}</Text>
            </View>
            <View style={styles.heroSep} />
            <View style={styles.heroStat}>
              {loading ? <ActivityIndicator color="#fff" /> :
                <Text style={styles.heroStatValeur}>{profil.pointsTotal ?? '—'}</Text>}
              <Text style={styles.heroStatLabel}>{t("Points")}</Text>
            </View>
          </View>
        </View>

        <Section titre={t("Mes informations")}>
          <Ligne icon="mail-outline"     label={t("E-mail")}    value={PROFIL.email} />
          <Ligne icon="call-outline"     label={t("Téléphone")} value={PROFIL.telephone} />
          <Ligne icon="card-outline"     label={t("Compte principal")} value={`${t(PROFIL.typeCompte)} · ${PROFIL.compte}`} />
          <Ligne icon="business-outline" label={t("Agence")}    value={PROFIL.agence} last />
        </Section>

        <Section titre={t("Mon activité")}>
          <Ligne icon="trophy-outline"  label={t("Défis & récompenses")}
                 value={gamif ? t('{d} défi(s) complété(s) · {b} badge(s)', { d: gamif.defisCompletes ?? 0, b: gamif.badgesObtenus ?? 0 }) : undefined}
                 onPress={() => navigation.navigate('Gamification')} />
          <Ligne icon="sparkles-outline" label={t("Intelligence financière")} value={t("Score, prévision de solde, conseils")}
                 onPress={() => navigation.navigate('IA')} />
          <Ligne icon="wallet-outline"  label={t("Budgets & objectifs")} onPress={() => navigation.navigate('Main', { screen: 'Budget' })} />
          <Ligne icon="chatbubbles-outline" label={t("Assistant financier IA")} onPress={() => navigation.navigate('Chat')} last />
        </Section>

        <Section titre={t("Préférences")}>
          <Ligne icon="notifications-outline" label={t("Notifications")} value={t("Alertes de budget et défis")}
                 right={<Switch value={notifs} onValueChange={setNotifs}
                   trackColor={{ true: THEME.primary, false: '#D6D6D6' }} thumbColor="#fff" activeThumbColor="#fff" />} />
          <Ligne icon="eye-off-outline" label={t("Masquer le solde à l'ouverture")}
                 right={<Switch value={masquer} onValueChange={setMasquer}
                   trackColor={{ true: THEME.primary, false: '#D6D6D6' }} thumbColor="#fff" activeThumbColor="#fff" />} />
        </Section>

        <Section titre={t('Langue et apparence')}>
          <View style={styles.reglage}>
            <View style={styles.reglageHaut}>
              <View style={styles.ligneIcon}><Ionicons name="language-outline" size={18} color={THEME.primaryText} /></View>
              <Text style={styles.ligneLabel}>{t('Langue')}</Text>
            </View>
            <Segment
              valeur={getReglages().langue}
              onChange={langue => setReglages({ langue })}
              options={[{ valeur: 'fr', label: 'Français' }, { valeur: 'en', label: 'English' }]}
            />
          </View>
          <View style={[styles.reglage, { borderBottomWidth: 0 }]}>
            <View style={styles.reglageHaut}>
              <View style={styles.ligneIcon}><Ionicons name="contrast-outline" size={18} color={THEME.primaryText} /></View>
              <Text style={styles.ligneLabel}>{t('Apparence')}</Text>
            </View>
            <Segment
              valeur={getReglages().apparence}
              onChange={apparence => setReglages({ apparence })}
              options={[
                { valeur: 'clair',   label: t('Clair'),   icon: 'sunny-outline' },
                { valeur: 'sombre',  label: t('Sombre'),  icon: 'moon-outline' },
                { valeur: 'systeme', label: t('Auto'),    icon: 'phone-portrait-outline' },
              ]}
            />
          </View>
        </Section>

        <Section titre={t("Sécurité")}>
          <Ligne icon="lock-closed-outline"  label={t("Changer mon code d'accès")} onPress={() => bientot("Code d'accès")} />
          <Ligne icon="phone-portrait-outline" label={t("Appareils connectés")}   onPress={() => bientot('Appareils connectés')} last />
        </Section>

        <Section titre={t("Aide")}>
          <Ligne icon="help-circle-outline" label={t("Centre d'aide")}  onPress={() => bientot("Centre d'aide")} />
          <Ligne icon="information-circle-outline" label={t("À propos")} value={t("PFM Attijari · version 1.0")} last />
        </Section>

        <TouchableOpacity style={styles.logout} onPress={() => setShowLogout(true)} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={20} color={THEME.dangerText} />
          <Text style={styles.logoutTexte}>{t("Se déconnecter")}</Text>
        </TouchableOpacity>
        <Text style={styles.demo}>
          {PROFIL.clientId
            ? t('Identifiant client : {id}', { id: PROFIL.clientId })
            : t("Profil de démonstration — aucune donnée personnelle réelle.")}
        </Text>
      </ScrollView>

      {/* Confirmation de déconnexion */}
      <Modal visible={showLogout} transparent animationType="fade" onRequestClose={() => setShowLogout(false)}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <View style={styles.dialogIcon}>
              <Ionicons name="log-out-outline" size={26} color={THEME.dangerText} />
            </View>
            <Text style={styles.dialogTitre}>{t("Se déconnecter ?")}</Text>
            <Text style={styles.dialogTexte}>{t("Vous devrez vous identifier à nouveau pour accéder à vos comptes.")}</Text>
            <View style={styles.dialogBtns}>
              <TouchableOpacity style={[styles.dialogBtn, styles.dialogAnnuler]} onPress={() => setShowLogout(false)}>
                <Text style={styles.dialogAnnulerTexte}>{t("Annuler")}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.dialogBtn, styles.dialogConfirmer]}
                onPress={() => {
                  setShowLogout(false);
                  if (getMode() === 'connecte') fermerSession();
                  else navigation.navigate('Main', { screen: 'Accueil' });
                }}
              >
                <Text style={styles.dialogConfirmerTexte}>{t("Se déconnecter")}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = themed(StyleSheet.create({
  container:   { flex: 1, backgroundColor: THEME.surface },

  header:      { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 14, backgroundColor: THEME.surface },
  backBtn:     { width: 40, height: 40, borderRadius: 20, backgroundColor: THEME.background, alignItems: 'center', justifyContent: 'center' },
  headerTitre: { fontSize: 22, fontWeight: '700', color: THEME.textH1 },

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

  reglage:     { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: THEME.border, gap: 10 },
  reglageHaut: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  segment:     { flexDirection: 'row', backgroundColor: THEME.surface, borderRadius: 12, padding: 4, gap: 4 },
  segmentBtn:  { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 9, minHeight: 40 },
  segmentBtnActif: { backgroundColor: THEME.primary },
  segmentTexte:{ fontSize: 14, fontWeight: '600', color: THEME.textMuted },
  segmentTexteActif: { color: '#FFFFFF' },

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
}));
