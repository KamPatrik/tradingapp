import { firebaseConfig } from './config.js';
import { onAuthChange, signIn, signUp, signInWithGoogle, logout, db } from './auth.js';
import { T212, Store } from './api.js';
import { icons, el, html, show, hide, spinner, timeAgo } from './utils.js';

import * as loginPage from './pages/login.js';
import * as dashboardPage from './pages/dashboard.js';
import * as portfolioPage from './pages/portfolio.js';
import * as dividendsPage from './pages/dividends.js';
import * as transactionsPage from './pages/transactions.js';
import * as performancePage from './pages/performance.js';
import * as settingsPage from './pages/settings.js';

// ══════════════════════════════════════════
// State
// ══════════════════════════════════════════

const state = {
  user: null,
  settings: null,
  positions: [],   // enriched
  cash: null,
  dividends: [],
  orders: [],
  transactions: [],
  instruments: [],
  snapshots: [],
  lastSync: null,
  syncing: false,
  // Computed
  totalValue: 0,
  totalInvested: 0,
  totalPnL: 0,
  totalReturn: 0,
  freeCash: 0,
  dividendSummary: { total: 0, avgMonthly: 0, byMonth: [], byTicker: [], last: null },
};

let currentPage = null;

// ══════════════════════════════════════════
// Routes
// ══════════════════════════════════════════

const routes = {
  '#/': { page: dashboardPage, title: 'Dashboard', subtitle: 'Portfolio overview' },
  '#/portfolio': { page: portfolioPage, title: 'Portfolio', subtitle: () => `${state.positions.length} positions` },
  '#/dividends': { page: dividendsPage, title: 'Dividends', subtitle: 'Income analysis' },
  '#/transactions': { page: transactionsPage, title: 'Transactions', subtitle: () => `${state.transactions.length} transactions` },
  '#/performance': { page: performancePage, title: 'Performance', subtitle: 'Detailed analytics' },
  '#/settings': { page: settingsPage, title: 'Settings', subtitle: 'Configure connection' },
};

const navItems = [
  { path: '#/', label: 'Dashboard', icon: icons.dashboard },
  { path: '#/portfolio', label: 'Portfolio', icon: icons.portfolio },
  { path: '#/dividends', label: 'Dividends', icon: icons.dividends },
  { path: '#/transactions', label: 'Transactions', icon: icons.transactions },
  { path: '#/performance', label: 'Performance', icon: icons.performance },
];

// ══════════════════════════════════════════
// Navigation
// ══════════════════════════════════════════

function navigate(hash) {
  if (!hash || hash === '#') hash = '#/';
  const route = routes[hash];
  if (!route) { window.location.hash = '#/'; return; }

  // Cleanup previous
  if (currentPage?.destroy) currentPage.destroy();

  // Render page
  const content = el('page-content');
  content.innerHTML = route.page.render(state);

  // Init page
  route.page.init(state, actions);
  currentPage = route.page;

  // Update header
  const sub = typeof route.subtitle === 'function' ? route.subtitle() : route.subtitle;
  renderHeader(route.title, sub);

  // Update sidebar active
  document.querySelectorAll('#sidebar-nav a').forEach(a => {
    const isActive = a.getAttribute('href') === hash;
    a.className = `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
      isActive ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}`;
  });
}

function renderHeader(title, subtitle) {
  const hasKey = !!state.settings?.apiKey;
  html('app-header', `
    <div>
      <h1 class="text-base font-semibold">${title}</h1>
      ${subtitle ? `<p class="text-xs text-zinc-500">${subtitle}</p>` : ''}
    </div>
    <div class="flex items-center gap-3">
      <span class="text-xs text-zinc-500">Last sync: ${timeAgo(state.lastSync)}</span>
      ${hasKey ? `
        <button id="btn-sync" class="h-8 px-3 rounded-lg border border-zinc-700 bg-zinc-800/50 text-xs font-medium hover:bg-zinc-800 transition flex items-center gap-1.5 ${state.syncing ? 'opacity-60 pointer-events-none' : ''}">
          ${state.syncing ? spinner('w-3.5 h-3.5') : icons.sync('w-3.5 h-3.5')}
          ${state.syncing ? 'Syncing...' : 'Sync'}
        </button>
      ` : ''}
      <div class="w-8 h-8 rounded-full bg-white text-zinc-900 flex items-center justify-center text-xs font-bold">
        ${(state.user?.displayName?.[0] || state.user?.email?.[0] || 'U').toUpperCase()}
      </div>
    </div>
  `);

  document.getElementById('btn-sync')?.addEventListener('click', syncData);
}

function renderSidebar() {
  html('sidebar-nav', navItems.map(item => `
    <a href="${item.path}" class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-all">
      ${item.icon('w-4 h-4')}
      ${item.label}
    </a>
  `).join(''));

  html('sidebar-bottom', `
    <a href="#/settings" class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-all">
      ${icons.settings('w-4 h-4')} Settings
    </a>
    <button id="btn-logout" class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-red-500/10 hover:text-red-400 transition-all">
      ${icons.logout('w-4 h-4')} Logout
    </button>
  `);

  document.getElementById('btn-logout')?.addEventListener('click', logout);
}

// ══════════════════════════════════════════
// Actions
// ══════════════════════════════════════════

const actions = {
  signIn, signUp, signInWithGoogle, logout,

  async saveSettings(data) {
    if (!state.user) return;
    await Store.updateSettings(state.user.uid, data);
    state.settings = { ...state.settings, ...data };
  },

  navigate(hash) { window.location.hash = hash; },
};

// ══════════════════════════════════════════
// Data loading & sync
// ══════════════════════════════════════════

async function loadCachedData() {
  const uid = state.user.uid;
  const [settings, dividends, orders, transactions, instruments, snapshots] = await Promise.all([
    Store.getSettings(uid),
    Store.getDividends(uid),
    Store.getOrders(uid),
    Store.getTransactions(uid),
    Store.getInstruments(uid),
    Store.getSnapshots(uid),
  ]);

  state.settings = settings;
  state.dividends = dividends;
  state.orders = orders;
  state.transactions = transactions;
  state.instruments = instruments;
  state.snapshots = snapshots;
  state.lastSync = settings?.lastSync || null;

  computeDerived();
}

async function syncData() {
  if (!state.user || !state.settings?.apiKey) return;
  state.syncing = true;
  renderHeader('Syncing...', 'Fetching from Trading 212');

  try {
    const key = state.settings.apiKey;
    const mode = state.settings.accountMode || 'live';

    const [portfolio, cash, dividends, orders, transactions, instruments] = await Promise.all([
      T212.getPortfolio(key, mode),
      T212.getCash(key, mode),
      T212.getDividends(key, mode),
      T212.getOrders(key, mode),
      T212.getTransactions(key, mode),
      T212.getInstruments(key, mode),
    ]);

    state.cash = cash;
    state.dividends = dividends;
    state.orders = orders;
    state.transactions = transactions;
    state.instruments = instruments;

    // Enrich positions
    state.positions = (portfolio || []).map(p => {
      const inst = instruments.find(i => i.ticker === p.ticker);
      const mv = p.quantity * p.currentPrice;
      const cost = p.quantity * p.averagePrice;
      return {
        ...p, name: inst?.name || p.ticker,
        marketValue: mv, weight: cash.total > 0 ? (mv / cash.total) * 100 : 0,
        returnPct: cost > 0 ? (p.ppl / cost) * 100 : 0,
      };
    });

    // Save snapshot
    const today = new Date().toISOString().split('T')[0];
    const snapshot = {
      date: today, totalValue: cash.total, invested: cash.invested,
      ppl: cash.ppl, returnPercent: cash.invested > 0 ? (cash.ppl / cash.invested) * 100 : 0,
      positions: portfolio, cash,
    };

    const uid = state.user.uid;
    await Promise.all([
      Store.saveSnapshot(uid, snapshot),
      Store.saveDividends(uid, dividends),
      Store.saveOrders(uid, orders),
      Store.saveTransactions(uid, transactions),
      Store.saveInstruments(uid, instruments),
      Store.updateLastSync(uid),
    ]);

    state.snapshots = await Store.getSnapshots(uid);
    state.lastSync = new Date().toISOString();
    computeDerived();

    // Re-render current page
    navigate(window.location.hash || '#/');
  } catch (err) {
    console.error('Sync error:', err);
    alert('Sync error: ' + err.message);
  } finally {
    state.syncing = false;
  }
}

function computeDerived() {
  // Compute totals from cash (if available) or snapshots
  if (state.cash) {
    state.totalValue = state.cash.total || 0;
    state.totalInvested = state.cash.invested || 0;
    state.totalPnL = state.cash.ppl || 0;
    state.freeCash = state.cash.free || 0;
  } else if (state.snapshots.length > 0) {
    const last = state.snapshots[state.snapshots.length - 1];
    state.totalValue = last.totalValue || 0;
    state.totalInvested = last.invested || 0;
    state.totalPnL = last.ppl || 0;
    state.freeCash = 0;
  }
  state.totalReturn = state.totalInvested > 0 ? (state.totalPnL / state.totalInvested) * 100 : 0;

  // Enrich positions from last snapshot if we don't have live ones
  if (state.positions.length === 0 && state.snapshots.length > 0) {
    const last = state.snapshots[state.snapshots.length - 1];
    if (last.positions) {
      state.positions = last.positions.map(p => {
        const inst = state.instruments.find(i => i.ticker === p.ticker);
        const mv = p.quantity * p.currentPrice;
        const cost = p.quantity * p.averagePrice;
        return {
          ...p, name: inst?.name || p.ticker,
          marketValue: mv, weight: state.totalValue > 0 ? (mv / state.totalValue) * 100 : 0,
          returnPct: cost > 0 ? (p.ppl / cost) * 100 : 0,
        };
      });
    }
  }

  // Dividend summary
  const total = state.dividends.reduce((s, d) => s + d.amount, 0);
  const byMonthMap = {};
  state.dividends.forEach(d => {
    const m = (d.paidOn || '').substring(0, 7);
    if (m) byMonthMap[m] = (byMonthMap[m] || 0) + d.amount;
  });
  const byMonth = Object.entries(byMonthMap).map(([month, amount]) => ({ month, amount })).sort((a, b) => a.month.localeCompare(b.month));

  const byTickerMap = {};
  state.dividends.forEach(d => { byTickerMap[d.ticker] = (byTickerMap[d.ticker] || 0) + d.amount; });
  const byTicker = Object.entries(byTickerMap).map(([ticker, amount]) => ({ ticker, amount })).sort((a, b) => b.amount - a.amount);

  state.dividendSummary = {
    total, byMonth, byTicker,
    avgMonthly: byMonth.length > 0 ? total / byMonth.length : 0,
    last: state.dividends[0] || null,
  };
}

// ══════════════════════════════════════════
// Auth state & init
// ══════════════════════════════════════════

onAuthChange(async (user) => {
  hide('loading-screen');

  if (user) {
    state.user = user;
    hide('login-page');
    show('main-app');

    renderSidebar();
    await loadCachedData();
    navigate(window.location.hash || '#/');
  } else {
    state.user = null;
    show('login-page');
    hide('main-app');

    html('login-container', loginPage.render());
    loginPage.init(actions);
  }
});

// Hash change listener
window.addEventListener('hashchange', () => {
  if (state.user) navigate(window.location.hash);
});
