import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, Alert, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { addTransaction } from '../database/db';

const C = {
  primary: '#1A73E8', green: '#34A853', red: '#EA4335',
  bg: '#F0F4FF', card: '#FFFFFF', text: '#202124', sub: '#5F6368', border: '#E8EAED',
};

const TYPES = [
  { key: 'income',     label: 'Income',     icon: 'arrow-down-circle', color: C.green },
  { key: 'expense',    label: 'Expense',    icon: 'arrow-up-circle',   color: C.red },
  { key: 'deposit',    label: 'Deposit',    icon: 'wallet',            color: C.green },
  { key: 'withdrawal', label: 'Withdrawal', icon: 'cash',              color: C.red },
];

const CATEGORIES = {
  income:     ['Salary', 'Freelance', 'Business', 'Investment', 'Gift', 'Other'],
  expense:    ['Food', 'Transport', 'Utilities', 'Rent', 'Shopping', 'Health', 'Education', 'Other'],
  deposit:    ['Savings', 'Transfer', 'Other'],
  withdrawal: ['ATM', 'Transfer', 'Other'],
};

const today = () => new Date().toISOString().split('T')[0];

export default function AddTransactionScreen({ navigation, route }) {
  const defaultType = route?.params?.defaultType || 'income';
  const [type, setType] = useState(defaultType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(today());
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }
    if (!date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Invalid Date', 'Please use YYYY-MM-DD format.');
      return;
    }
    setSaving(true);
    try {
      await addTransaction({ type, amount: parseFloat(amount), category, description, date });
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', 'Failed to save transaction.');
    } finally {
      setSaving(false);
    }
  };

  const selectedType = TYPES.find((t) => t.key === type);

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.primary} />
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Add Transaction</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {/* Type selector */}
        <Text style={s.label}>Transaction Type</Text>
        <View style={s.typeRow}>
          {TYPES.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[s.typeBtn, type === t.key && { backgroundColor: t.color, borderColor: t.color }]}
              onPress={() => { setType(t.key); setCategory(''); }}
            >
              <Ionicons name={t.icon} size={18} color={type === t.key ? '#fff' : t.color} />
              <Text style={[s.typeBtnText, type === t.key && { color: '#fff' }]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Amount */}
        <Text style={s.label}>Amount (BDT)</Text>
        <View style={s.inputRow}>
          <Text style={s.currency}>৳</Text>
          <TextInput
            style={s.amountInput}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor="#ccc"
          />
        </View>

        {/* Category */}
        <Text style={s.label}>Category</Text>
        <View style={s.catGrid}>
          {(CATEGORIES[type] || []).map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[s.catChip, category === cat && { backgroundColor: selectedType.color, borderColor: selectedType.color }]}
              onPress={() => setCategory(cat)}
            >
              <Text style={[s.catChipText, category === cat && { color: '#fff' }]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Description */}
        <Text style={s.label}>Description (optional)</Text>
        <TextInput
          style={s.textInput}
          value={description}
          onChangeText={setDescription}
          placeholder="e.g. Monthly salary, grocery run..."
          placeholderTextColor="#aaa"
          multiline
        />

        {/* Date */}
        <Text style={s.label}>Date (YYYY-MM-DD)</Text>
        <TextInput
          style={s.textInput}
          value={date}
          onChangeText={setDate}
          placeholder="2025-01-01"
          placeholderTextColor="#aaa"
        />

        <TouchableOpacity
          style={[s.saveBtn, { backgroundColor: selectedType.color }, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
        >
          <Ionicons name="checkmark-circle" size={20} color="#fff" />
          <Text style={s.saveBtnText}>{saving ? 'Saving...' : 'Save Transaction'}</Text>
        </TouchableOpacity>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: C.primary, paddingTop: 50, paddingBottom: 16,
    paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  scroll: { padding: 20 },
  label: { fontSize: 13, fontWeight: '700', color: C.sub, marginBottom: 8, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.5 },
  typeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  typeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14,
    paddingVertical: 10, borderRadius: 24, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.border,
  },
  typeBtnText: { fontSize: 13, fontWeight: '600', color: C.text },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: C.card,
    borderRadius: 14, borderWidth: 1.5, borderColor: C.border, paddingHorizontal: 16,
  },
  currency: { fontSize: 22, fontWeight: '700', color: C.sub, marginRight: 6 },
  amountInput: { flex: 1, fontSize: 28, fontWeight: '700', color: C.text, paddingVertical: 14 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: C.card, borderWidth: 1.5, borderColor: C.border,
  },
  catChipText: { fontSize: 13, fontWeight: '600', color: C.text },
  textInput: {
    backgroundColor: C.card, borderRadius: 14, borderWidth: 1.5, borderColor: C.border,
    padding: 14, fontSize: 15, color: C.text, minHeight: 50,
  },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, borderRadius: 16, paddingVertical: 16, marginTop: 24, elevation: 3,
  },
  saveBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
