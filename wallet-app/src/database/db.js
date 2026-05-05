import * as SQLite from 'expo-sqlite';

let db = null;

export const getDatabase = async () => {
  if (!db) {
    db = await SQLite.openDatabaseAsync('wallet.db');
  }
  return db;
};

export const initDatabase = async () => {
  const database = await getDatabase();

  await database.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('income','expense','deposit','withdrawal')),
      amount REAL NOT NULL,
      category TEXT,
      description TEXT,
      date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      loan_type TEXT NOT NULL CHECK(loan_type IN ('borrowed','lent')),
      person_name TEXT NOT NULL,
      amount REAL NOT NULL,
      paid_amount REAL NOT NULL DEFAULT 0,
      description TEXT,
      date TEXT NOT NULL,
      is_settled INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS loan_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      loan_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      notes TEXT,
      FOREIGN KEY (loan_id) REFERENCES loans(id)
    );
  `);
};

// ─── Transactions ───────────────────────────────────────────────────────────

export const addTransaction = async ({ type, amount, category, description, date }) => {
  const database = await getDatabase();
  const result = await database.runAsync(
    `INSERT INTO transactions (type, amount, category, description, date) VALUES (?, ?, ?, ?, ?)`,
    [type, amount, category || '', description || '', date]
  );
  return result.lastInsertRowId;
};

export const getTransactions = async (limit = 100) => {
  const database = await getDatabase();
  return await database.getAllAsync(
    `SELECT * FROM transactions ORDER BY date DESC, created_at DESC LIMIT ?`,
    [limit]
  );
};

export const deleteTransaction = async (id) => {
  const database = await getDatabase();
  await database.runAsync(`DELETE FROM transactions WHERE id = ?`, [id]);
};

export const getBalance = async () => {
  const database = await getDatabase();
  const row = await database.getFirstAsync(`
    SELECT
      COALESCE(SUM(CASE WHEN type IN ('income','deposit') THEN amount ELSE 0 END), 0) as total_in,
      COALESCE(SUM(CASE WHEN type IN ('expense','withdrawal') THEN amount ELSE 0 END), 0) as total_out
    FROM transactions
  `);
  return {
    totalIn: row.total_in,
    totalOut: row.total_out,
    balance: row.total_in - row.total_out,
  };
};

// ─── Loans ──────────────────────────────────────────────────────────────────

export const addLoan = async ({ loan_type, person_name, amount, description, date }) => {
  const database = await getDatabase();
  const result = await database.runAsync(
    `INSERT INTO loans (loan_type, person_name, amount, description, date) VALUES (?, ?, ?, ?, ?)`,
    [loan_type, person_name, amount, description || '', date]
  );
  return result.lastInsertRowId;
};

export const getLoans = async (settled = false) => {
  const database = await getDatabase();
  return await database.getAllAsync(
    `SELECT * FROM loans WHERE is_settled = ? ORDER BY date DESC`,
    [settled ? 1 : 0]
  );
};

export const getAllLoans = async () => {
  const database = await getDatabase();
  return await database.getAllAsync(`SELECT * FROM loans ORDER BY is_settled ASC, date DESC`);
};

export const recordLoanPayment = async (loanId, paymentAmount, date, notes = '') => {
  const database = await getDatabase();

  await database.runAsync(
    `INSERT INTO loan_payments (loan_id, amount, date, notes) VALUES (?, ?, ?, ?)`,
    [loanId, paymentAmount, date, notes]
  );

  const loan = await database.getFirstAsync(`SELECT * FROM loans WHERE id = ?`, [loanId]);
  const newPaid = loan.paid_amount + paymentAmount;
  const isSettled = newPaid >= loan.amount ? 1 : 0;

  await database.runAsync(
    `UPDATE loans SET paid_amount = ?, is_settled = ? WHERE id = ?`,
    [newPaid, isSettled, loanId]
  );
};

export const getLoanPayments = async (loanId) => {
  const database = await getDatabase();
  return await database.getAllAsync(
    `SELECT * FROM loan_payments WHERE loan_id = ? ORDER BY date DESC`,
    [loanId]
  );
};

export const deleteLoan = async (id) => {
  const database = await getDatabase();
  await database.runAsync(`DELETE FROM loan_payments WHERE loan_id = ?`, [id]);
  await database.runAsync(`DELETE FROM loans WHERE id = ?`, [id]);
};

export const getLoanSummary = async () => {
  const database = await getDatabase();
  const row = await database.getFirstAsync(`
    SELECT
      COALESCE(SUM(CASE WHEN loan_type='borrowed' AND is_settled=0 THEN amount - paid_amount ELSE 0 END),0) as total_owed,
      COALESCE(SUM(CASE WHEN loan_type='lent' AND is_settled=0 THEN amount - paid_amount ELSE 0 END),0) as total_receivable
    FROM loans
  `);
  return row;
};
