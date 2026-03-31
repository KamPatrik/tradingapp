import { fmtCurrency, fmtDate, icons, CHART_COLORS } from '../utils.js';

let monthChart = null;
let yearChart = null;
let pieChart = null;

export function render(state) {
  const c = state.settings?.currency || 'EUR';
  const s = state.dividendSummary;

  // Yearly aggregation
  const byYear = {};
  state.dividends.forEach(d => { const y = d.paidOn?.substring(0, 4) || '??'; byYear[y] = (byYear[y] || 0) + d.amount; });
  const yearlyData = Object.entries(byYear).sort(([a], [b]) => a.localeCompare(b));

  return `
  <div class="space-y-6 animate-fade-in">
    <!-- Stats -->
    <div class="grid gap-3 grid-cols-2 lg:grid-cols-4">
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
        <div class="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">${icons.dividends('w-3.5 h-3.5')} Total</div>
        <div class="text-xl font-bold text-emerald-400">${fmtCurrency(s.total, c)}</div>
      </div>
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
        <div class="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">${icons.calendar('w-3.5 h-3.5')} Monthly Avg</div>
        <div class="text-xl font-bold">${fmtCurrency(s.avgMonthly, c)}</div>
      </div>
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
        <div class="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">${icons.performance('w-3.5 h-3.5')} Paying Stocks</div>
        <div class="text-xl font-bold">${s.byTicker.length}</div>
      </div>
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
        <div class="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">${icons.calendar('w-3.5 h-3.5')} Last Dividend</div>
        <div class="text-xl font-bold">${s.last ? fmtCurrency(s.last.amount, c) : '—'}</div>
        ${s.last ? `<div class="text-xs text-zinc-500">${s.last.ticker} · ${fmtDate(s.last.paidOn)}</div>` : ''}
      </div>
    </div>

    <!-- Charts -->
    <div class="grid gap-6 lg:grid-cols-2">
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
        <h3 class="text-sm font-semibold mb-4">Monthly Dividends</h3>
        <div class="chart-container" style="height:240px">
          ${s.byMonth.length === 0 ? '<div class="flex items-center justify-center h-full text-sm text-zinc-500">No data</div>' : '<canvas id="div-month-chart"></canvas>'}
        </div>
      </div>
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
        <h3 class="text-sm font-semibold mb-4">Yearly Dividends</h3>
        <div class="chart-container" style="height:240px">
          ${yearlyData.length === 0 ? '<div class="flex items-center justify-center h-full text-sm text-zinc-500">No data</div>' : '<canvas id="div-year-chart"></canvas>'}
        </div>
      </div>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
        <h3 class="text-sm font-semibold mb-4">By Stock</h3>
        <div class="chart-container" style="height:280px">
          ${s.byTicker.length === 0 ? '<div class="flex items-center justify-center h-full text-sm text-zinc-500">No data</div>' : '<canvas id="div-pie-chart"></canvas>'}
        </div>
      </div>
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
        <h3 class="text-sm font-semibold mb-4">Recent Dividends</h3>
        <div class="max-h-80 overflow-y-auto space-y-0">
          ${state.dividends.length === 0 ? '<p class="text-sm text-zinc-500 text-center py-8">No dividends yet</p>' :
            state.dividends.slice(0, 30).map(d => `
              <div class="flex items-center justify-between py-2.5 border-b border-zinc-800/30 last:border-0">
                <div><div class="text-sm font-medium">${d.ticker}</div><div class="text-xs text-zinc-500">${fmtDate(d.paidOn)}</div></div>
                <div class="text-right"><div class="text-sm font-semibold text-emerald-400">${fmtCurrency(d.amount, c)}</div><div class="text-xs text-zinc-500">${d.quantity} shares</div></div>
              </div>
            `).join('')}
        </div>
      </div>
    </div>
  </div>`;
}

export function init(state) {
  const c = state.settings?.currency || 'EUR';
  const s = state.dividendSummary;
  const barOpts = (c) => ({
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => fmtCurrency(ctx.raw, c) } } },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#71717a', font: { size: 10 } } },
      y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#71717a', font: { size: 10 }, callback: v => fmtCurrency(v, c) } },
    },
  });

  // Monthly
  if (s.byMonth.length > 0) {
    const last12 = s.byMonth.slice(-12);
    const ctx = document.getElementById('div-month-chart');
    if (ctx) monthChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: last12.map(d => { const [y, m] = d.month.split('-'); return new Date(+y, +m - 1).toLocaleString('en', { month: 'short' }); }),
        datasets: [{ data: last12.map(d => d.amount), backgroundColor: '#22c55e', borderRadius: 4, maxBarThickness: 32 }],
      },
      options: barOpts(c),
    });
  }

  // Yearly
  const byYear = {};
  state.dividends.forEach(d => { const y = d.paidOn?.substring(0, 4) || '??'; byYear[y] = (byYear[y] || 0) + d.amount; });
  const yearlyData = Object.entries(byYear).sort(([a], [b]) => a.localeCompare(b));
  if (yearlyData.length > 0) {
    const ctx = document.getElementById('div-year-chart');
    if (ctx) yearChart = new Chart(ctx, {
      type: 'bar',
      data: { labels: yearlyData.map(d => d[0]), datasets: [{ data: yearlyData.map(d => d[1]), backgroundColor: '#3b82f6', borderRadius: 4, maxBarThickness: 48 }] },
      options: barOpts(c),
    });
  }

  // Pie
  if (s.byTicker.length > 0) {
    const ctx = document.getElementById('div-pie-chart');
    const top10 = s.byTicker.slice(0, 10);
    if (ctx) pieChart = new Chart(ctx, {
      type: 'doughnut',
      data: { labels: top10.map(d => d.ticker), datasets: [{ data: top10.map(d => d.amount), backgroundColor: CHART_COLORS.slice(0, top10.length), borderWidth: 0 }] },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '55%',
        plugins: {
          legend: { position: 'bottom', labels: { color: '#a1a1aa', font: { size: 10 }, boxWidth: 10, padding: 8 } },
          tooltip: { callbacks: { label: ctx => `${ctx.label}: ${fmtCurrency(ctx.raw, c)}` } },
        },
      },
    });
  }
}

export function destroy() {
  monthChart?.destroy(); monthChart = null;
  yearChart?.destroy(); yearChart = null;
  pieChart?.destroy(); pieChart = null;
}
