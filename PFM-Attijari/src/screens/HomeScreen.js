import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  FlatList,
  Dimensions,
  RefreshControl,
  Keyboard,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORY_CONFIG } from '../constants/categories';
import CategoryIcon from '../components/CategoryIcon';
import { api } from '../services/api';
import { Alert } from '../utils/alert';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import ErrorState from '../components/ErrorState';
import { formatMontant, formatDate } from '../utils/format';
import { PROFIL, nomComplet } from '../constants/profile';


const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CATEGORIES = ['Alimentation','Transport','Factures','Abonnements','Santé','Loisirs','Éducation','Revenu','Autres'];


const QUICK_ACTIONS = [
  { icon: 'swap-horizontal-outline', label: 'Virement', go: nav => nav.navigate('Main', { screen: 'Transactions', params: { filtre: 'Tous' } }) },
  { icon: 'flash-outline',           label: 'Factures', go: nav => nav.navigate('Main', { screen: 'Transactions', params: { filtre: 'Factures' } }) },
  { icon: 'wallet-outline',          label: 'Budget',   go: nav => nav.navigate('Main', { screen: 'Budget' }) },
  { icon: 'sparkles-outline',        label: 'Mon IA',   go: nav => nav.navigate('IA') },
];

const NOTIFICATIONS = [
  { id: '1', icon: 'alert-circle-outline', color: '#FF4757', title: 'Budget Alimentation', message: 'Vous avez atteint 80% de votre budget alimentation.', time: 'Il y a 2h' },
  { id: '2', icon: 'trending-up-outline',  color: '#00C48C', title: 'Objectif épargne',    message: 'Vous avez progressé de 15% sur votre objectif Voyage.', time: 'Il y a 1j' },
  { id: '3', icon: 'trophy-outline',       color: '#FF6B00', title: 'Défi complété !',     message: 'Félicitations ! Vous avez complété le défi Streak 7 jours.', time: 'Il y a 2j' },
];

export default function HomeScreen({ navigation }) {
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats]               = useState(null);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(false);
  const [refreshing, setRefreshing]     = useState(false);
  const [soldeVisible, setSoldeVisible] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showNotifs, setShowNotifs]     = useState(false);
  const [activeCard, setActiveCard]     = useState(0);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const carouselRef                     = useRef(null);

  const [newTx, setNewTx] = useState({
    merchant: '', category: 'Alimentation',
    amount: '', date: new Date().toISOString().split('T')[0],
    description: '', type: 'depense',
  });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setError(false);
      const [txData, statsData] = await Promise.all([
        api.getTransactions(), api.getStats(),
      ]);
      setTransactions(txData);
      setStats(statsData);
    } catch (err) { console.error(err); setError(true); }
    finally { setLoading(false); setRefreshing(false); }
  };

  const onRefresh = () => { setRefreshing(true); loadData(); };

  const handleAddTransaction = async () => {

if (!newTx.merchant || !newTx.amount) {
 return Alert.alert(
  "Champs requis",
  "Veuillez remplir tous les champs"
 );
}


const numericAmount=parseFloat(newTx.amount);


if(isNaN(numericAmount) || numericAmount<=0){

 return Alert.alert(
  "Montant invalide",
  "Veuillez saisir un montant valide"
 );

}


const maxAmount =
 newTx.type === "depense"
 ? 100000
 : 1000000;


if(numericAmount > maxAmount){

 return Alert.alert(
  "Montant trop élevé",
  `Maximum autorisé : ${formatMontant(maxAmount)}`
 );

}


const soldeDisponible =
 stats.totalRevenus - stats.totalDepenses;


if(
 newTx.type==="depense" &&
 numericAmount > soldeDisponible
){

return Alert.alert(
 "Solde insuffisant",
 `Votre solde est de ${formatMontant(soldeDisponible)}`
);

}


    try {
      const amount = newTx.type === 'depense'
        ? -numericAmount
        : numericAmount;
      await api.createTransaction({
        merchant: newTx.merchant, category: newTx.category,
        amount, date: newTx.date, description: newTx.description,
      });
      setShowAddModal(false);
      setNewTx({ merchant: '', category: 'Alimentation', amount: '',
        date: new Date().toISOString().split('T')[0], description: '', type: 'depense' });
      loadData();
      Alert.alert('✅ Succès', 'Transaction ajoutée !');
    } catch (err) { Alert.alert('Erreur', 'Impossible d\'ajouter'); }
  };

  const solde  = stats ? stats.totalRevenus - stats.totalDepenses : 0;
  const recent = transactions.slice(0, 4);
  const tauxDepense = stats && stats.totalRevenus > 0
    ? ((stats.totalDepenses / stats.totalRevenus) * 100).toFixed(0) : 0;

  // Données des cartes carousel
  const CARDS = [
    {
      key: 'compte',
      type: 'DÉPÔTS À VUE EN DINARS',
      num: `Compte ${PROFIL.compte}`,
      soldeLabel: 'SOLDE DISPONIBLE',
      soldeValue: solde,
      depLabel: 'TOTAL DÉPENSES',
      depValue: stats?.totalDepenses || 0,
    },
    {
      key: 'epargne',
      type: 'COMPTE ÉPARGNE',
      num: 'Compte •••• 4521',
      soldeLabel: 'SOLDE ÉPARGNE',
      soldeValue: (stats?.totalRevenus || 0) - (stats?.totalDepenses || 0) * 0.8,
      depLabel: 'TAUX RENDEMENT',
      depValue: 3.5,
      isEpargne: true,
    },
  ];

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#FF6B00" />
    </View>
  );

  if (error) return <ErrorState onRetry={() => { setLoading(true); loadData(); }} />;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B00" />}
      >

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.profileBtn}
            onPress={() => navigation.navigate('Main', { screen: 'Profil' })}
            accessibilityRole="button"
            accessibilityLabel="Ouvrir mon profil"
            activeOpacity={0.7}
          >
            <View style={styles.avatar}><Text style={styles.avatarText}>{PROFIL.initiales}</Text></View>
            <View>
              <Text style={styles.greeting}>Bonjour 👋</Text>
              <Text style={styles.name}>{nomComplet}</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.notifBtn} onPress={() => setShowNotifs(true)}>
            <Ionicons name="notifications-outline" size={22} color="#0A0A0A" />
            <View style={styles.notifDot} />
          </TouchableOpacity>
        </View>

        {/* Carousel cartes */}
        <FlatList
          ref={carouselRef}
          data={CARDS}
          keyExtractor={c => c.key}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={e => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
            setActiveCard(idx);
          }}
          renderItem={({ item }) => (
            <View style={[styles.accountCard, { width: SCREEN_WIDTH - 32, marginHorizontal: 16 }]}>
              <View style={styles.accountTop}>
                <View>
                  <Text style={styles.accountType}>{item.type}</Text>
                  <Text style={styles.accountNum}>{item.num}</Text>
                </View>
                <TouchableOpacity onPress={() => setSoldeVisible(!soldeVisible)}>
                  <Ionicons
                    name={soldeVisible ? 'eye-outline' : 'eye-off-outline'}
                    size={20} color="rgba(255,255,255,0.6)"
                  />
                </TouchableOpacity>
              </View>
              <View style={styles.divider} />
              <View style={styles.balancesRow}>
                <View style={styles.balanceItem}>
                  <Text style={styles.balanceLabel}>{item.soldeLabel}</Text>
                  {soldeVisible
                    ? <Text style={styles.balanceValue}>
                        {formatMontant(item.soldeValue, { devise: false })} <Text style={styles.balanceTND}>DT</Text>
                      </Text>
                    : <Text style={styles.balanceDots}>• • • • • •</Text>
                  }
                </View>
                <View style={styles.balanceSep} />
                <View style={styles.balanceItem}>
                  <Text style={styles.balanceLabel}>{item.depLabel}</Text>
                  {soldeVisible
                    ? <Text style={styles.balanceValue}>
                        {item.isEpargne ? `${item.depValue}%` : formatMontant(item.depValue)}
                      </Text>
                    : <Text style={styles.balanceDots}>• • • • • •</Text>
                  }
                </View>
              </View>
            </View>
          )}
          snapToInterval={SCREEN_WIDTH - 32 + 32}
          decelerationRate="fast"
          contentContainerStyle={{ paddingRight: 16 }}
        />

        {/* Dots carousel */}
        <View style={styles.dotsRow}>
          {CARDS.map((_, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => {
                carouselRef.current?.scrollToIndex({ index: i, animated: true });
                setActiveCard(i);
              }}
            >
              <View style={[styles.dot, i === activeCard ? styles.dotActive : styles.dotInactive]} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Taux dépense */}
        <View style={styles.spendingCard}>
          <View style={styles.spendingHeader}>
            <Text style={styles.spendingTitle}>Taux de dépense ce mois</Text>
            <Text style={[styles.spendingPct, {
              color: tauxDepense > 80 ? '#C62828' : tauxDepense > 60 ? '#9A5B00' : '#047857'
            }]}>{tauxDepense}%</Text>
          </View>
          <View style={styles.spendingTrack}>
            <View style={[styles.spendingFill, {
              width: `${Math.min(tauxDepense, 100)}%`,
              backgroundColor: tauxDepense > 80 ? '#FF4757' : tauxDepense > 60 ? '#FFA502' : '#00C48C'
            }]} />
          </View>
          <Text style={styles.spendingHint}>
            {tauxDepense > 80 ? '⚠️ Budget serré' : tauxDepense > 60 ? '📊 À surveiller' : '✅ Bien maîtrisé'}
          </Text>
        </View>

        {/* Actions rapides */}
        <View style={styles.actionsCard}>
          {QUICK_ACTIONS.map((a, i) => (
            <TouchableOpacity
              key={i}
              style={styles.actionItem}
              activeOpacity={0.7}
              onPress={() => a.go(navigation)}
              accessibilityRole="button"
            >
              <View style={styles.actionIcon}>
                <Ionicons name={a.icon} size={22} color="#FF6B00" />
              </View>
              <Text style={styles.actionLabel}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Transactions récentes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Récentes</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Main', { screen: 'Transactions', params: { filtre: 'Tous' } })}>
              <Text style={styles.seeAll}>Voir tout</Text>
            </TouchableOpacity>
          </View>
          {recent.map(item => (
            <TouchableOpacity key={item.id} style={styles.txRow} activeOpacity={0.7}>
              <CategoryIcon category={item.category} size={16} />
              <View style={styles.txInfo}>
                <Text style={styles.txMerchant}>{item.merchant}</Text>
                <Text style={styles.txMeta}>{item.category} • {formatDate(item.date)}</Text>
              </View>
              <Text style={[styles.txAmount, item.amount < 0 ? styles.txExpense : styles.txIncome]}>
                {formatMontant(item.amount, { signe: true })}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowAddModal(true)} activeOpacity={0.9}>
        <Ionicons name="add" size={26} color="#fff" />
      </TouchableOpacity>

      {/* Modal Notifications */}
      <Modal visible={showNotifs} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Notifications</Text>
              <TouchableOpacity onPress={() => setShowNotifs(false)}>
                <Ionicons name="close" size={24} color="#6B6B6B" />
              </TouchableOpacity>
            </View>
            {NOTIFICATIONS.map(n => (
              <View key={n.id} style={styles.notifCard}>
                <View style={[styles.notifIcon, { backgroundColor: n.color + '20' }]}>
                  <Ionicons name={n.icon} size={20} color={n.color} />
                </View>
                <View style={styles.notifContent}>
                  <Text style={styles.notifTitle}>{n.title}</Text>
                  <Text style={styles.notifMsg}>{n.message}</Text>
                  <Text style={styles.notifTime}>{n.time}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </Modal>

      {/* Modal Ajouter Transaction */}
      <Modal 
  visible={showAddModal}
  transparent
  animationType="slide"
  onRequestClose={() => {
    Keyboard.dismiss();
    setShowAddModal(false);
  }}
>

<KeyboardAvoidingView
  behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
  style={{flex:1}}
>

<TouchableOpacity
  style={styles.modalOverlay}
  activeOpacity={1}
  onPress={Keyboard.dismiss}
>

          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nouvelle transaction</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color="#6B6B6B" />
              </TouchableOpacity>
            </View>

            <View style={styles.typeToggle}>
              <TouchableOpacity
                style={[styles.typeBtn, newTx.type === 'depense' && styles.typeBtnDanger]}
                onPress={() => setNewTx({ ...newTx, type: 'depense' })}
              >
                <Ionicons name="arrow-up-outline" size={14} color={newTx.type === 'depense' ? '#fff' : '#999'} />
                <Text style={[styles.typeBtnText, newTx.type === 'depense' && { color: '#fff' }]}>Dépense</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeBtn, newTx.type === 'revenu' && styles.typeBtnSuccess]}
                onPress={() => setNewTx({ ...newTx, type: 'revenu', category: 'Revenu' })}
              >
                <Ionicons name="arrow-down-outline" size={14} color={newTx.type === 'revenu' ? '#fff' : '#999'} />
                <Text style={[styles.typeBtnText, newTx.type === 'revenu' && { color: '#fff' }]}>Revenu</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.amountInput}>
              <Text style={styles.amountCurrency}>DT</Text>
              <TextInput
  style={styles.amountField}
  placeholder="0.000"
  keyboardType="decimal-pad"
  returnKeyType="next"
  blurOnSubmit={false}
  value={newTx.amount}

  onSubmitEditing={() => {
    Keyboard.dismiss();
  }}

  onChangeText={(value)=>{

    let clean = value.replace(/[^0-9.]/g,'');


    if((clean.match(/\./g)||[]).length > 1){
      return;
    }


    if(clean.includes('.')){

      const decimals = clean.split('.')[1];

      if(decimals.length > 3){
        clean = clean.slice(0,-1);
      }

    }


    setNewTx({
      ...newTx,
      amount:clean
    });

  }}
/>
            </View>

            <Text style={styles.fieldLabel}>Marchand</Text>
            <TextInput
 style={styles.field}
 placeholder="Ex: Monoprix, STEG..."

 returnKeyType="next"
 blurOnSubmit={false}

 onSubmitEditing={()=>{
   Keyboard.dismiss();
 }}

 value={newTx.merchant}

 onChangeText={async v=>{
                setNewTx({ ...newTx, merchant: v });
                if (v.length > 3 && newTx.type === 'depense') {
                  try {
                    const result = await api.predictCategory(v);
                    if (result?.confidence > 60) {
                      setNewTx(prev => ({ ...prev, merchant: v, category: result.category }));
                    }
                  } catch (e) {}
                }
              }}
            />

            {newTx.type === 'depense' && (
              <>
                <Text style={styles.fieldLabel}>Catégorie <Text style={styles.autoTag}>auto</Text></Text>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false} 
                  style={styles.chips}
                  keyboardShouldPersistTaps="handled"
                >
                  {CATEGORIES.filter(c => c !== 'Revenu').map(cat => (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.chip, newTx.category === cat && styles.chipActive]}
                      onPress={() => setNewTx({ ...newTx, category: cat })}
                    >
                      <Text style={[styles.chipText, newTx.category === cat && styles.chipTextActive]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            <Text style={styles.fieldLabel}>Date</Text>
            <TouchableOpacity
              style={[styles.field, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={{ fontSize: 15, color: '#0A0A0A' }}>{formatDate(newTx.date, { annee: true })}</Text>
              <Ionicons name="calendar-outline" size={18} color="#FF6B00" />
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={new Date(newTx.date)}
                mode="date"
                display="default"
                onChange={(event, date) => {
                  setShowDatePicker(false);
                  if (date) {
                    setNewTx({ ...newTx, date: date.toISOString().split('T')[0] });
                  }
                }}
              />
            )}

            <TouchableOpacity 
 style={styles.submitBtn} 
 onPress={()=>{
   Keyboard.dismiss();
   handleAddTransaction();
 }}>
              <Text style={styles.submitBtnText}>Ajouter la transaction</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

</KeyboardAvoidingView>

</Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer:   { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header:             { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 },
  profileBtn:         { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar:             { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center' },
  avatarText:         { color: '#fff', fontSize: 16, fontWeight: '700' },
  greeting:           { fontSize: 13, color: '#6B6B6B' },
  name:               { fontSize: 20, fontWeight: '700', color: '#0A0A0A', marginTop: 2 },
  notifBtn:           { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F8F8F8', alignItems: 'center', justifyContent: 'center' },
  notifDot:           { position: 'absolute', top: 9, right: 9, width: 7, height: 7, borderRadius: 4, backgroundColor: '#FF4757', borderWidth: 1.5, borderColor: '#fff' },

  accountCard:        { backgroundColor: '#0A0A0A', borderRadius: 20, padding: 20, elevation: 0 },
  accountTop:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  accountType:        { fontSize: 10, fontWeight: '600', color: 'rgba(255,255,255,0.45)', letterSpacing: 1.2 },
  accountNum:         { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 5 },
  divider:            { height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginBottom: 16 },
  balancesRow:        { flexDirection: 'row', alignItems: 'center' },
  balanceItem:        { flex: 1 },
  balanceLabel:       { fontSize: 10, color: 'rgba(255,255,255,0.45)', fontWeight: '600', letterSpacing: 0.8, marginBottom: 7 },
  balanceValue:       { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  balanceTND:         { fontSize: 13, fontWeight: '400', color: 'rgba(255,255,255,0.5)' },
  balanceDots:        { fontSize: 20, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 5 },
  balanceSep:         { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: 16 },

  dotsRow:            { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12, marginBottom: 4 },
  dot:                { height: 6, borderRadius: 3 },
  dotInactive:        { width: 6, backgroundColor: '#E0E0E0' },
  dotActive:          { width: 18, backgroundColor: '#FF6B00' },

  spendingCard:       { marginHorizontal: 16, backgroundColor: '#F8F8F8', borderRadius: 16, padding: 14, marginTop: 12, marginBottom: 4 },
  spendingHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  spendingTitle:      { fontSize: 13, fontWeight: '600', color: '#0A0A0A' },
  spendingPct:        { fontSize: 16, fontWeight: '700' },
  spendingTrack:      { height: 5, backgroundColor: '#E0E0E0', borderRadius: 3, marginBottom: 6, overflow: 'hidden' },
  spendingFill:       { height: '100%', borderRadius: 3 },
  spendingHint:       { fontSize: 12, color: '#6B6B6B' },

  actionsCard:        { flexDirection: 'row', backgroundColor: '#FFFFFF', marginHorizontal: 16, marginTop: 12, borderRadius: 16, paddingVertical: 16, borderWidth: 1, borderColor: '#F0F0F0', justifyContent: 'space-around' },
  actionItem:         { alignItems: 'center', flex: 1 },
  actionIcon:         { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FFF4EE', alignItems: 'center', justifyContent: 'center', marginBottom: 7 },
  actionLabel:        { fontSize: 12, color: '#3D3D3D', fontWeight: '500' },

  section:            { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 110 },
  sectionHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle:       { fontSize: 16, fontWeight: '700', color: '#0A0A0A' },
  seeAll:             { fontSize: 13, color: '#B84A00', fontWeight: '600' },

  txRow:              { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F5F5F5', gap: 12 },
  txInfo:             { flex: 1 },
  txMerchant:         { fontSize: 14, fontWeight: '600', color: '#0A0A0A', marginBottom: 2 },
  txMeta:             { fontSize: 12, color: '#6B6B6B' },
  txAmount:           { fontSize: 14, fontWeight: '700' },
  txExpense:          { color: '#C62828' },
  txIncome:           { color: '#047857' },

  fab:                { position: 'absolute', bottom: 28, right: 20, width: 50, height: 50, borderRadius: 25, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center', elevation: 6 },

  modalOverlay:       { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet:         { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 44, maxHeight: '90%' },
  modalHandle:        { width: 36, height: 4, backgroundColor: '#F0F0F0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalHeader:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle:         { fontSize: 18, fontWeight: '700', color: '#0A0A0A' },

  // Notifications
  notifCard:          { flexDirection: 'row', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  notifIcon:          { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  notifContent:       { flex: 1 },
  notifTitle:         { fontSize: 13, fontWeight: '700', color: '#0A0A0A', marginBottom: 3 },
  notifMsg:           { fontSize: 12, color: '#666', lineHeight: 17, marginBottom: 4 },
  notifTime:          { fontSize: 11, color: '#6B6B6B' },

  typeToggle:         { flexDirection: 'row', backgroundColor: '#F8F8F8', borderRadius: 12, padding: 4, marginBottom: 16, gap: 4 },
  typeBtn:            { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  typeBtnDanger:      { backgroundColor: '#FF4757' },
  typeBtnSuccess:     { backgroundColor: '#00C48C' },
  typeBtnText:        { fontSize: 14, fontWeight: '600', color: '#6B6B6B' },

  amountInput:        { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F8F8', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 14, gap: 8 },
  amountCurrency:     { fontSize: 16, fontWeight: '600', color: '#6B6B6B' },
  amountField:        { flex: 1, fontSize: 26, fontWeight: '700', color: '#0A0A0A' },

  fieldLabel:         { fontSize: 11, fontWeight: '600', color: '#6B6B6B', marginBottom: 8, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  autoTag:            { fontSize: 10, color: '#B84A00', fontWeight: '700', backgroundColor: '#FFF4EE', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  field:              { backgroundColor: '#F8F8F8', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#0A0A0A', marginBottom: 12, borderWidth: 1, borderColor: '#F0F0F0' },

  chips:              { marginBottom: 12 },
  chip:               { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#F8F8F8', marginRight: 8, borderWidth: 1, borderColor: '#F0F0F0' },
  chipActive:         { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  chipText:           { fontSize: 13, fontWeight: '500', color: '#6B6B6B' },
  chipTextActive:     { color: '#fff' },

  submitBtn:          { backgroundColor: '#FF6B00', borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 6 },
  submitBtnText:      { fontSize: 16, fontWeight: '700', color: '#fff' },
});