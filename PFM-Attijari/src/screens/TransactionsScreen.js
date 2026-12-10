import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, SafeAreaView,
  TouchableOpacity, TextInput, ActivityIndicator, ScrollView
} from 'react-native';
import { Ionicons } from '../components/Icon';
import { COLORS } from '../constants/categories';
import CategoryIcon from '../components/CategoryIcon';
import { api } from '../services/api';
import ErrorState from '../components/ErrorState';
import AddTransactionModal from '../components/AddTransactionModal';
import { formatMontant, formatDate } from '../utils/format';

import { themed } from '../constants/theme';
import { t, tr } from '../i18n';
const FILTERS = ['Tous', 'Alimentation', 'Restaurants', 'Shopping', 'Transport', 'Factures', 'Abonnements', 'Santé', 'Loisirs', 'Revenu'];

export default function TransactionsScreen({ route, navigation }) {
  const [search, setSearch]             = useState('');
  const [activeFilter, setActiveFilter] = useState('Tous');
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(false);
  const [showAdd, setShowAdd]           = useState(false);

  useEffect(() => { loadData(); }, []);

  // Filtre demandé par un raccourci de l'Accueil (ex. bouton « Factures »).
  const filtreDemande = route?.params?.filtre;
  useEffect(() => {
    if (filtreDemande && FILTERS.includes(filtreDemande)) setActiveFilter(filtreDemande);
  }, [filtreDemande]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(false);
      const txData = await api.getTransactions();
      setTransactions(Array.isArray(txData) ? txData : []);
    } catch (err) { console.error(err); setError(true); }
    finally { setLoading(false); }
  };

  // Solde disponible = somme de toutes les opérations (revenus positifs, dépenses négatives).
  const solde = transactions.reduce((s, t) => s + (Number(t.amount) || 0), 0);

  const filtered = transactions.filter(t => {
    const matchSearch = t.merchant.toLowerCase().includes(search.toLowerCase());
    const matchFilter = activeFilter === 'Tous' || t.category === activeFilter;
    return matchSearch && matchFilter;
  });

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.txCard} activeOpacity={0.8}>
      <CategoryIcon category={item.category} size={18} />
      <View style={styles.txInfo}>
        <Text style={styles.txMerchant}>{item.merchant}</Text>
        <View style={styles.txMeta}>
          <Ionicons name="checkmark-circle" size={12} color={COLORS.success} />
          <Text style={styles.txCategory}> {tr(item.category)} • {formatDate(item.date)}</Text>
        </View>
      </View>
      <View style={styles.txRight}>
        <Text style={[styles.txAmount, item.amount < 0 ? styles.expense : styles.income]}>
          {formatMontant(item.amount, { signe: true, devise: false })}
        </Text>
        <Text style={styles.txCurrency}>{t("DT")}</Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loadingText}>{t("Chargement...")}</Text>
    </View>
  );

  if (error) return <ErrorState onRetry={loadData} />;

  return (
    <SafeAreaView style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Main')}
          accessibilityRole="button"
          accessibilityLabel={t("Retour")}
        >
          <Ionicons name="arrow-back" size={22} color="#0A0A0A" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.headerTitle}>{t("Opérations")}</Text>
          <Text style={styles.headerSub}>{t('{n} opération(s)', { n: filtered.length })}</Text>
        </View>
        <TouchableOpacity style={styles.filterIconBtn}>
          <Ionicons name="options-outline" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Recherche */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#6B6B6B" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder={t("Rechercher un marchand...")}
            placeholderTextColor="#8A8A8A"
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color="#6B6B6B" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filtres — remplace le ScrollView existant */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersRow}
        style={styles.filtersScroll}
      >
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterBtn, activeFilter === f && styles.filterBtnActive]}
            onPress={() => setActiveFilter(f)}
          >
            <Text style={[styles.filterText, activeFilter === f && styles.filterTextActive]}>
              {t(f)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Liste */}
      <FlatList
        data={filtered}
        keyExtractor={item => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={44} color="#DDD" />
            <Text style={styles.emptyText}>{t("Aucune transaction trouvée")}</Text>
          </View>
        }
      />

      {/* Bouton « + » : nouvelle transaction */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowAdd(true)}
        activeOpacity={0.9}
        accessibilityRole="button"
        accessibilityLabel={t("Ajouter une transaction")}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <AddTransactionModal
        visible={showAdd}
        onClose={() => setShowAdd(false)}
        onAdded={loadData}
        solde={solde}
      />

    </SafeAreaView>
  );
}

const styles = themed(StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText:      { marginTop: 12, color: '#6B6B6B', fontSize: 14 },

  header:           { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn:          { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F7F7F7', alignItems: 'center', justifyContent: 'center' },
  headerTitle:      { fontSize: 22, fontWeight: '700', color: '#0A0A0A' },
  headerSub:        { fontSize: 13, color: '#B84A00', fontWeight: '600' },
  filterIconBtn:    { width: 40, height: 40, borderRadius: 14, backgroundColor: '#F8F8F8', alignItems: 'center', justifyContent: 'center' },

  searchWrap:       { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, backgroundColor: '#FFFFFF' },
  searchBox:        { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  searchInput:      { flex: 1, fontSize: 14, color: '#0A0A0A' },

  filtersScroll:    {
  backgroundColor: '#FFFFFF',
  flexGrow: 0,
  flexShrink: 0,
},
filtersRow:       {
  paddingHorizontal: 16,
  paddingBottom: 14,
  paddingTop: 4,
  flexDirection: 'row',
  alignItems: 'center',
},
filterBtn:        {
  paddingHorizontal: 16,
  paddingVertical: 8,
  borderRadius: 20,
  backgroundColor: '#F8F8F8',
  borderWidth: 1,
  borderColor: '#F0F0F0',
  marginRight: 8,
  alignSelf: 'flex-start',  // ← clé du fix
},
filterBtnActive:  { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
filterText:       { fontSize: 13, fontWeight: '500', color: '#6B6B6B' },
filterTextActive: { color: '#FFFFFF', fontWeight: '600' },

  listContent:      { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 96 },
  txCard:           { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  txInfo:           { flex: 1, marginLeft: 12 },
  txMerchant:       { fontSize: 15, fontWeight: '700', color: '#0A0A0A', marginBottom: 4 },
  txMeta:           { flexDirection: 'row', alignItems: 'center' },
  txCategory:       { fontSize: 12, color: '#6B6B6B', marginLeft: 6 },
  txRight:          { alignItems: 'flex-end' },
  txAmount:         { fontSize: 15, fontWeight: '700' },
  income:           { color: '#047857' },
  expense:          { color: '#C62828' },
  txCurrency:       { fontSize: 11, color: '#6B6B6B', marginTop: 2 },

  fab:              { position: 'absolute', bottom: 24, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#FF6B00', shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },

  empty:            { alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyText:        { marginTop: 14, color: '#6B6B6B', fontSize: 14 },
}));