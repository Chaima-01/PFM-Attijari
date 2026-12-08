import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView,
  ScrollView, ActivityIndicator, TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/categories';
import { api } from '../services/api';

export default function InsightsScreen() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading]           = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const txData = await api.getTransactions();
      setTransactions(txData);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const depenses      = transactions.filter(t => t.amount < 0);
  const revenus       = transactions.filter(t => t.amount > 0);
  const totalDepenses = depenses.reduce((s, t) => s + Math.abs(t.amount), 0);
  const totalRevenus  = revenus.reduce((s, t) => s + t.amount, 0);
  const solde         = totalRevenus - totalDepenses;
  const tauxDepense   = totalRevenus > 0 ? ((totalDepenses / totalRevenus) * 100).toFixed(0) : '0';

  const parCategorie  = depenses.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + Math.abs(t.amount);
    return acc;
  }, {});

  const topCat       = Object.entries(parCategorie).sort((a, b) => b[1] - a[1])[0];
  const abonnements  = transactions.filter(t => t.category === 'Abonnements');
  const totalAbo     = abonnements.reduce((s, t) => s + Math.abs(t.amount), 0);
  const doublons     = depenses.filter((t, i, arr) =>
    arr.findIndex(x => x.merchant === t.merchant && x.date === t.date && x.id !== t.id) !== -1
  );

  const INSIGHTS = [
    {
      id: '1', icon: 'trophy-outline',
      bg: '#FFF8E1', iconColor: '#F57C00', border: '#FFE082',
      title: 'Top dépense du mois',
      text: topCat ? `"${topCat[0]}" est votre poste le plus élevé avec ${topCat[1].toFixed(3)} TND.` : '—',
    },
    {
      id: '2',
      icon: tauxDepense > 80 ? 'alert-circle-outline' : 'checkmark-circle-outline',
      bg: tauxDepense > 80 ? '#FFEBEE' : '#E8F5E9',
      iconColor: tauxDepense > 80 ? '#CC0000' : '#2E7D32',
      border: tauxDepense > 80 ? '#FFCDD2' : '#C8E6C9',
      title: 'Taux de dépense',
      text: `Vous avez consommé ${tauxDepense}% de vos revenus. ${Number(tauxDepense) > 80 ? 'Budget serré ce mois-ci !' : 'Bonne maîtrise budgétaire !'}`,
    },
    {
      id: '3', icon: 'repeat-outline',
      bg: '#F3E5F5', iconColor: '#8E24AA', border: '#E1BEE7',
      title: 'Abonnements détectés',
      text: `${abonnements.length} prélèvement(s) récurrent(s) pour ${totalAbo.toFixed(3)} TND ce mois.`,
    },
    {
      id: '4',
      icon: solde > 0 ? 'trending-up-outline' : 'trending-down-outline',
      bg: solde > 0 ? '#E8F5E9' : '#FFEBEE',
      iconColor: solde > 0 ? '#2E7D32' : '#CC0000',
      border: solde > 0 ? '#C8E6C9' : '#FFCDD2',
      title: 'Solde net du mois',
      text: `Solde net : ${solde.toFixed(3)} TND. ${solde > 0 ? 'Vous êtes en positif ' : 'Dépenses supérieures aux revenus.'}`,
    },
    {
      id: '5',
      icon: doublons.length > 0 ? 'warning-outline' : 'shield-checkmark-outline',
      bg: doublons.length > 0 ? '#FFF3E0' : '#E8F5E9',
      iconColor: doublons.length > 0 ? '#F57C00' : '#2E7D32',
      border: doublons.length > 0 ? '#FFE0B2' : '#C8E6C9',
      title: 'Détection d\'anomalies',
      text: doublons.length > 0
        ? `${doublons.length} transaction(s) inhabituelle(s) détectée(s). Vérifiez vos relevés.`
        : 'Aucune anomalie détectée ce mois. Tout semble en ordre.',
    },
  ];

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loadingText}>Chargement...</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Insights</Text>
          <Text style={styles.headerSub}>Analyse intelligente</Text>
        </View>

        {/* Carte résumé orange */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryPeriod}>Juin 2026</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Ionicons name="arrow-up-circle-outline" size={20} color="rgba(255,255,255,0.8)" />
              <Text style={styles.summaryLabel}>Dépenses</Text>
              <Text style={styles.summaryValue}>{totalDepenses.toFixed(3)}</Text>
              <Text style={styles.summaryCurrency}>TND</Text>
            </View>
            <View style={styles.summarySep} />
            <View style={styles.summaryItem}>
              <Ionicons name="arrow-down-circle-outline" size={20} color="rgba(255,255,255,0.8)" />
              <Text style={styles.summaryLabel}>Revenus</Text>
              <Text style={styles.summaryValue}>{totalRevenus.toFixed(3)}</Text>
              <Text style={styles.summaryCurrency}>TND</Text>
            </View>
            <View style={styles.summarySep} />
            <View style={styles.summaryItem}>
              <Ionicons name="wallet-outline" size={20} color="rgba(255,255,255,0.8)" />
              <Text style={styles.summaryLabel}>Solde net</Text>
              <Text style={[styles.summaryValue, { color: solde > 0 ? '#A5D6A7' : '#EF9A9A' }]}>
                {solde.toFixed(3)}
              </Text>
              <Text style={styles.summaryCurrency}>TND</Text>
            </View>
          </View>
        </View>

        {/* Alertes & Conseils */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alertes & Conseils</Text>
          {INSIGHTS.map(insight => (
            <TouchableOpacity
              key={insight.id}
              style={[styles.insightCard, { backgroundColor: insight.bg, borderColor: insight.border }]}
              activeOpacity={0.85}
            >
              <View style={[styles.insightIconWrap, { backgroundColor: 'rgba(255,255,255,0.6)' }]}>
                <Ionicons name={insight.icon} size={22} color={insight.iconColor} />
              </View>
              <View style={styles.insightContent}>
                <Text style={[styles.insightTitle, { color: insight.iconColor }]}>{insight.title}</Text>
                <Text style={styles.insightText}>{insight.text}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={insight.iconColor} style={{ opacity: 0.5 }} />
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText:      { marginTop: 12, color: '#999', fontSize: 14 },
  header:           { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  headerTitle:      { fontSize: 22, fontWeight: '700', color: '#0A0A0A' },
  headerSub:        { fontSize: 13, color: '#FF6B00', fontWeight: '600' },

  summaryCard:      { backgroundColor: '#0A0A0A', marginHorizontal: 16, marginTop: 14, borderRadius: 20, padding: 20, elevation: 0 },
  summaryPeriod:    { fontSize: 11, color: 'rgba(255,255,255,0.45)', marginBottom: 14, fontWeight: '600', letterSpacing: 0.8 },
  summaryRow:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryItem:      { alignItems: 'center', flex: 1 },
  summaryLabel:     { fontSize: 10, color: 'rgba(255,255,255,0.45)', marginTop: 4, marginBottom: 6, letterSpacing: 0.5 },
  summaryValue:     { fontSize: 15, fontWeight: '700', color: '#fff' },
  summaryCurrency:  { fontSize: 10, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  summarySep:       { width: 1, height: 50, backgroundColor: 'rgba(255,255,255,0.1)' },

  section:          { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 24 },
  sectionTitle:     { fontSize: 16, fontWeight: '700', color: '#0A0A0A', marginBottom: 14 },

  insightCard:      { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, gap: 12 },
  insightIconWrap:  { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.7)' },
  insightContent:   { flex: 1 },
  insightTitle:     { fontSize: 13, fontWeight: '700', marginBottom: 4 },
  insightText:      { fontSize: 13, color: '#555', lineHeight: 18 },
});