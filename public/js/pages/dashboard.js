import { fmtCurrency, fmtPercent, fmtDateShort, returnColor, returnBg, icons, CHART_COLORS } from '../utils.js';

let perfChart = null;
let allocChart = null;
let divChart = null;

export function render(state) {
  const { totalValue, totalInvested, totalPnL, totalReturn, freeCash, dividendSummary, settings } = state;
  const c = settings?.currency || 'EUR';
  const hasKey = !!settings?.apiKey;

  const stats = [
    { label: 'Total Value', value: fmtCurrency(totalValue, c), icon: icons.wallet('w-3.5 h-3.5'), color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Invested', value: fmtCurrency(totalInvested, c), icon: icons.target('w-3.5 h-3.5'), color: 'text-violet-400', bg: 'bg-violet-500/10' },
    { label: 'Total P&L', value: fmtCurrency(totalPnL, c), sub: fmtPercent(totalReturn), icon: totalPnL >= 0 ? icons.trendUp('w-3.5 h-3.5') : icons.trendDown('w-3.5 h-3.5'), color: totalPnL >= 0 ? 'text-emerald-400' : 'text-red-400', bg: totalPnL >= 0 ? 'bg-emerald-500/10' : 'bg-red-500/10' },
    { label: 'Free Cash', value: fmtCurrency(freeCash, c), icon: icons.portfolio('w-3.5 h-3.5'), color: 'text-orange-400', bg: 'bg-orange-500/10' },
    { label: 'Dividends', value: fmtCurrency(dividendSummary.total, c), icon: icons.dividends('w-3.5 h-3.5'), color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  ];

  return `
  <div class="space-y-6 animate-fade-in">
    ${!hasKey ? `
    <div class="rounded-xl border-2 border-dashed border-zinc-700 p-10 text-center">
      <div class="mx-auto mb-4 w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center">${icons.key('w-6 h-6 text-zinc-400')}</div>
      <h2 class="text-lg font-semibold">Connect Trading 212</h2>
      <p class="mt-2 text-sm text-zinc-400 max-w-md mx-auto">Add your Trading 212 API key in Settings to get started.</p>
      <button onclick="window.location.hash='#/settings'" class="mt-4 px-4 py-2 rounded-lg bg-white text-zinc-900 text-sm font-semibold hover:bg-zinc-200 transition inline-flex items-center gap-2">
        Go to Settings ${icons.arrowRight('w-4 h-4')}
      </button>
    </div>` : ''}

    <!-- Stats -->
    <div class="grid gap-3 grid-cols-2 lg:grid-cols-5">
      ${stats.map(s => `
        <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
          <div class="flex items-center justify-between">
            <span class="text-xs font-medium text-zinc-400">${s.label}</span>
            <div class="w-7 h-7 rounded-lg ${s.bg} flex items-center justify-center ${s.color}">${s.icon}</div>
          </div>
          <div class="mt-2">
            <span class="text-lg font-bold">${s.value}</span>
            ${s.sub ? `<span class="ml-1.5 text-sm font-medium ${s.color}">${s.sub}</span>` : ''}
          </div>
        </div>
      `).join('')}
    </div>

    <!-- Charts row -->
    <div class="grid gap-6 lg:grid-cols-3">
      <div class="lg:col-span-2 rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-sm font-semibold">Portfolio Performance</h3>
          <div class="flex gap-1" id="perf-range-btns"></div>
        </div>
        <div class="chart-container" style="height:280px">
          ${state.snapshots.length < 2
            ? '<div class="flex items-center justify-center h-full text-sm text-zinc-500">Sync daily to build performance history.</div>'
            : '<canvas id="perf-chart"></canvas>'}
        </div>
      </div>
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
        <h3 class="text-sm font-semibold mb-4">Allocation</h3>
        <div class="chart-container" style="height:280px">
          ${state.positions.length === 0
            ? '<div class="flex items-center justify-center h-full text-sm text-zinc-500">No positions.</div>'
            : '<canvas id="alloc-chart"></canvas>'}
        </div>
      </div>
    </div>

    <!-- Dividends + Movers -->
    <div class="grid gap-6 lg:grid-cols-2">
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
        <h3 class="text-sm font-semibold mb-1">Monthly Dividends</h3>
        <p class="text-xs text-zinc-500 mb-4">Total: ${fmtCurrency(dividendSummary.total, c)} · Avg: ${fmtCurrency(dividendSummary.avgMonthly, c)}/mo</p>
        <div class="chart-container" style="height:220px">
          ${dividendSummary.byMonth.length === 0
            ? '<div class="flex items-center justify-center h-full text-sm text-zinc-500">No dividend data.</div>'
            : '<canvas id="div-chart"></canvas>'}
        </div>
      </div>
      <div class="grid gap-4 grid-cols-2">
        <!-- Top Gainers -->
        <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
          <h3 class="flex items-center gap-1.5 text-sm font-semibold mb-3">${icons.trendUp('w-4 h-4 text-emerald-400')} Top Gainers</h3>
          ${state.positions.filter(p=>p.returnPct>0).sort((a,b)=>b.returnPct-a.returnPct).slice(0,5).map(p => `
            <div class="flex justify-between py-1.5 text-xs">
              <div class="truncate"><span class="font-medium">${p.name||p.ticker}</span><br/><span class="text-zinc-500">${p.ticker}</span></div>
              <div class="text-right ml-2"><span class="text-emerald-400 font-medium">${fmtPercent(p.returnPct)}</span><br/><span class="text-zinc-500">${fmtCurrency(p.ppl, c)}</span></div>
            </div>
          `).join('') || '<p class="text-xs text-zinc-500">No data</p>'}
        </div>
        <!-- Top Losers -->
        <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
          <h3 class="flex items-center gap-1.5 text-sm font-semibold mb-3">${icons.trendDown('w-4 h-4 text-red-400')} Top Losers</h3>
          ${state.positions.filter(p=>p.returnPct<0).sort((a,b)=>a.returnPct-b.returnPct).slice(0,5).map(p => `
            <div class="flex justify-between py-1.5 text-xs">
              <div class="truncate"><span class="font-medium">${p.name||p.ticker}</span><br/><span class="text-zinc-500">${p.ticker}</span></div>
              <div class="text-right ml-2"><span class="text-red-400 font-medium">${fmtPercent(p.returnPct)}</span><br/><span class="text-zinc-500">${fmtCurrency(p.ppl, c)}</span></div>
            </div>
          `).join('') || '<p class="text-xs text-zinc-500">No losers</p>'}
        </div>
      </div>
    </div>
  </div>`;
}

export function init(state) {
  const c = state.settings?.currency || 'EUR';

  // Performance chart
  if (state.snapshots.length >= 2) {
    const ctx = document.getElementById('perf-chart');
    if (ctx) {
      const data = state.snapshots;
      const isPositive = data[data.length - 1].ppl >= 0;
      perfChart = new Chart(ctx, {
        type: 'line',
        data: {
          labels: data.map(s => s.date),
          datasets: [
            {
              label: 'Value',
              data: data.map(s => s.totalValue),
              borderColor: isPositive ? '#22c55e' : '#ef4444',
              backgroundColor: isPositive ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
              fill: true, tension: 0.3, pointRadius: 0, borderWidth: 2,
            },
            {
              label: 'Invested',
              data: data.map(s => s.invested),
              borderColor: '#3b82f6',
              borderDash: [5, 5], fill: false, tension: 0.3, pointRadius: 0, borderWidth: 1.5,
            },
          ],
        },
        options: chartOpts(c),
      });
    }
  }

  // Allocation donut
  if (state.positions.length > 0) {
    const ctx = document.getElementById('alloc-chart');
    if (ctx) {
      const sorted = [...state.positions].sort((a, b) => b.marketValue - a.marketValue);
      const top = sorted.slice(0, 8);
      const other = sorted.slice(8);
      const labels = top.map(p => p.ticker);
      const values = top.map(p => p.marketValue);
      if (other.length) {
        labels.push(`Other (${other.length})`);
        values.push(other.reduce((s, p) => s + p.marketValue, 0));
      }
      allocChart = new Chart(ctx, {
        type: 'doughnut',
        data: { labels, datasets: [{ data: values, backgroundColor: CHART_COLORS.slice(0, labels.length), borderWidth: 0 }] },
        options: {
          responsive: true, maintainAspectRatio: false,
          cutout: '55%',
          plugins: {
            legend: { position: 'bottom', labels: { color: '#a1a1aa', font: { size: 10 }, boxWidth: 10, padding: 8 } },
            tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${fmtCurrency(ctx.raw, c)}` } },
          },
        },
      });
    }
  }

  // Dividend bar chart
  if (state.dividendSummary.byMonth.length > 0) {
    const ctx = document.getElementById('div-chart');
    if (ctx) {
      const last12 = state.dividendSummary.byMonth.slice(-12);
      divChart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: last12.map(d => {
            const [y, m] = d.month.split('-');
            return new Date(+y, +m - 1).toLocaleString('en', { month: 'short' });
          }),
          datasets: [{ data: last12.map(d => d.amount), backgroundColor: '#22c55e', borderRadius: 4, maxBarThickness: 32 }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => fmtCurrency(ctx.raw, c) } } },
          scales: {
            x: { grid: { display: false }, ticks: { color: '#71717a', font: { size: 10 } } },
            y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#71717a', font: { size: 10 }, callback: v => fmtCurrency(v, c) } },
          },
        },
      });
    }
  }
}

export function destroy() {
  perfChart?.destroy(); perfChart = null;
  allocChart?.destroy(); allocChart = null;
  divChart?.destroy(); divChart = null;
}

function chartOpts(c) {
  return {
    responsive: true, maintainAspectRatio: false, interaction: { intersect: false, mode: 'index' },
    plugins: {
      legend: { position: 'top', align: 'end', labels: { color: '#a1a1aa', font: { size: 10 }, boxWidth: 12, padding: 12 } },
      tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${fmtCurrency(ctx.raw, c)}` } },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#71717a', font: { size: 10 }, maxTicksLimit: 8, callback: function(v) { return fmtDateShort(this.getLabelForValue(v)); } } },
      y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#71717a', font: { size: 10 }, callback: v => fmtCurrency(v, c) } },
    },
  };
}
