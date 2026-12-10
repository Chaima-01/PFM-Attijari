import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView,
  ScrollView, TouchableOpacity, ActivityIndicator
} from 'react-native';
import { Ionicons } from '../components/Icon';
import { COLORS } from '../constants/categories';
import { api } from '../services/api';
import { Alert } from '../utils/alert';
import { formatDate } from '../utils/format';
import { getProfil } from '../constants/profile';
import { getMode } from '../auth';
import DefiModal from '../components/DefiModal';

import { themed, bd, bg, fg } from '../constants/theme';
import { t, tr } from '../i18n';
const NIVEAU_CONFIG = {
  BRONZE:  { color: '#CD7F32', bg: '#FFF3E0', next: 'ARGENT',  pointsNext: 200  },
  ARGENT:  { color: '#9E9E9E', bg: '#F5F5F5', next: 'OR',      pointsNext: 500  },
  OR:      { color: '#FFC107', bg: '#FFFDE7', next: 'PLATINE', pointsNext: 1000 },
  PLATINE: { color: '#00BCD4', bg: '#E0F7FA', next: null,       pointsNext: null },
};

const STATUT_CONFIG = {
  EN_COURS: { color: COLORS.primary, bg: '#FFF0E6', label: 'En cours'  },
  COMPLETE: { color: '#2E7D32',      bg: '#E8F5E9', label: 'Complété'  },
  ECHOUE:   { color: '#CC0000',      bg: '#FFEBEE', label: 'Échoué'    },
};

export default function GamificationScreen() {
  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [activeTab, setActiveTab] = useState('defis');
  const [modal, setModal]       = useState({ visible: false, defi: null });
  // Le backend Spring Boot (Docker, mode démo) ne gère pas l'ajout ni la modification de défis.
  const gestion = getMode() !== 'demo';

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const result = await api.getGamification();
      setData(result);
    } catch (err) {
      console.error('Erreur gamification:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleterDefi = async (defi) => {
    if (defi.statut === 'COMPLETE') return;
    Alert.alert(
      t('Valider le défi ?'),
      t('Marquer « {d} » comme complété ?', { d: tr(defi.titre) }),
      [
        { text: t('Annuler'), style: 'cancel' },
        { text: t('Valider ✅'), onPress: async () => {
          try { await api.completerDefi(defi.id); loadData(); }
          catch (err) { console.error(err); Alert.alert(t('Erreur'), t("L'opération n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez.")); }
        }},
      ]
    );
  };

  const enregistrerDefi = async (valeurs) => {
    if (modal.defi) await api.updateDefi(modal.defi.id, valeurs);
    else await api.createDefi(valeurs);
    setModal({ visible: false, defi: null });
    loadData();
  };

  const supprimerDefi = (defi) => {
    Alert.alert(
      t('Supprimer le défi ?'),
      defi.statut === 'COMPLETE'
        ? t('« {d} » sera supprimé et ses {p} points retirés. Cette action est définitive.', { d: tr(defi.titre), p: defi.pointsRecompense })
        : t('« {d} » sera supprimé. Cette action est définitive.', { d: tr(defi.titre) }),
      [
        { text: t('Annuler'), style: 'cancel' },
        { text: t('Supprimer'), style: 'destructive', onPress: async () => {
          try { await api.deleteDefi(defi.id); loadData(); }
          catch { Alert.alert(t('Erreur'), t("L'opération n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez.")); }
        }},
      ]
    );
  };

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loadingText}>{t("Chargement...")}</Text>
    </View>
  );

  const profil  = data?.profil || {};
  const defis   = data?.defis  || [];
  const badges  = data?.badges || [];
  const nConfig = NIVEAU_CONFIG[profil.niveau] || NIVEAU_CONFIG.BRONZE;
  const pctNiveau = nConfig.pointsNext
    ? Math.min((profil.pointsTotal / nConfig.pointsNext) * 100, 100)
    : 100;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t("Défis & Récompenses")}</Text>
          <TouchableOpacity style={styles.refreshBtn} onPress={loadData}>
            <Ionicons name="refresh-outline" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Carte profil joueur */}
        <View style={[styles.profilCard, { backgroundColor: nConfig.color }]}>
          <View style={styles.profilTop}>
            <View style={styles.profilLeft}>
              <View style={styles.niveauBadge}>
                <Ionicons name="shield-outline" size={18} color={nConfig.color} />
                <Text style={[styles.niveauText, { color: nConfig.color }]}>{tr(profil.niveau)}</Text>
              </View>
              <Text style={styles.profilName}>{getProfil().nomComplet}</Text>
              <Text style={styles.profilPoints}>{t('{n} points', { n: profil.pointsTotal || 0 })}</Text>
            </View>
            <View style={styles.profilRight}>
              <View style={styles.streakBox}>
                <Ionicons name="flame" size={28} color="#FF6B00" />
                <Text style={styles.streakValue}>{profil.streak || 0}</Text>
                <Text style={styles.streakLabel}>{t("jours de suite")}</Text>
              </View>
            </View>
          </View>

          {/* Barre progression niveau */}
          {nConfig.next && (
            <View style={styles.niveauProgress}>
              <View style={styles.niveauProgressHeader}>
                <Text style={styles.niveauProgressLabel}>{t('Progression vers {n}', { n: tr(nConfig.next) })}</Text>
                <Text style={styles.niveauProgressPct}>{pctNiveau.toFixed(0)}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${pctNiveau}%` }]} />
              </View>
              <Text style={styles.niveauProgressSub}>
                {t('{a} / {b} points', { a: profil.pointsTotal || 0, b: nConfig.pointsNext })}
              </Text>
            </View>
          )}

          {/* Stats rapides */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{data?.defisCompletes || 0}</Text>
              <Text style={styles.statLabel}>{t("Défis complétés")}</Text>
            </View>
            <View style={styles.statSep} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{data?.badgesObtenus || 0}</Text>
              <Text style={styles.statLabel}>{t("Badges obtenus")}</Text>
            </View>
            <View style={styles.statSep} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{data?.defisEnCours || 0}</Text>
              <Text style={styles.statLabel}>{t("En cours")}</Text>
            </View>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'defis' && styles.tabActive]}
            onPress={() => setActiveTab('defis')}
          >
            <Ionicons name="trophy-outline" size={16} color={activeTab === 'defis' ? '#fff' : '#888'} />
            <Text style={[styles.tabText, activeTab === 'defis' && styles.tabTextActive]}>
              {t('Défis ({n})', { n: defis.length })}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'badges' && styles.tabActive]}
            onPress={() => setActiveTab('badges')}
          >
            <Ionicons name="ribbon-outline" size={16} color={activeTab === 'badges' ? '#fff' : '#888'} />
            <Text style={[styles.tabText, activeTab === 'badges' && styles.tabTextActive]}>
              {t('Badges ({a}/{b})', { a: badges.filter(b => b.obtenu).length, b: badges.length })}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── DÉFIS ── */}
        {activeTab === 'defis' && (
          <View style={styles.section}>
            {gestion && (
              <TouchableOpacity style={styles.addBtn} onPress={() => setModal({ visible: true, defi: null })}
                accessibilityRole="button" activeOpacity={0.8}>
                <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
                <Text style={styles.addBtnText}>{t('Ajouter un défi')}</Text>
              </TouchableOpacity>
            )}
            {defis.length === 0 && (
              <Text style={styles.vide}>{t('Aucun défi pour le moment. Créez votre premier défi !')}</Text>
            )}
            {defis.map(defi => {
              const sConfig = STATUT_CONFIG[defi.statut] || STATUT_CONFIG.EN_COURS;
              const pct = defi.objectifValeur > 0
                ? Math.min((defi.valeurActuelle / defi.objectifValeur) * 100, 100)
                : defi.statut === 'COMPLETE' ? 100 : 0;

              return (
                <TouchableOpacity
                  key={defi.id}
                  style={styles.defiCard}
                  onPress={() => handleCompleterDefi(defi)}
                  activeOpacity={0.85}
                >
                  <View style={styles.defiTop}>
                    <View style={[styles.defiIconWrap, { backgroundColor: bg(sConfig.bg) }]}>
                      <Ionicons name={defi.icone || 'trophy-outline'} size={22} color={sConfig.color} />
                    </View>
                    <View style={styles.defiInfo}>
                      <Text style={styles.defiTitre}>{tr(defi.titre)}</Text>
                      <Text style={styles.defiDesc}>{tr(defi.description)}</Text>
                    </View>
                    <View style={styles.defiRight}>
                      <View style={[styles.statutBadge, { backgroundColor: bg(sConfig.bg) }]}>
                        <Text style={[styles.statutText, { color: sConfig.color }]}>{t(sConfig.label)}</Text>
                      </View>
                      <Text style={styles.defiPoints}>+{defi.pointsRecompense} pts</Text>
                    </View>
                  </View>

                  {/* Barre progression défi */}
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, {
                      width: `${pct}%`,
                      backgroundColor: defi.statut === 'COMPLETE' ? bg('#2E7D32') : COLORS.primary
                    }]} />
                  </View>

                  <View style={styles.defiBottom}>
                    <Text style={styles.defiPct}>{t('{p}% accompli', { p: pct.toFixed(0) })}</Text>
                    <Text style={styles.defiEcheance}>
                      <Ionicons name="calendar-outline" size={11} /> {formatDate(defi.dateEcheance, { annee: true })}
                    </Text>
                  </View>

                  {gestion && (
                    <View style={styles.actions}>
                      {defi.statut !== 'COMPLETE' && (
                        <TouchableOpacity style={styles.actionBtn} onPress={() => setModal({ visible: true, defi })}
                          accessibilityRole="button" accessibilityLabel={t('Modifier « {d} »', { d: tr(defi.titre) })}>
                          <Ionicons name="create-outline" size={15} color="#6B6B6B" />
                          <Text style={styles.actionText}>{t('Modifier')}</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity style={styles.actionBtn} onPress={() => supprimerDefi(defi)}
                        accessibilityRole="button" accessibilityLabel={t('Supprimer « {d} »', { d: tr(defi.titre) })}>
                        <Ionicons name="trash-outline" size={15} color="#CC0000" />
                        <Text style={[styles.actionText, { color: '#CC0000' }]}>{t('Supprimer')}</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {defi.statut === 'EN_COURS' && (
                    <TouchableOpacity
                      style={styles.validerBtn}
                      onPress={() => handleCompleterDefi(defi)}
                    >
                      <Ionicons name="checkmark-circle-outline" size={16} color="#fff" />
                      <Text style={styles.validerBtnText}>{t("Marquer comme complété")}</Text>
                    </TouchableOpacity>
                  )}

                  {defi.statut === 'COMPLETE' && (
                    <View style={styles.completedRow}>
                      <Ionicons name="checkmark-circle" size={16} color="#2E7D32" />
                      <Text style={styles.completedText}>{t("Défi complété ! 🎉")}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* ── BADGES ── */}
        {activeTab === 'badges' && (
          <View style={styles.section}>
            <View style={styles.badgesGrid}>
              {badges.map(badge => {
                const nConf = NIVEAU_CONFIG[badge.niveau] || NIVEAU_CONFIG.BRONZE;
                return (
                  <View
                    key={badge.id}
                    style={[styles.badgeCard, !badge.obtenu && styles.badgeCardLocked]}
                  >
                    <View style={[styles.badgeIconWrap, {
                      backgroundColor: badge.obtenu ? bg(nConf.bg) : bg('#F5F5F5'),
                      borderColor: badge.obtenu ? nConf.color : bd('#DDD'),
                    }]}>
                      {badge.obtenu
                        ? <Ionicons name={badge.icone || 'ribbon-outline'} size={28} color={nConf.color} />
                        : <Ionicons name="lock-closed-outline" size={24} color="#6B6B6B" />
                      }
                    </View>
                    <Text style={[styles.badgeNom, !badge.obtenu && styles.badgeNomLocked]}>
                      {tr(badge.nom)}
                    </Text>
                    <View style={[styles.niveauChip, { backgroundColor: badge.obtenu ? bg(nConf.bg) : bg('#F5F5F5') }]}>
                      <Text style={[styles.niveauChipText, { color: badge.obtenu ? nConf.color : fg('#8A8A8A') }]}>
                        {tr(badge.niveau)}
                      </Text>
                    </View>
                    {badge.obtenu
                      ? <Text style={styles.badgeDate}>✅ {formatDate(badge.dateObtention, { annee: true })}</Text>
                      : <Text style={styles.badgeReqis}>{t('{n} pts requis', { n: badge.pointsRequis })}</Text>
                    }
                  </View>
                );
              })}
            </View>
          </View>
        )}

      </ScrollView>
      <DefiModal visible={modal.visible} defi={modal.defi}
        onFermer={() => setModal({ visible: false, defi: null })} onEnregistrer={enregistrerDefi} />
    </SafeAreaView>
  );
}

const styles = themed(StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#FFFFFF' },
  scrollView:         { backgroundColor: '#FFFFFF' },
  scrollContent:      { paddingBottom: 24, paddingTop: 10 },
  loadingContainer:   { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText:        { marginTop: 12, color: '#6B6B6B', fontSize: 14 },

  header:             { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle:        { fontSize: 22, fontWeight: '700', color: '#0A0A0A' },
  refreshBtn:         { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFF4EE', alignItems: 'center', justifyContent: 'center' },

  profilCard:         { marginHorizontal: 16, marginTop: 14, borderRadius: 20, padding: 20, backgroundColor: '#0B1722', shadowColor: '#0B1722', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
  profilTop:          { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  profilLeft:         { flex: 1 },
  niveauBadge:        { flexDirection: 'row', alignItems: 'center', marginBottom: 8, backgroundColor: 'rgba(255,255,255,0.12)', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  niveauText:         { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  profilName:         { fontSize: 18, fontWeight: '700', color: '#FFFFFF', marginBottom: 3 },
  profilPoints:       { fontSize: 13, color: 'rgba(255,255,255,0.75)' },
  profilRight:        { alignItems: 'center' },
  streakBox:          { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 14, padding: 12, alignItems: 'center', width: 96 },
  streakValue:        { fontSize: 22, fontWeight: '700', color: '#FFFFFF', marginTop: 4 },
  streakLabel:        { fontSize: 10, color: 'rgba(255,255,255,0.6)', marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.5 },

  niveauProgress:     { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 12, padding: 14, marginBottom: 14 },
  niveauProgressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  niveauProgressLabel:  { fontSize: 12, color: 'rgba(255,255,255,0.75)', fontWeight: '600' },
  niveauProgressPct:    { fontSize: 12, color: '#FFFFFF', fontWeight: '700' },
  niveauProgressSub:    { fontSize: 11, color: 'rgba(255,255,255,0.6)', marginTop: 6, textAlign: 'right' },

  statsRow:           { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 12, padding: 12 },
  statItem:           { flex: 1, alignItems: 'center' },
  statValue:          { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  statLabel:          { fontSize: 10, color: 'rgba(255,255,255,0.65)', marginTop: 2, textAlign: 'center' },
  statSep:            { width: 1, backgroundColor: 'rgba(255,255,255,0.15)', marginHorizontal: 10 },

  tabsRow:            { flexDirection: 'row', backgroundColor: '#F8F8F8', marginHorizontal: 16, marginTop: 14, borderRadius: 14, padding: 4 },
  tab:                { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 10 },
  tabActive:          { backgroundColor: '#FF6B00' },
  tabText:            { fontSize: 13, fontWeight: '600', color: '#6B6B6B' },
  tabTextActive:      { color: '#fff' },

  section:            { paddingHorizontal: 16, paddingTop: 16 },

  defiCard:           { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#F0F0F0', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  defiTop:            { flexDirection: 'row', marginBottom: 12 },
  defiIconWrap:       { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  defiInfo:           { flex: 1 },
  defiTitre:          { fontSize: 14, fontWeight: '600', color: '#0A0A0A', marginBottom: 3 },
  defiDesc:           { fontSize: 12, color: '#6B6B6B', lineHeight: 18 },
  defiRight:          { alignItems: 'flex-end' },
  statutBadge:        { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  statutText:         { fontSize: 10, fontWeight: '700' },
  defiPoints:         { fontSize: 12, fontWeight: '700', color: '#FF6B00', marginTop: 8 },
  defiBottom:         { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  defiPct:            { fontSize: 11, color: '#6B6B6B' },
  defiEcheance:       { fontSize: 11, color: '#6B6B6B' },
  validerBtn:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FF6B00', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, marginTop: 10 },
  validerBtnText:     { fontSize: 13, fontWeight: '700', color: '#fff' },
  completedRow:       { flexDirection: 'row', alignItems: 'center', marginTop: 10, justifyContent: 'center' },
  completedText:      { fontSize: 13, color: '#00C48C', fontWeight: '700' },
  addBtn:             { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 14, paddingVertical: 14, marginBottom: 12, borderWidth: 1.5, borderColor: '#FF6B00', borderStyle: 'dashed' },
  addBtnText:         { fontSize: 14, fontWeight: '600', color: '#FF6B00' },
  vide:               { fontSize: 13, color: '#6B6B6B', textAlign: 'center', paddingVertical: 24 },
  actions:            { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 },
  actionBtn:          { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#F8F8F8' },
  actionText:         { fontSize: 12, fontWeight: '600', color: '#6B6B6B' },

  badgesGrid:         { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, paddingBottom: 14 },
  badgeCard:          { width: '47%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: '#F0F0F0', elevation: 0 },
  badgeCardLocked:    { opacity: 0.5 },
  badgeIconWrap:      { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, marginBottom: 10 },
  badgeNom:           { fontSize: 13, fontWeight: '600', color: '#0A0A0A', textAlign: 'center', marginBottom: 5 },
  badgeNomLocked:     { color: '#6B6B6B' },
  niveauChip:         { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, marginBottom: 5 },
  niveauChipText:     { fontSize: 11, fontWeight: '700' },
  badgeDate:          { fontSize: 10, color: '#00C48C', fontWeight: '600' },
  badgeReqis:         { fontSize: 10, color: '#6B6B6B' },

  progressTrack:      { height: 6, backgroundColor: '#F0F0F0', borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  progressFill:       { height: '100%', borderRadius: 3 },
}));