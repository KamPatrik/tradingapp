import { fmtCurrency, fmtPercent, fmtNumber, returnColor, returnBg, icons } from '../utils.js';

export function render(state) {
  const c = state.settings?.currency || 'EUR';
  const positions = state.positions;

  return `
  <div class="space-y-5 animate-fade-in">
    <!-- Filters -->
    <div class="flex items-center gap-3">
      <div class="relative flex-1 max-w-xs">
        <div class="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">${icons.search('w-4 h-4')}</div>
        <input id="port-search" type="text" placeholder="Search positions..."
          class="w-full h-9 pl-9 pr-3 rounded-lg border border-zinc-800 bg-zinc-900/50 text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-600">
      </div>
      <select id="port-sort" class="h-9 px-3 rounded-lg border border-zinc-800 bg-zinc-900/50 text-sm text-zinc-300 focus:outline-none">
        <option value="marketValue">Market Value</option>
        <option value="ppl">P&L</option>
        <option value="returnPct">Return %</option>
        <option value="weight">Weight</option>
        <option value="name">Name</option>
      </select>
    </div>

    <!-- Positions grid -->
    <div id="port-grid" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      ${positions.length === 0 ? `<div class="col-span-full text-center py-12 text-sm text-zinc-500">No positions. Sync your data.</div>` :
        renderPositions(positions, c)}
    </div>
  </div>`;
}

function renderPositions(positions, c) {
  return positions.map(p => `
    <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4 hover:border-zinc-700 transition">
      <div class="flex items-start justify-between mb-3">
        <div class="min-w-0 flex-1">
          <h3 class="font-semibold text-sm truncate">${p.name || p.ticker}</h3>
          <p class="text-xs text-zinc-500">${p.ticker}</p>
        </div>
        <span class="flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${returnBg(p.returnPct)}">
          ${p.returnPct >= 0 ? icons.trendUp('w-3 h-3') : icons.trendDown('w-3 h-3')}
          ${fmtPercent(p.returnPct)}
        </span>
      </div>
      <div class="space-y-1.5 text-xs">
        <div class="flex justify-between"><span class="text-zinc-500">Value</span><span class="font-medium">${fmtCurrency(p.marketValue, c)}</span></div>
        <div class="flex justify-between"><span class="text-zinc-500">P&L</span><span class="font-medium ${returnColor(p.ppl)}">${fmtCurrency(p.ppl, c)}</span></div>
        <div class="flex justify-between"><span class="text-zinc-500">Qty</span><span class="font-medium">${fmtNumber(p.quantity)}</span></div>
        <div class="flex justify-between"><span class="text-zinc-500">Avg Price</span><span class="font-medium">${fmtCurrency(p.averagePrice, c)}</span></div>
        <div class="flex justify-between"><span class="text-zinc-500">Current</span><span class="font-medium">${fmtCurrency(p.currentPrice, c)}</span></div>
        <div class="flex justify-between"><span class="text-zinc-500">Weight</span><span class="font-medium">${p.weight.toFixed(1)}%</span></div>
      </div>
      <div class="mt-3 h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
        <div class="h-full rounded-full bg-white/80 transition-all" style="width:${Math.min(p.weight, 100)}%"></div>
      </div>
    </div>
  `).join('');
}

export function init(state) {
  const c = state.settings?.currency || 'EUR';
  const searchEl = document.getElementById('port-search');
  const sortEl = document.getElementById('port-sort');
  const grid = document.getElementById('port-grid');

  function update() {
    const q = (searchEl?.value || '').toLowerCase();
    const sortBy = sortEl?.value || 'marketValue';
    let filtered = state.positions.filter(p =>
      p.ticker.toLowerCase().includes(q) || (p.name || '').toLowerCase().includes(q)
    );
    filtered.sort((a, b) => {
      if (sortBy === 'name') return (a.name || a.ticker).localeCompare(b.name || b.ticker);
      return (b[sortBy] || 0) - (a[sortBy] || 0);
    });
    grid.innerHTML = filtered.length === 0
      ? '<div class="col-span-full text-center py-12 text-sm text-zinc-500">No matches</div>'
      : renderPositions(filtered, c);
  }

  searchEl?.addEventListener('input', update);
  sortEl?.addEventListener('change', update);
}

export function destroy() {}
