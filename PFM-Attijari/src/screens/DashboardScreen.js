import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView,
  ScrollView, TouchableOpacity,
  ActivityIndicator, Modal
} from 'react-native';
import { Ionicons } from '../components/Icon';
import { CATEGORY_CONFIG } from '../constants/categories';
import CategoryIcon from '../components/CategoryIcon';
import { api } from '../services/api';
import ErrorState from '../components/ErrorState';
import { formatMontant, formatNombre, formatDate } from '../utils/format';
import { ChartCard, StatTiles, SpendingBars, TopMerchants, BudgetUsage } from '../components/DashboardCharts';
import { themed, bd, bg, fg } from '../constants/theme';
import { t, tr } from '../i18n';
const MOIS_COURTS = ['Janv','Févr','Mars','Avr','Mai','Juin','Juil','Août','Sept','Oct','Nov','Déc'];
const JOUR_MS = 24 * 60 * 60 * 1000;
// Date locale « AAAA-MM-JJ » sans décalage de fuseau.
const isoJour = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseJour = iso => { const [y, m, j] = String(iso).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, j); };

const MOIS_NOMS = [
  'Janvier','Février','Mars','Avril','Mai','Juin',
  'Juillet','Août','Septembre','Octobre','Novembre','Décembre'
];

export default function DashboardScreen() {
  const [selectedPeriod, setSelectedPeriod] = useState('Mois');
  const [transactions, setTransactions]     = useState([]);
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState(false);
  const [budgets, setBudgets]               = useState([]);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [selectedYear, setSelectedYear]     = useState(2026);
  const [selectedMonth, setSelectedMonth]   = useState(5); // 0-indexé (5 = Juin)
  const periods = ['Semaine', 'Mois', 'Année'];

  useEffect(() => { loadData(); }, []);

  // Budgets du mois choisi (affichés seulement en vue « Mois »).
  const moisCle = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
  useEffect(() => {
    if (selectedPeriod !== 'Mois') return;
    let annule = false;
    api.getBudgetProgression(moisCle)
      .then(b => { if (!annule) setBudgets(Array.isArray(b) ? b : []); })
      .catch(() => { if (!annule) setBudgets([]); });
    return () => { annule = true; };
  }, [moisCle, selectedPeriod]);

  // Référence de la vue « Semaine » : la dernière opération connue
  // (les données de démonstration sont en juin 2026, pas à la date du jour).
  const dateRef = useMemo(() => {
    if (!transactions.length) return new Date();
    return transactions.map(t => parseJour(t.date)).reduce((a, b) => (b > a ? b : a));
  }, [transactions]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(false);
      const txData = await api.getTransactions();
      setTransactions(Array.isArray(txData) ? txData : []);
    } catch (err) { console.error(err); setError(true); }
    finally { setLoading(false); }
  };

  // Filtre les transactions selon la période sélectionnée
  const filteredTransactions = useMemo(() => {
    if (!transactions.length) return [];
    return transactions.filter(t => {
      const date = parseJour(t.date);
      if (selectedPeriod === 'Semaine') {
        const diff = Math.round((dateRef - date) / JOUR_MS);
        return diff >= 0 && diff < 7;
      }
      if (selectedPeriod === 'Mois') {
        return date.getMonth() === selectedMonth && date.getFullYear() === selectedYear;
      }
      if (selectedPeriod === 'Année') {
        return date.getFullYear() === selectedYear;
      }
      return true;
    });
  }, [transactions, selectedPeriod, selectedMonth, selectedYear, dateRef]);

  const depenses = filteredTransactions.filter(t => t.amount < 0);
  const revenus  = filteredTransactions.filter(t => t.amount > 0);
  const totalDepenses = depenses.reduce((s, t) => s + Math.abs(t.amount), 0);
  const totalRevenus  = revenus.reduce((s, t) => s + t.amount, 0);
  const tauxEpargne   = totalRevenus > 0
    ? (((totalRevenus - totalDepenses) / totalRevenus) * 100).toFixed(0) : '0';

  const parCategorie = depenses.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + Math.abs(t.amount);
    return acc;
  }, {});

  const sortedCategories = Object.entries(parCategorie).sort((a, b) => b[1] - a[1]);

  // ── Série du graphique : par jour (semaine, mois) ou par mois (année) ──
  const parJour = depenses.reduce((acc, t) => {
    const k = String(t.date).slice(0, 10);
    acc[k] = (acc[k] || 0) + Math.abs(t.amount);
    return acc;
  }, {});
  let serie = [];
  if (selectedPeriod === 'Année') {
    serie = MOIS_COURTS.map((m, i) => {
      const prefixe = `${selectedYear}-${String(i + 1).padStart(2, '0')}`;
      const total = Object.entries(parJour).filter(([k]) => k.startsWith(prefixe)).reduce((s, [, v]) => s + v, 0);
      return { key: prefixe, label: t(m).charAt(0), value: total, titre: `${t(MOIS_NOMS[i])} ${selectedYear}` };
    });
  } else {
    const debut = selectedPeriod === 'Semaine'
      ? new Date(dateRef.getTime() - 6 * JOUR_MS)
      : new Date(selectedYear, selectedMonth, 1);
    const nbJours = selectedPeriod === 'Semaine' ? 7 : new Date(selectedYear, selectedMonth + 1, 0).getDate();
    for (let i = 0; i < nbJours; i++) {
      const d = new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + i);
      const k = isoJour(d);
      serie.push({ key: k, label: String(d.getDate()), value: parJour[k] || 0, titre: formatDate(k, { annee: true }) });
    }
  }

  // ── Chiffres clés ──
  const nbJoursPeriode = serie.length * (selectedPeriod === 'Année' ? 30.4 : 1);
  const plusGrosse = depenses.reduce((m, t) => (!m || Math.abs(t.amount) > Math.abs(m.amount) ? t : m), null);
  const statItems = [
    { icon: 'calendar-outline', label: t(selectedPeriod === 'Année' ? 'Moyenne / mois' : 'Moyenne / jour'),
      valeur: formatMontant(selectedPeriod === 'Année' ? totalDepenses / 12 : totalDepenses / Math.max(nbJoursPeriode, 1)) },
    { icon: 'trending-up-outline', label: t('Plus grosse dépense'),
      valeur: plusGrosse ? formatMontant(Math.abs(plusGrosse.amount)) : '—',
      detail: plusGrosse ? plusGrosse.merchant : undefined },
    { icon: 'receipt-outline', label: t('Opérations'), valeur: String(depenses.length),
      detail: depenses.length ? t('{m} en moy.', { m: formatMontant(totalDepenses / depenses.length) }) : undefined },
  ];

  // ── Principaux marchands ──
  const marchands = Object.values(depenses.reduce((acc, t) => {
    const k = t.merchant;
    acc[k] = acc[k] || { nom: k, categorie: t.category, total: 0, nb: 0 };
    acc[k].total += Math.abs(t.amount);
    acc[k].nb += 1;
    return acc;
  }, {})).sort((a, b) => b.total - a.total).slice(0, 5);

  const periodLabel = selectedPeriod === 'Semaine'
    ? t('Du {a} au {b}', { a: formatDate(isoJour(new Date(dateRef.getTime() - 6 * JOUR_MS))), b: formatDate(isoJour(dateRef)) })
    : selectedPeriod === 'Mois'
    ? `${t(MOIS_NOMS[selectedMonth])} ${selectedYear}`
    : t('Année {a}', { a: selectedYear });

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#FF6B00" />
    </View>
  );

  if (error) return <ErrorState onRetry={loadData} />;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t("Tableau de bord")}</Text>
          <TouchableOpacity
            style={styles.datePicker}
            onPress={() => setShowMonthPicker(true)}
          >
            <Text style={styles.datePickerText}>{periodLabel}</Text>
            <Ionicons name="chevron-down" size={14} color="#FF6B00" />
          </TouchableOpacity>
        </View>

        {/* Période */}
        <View style={styles.periodWrap}>
          <View style={styles.periodRow}>
            {periods.map(p => (
              <TouchableOpacity
                key={p}
                style={[styles.periodBtn, selectedPeriod === p && styles.periodBtnActive]}
                onPress={() => setSelectedPeriod(p)}
              >
                <Text style={[styles.periodText, selectedPeriod === p && styles.periodTextActive]}>
                  {t(p)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Résumé période */}
        <View style={styles.periodSummary}>
          <Text style={styles.periodSummaryText}>
            {t('{n} opération(s) sur la période', { n: filteredTransactions.length })}
          </Text>
        </View>

        {/* KPI */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { borderTopColor: bd('#FF4757') }]}>
            <View style={[styles.kpiIconWrap, { backgroundColor: bg('#FFEBEE') }]}>
              <Ionicons name="arrow-up-outline" size={18} color="#FF4757" />
            </View>
            <Text style={styles.kpiLabel}>{t("Dépenses")}</Text>
            <Text style={[styles.kpiValue, { color: fg('#C62828') }]} numberOfLines={1} adjustsFontSizeToFit>{formatNombre(totalDepenses, 0)}</Text>
            <Text style={styles.kpiCurrency}>{t("DT")}</Text>
          </View>
          <View style={[styles.kpiCard, { borderTopColor: bd('#00C48C') }]}>
            <View style={[styles.kpiIconWrap, { backgroundColor: bg('#E8FBF5') }]}>
              <Ionicons name="arrow-down-outline" size={18} color="#00C48C" />
            </View>
            <Text style={styles.kpiLabel}>{t("Revenus")}</Text>
            <Text style={[styles.kpiValue, { color: fg('#047857') }]} numberOfLines={1} adjustsFontSizeToFit>{formatNombre(totalRevenus, 0)}</Text>
            <Text style={styles.kpiCurrency}>{t("DT")}</Text>
          </View>
          <View style={[styles.kpiCard, { borderTopColor: bd('#FF6B00') }]}>
            <View style={[styles.kpiIconWrap, { backgroundColor: bg('#FFF4EE') }]}>
              <Ionicons name="wallet-outline" size={18} color="#FF6B00" />
            </View>
            <Text style={styles.kpiLabel}>{t("Épargne")}</Text>
            <Text style={[styles.kpiValue, { color: fg('#B84A00') }]}>{totalRevenus > 0 ? `${tauxEpargne} %` : '—'}</Text>
            <Text style={styles.kpiCurrency}>{t(totalRevenus > 0 ? 'du revenu' : 'aucun revenu')}</Text>
          </View>
        </View>

        {/* Chiffres clés */}
        {depenses.length > 0 && <StatTiles items={statItems} />}

        {/* Évolution des dépenses */}
        <ChartCard
          titre={t(selectedPeriod === 'Année' ? 'Dépenses par mois' : 'Dépenses par jour')}
          sousTitre={periodLabel}
        >
          <SpendingBars data={serie} labelEvery={serie.length > 12 ? 5 : 1} />
        </ChartCard>

        {/* Répartition : barres triées (plus lisibles qu'un camembert) */}
        {sortedCategories.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="bar-chart-outline" size={40} color="#C4C4C4" />
            <Text style={styles.emptyText}>{t("Aucune dépense sur cette période")}</Text>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t("Répartition des dépenses")}</Text>
            <Text style={styles.cardSub}>{t("Du plus gros poste au plus petit")}</Text>
            {sortedCategories.map(([cat, total]) => {
              const pct = totalDepenses > 0 ? Math.round((total / totalDepenses) * 100) : 0;
              const config = CATEGORY_CONFIG[cat] || CATEGORY_CONFIG['Autres'];
              return (
                <View key={cat} style={styles.catRow}>
                  <CategoryIcon category={cat} size={16} />
                  <View style={styles.catInfo}>
                    <View style={styles.catTopRow}>
                      <Text style={styles.catName}>{tr(cat)}</Text>
                      <Text style={styles.catAmount}>{formatMontant(total)}</Text>
                    </View>
                    <View style={styles.barBg}>
                      <View style={[styles.barFill, {
                        width: `${pct}%`,
                        backgroundColor: config.color
                      }]} />
                    </View>
                    <Text style={styles.catPct}>{pct} % des dépenses</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Principaux marchands */}
        {marchands.length > 0 && (
          <ChartCard titre={t("Où part votre argent")} sousTitre={t("Vos 5 principaux marchands")}>
            <TopMerchants rows={marchands} />
          </ChartCard>
        )}

        {/* Budgets du mois */}
        {selectedPeriod === 'Mois' && budgets.length > 0 && (
          <ChartCard titre={t("Budgets du mois")} sousTitre={t("Dépensé par rapport au plafond, du plus consommé au moins consommé")}>
            <BudgetUsage budgets={budgets} />
          </ChartCard>
        )}

      </ScrollView>

      {/* Month Picker Modal */}
      <Modal visible={showMonthPicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("Choisir une période")}</Text>
              <TouchableOpacity onPress={() => setShowMonthPicker(false)}>
                <Ionicons name="close" size={24} color="#6B6B6B" />
              </TouchableOpacity>
            </View>

            {/* Sélecteur année */}
            <View style={styles.yearRow}>
              <TouchableOpacity
                style={styles.yearBtn}
                onPress={() => setSelectedYear(y => y - 1)}
              >
                <Ionicons name="chevron-back" size={20} color="#FF6B00" />
              </TouchableOpacity>
              <Text style={styles.yearText}>{selectedYear}</Text>
              <TouchableOpacity
                style={styles.yearBtn}
                onPress={() => setSelectedYear(y => y + 1)}
              >
                <Ionicons name="chevron-forward" size={20} color="#FF6B00" />
              </TouchableOpacity>
            </View>

            {/* Grille mois */}
            <View style={styles.monthGrid}>
              {MOIS_NOMS.map((m, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.monthBtn, selectedMonth === i && styles.monthBtnActive]}
                  onPress={() => {
                    setSelectedMonth(i);
                    setSelectedPeriod('Mois');
                    setShowMonthPicker(false);
                  }}
                >
                  <Text style={[styles.monthText, selectedMonth === i && styles.monthTextActive]}>
                    {t(m).slice(0, 3)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={() => setShowMonthPicker(false)}
            >
              <Text style={styles.confirmBtnText}>{t("Confirmer")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = themed(StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer:   { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header:             { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle:        { fontSize: 22, fontWeight: '700', color: '#0A0A0A' },
  datePicker:         { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFF4EE', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  datePickerText:     { fontSize: 13, color: '#B84A00', fontWeight: '600' },

  periodWrap:         { paddingHorizontal: 16, paddingBottom: 8, backgroundColor: '#FFFFFF' },
  periodRow:          { flexDirection: 'row', backgroundColor: '#F8F8F8', borderRadius: 12, padding: 3 },
  periodBtn:          { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 10 },
  periodBtnActive:    { backgroundColor: '#FF6B00' },
  periodText:         { fontSize: 13, fontWeight: '600', color: '#6B6B6B' },
  periodTextActive:   { color: '#FFFFFF' },

  periodSummary:      { paddingHorizontal: 20, paddingBottom: 8 },
  periodSummaryText:  { fontSize: 13, color: '#6B6B6B' },

  kpiRow:             { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginBottom: 12 },
  kpiCard:            { flex: 1, backgroundColor: '#F8F8F8', borderRadius: 16, padding: 12, alignItems: 'center', borderTopWidth: 2, elevation: 0 },
  kpiIconWrap:        { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  kpiLabel:           { fontSize: 12, color: '#6B6B6B', marginBottom: 4, textAlign: 'center', fontWeight: '500' },
  kpiValue:           { fontSize: 18, fontWeight: '700' },
  kpiCurrency:        { fontSize: 12, color: '#6B6B6B', marginTop: 2 },

  card:               { backgroundColor: '#FFFFFF', marginHorizontal: 16, marginBottom: 12, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#F0F0F0' },
  cardTitle:          { fontSize: 16, fontWeight: '700', color: '#0A0A0A', marginBottom: 2 },
  cardSub:            { fontSize: 13, color: '#6B6B6B', marginBottom: 16 },
  emptyCard:          { marginHorizontal: 16, marginBottom: 12, padding: 30, alignItems: 'center', backgroundColor: '#F8F8F8', borderRadius: 16 },
  emptyText:          { fontSize: 13, color: '#6B6B6B', marginTop: 10 },

  catRow:             { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  catInfo:            { flex: 1 },
  catTopRow:          { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  catName:            { fontSize: 14, fontWeight: '600', color: '#0A0A0A' },
  catAmount:          { fontSize: 14, fontWeight: '700', color: '#0A0A0A' },
  barBg:              { height: 8, overflow: 'hidden', backgroundColor: '#F0F0F0', borderRadius: 3, marginBottom: 3 },
  barFill:            { height: 8, borderRadius: 4 },
  catPct:             { fontSize: 12, color: '#6B6B6B' },

  // Modal
  modalOverlay:       { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard:          { backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  modalHeader:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle:         { fontSize: 18, fontWeight: '700', color: '#0A0A0A' },
  yearRow:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, marginBottom: 20 },
  yearBtn:            { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFF4EE', alignItems: 'center', justifyContent: 'center' },
  yearText:           { fontSize: 20, fontWeight: '700', color: '#0A0A0A' },
  monthGrid:          { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  monthBtn:           { width: '22%', paddingVertical: 10, borderRadius: 12, backgroundColor: '#F8F8F8', alignItems: 'center' },
  monthBtnActive:     { backgroundColor: '#FF6B00' },
  monthText:          { fontSize: 13, fontWeight: '600', color: '#666' },
  monthTextActive:    { color: '#FFFFFF' },
  confirmBtn:         { backgroundColor: '#FF6B00', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  confirmBtnText:     { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
}));