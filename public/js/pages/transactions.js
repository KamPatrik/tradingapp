import { fmtCurrency, fmtDate, icons } from '../utils.js';

export function render(state) {
  const c = state.settings?.currency || 'EUR';
  const txs = state.transactions;

  const totalIn = txs.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const totalOut = txs.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  const net = totalIn - totalOut;

  const types = [...new Set(txs.map(t => t.type))];

  return `
  <div class="space-y-5 animate-fade-in">
    <!-- Summary -->
    <div class="grid gap-3 grid-cols-3">
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
        <div class="text-xs text-zinc-400 mb-1">Total Deposits</div>
        <div class="text-xl font-bold text-emerald-400">${fmtCurrency(totalIn, c)}</div>
      </div>
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
        <div class="text-xs text-zinc-400 mb-1">Total Withdrawals</div>
        <div class="text-xl font-bold text-red-400">${fmtCurrency(totalOut, c)}</div>
      </div>
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
        <div class="text-xs text-zinc-400 mb-1">Net Flow</div>
        <div class="text-xl font-bold ${net >= 0 ? 'text-emerald-400' : 'text-red-400'}">${fmtCurrency(net, c)}</div>
      </div>
    </div>

    <!-- Filters -->
    <div class="flex items-center gap-3">
      <div class="relative flex-1 max-w-xs">
        <div class="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">${icons.search('w-4 h-4')}</div>
        <input id="tx-search" type="text" placeholder="Search..."
          class="w-full h-9 pl-9 pr-3 rounded-lg border border-zinc-800 bg-zinc-900/50 text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-600">
      </div>
      <select id="tx-type" class="h-9 px-3 rounded-lg border border-zinc-800 bg-zinc-900/50 text-sm text-zinc-300 focus:outline-none">
        <option value="">All Types</option>
        ${types.map(t => `<option value="${t}">${t}</option>`).join('')}
      </select>
    </div>

    <!-- List -->
    <div id="tx-list" class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 divide-y divide-zinc-800/30">
      ${renderTxList(txs, c)}
    </div>
  </div>`;
}

function renderTxList(txs, c) {
  if (txs.length === 0) return '<div class="py-12 text-center text-sm text-zinc-500">No transactions</div>';
  return txs.map(tx => {
    const isIn = tx.amount > 0;
    return `
    <div class="flex items-center justify-between px-4 py-3 hover:bg-zinc-800/30 transition">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-zinc-800 flex items-center justify-center ${isIn ? 'text-emerald-400' : 'text-red-400'}">
          ${isIn ? icons.trendDown('w-4 h-4') : icons.trendUp('w-4 h-4')}
        </div>
        <div><div class="text-sm font-medium">${tx.type}</div><div class="text-xs text-zinc-500">${fmtDate(tx.dateTime)}</div></div>
      </div>
      <div class="text-sm font-semibold ${isIn ? 'text-emerald-400' : 'text-red-400'}">${isIn ? '+' : ''}${fmtCurrency(tx.amount, c)}</div>
    </div>`;
  }).join('');
}

export function init(state) {
  const c = state.settings?.currency || 'EUR';
  const search = document.getElementById('tx-search');
  const typeEl = document.getElementById('tx-type');
  const list = document.getElementById('tx-list');

  function update() {
    const q = (search?.value || '').toLowerCase();
    const type = typeEl?.value || '';
    let filtered = state.transactions.filter(t => {
      if (type && t.type !== type) return false;
      if (q && !t.type.toLowerCase().includes(q) && !t.reference?.toLowerCase().includes(q)) return false;
      return true;
    });
    list.innerHTML = renderTxList(filtered, c);
  }

  search?.addEventListener('input', update);
  typeEl?.addEventListener('change', update);
}

export function destroy() {}
