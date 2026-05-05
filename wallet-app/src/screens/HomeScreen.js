import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  StatusBar, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getBalance, getTransactions, getLoanSummary } from '../database/db';

const C = {
  primary: '#1A73E8',
  green: '#34A853',
  red: '#EA4335',
  yellow: '#FBBC05',
  bg: '#F0F4FF',
  card: '#FFFFFF',
  text: '#202124',
  sub: '#5F6368',
  border: '#E8EAED',
};

const fmt = (n) => '৳' + Number(n).toLocaleString('en-BD', { maximumFractionDigits: 2 });

export default function HomeScreen({ navigation }) {
  const [balance, setBalance] = useState({ balance: 0, totalIn: 0, totalOut: 0 });
  const [loans, setLoans] = useState({ total_owed: 0, total_receivable: 0 });
  const [recent, setRecent] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const [bal, loanSum, txns] = await Promise.all([
      getBalance(),
      getLoanSummary(),
      getTransactions(5),
    ]);
    setBalance(bal);
    setLoans(loanSum);
    setRecent(txns);
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const netWorth = balance.balance - loans.total_owed + loans.total_receivable;

  const typeIcon = (type) => {
    const map = { income: 'arrow-down-circle', expense: 'arrow-up-circle', deposit: 'wallet', withdrawal: 'cash' };
    return map[type] || 'ellipse';
  };
  const typeColor = (type) => (['income','deposit'].includes(type) ? C.green : C.red);

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.primary} />

      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerTitle}>My Wallet</Text>
        <Text style={s.headerSub}>Personal Finance Tracker</Text>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} />}
      >
        {/* Balance Card */}
        <View style={s.balanceCard}>
          <Text style={s.balanceLabel}>Current Balance</Text>
          <Text style={s.balanceAmount}>{fmt(balance.balance)}</Text>
          <View style={s.balanceRow}>
            <View style={s.balanceStat}>
              <Ionicons name="arrow-down-circle" size={16} color={C.green} />
              <Text style={s.balanceStatText}>{fmt(balance.totalIn)}</Text>
              <Text style={s.balanceStatLabel}>Total In</Text>
            </View>
            <View style={s.balanceDivider} />
            <View style={s.balanceStat}>
              <Ionicons name="arrow-up-circle" size={16} color={C.red} />
              <Text style={s.balanceStatText}>{fmt(balance.totalOut)}</Text>
              <Text style={s.balanceStatLabel}>Total Out</Text>
            </View>
          </View>
        </View>

        {/* Net Worth */}
        <View style={s.netCard}>
          <Text style={s.netLabel}>Net Worth</Text>
          <Text style={[s.netAmount, { color: netWorth >= 0 ? C.green : C.red }]}>{fmt(netWorth)}</Text>
        </View>

        {/* Loan Summary */}
        <View style={s.row}>
          <View style={[s.miniCard, { borderLeftColor: C.red }]}>
            <Ionicons name="trending-down" size={20} color={C.red} />
            <Text style={s.miniAmount}>{fmt(loans.total_owed)}</Text>
            <Text style={s.miniLabel}>I Owe</Text>
          </View>
          <View style={[s.miniCard, { borderLeftColor: C.green }]}>
            <Ionicons name="trending-up" size={20} color={C.green} />
            <Text style={s.miniAmount}>{fmt(loans.total_receivable)}</Text>
            <Text style={s.miniLabel}>Owed to Me</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={s.sectionTitle}>Quick Actions</Text>
        <View style={s.row}>
          <TouchableOpacity style={s.actionBtn} onPress={() => navigation.navigate('Transactions', { screen: 'AddTransaction', params: { defaultType: 'income' } })}>
            <Ionicons name="add-circle" size={28} color={C.green} />
            <Text style={s.actionLabel}>Add Income</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.actionBtn} onPress={() => navigation.navigate('Transactions', { screen: 'AddTransaction', params: { defaultType: 'expense' } })}>
            <Ionicons name="remove-circle" size={28} color={C.red} />
            <Text style={s.actionLabel}>Add Expense</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.actionBtn} onPress={() => navigation.navigate('Loans', { screen: 'AddLoan' })}>
            <Ionicons name="people" size={28} color={C.primary} />
            <Text style={s.actionLabel}>Add Loan</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.actionBtn} onPress={() => navigation.navigate('Suggestions')}>
            <Ionicons name="bulb" size={28} color={C.yellow} />
            <Text style={s.actionLabel}>Tips</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Transactions */}
        <Text style={s.sectionTitle}>Recent Transactions</Text>
        {recent.length === 0 ? (
          <View style={s.empty}>
            <Ionicons name="receipt-outline" size={40} color={C.border} />
            <Text style={s.emptyText}>No transactions yet</Text>
          </View>
        ) : (
          recent.map((t) => (
            <View key={t.id} style={s.txnCard}>
              <View style={[s.txnIcon, { backgroundColor: typeColor(t.type) + '20' }]}>
                <Ionicons name={typeIcon(t.type)} size={20} color={typeColor(t.type)} />
              </View>
              <View style={s.txnInfo}>
                <Text style={s.txnDesc}>{t.description || t.category || t.type}</Text>
                <Text style={s.txnDate}>{t.date}</Text>
              </View>
              <Text style={[s.txnAmount, { color: typeColor(t.type) }]}>
                {['income','deposit'].includes(t.type) ? '+' : '-'}{fmt(t.amount)}
              </Text>
            </View>
          ))
        )}

        {recent.length > 0 && (
          <TouchableOpacity style={s.viewAll} onPress={() => navigation.navigate('Transactions')}>
            <Text style={s.viewAllText}>View All Transactions</Text>
            <Ionicons name="chevron-forward" size={16} color={C.primary} />
          </TouchableOpacity>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { backgroundColor: C.primary, paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20 },
  headerTitle: { color: '#fff', fontSize: 24, fontWeight: '700' },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
  scroll: { padding: 16 },
  balanceCard: {
    backgroundColor: C.primary, borderRadius: 20, padding: 24,
    marginBottom: 12, shadowColor: C.primary, shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 6 }, shadowRadius: 12, elevation: 6,
  },
  balanceLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 14 },
  balanceAmount: { color: '#fff', fontSize: 36, fontWeight: '700', marginVertical: 4 },
  balanceRow: { flexDirection: 'row', marginTop: 12, alignItems: 'center' },
  balanceStat: { flex: 1, alignItems: 'center', gap: 2 },
  balanceStatText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  balanceStatLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11 },
  balanceDivider: { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.3)' },
  netCard: {
    backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 12,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    elevation: 2,
  },
  netLabel: { color: C.sub, fontSize: 14, fontWeight: '600' },
  netAmount: { fontSize: 20, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  miniCard: {
    flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 14,
    borderLeftWidth: 4, elevation: 2, gap: 4,
  },
  miniAmount: { fontSize: 16, fontWeight: '700', color: C.text },
  miniLabel: { fontSize: 11, color: C.sub },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 10, marginTop: 4 },
  actionBtn: {
    flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 14,
    alignItems: 'center', gap: 6, elevation: 2,
  },
  actionLabel: { fontSize: 11, fontWeight: '600', color: C.text, textAlign: 'center' },
  empty: { alignItems: 'center', paddingVertical: 30, gap: 8 },
  emptyText: { color: C.sub, fontSize: 14 },
  txnCard: {
    backgroundColor: C.card, borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8, elevation: 1,
  },
  txnIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  txnInfo: { flex: 1 },
  txnDesc: { fontSize: 14, fontWeight: '600', color: C.text },
  txnDate: { fontSize: 12, color: C.sub, marginTop: 2 },
  txnAmount: { fontSize: 15, fontWeight: '700' },
  viewAll: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 4, paddingVertical: 12,
  },
  viewAllText: { color: C.primary, fontWeight: '600', fontSize: 14 },
});
