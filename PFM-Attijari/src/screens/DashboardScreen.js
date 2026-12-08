import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView,
  ScrollView, TouchableOpacity, Dimensions,
  ActivityIndicator, Modal
} from 'react-native';
import { PieChart } from 'react-native-chart-kit';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, CATEGORY_CONFIG } from '../constants/categories';
import CategoryIcon from '../components/CategoryIcon';
import { api } from '../services/api';

const screenWidth = Dimensions.get('window').width;

const MOIS_NOMS = [
  'Janvier','Février','Mars','Avril','Mai','Juin',
  'Juillet','Août','Septembre','Octobre','Novembre','Décembre'
];

export default function DashboardScreen() {
  const [selectedPeriod, setSelectedPeriod] = useState('Mois');
  const [transactions, setTransactions]     = useState([]);
  const [loading, setLoading]               = useState(true);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [selectedYear, setSelectedYear]     = useState(2026);
  const [selectedMonth, setSelectedMonth]   = useState(5); // 0-indexé (5 = Juin)
  const periods = ['Semaine', 'Mois', 'Année'];

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const txData = await api.getTransactions();
      setTransactions(Array.isArray(txData) ? txData : []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  // Filtre les transactions selon la période sélectionnée
  const filteredTransactions = useMemo(() => {
    if (!transactions.length) return [];
    const now = new Date();

    return transactions.filter(t => {
      const date = new Date(t.date);
      if (selectedPeriod === 'Semaine') {
        const diff = (now - date) / (1000 * 60 * 60 * 24);
        return diff <= 7;
      }
      if (selectedPeriod === 'Mois') {
        return date.getMonth() === selectedMonth && date.getFullYear() === selectedYear;
      }
      if (selectedPeriod === 'Année') {
        return date.getFullYear() === selectedYear;
      }
      return true;
    });
  }, [transactions, selectedPeriod, selectedMonth, selectedYear]);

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

  const pieData = Object.entries(parCategorie).map(([cat, total]) => ({
    name: cat,
    population: parseFloat(total.toFixed(2)),
    color: CATEGORY_CONFIG[cat]?.color || '#9E9E9E',
    legendFontColor: '#666',
    legendFontSize: 11,
  }));

  const sortedCategories = Object.entries(parCategorie).sort((a, b) => b[1] - a[1]);

  const periodLabel = selectedPeriod === 'Semaine'
    ? '7 derniers jours'
    : selectedPeriod === 'Mois'
    ? `${MOIS_NOMS[selectedMonth]} ${selectedYear}`
    : `Année ${selectedYear}`;

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#FF6B00" />
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Tableau de bord</Text>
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
                  {p}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Résumé période */}
        <View style={styles.periodSummary}>
          <Text style={styles.periodSummaryText}>
            {filteredTransactions.length} transaction(s) sur {periodLabel}
          </Text>
        </View>

        {/* KPI */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { borderTopColor: '#FF4757' }]}>
            <View style={[styles.kpiIconWrap, { backgroundColor: '#FFEBEE' }]}>
              <Ionicons name="arrow-up-outline" size={18} color="#FF4757" />
            </View>
            <Text style={styles.kpiLabel}>Dépenses</Text>
            <Text style={[styles.kpiValue, { color: '#FF4757' }]}>{totalDepenses.toFixed(0)}</Text>
            <Text style={styles.kpiCurrency}>TND</Text>
          </View>
          <View style={[styles.kpiCard, { borderTopColor: '#00C48C' }]}>
            <View style={[styles.kpiIconWrap, { backgroundColor: '#E8FBF5' }]}>
              <Ionicons name="arrow-down-outline" size={18} color="#00C48C" />
            </View>
            <Text style={styles.kpiLabel}>Revenus</Text>
            <Text style={[styles.kpiValue, { color: '#00C48C' }]}>{totalRevenus.toFixed(0)}</Text>
            <Text style={styles.kpiCurrency}>TND</Text>
          </View>
          <View style={[styles.kpiCard, { borderTopColor: '#FF6B00' }]}>
            <View style={[styles.kpiIconWrap, { backgroundColor: '#FFF4EE' }]}>
              <Ionicons name="wallet-outline" size={18} color="#FF6B00" />
            </View>
            <Text style={styles.kpiLabel}>Épargne</Text>
            <Text style={[styles.kpiValue, { color: '#FF6B00' }]}>{tauxEpargne}%</Text>
            <Text style={styles.kpiCurrency}>du revenu</Text>
          </View>
        </View>

        {/* Camembert */}
        {pieData.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Répartition des dépenses</Text>
            <PieChart
              data={pieData}
              width={screenWidth - 48}
              height={180}
              chartConfig={{ color: (opacity = 1) => `rgba(0,0,0,${opacity})` }}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="10"
              absolute={false}
            />
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons name="pie-chart-outline" size={40} color="#DDD" />
            <Text style={styles.emptyText}>Aucune dépense sur cette période</Text>
          </View>
        )}

        {/* Détail catégories */}
        {sortedCategories.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Détail par catégorie</Text>
            {sortedCategories.map(([cat, total]) => {
              const pct = totalDepenses > 0 ? ((total / totalDepenses) * 100).toFixed(1) : 0;
              const config = CATEGORY_CONFIG[cat] || CATEGORY_CONFIG['Autres'];
              return (
                <View key={cat} style={styles.catRow}>
                  <CategoryIcon category={cat} size={16} />
                  <View style={styles.catInfo}>
                    <View style={styles.catTopRow}>
                      <Text style={styles.catName}>{cat}</Text>
                      <Text style={styles.catAmount}>{total.toFixed(3)} TND</Text>
                    </View>
                    <View style={styles.barBg}>
                      <View style={[styles.barFill, {
                        width: `${pct}%`,
                        backgroundColor: config.color
                      }]} />
                    </View>
                    <Text style={styles.catPct}>{pct}%</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

      </ScrollView>

      {/* Month Picker Modal */}
      <Modal visible={showMonthPicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choisir une période</Text>
              <TouchableOpacity onPress={() => setShowMonthPicker(false)}>
                <Ionicons name="close" size={24} color="#999" />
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
                    {m.slice(0, 3)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={() => setShowMonthPicker(false)}
            >
              <Text style={styles.confirmBtnText}>Confirmer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer:   { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header:             { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle:        { fontSize: 22, fontWeight: '700', color: '#0A0A0A' },
  datePicker:         { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFF4EE', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  datePickerText:     { fontSize: 13, color: '#FF6B00', fontWeight: '600' },

  periodWrap:         { paddingHorizontal: 16, paddingBottom: 8, backgroundColor: '#FFFFFF' },
  periodRow:          { flexDirection: 'row', backgroundColor: '#F8F8F8', borderRadius: 12, padding: 3 },
  periodBtn:          { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 10 },
  periodBtnActive:    { backgroundColor: '#FF6B00' },
  periodText:         { fontSize: 13, fontWeight: '600', color: '#999' },
  periodTextActive:   { color: '#FFFFFF' },

  periodSummary:      { paddingHorizontal: 20, paddingBottom: 8 },
  periodSummaryText:  { fontSize: 12, color: '#999' },

  kpiRow:             { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginBottom: 12 },
  kpiCard:            { flex: 1, backgroundColor: '#F8F8F8', borderRadius: 16, padding: 12, alignItems: 'center', borderTopWidth: 2, elevation: 0 },
  kpiIconWrap:        { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  kpiLabel:           { fontSize: 10, color: '#999', marginBottom: 4, textAlign: 'center', fontWeight: '500' },
  kpiValue:           { fontSize: 16, fontWeight: '700' },
  kpiCurrency:        { fontSize: 10, color: '#999', marginTop: 2 },

  card:               { backgroundColor: '#FFFFFF', marginHorizontal: 16, marginBottom: 12, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#F0F0F0' },
  cardTitle:          { fontSize: 15, fontWeight: '700', color: '#0A0A0A', marginBottom: 14 },
  emptyCard:          { marginHorizontal: 16, marginBottom: 12, padding: 30, alignItems: 'center', backgroundColor: '#F8F8F8', borderRadius: 16 },
  emptyText:          { fontSize: 13, color: '#CCC', marginTop: 10 },

  catRow:             { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  catInfo:            { flex: 1 },
  catTopRow:          { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  catName:            { fontSize: 13, fontWeight: '600', color: '#0A0A0A' },
  catAmount:          { fontSize: 13, fontWeight: '700', color: '#0A0A0A' },
  barBg:              { height: 5, backgroundColor: '#F0F0F0', borderRadius: 3, marginBottom: 3 },
  barFill:            { height: 5, borderRadius: 3 },
  catPct:             { fontSize: 11, color: '#999' },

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
});