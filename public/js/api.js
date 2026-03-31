import { db } from './auth.js';

// ══════════════════════════════════════════════════════
// Trading 212 API Client (talks to our local proxy)
// ══════════════════════════════════════════════════════

async function t212(endpoint, apiKey, mode = 'live') {
  if (!apiKey) throw new Error('No API key set. Go to Settings.');
  const res = await fetch(`/api/t212${endpoint}`, {
    headers: {
      'Authorization': apiKey,
      'X-T212-Mode': mode,
    },
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error('Invalid API key.');
    if (res.status === 429) throw new Error('Rate limited. Wait a minute.');
    throw new Error(`API error ${res.status}`);
  }
  return res.json();
}

async function t212Paginated(endpoint, apiKey, mode = 'live') {
  const all = [];
  let cursor = null;
  do {
    const params = new URLSearchParams({ limit: '50' });
    if (cursor) params.set('cursor', cursor);
    const res = await t212(`${endpoint}?${params}`, apiKey, mode);
    all.push(...(res.items || []));
    cursor = res.nextPagePath
      ? new URL(`https://d.com${res.nextPagePath}`).searchParams.get('cursor')
      : null;
  } while (cursor);
  return all;
}

export const T212 = {
  getPortfolio: (key, mode) => t212('/equity/portfolio', key, mode),
  getCash: (key, mode) => t212('/equity/account/cash', key, mode),
  getAccountInfo: (key, mode) => t212('/equity/account/info', key, mode),
  getDividends: (key, mode) => t212Paginated('/equity/history/dividends', key, mode),
  getOrders: (key, mode) => t212Paginated('/equity/history/orders', key, mode),
  getTransactions: (key, mode) => t212Paginated('/equity/history/transactions', key, mode),
  getInstruments: (key, mode) => t212('/equity/metadata/instruments', key, mode),
};

// ══════════════════════════════════════════════════════
// Firestore data layer
// ══════════════════════════════════════════════════════

function userRef(uid) { return db.collection('users').doc(uid); }

export const Store = {
  // Settings
  async getSettings(uid) {
    const doc = await userRef(uid).get();
    return doc.exists ? doc.data() : null;
  },

  async updateSettings(uid, data) {
    await userRef(uid).update(data);
  },

  // Snapshots
  async saveSnapshot(uid, snapshot) {
    await userRef(uid).collection('snapshots').doc(snapshot.date).set(snapshot, { merge: true });
  },

  async getSnapshots(uid, limitN = 365) {
    const snap = await userRef(uid).collection('snapshots')
      .orderBy('date', 'desc').limit(limitN).get();
    return snap.docs.map(d => d.data()).reverse();
  },

  // Dividends
  async saveDividends(uid, dividends) {
    const batch = db.batch();
    dividends.forEach(d => {
      batch.set(userRef(uid).collection('dividends').doc(d.reference), d, { merge: true });
    });
    await batch.commit();
  },

  async getDividends(uid) {
    const snap = await userRef(uid).collection('dividends').orderBy('paidOn', 'desc').get();
    return snap.docs.map(d => d.data());
  },

  // Orders
  async saveOrders(uid, orders) {
    const batch = db.batch();
    orders.forEach(o => {
      batch.set(userRef(uid).collection('orders').doc(String(o.id)), o, { merge: true });
    });
    await batch.commit();
  },

  async getOrders(uid) {
    const snap = await userRef(uid).collection('orders').orderBy('dateExecuted', 'desc').get();
    return snap.docs.map(d => d.data());
  },

  // Transactions
  async saveTransactions(uid, txs) {
    const batch = db.batch();
    txs.forEach(t => {
      batch.set(userRef(uid).collection('transactions').doc(t.reference), t, { merge: true });
    });
    await batch.commit();
  },

  async getTransactions(uid) {
    const snap = await userRef(uid).collection('transactions').orderBy('dateTime', 'desc').get();
    return snap.docs.map(d => d.data());
  },

  // Instruments cache
  async saveInstruments(uid, instruments) {
    await userRef(uid).collection('cache').doc('instruments').set({
      data: instruments, updatedAt: new Date().toISOString(),
    });
  },

  async getInstruments(uid) {
    const doc = await userRef(uid).collection('cache').doc('instruments').get();
    return doc.exists ? doc.data().data : [];
  },

  // Last sync
  async updateLastSync(uid) {
    await userRef(uid).update({ lastSync: new Date().toISOString() });
  },
};
