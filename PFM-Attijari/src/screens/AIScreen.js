import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView,
  ScrollView, TouchableOpacity, ActivityIndicator
} from 'react-native';
import { Ionicons } from '../components/Icon';
import { api } from '../services/api';
import { formatMontant, formatDate, formatNombre } from '../utils/format';
import CategoryIcon from '../components/CategoryIcon';

import { themed, bg, fg } from '../constants/theme';
import { t, tr } from '../i18n';
export default function AIScreen({ navigation }) {
  const [score, setScore]             = useState(null);
  const [solde, setSolde]             = useState(null);
  const [recommandations, setReco]    = useState(null);
  const [anomalies, setAnomalies]     = useState(null);  // null : service indisponible (ex. Docker)
  const [loading, setLoading]         = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
  try {
    setLoading(true);

    // Charge chaque requête séparément pour éviter qu'une erreur bloque tout
    let scoreData = null, soldeData = null, recoData = null;

    try {
      scoreData = await api.getScore();
    } catch (e) { console.error('Score erreur:', e); }

    try {
      soldeData = await api.getSolde(30);
    } catch (e) { console.error('Solde erreur:', e); }

    try {
      recoData = await api.getRecommandations();
    } catch (e) { console.error('Reco erreur:', e); }

    let anomaliesData = null;
    try {
      anomaliesData = await api.getAnomalies();
    } catch { /* route absente du backend Spring Boot : section masquée */ }
    setAnomalies(anomaliesData);

    setScore(scoreData);
    setSolde(soldeData);
    setReco(recoData);

  } catch (err) {
    console.error('Erreur AI:', err);
  } finally {
    setLoading(false);  // ← toujours arrêter le loading
  }
};

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#FF6B00" />
      <Text style={styles.loadingText}>{t("Analyse en cours...")}</Text>
    </View>
  );

  const scoreColor = score?.couleur || '#FF6B00';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { flex: 1 }]}>{t("Intelligence Financière")}</Text>
          <TouchableOpacity style={styles.refreshBtn} onPress={loadData}>
            <Ionicons name="refresh-outline" size={18} color="#FF6B00" />
          </TouchableOpacity>
        </View>

        {/* Score financier */}
        {score && (
          <View style={styles.scoreCard}>
            <View style={styles.scoreTop}>
              <View>
                <Text style={styles.scoreLabel}>{t("SCORE FINANCIER")}</Text>
                <Text style={styles.scoreNiveau}>{tr(score.niveau)}</Text>
              </View>
              <View style={[styles.scoreCircle, { borderColor: scoreColor }]}>
                <Text style={[styles.scoreValue, { color: scoreColor }]}>{score.score}</Text>
                <Text style={styles.scoreMax}>/100</Text>
              </View>
            </View>

            {/* Barre score */}
            <View style={styles.scoreTrack}>
              <View style={[styles.scoreFill, {
                width: `${score.score}%`,
                backgroundColor: scoreColor
              }]} />
            </View>

            {/* Détails score */}
            {score.details?.map((d, i) => (
              <View key={i} style={styles.scoreDetail}>
                <Text style={styles.scoreDetailLabel}>{tr(d.critere)}</Text>
                <View style={styles.scoreDetailRight}>
                  <Text style={styles.scoreDetailPts}>{d.points}/{d.max}</Text>
                  <View style={styles.scoreDetailTrack}>
                    <View style={[styles.scoreDetailFill, {
                      width: `${(d.points / d.max) * 100}%`,
                      backgroundColor: scoreColor
                    }]} />
                  </View>
                </View>
              </View>
            ))}

            {/* Conseils */}
            {score.conseils?.length > 0 && (
              <View style={styles.conseilsBox}>
                <Text style={styles.conseilsTitle}>{t("💡 Conseils pour améliorer votre score")}</Text>
                {score.conseils.map((c, i) => (
                  <Text key={i} style={styles.conseilText}>• {tr(c)}</Text>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Prévision de solde */}
        {solde && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("Prévision de solde")}</Text>
            <View style={styles.soldeCard}>
              <View style={styles.soldeRow}>
                <View style={styles.soldeItem}>
                  <Text style={styles.soldeLabel}>{t("Solde actuel")}</Text>
                  <Text style={styles.soldeValue}>{formatMontant(solde.solde_actuel, { devise: false })}</Text>
                  <Text style={styles.soldeCurrency}>{t("DT")}</Text>
                </View>
                <Ionicons name="arrow-forward" size={20} color="#6B6B6B" />
                <View style={styles.soldeItem}>
                  <Text style={styles.soldeLabel}>{t("Dans 30 jours")}</Text>
                  <Text style={[styles.soldeValue, {
                    color: solde.solde_prevu_30j > solde.solde_actuel ? fg('#047857') : fg('#C62828')
                  }]}>{formatMontant(solde.solde_prevu_30j, { devise: false })}</Text>
                  <Text style={styles.soldeCurrency}>{t("DT")}</Text>
                </View>
              </View>

              <View style={[styles.tendanceBadge, {
                backgroundColor: solde.tendance_generale === 'positive' ? bg('#E8FBF5') : bg('#FFEBEE')
              }]}>
                <Ionicons
                  name={solde.tendance_generale === 'positive' ? 'trending-up' : 'trending-down'}
                  size={16}
                  color={solde.tendance_generale === 'positive' ? '#00C48C' : '#FF4757'}
                />
                <Text style={[styles.tendanceText, {
                  color: solde.tendance_generale === 'positive' ? fg('#047857') : fg('#C62828')
                }]}>
                  {t(solde.tendance_generale === 'positive' ? 'Tendance positive' : 'Tendance négative')} — {' '}
                  {t('Variation prévue : {m}', { m: formatMontant(solde.variation_prevue, { signe: true }) })}
                </Text>
              </View>

              {/* Points de prévision */}
              {solde.predictions?.map((p, i) => (
                <View key={i} style={styles.predRow}>
                  <Text style={styles.predDate}>{t('Dans {n} jours ({d})', { n: p.jour, d: formatDate(p.date) })}</Text>
                  <Text style={[styles.predValue, {
                    color: p.solde_prevu > solde.solde_actuel ? fg('#047857') : fg('#C62828')
                  }]}>{formatMontant(p.solde_prevu)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Dépenses inhabituelles (Isolation Forest) */}
        {anomalies && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("Dépenses inhabituelles")}</Text>
            <Text style={styles.sectionSub}>{t("Détectées par l'IA en comparant chaque dépense à vos habitudes.")}</Text>
            {anomalies.length === 0 ? (
              <View style={[styles.anomalieOk, { backgroundColor: bg('#E8FBF5') }]}>
                <Ionicons name="shield-checkmark-outline" size={20} color={fg('#047857')} />
                <Text style={[styles.anomalieOkText, { color: fg('#047857') }]}>
                  {t("Aucune dépense inhabituelle : vos dépenses correspondent à vos habitudes.")}
                </Text>
              </View>
            ) : anomalies.map(a => (
              <View key={a.id} style={styles.anomalieCard}>
                <CategoryIcon category={a.category} size={16} />
                <View style={{ flex: 1 }}>
                  <View style={styles.anomalieHaut}>
                    <Text style={styles.anomalieMarchand} numberOfLines={1}>{a.merchant || tr(a.category)}</Text>
                    <Text style={styles.anomalieMontant}>{formatMontant(a.amount, { signe: true })}</Text>
                  </View>
                  <Text style={styles.anomalieMeta}>{tr(a.category)} • {formatDate(a.date, { annee: true })}</Text>
                  <View style={styles.anomalieBas}>
                    <View style={[styles.anomaliePill, { backgroundColor: bg('#FFF4E5') }]}>
                      <Ionicons name="alert-circle-outline" size={12} color={fg('#B45309')} />
                      <Text style={[styles.anomaliePillText, { color: fg('#B45309') }]}>{t("Inhabituel")}</Text>
                    </View>
                    <Text style={styles.anomalieDetail}>
                      {t('{x}× votre dépense habituelle ({m})', { x: formatNombre(a.fois, 1), m: formatMontant(a.montantHabituel) })}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Recommandations IA */}
        {recommandations?.recommandations && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("Recommandations IA")}</Text>
            {recommandations.recommandations.map((r, i) => (
              <View key={i} style={styles.recoCard}>
                <View style={styles.recoLeft}>
                  <View style={[styles.recoIconWrap, {
                    backgroundColor: r.impact === 'élevé' ? bg('#FFEBEE') : r.impact === 'moyen' ? bg('#FFF4EE') : bg('#E8FBF5')
                  }]}>
                    <Ionicons
                      name={r.icone || 'bulb-outline'}
                      size={20}
                      color={r.impact === 'élevé' ? '#FF4757' : r.impact === 'moyen' ? '#FF6B00' : '#00C48C'}
                    />
                  </View>
                </View>
                <View style={styles.recoContent}>
                  <View style={styles.recoHeader}>
                    <Text style={styles.recoTitre}>{tr(r.titre)}</Text>
                    <View style={[styles.impactBadge, {
                      backgroundColor: r.impact === 'élevé' ? bg('#FFEBEE') : r.impact === 'moyen' ? bg('#FFF4EE') : bg('#E8FBF5')
                    }]}>
                      <Text style={[styles.impactText, {
                        color: r.impact === 'élevé' ? fg('#FF4757') : r.impact === 'moyen' ? fg('#FF6B00') : fg('#00C48C')
                      }]}>{tr(r.impact)}</Text>
                    </View>
                  </View>
                  <Text style={styles.recoDesc}>{tr(r.description)}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Bouton Chat IA */}
        <TouchableOpacity
          style={styles.chatBtn}
          onPress={() => navigation.navigate('Chat')}
        >
          <View style={styles.chatBtnLeft}>
            <View style={styles.chatBtnIcon}>
              <Ionicons name="chatbubble-ellipses" size={22} color="#fff" />
            </View>
            <View>
              <Text style={styles.chatBtnTitle}>{t("Assistant Financier IA")}</Text>
              <Text style={styles.chatBtnSub}>{t("Posez vos questions financières")}</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#FF6B00" />
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themed(StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer:   { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText:        { marginTop: 12, color: '#6B6B6B', fontSize: 14 },

  header:             { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle:        { fontSize: 22, fontWeight: '700', color: '#0A0A0A' },
  refreshBtn:         { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFF4EE', alignItems: 'center', justifyContent: 'center' },

  // Score
  scoreCard:          { marginHorizontal: 16, backgroundColor: '#0A0A0A', borderRadius: 20, padding: 20, marginBottom: 8 },
  scoreTop:           { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  scoreLabel:         { fontSize: 10, color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 4 },
  scoreNiveau:        { fontSize: 18, fontWeight: '700', color: '#fff' },
  scoreCircle:        { width: 70, height: 70, borderRadius: 35, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  scoreValue:         { fontSize: 24, fontWeight: '800' },
  scoreMax:           { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  scoreTrack:         { height: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 3, marginBottom: 16, overflow: 'hidden' },
  scoreFill:          { height: '100%', borderRadius: 3 },
  scoreDetail:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  scoreDetailLabel:   { fontSize: 12, color: 'rgba(255,255,255,0.6)', flex: 1 },
  scoreDetailRight:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
  scoreDetailPts:     { fontSize: 12, fontWeight: '700', color: '#fff', width: 35, textAlign: 'right' },
  scoreDetailTrack:   { width: 60, height: 4, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 2, overflow: 'hidden' },
  scoreDetailFill:    { height: '100%', borderRadius: 2 },
  conseilsBox:        { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  conseilsTitle:      { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.7)', marginBottom: 8 },
  conseilText:        { fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 18, marginBottom: 4 },

  // Section
  section:            { paddingHorizontal: 16, marginTop: 16 },
  sectionTitle:       { fontSize: 16, fontWeight: '700', color: '#0A0A0A', marginBottom: 12 },

  // Solde
  soldeCard:          { backgroundColor: '#F8F8F8', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#F0F0F0' },
  soldeRow:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginBottom: 14 },
  soldeItem:          { alignItems: 'center' },
  soldeLabel:         { fontSize: 11, color: '#6B6B6B', marginBottom: 6 },
  soldeValue:         { fontSize: 20, fontWeight: '700', color: '#0A0A0A' },
  soldeCurrency:      { fontSize: 11, color: '#6B6B6B', marginTop: 2 },
  tendanceBadge:      { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, padding: 10, marginBottom: 12 },
  tendanceText:       { fontSize: 12, fontWeight: '600', flex: 1 },
  predRow:            { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#F0F0F0' },
  predDate:           { fontSize: 12, color: '#6B6B6B' },
  predValue:          { fontSize: 13, fontWeight: '700' },

  // Dépenses inhabituelles
  sectionSub:         { fontSize: 12, color: '#6B6B6B', marginTop: -8, marginBottom: 12 },
  anomalieOk:         { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, padding: 14 },
  anomalieOkText:     { flex: 1, fontSize: 13, fontWeight: '600' },
  anomalieCard:       { flexDirection: 'row', gap: 12, backgroundColor: '#F8F8F8', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#F0F0F0' },
  anomalieHaut:       { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  anomalieMarchand:   { flex: 1, fontSize: 14, fontWeight: '700', color: '#0A0A0A' },
  anomalieMontant:    { fontSize: 14, fontWeight: '700', color: '#C62828' },
  anomalieMeta:       { fontSize: 12, color: '#6B6B6B', marginTop: 2 },
  anomalieBas:        { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  anomaliePill:       { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  anomaliePillText:   { fontSize: 11, fontWeight: '700' },
  anomalieDetail:     { fontSize: 12, color: '#6B6B6B' },

  // Recommandations
  recoCard:           { flexDirection: 'row', backgroundColor: '#F8F8F8', borderRadius: 14, padding: 14, marginBottom: 10, gap: 12, borderWidth: 1, borderColor: '#F0F0F0' },
  recoLeft:           {},
  recoIconWrap:       { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  recoContent:        { flex: 1 },
  recoHeader:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
  recoTitre:          { fontSize: 13, fontWeight: '700', color: '#0A0A0A', flex: 1 },
  impactBadge:        { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  impactText:         { fontSize: 10, fontWeight: '700' },
  recoDesc:           { fontSize: 12, color: '#666', lineHeight: 17 },

  // Chat button
  chatBtn:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16, marginTop: 16, marginBottom: 30, backgroundColor: '#FFF4EE', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#FFE0CC' },
  chatBtnLeft:        { flexDirection: 'row', alignItems: 'center', gap: 14 },
  chatBtnIcon:        { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center' },
  chatBtnTitle:       { fontSize: 15, fontWeight: '700', color: '#0A0A0A', marginBottom: 2 },
  chatBtnSub:         { fontSize: 12, color: '#6B6B6B' },
}));