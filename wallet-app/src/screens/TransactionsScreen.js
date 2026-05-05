import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, StatusBar,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getTransactions, deleteTransaction } from '../database/db';

const C = {
  primary: '#1A73E8', green: '#34A853', red: '#EA4335',
  bg: '#F0F4FF', card: '#FFFFFF', text: '#202124', sub: '#5F6368', border: '#E8EAED',
};

const fmt = (n) => '৳' + Number(n).toLocaleString('en-BD', { maximumFractionDigits: 2 });

const TYPE_CONFIG = {
  income:     { label: 'Income',     icon: 'arrow-down-circle', color: C.green },
  expense:    { label: 'Expense',    icon: 'arrow-up-circle',   color: C.red },
  deposit:    { label: 'Deposit',    icon: 'wallet',            color: C.green },
  withdrawal: { label: 'Withdrawal', icon: 'cash',              color: C.red },
};

export default function TransactionsScreen({ navigation }) {
  const [transactions, setTransactions] = useState([]);
  const [filter, setFilter] = useState('all');

  const load = async () => {
    const data = await getTransactions(200);
    setTransactions(data);
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const handleDelete = (id) => {
    Alert.alert('Delete Transaction', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          await deleteTransaction(id);
          load();
        },
      },
    ]);
  };

  const filtered = filter === 'all'
    ? transactions
    : transactions.filter((t) => t.type === filter);

  const isIn = (type) => ['income', 'deposit'].includes(type);

  const renderItem = ({ item }) => {
    const cfg = TYPE_CONFIG[item.type] || { label: item.type, icon: 'ellipse', color: C.sub };
    return (
      <View style={s.card}>
        <View style={[s.iconBox, { backgroundColor: cfg.color + '20' }]}>
          <Ionicons name={cfg.icon} size={22} color={cfg.color} />
        </View>
        <View style={s.info}>
          <Text style={s.desc}>{item.description || item.category || cfg.label}</Text>
          <Text style={s.meta}>{cfg.label}  ·  {item.date}</Text>
        </View>
        <View style={s.right}>
          <Text style={[s.amount, { color: isIn(item.type) ? C.green : C.red }]}>
            {isIn(item.type) ? '+' : '-'}{fmt(item.amount)}
          </Text>
          <TouchableOpacity onPress={() => handleDelete(item.id)} style={s.delBtn}>
            <Ionicons name="trash-outline" size={16} color={C.red} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.primary} />
      <View style={s.header}>
        <Text style={s.headerTitle}>Transactions</Text>
        <TouchableOpacity style={s.addBtn} onPress={() => navigation.navigate('AddTransaction')}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Filter chips */}
      <View style={s.filters}>
        {['all', 'income', 'expense', 'deposit', 'withdrawal'].map((f) => (
          <TouchableOpacity
            key={f}
            style={[s.chip, filter === f && s.chipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[s.chipText, filter === f && s.chipTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={s.list}
        ListEmptyComponent={
          <View style={s.empty}>
            <Ionicons name="receipt-outline" size={48} color={C.border} />
            <Text style={s.emptyText}>No transactions found</Text>
          </View>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: C.primary, paddingTop: 50, paddingBottom: 16,
    paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: '700' },
  addBtn: {
    backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 20, width: 38, height: 38,
    alignItems: 'center', justifyContent: 'center',
  },
  filters: { flexDirection: 'row', padding: 12, gap: 8, backgroundColor: '#fff', flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
    backgroundColor: C.bg, borderWidth: 1, borderColor: C.border,
  },
  chipActive: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: C.sub },
  chipTextActive: { color: '#fff' },
  list: { padding: 16, gap: 8, paddingBottom: 30 },
  card: {
    backgroundColor: C.card, borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12, elevation: 1,
  },
  iconBox: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1 },
  desc: { fontSize: 14, fontWeight: '600', color: C.text },
  meta: { fontSize: 11, color: C.sub, marginTop: 2 },
  right: { alignItems: 'flex-end', gap: 6 },
  amount: { fontSize: 15, fontWeight: '700' },
  delBtn: { padding: 2 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 10 },
  emptyText: { color: C.sub, fontSize: 15 },
});
