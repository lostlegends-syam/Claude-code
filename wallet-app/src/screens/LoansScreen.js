import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, StatusBar,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getAllLoans, deleteLoan } from '../database/db';

const C = {
  primary: '#1A73E8', green: '#34A853', red: '#EA4335',
  bg: '#F0F4FF', card: '#FFFFFF', text: '#202124', sub: '#5F6368', border: '#E8EAED',
};

const fmt = (n) => '৳' + Number(n).toLocaleString('en-BD', { maximumFractionDigits: 2 });

export default function LoansScreen({ navigation }) {
  const [loans, setLoans] = useState([]);
  const [filter, setFilter] = useState('active');

  const load = async () => {
    const data = await getAllLoans();
    setLoans(data);
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const handleDelete = (id) => {
    Alert.alert('Delete Loan', 'This will remove the loan and all its payment records.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          await deleteLoan(id);
          load();
        },
      },
    ]);
  };

  const filtered = loans.filter((l) => {
    if (filter === 'active') return !l.is_settled;
    if (filter === 'settled') return l.is_settled;
    if (filter === 'borrowed') return l.loan_type === 'borrowed' && !l.is_settled;
    if (filter === 'lent') return l.loan_type === 'lent' && !l.is_settled;
    return true;
  });

  const renderItem = ({ item }) => {
    const remaining = item.amount - item.paid_amount;
    const progress = item.amount > 0 ? item.paid_amount / item.amount : 0;
    const isBorrowed = item.loan_type === 'borrowed';
    const color = isBorrowed ? C.red : C.green;

    return (
      <TouchableOpacity
        style={s.card}
        onPress={() => navigation.navigate('LoanDetail', { loan: item })}
      >
        <View style={s.cardHeader}>
          <View style={[s.loanTypeBadge, { backgroundColor: color + '20' }]}>
            <Ionicons name={isBorrowed ? 'arrow-up-circle' : 'arrow-down-circle'} size={16} color={color} />
            <Text style={[s.loanTypeBadgeText, { color }]}>{isBorrowed ? 'Borrowed' : 'Lent'}</Text>
          </View>
          {item.is_settled ? (
            <View style={s.settledBadge}>
              <Ionicons name="checkmark-circle" size={14} color={C.green} />
              <Text style={s.settledText}>Settled</Text>
            </View>
          ) : (
            <TouchableOpacity onPress={() => handleDelete(item.id)}>
              <Ionicons name="trash-outline" size={18} color={C.red} />
            </TouchableOpacity>
          )}
        </View>

        <Text style={s.personName}>{item.person_name}</Text>
        {item.description ? <Text style={s.desc}>{item.description}</Text> : null}

        <View style={s.amountRow}>
          <View>
            <Text style={s.amountLabel}>Total</Text>
            <Text style={s.amount}>{fmt(item.amount)}</Text>
          </View>
          <View style={{ alignItems: 'center' }}>
            <Text style={s.amountLabel}>Paid</Text>
            <Text style={[s.amount, { color: C.green }]}>{fmt(item.paid_amount)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={s.amountLabel}>Remaining</Text>
            <Text style={[s.amount, { color: item.is_settled ? C.green : color }]}>{fmt(remaining)}</Text>
          </View>
        </View>

        {/* Progress bar */}
        <View style={s.progressBg}>
          <View style={[s.progressFill, { width: `${Math.round(progress * 100)}%`, backgroundColor: C.green }]} />
        </View>
        <Text style={s.progressLabel}>{Math.round(progress * 100)}% paid  ·  {item.date}</Text>
      </TouchableOpacity>
    );
  };

  const activeBorrowed = loans.filter((l) => l.loan_type === 'borrowed' && !l.is_settled);
  const activeLent = loans.filter((l) => l.loan_type === 'lent' && !l.is_settled);
  const totalOwed = activeBorrowed.reduce((s, l) => s + l.amount - l.paid_amount, 0);
  const totalReceivable = activeLent.reduce((s, l) => s + l.amount - l.paid_amount, 0);

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.primary} />
      <View style={s.header}>
        <Text style={s.headerTitle}>Loans</Text>
        <TouchableOpacity style={s.addBtn} onPress={() => navigation.navigate('AddLoan')}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Summary bar */}
      <View style={s.summaryBar}>
        <View style={s.summaryItem}>
          <Text style={s.summaryLabel}>I Owe</Text>
          <Text style={[s.summaryAmount, { color: C.red }]}>{fmt(totalOwed)}</Text>
        </View>
        <View style={s.summaryDivider} />
        <View style={s.summaryItem}>
          <Text style={s.summaryLabel}>Owed to Me</Text>
          <Text style={[s.summaryAmount, { color: C.green }]}>{fmt(totalReceivable)}</Text>
        </View>
      </View>

      {/* Filters */}
      <View style={s.filters}>
        {[
          { key: 'active', label: 'Active' },
          { key: 'borrowed', label: 'Borrowed' },
          { key: 'lent', label: 'Lent' },
          { key: 'settled', label: 'Settled' },
        ].map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[s.chip, filter === f.key && s.chipActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[s.chipText, filter === f.key && s.chipTextActive]}>{f.label}</Text>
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
            <Ionicons name="people-outline" size={48} color={C.border} />
            <Text style={s.emptyText}>No loans found</Text>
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
    backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 20,
    width: 38, height: 38, alignItems: 'center', justifyContent: 'center',
  },
  summaryBar: {
    flexDirection: 'row', backgroundColor: '#fff', paddingVertical: 14, paddingHorizontal: 20,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryLabel: { fontSize: 11, color: C.sub, fontWeight: '600', textTransform: 'uppercase' },
  summaryAmount: { fontSize: 18, fontWeight: '700', marginTop: 2 },
  summaryDivider: { width: 1, backgroundColor: C.border, marginVertical: 4 },
  filters: { flexDirection: 'row', padding: 12, gap: 8, backgroundColor: '#fff' },
  chip: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
    backgroundColor: C.bg, borderWidth: 1, borderColor: C.border,
  },
  chipActive: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: C.sub },
  chipTextActive: { color: '#fff' },
  list: { padding: 16, gap: 12, paddingBottom: 30 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 16, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  loanTypeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  loanTypeBadgeText: { fontSize: 12, fontWeight: '700' },
  settledBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  settledText: { fontSize: 12, color: C.green, fontWeight: '600' },
  personName: { fontSize: 18, fontWeight: '700', color: C.text, marginBottom: 2 },
  desc: { fontSize: 13, color: C.sub, marginBottom: 8 },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  amountLabel: { fontSize: 11, color: C.sub, textTransform: 'uppercase', marginBottom: 2 },
  amount: { fontSize: 15, fontWeight: '700', color: C.text },
  progressBg: { height: 6, backgroundColor: C.bg, borderRadius: 3, marginTop: 14, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
  progressLabel: { fontSize: 11, color: C.sub, marginTop: 4 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 10 },
  emptyText: { color: C.sub, fontSize: 15 },
});
