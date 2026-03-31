import { fmtCurrency, fmtPercent, fmtDateShort, icons } from '../utils.js';

let valueChart = null;
let returnChart = null;
let dailyChart = null;

export function render(state) {
  const c = state.settings?.currency || 'EUR';
  const snaps = state.snapshots;
  const { totalReturn } = state;

  // Stats
  const startVal = snaps.length > 0 ? snaps[0].totalValue : 0;
  const endVal = snaps.length > 0 ? snaps[snaps.length - 1].totalValue : 0;
  const periodRet = startVal > 0 ? ((endVal - startVal) / startVal) * 100 : 0;
  const peak = Math.max(...snaps.map(s => s.totalValue), 0);
  const drawdown = peak > 0 ? ((endVal - peak) / peak) * 100 : 0;

  return `
  <div class="space-y-6 animate-fade-in">
    <!-- Stats -->
    <div class="grid gap-3 grid-cols-2 lg:grid-cols-4">
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
        <div class="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">${icons.performance('w-3.5 h-3.5')} Period Return</div>
        <div class="text-xl font-bold ${periodRet >= 0 ? 'text-emerald-400' : 'text-red-400'}">${fmtPercent(periodRet)}</div>
      </div>
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
        <div class="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">${icons.target('w-3.5 h-3.5')} All-Time Return</div>
        <div class="text-xl font-bold ${totalReturn >= 0 ? 'text-emerald-400' : 'text-red-400'}">${fmtPercent(totalReturn)}</div>
      </div>
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
        <div class="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">${icons.barChart('w-3.5 h-3.5')} Peak Value</div>
        <div class="text-xl font-bold">${fmtCurrency(peak, c)}</div>
      </div>
      <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
        <div class="flex items-center gap-1.5 text-xs text-zinc-400 mb-1">${icons.trendDown('w-3.5 h-3.5')} Drawdown</div>
        <div class="text-xl font-bold ${drawdown < 0 ? 'text-red-400' : 'text-emerald-400'}">${fmtPercent(drawdown)}</div>
      </div>
    </div>

    <!-- Value vs Invested -->
    <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
      <h3 class="text-sm font-semibold mb-1">Portfolio Value vs Invested</h3>
      <p class="text-xs text-zinc-500 mb-4">Track growth compared to amount invested</p>
      <div class="chart-container" style="height:280px">
        ${snaps.length < 2 ? '<div class="flex items-center justify-center h-full text-sm text-zinc-500">Need at least 2 snapshots. Sync daily.</div>' : '<canvas id="perf-value-chart"></canvas>'}
      </div>
    </div>

    <!-- Cumulative Return -->
    <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
      <h3 class="text-sm font-semibold mb-4">Cumulative Return %</h3>
      <div class="chart-container" style="height:240px">
        ${snaps.length < 2 ? '<div class="flex items-center justify-center h-full text-sm text-zinc-500">Not enough data</div>' : '<canvas id="perf-return-chart"></canvas>'}
      </div>
    </div>

    <!-- Daily Returns -->
    <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
      <h3 class="text-sm font-semibold mb-1">Daily Returns</h3>
      <p class="text-xs text-zinc-500 mb-4">Day-over-day value change</p>
      <div class="chart-container" style="height:200px">
        ${snaps.length < 2 ? '<div class="flex items-center justify-center h-full text-sm text-zinc-500">Not enough data</div>' : '<canvas id="perf-daily-chart"></canvas>'}
      </div>
    </div>
  </div>`;
}

export function init(state) {
  if (state.snapshots.length < 2) return;
  const c = state.settings?.currency || 'EUR';
  const data = state.snapshots;

  // Daily returns
  const dailyReturns = data.map((s, i) => {
    const prev = i > 0 ? data[i - 1].totalValue : s.invested;
    return {
      date: s.date,
      daily: prev > 0 ? ((s.totalValue - prev) / prev) * 100 : 0,
      cumulative: s.invested > 0 ? (s.ppl / s.invested) * 100 : 0,
    };
  });

  const isPos = data[data.length - 1].ppl >= 0;
  const axOpts = (cb) => ({
    x: { grid: { display: false }, ticks: { color: '#71717a', font: { size: 10 }, maxTicksLimit: 8, callback: function(v) { return fmtDateShort(this.getLabelForValue(v)); } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#71717a', font: { size: 10 }, callback: cb } },
  });

  // Value chart
  const ctx1 = document.getElementById('perf-value-chart');
  if (ctx1) valueChart = new Chart(ctx1, {
    type: 'line',
    data: {
      labels: data.map(s => s.date),
      datasets: [
        { label: 'Value', data: data.map(s => s.totalValue), borderColor: isPos ? '#22c55e' : '#ef4444', backgroundColor: isPos ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)', fill: true, tension: 0.3, pointRadius: 0, borderWidth: 2 },
        { label: 'Invested', data: data.map(s => s.invested), borderColor: '#3b82f6', borderDash: [5, 5], fill: false, tension: 0.3, pointRadius: 0, borderWidth: 1.5 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false, interaction: { intersect: false, mode: 'index' },
      plugins: { legend: { position: 'top', align: 'end', labels: { color: '#a1a1aa', font: { size: 10 }, boxWidth: 12 } },
        tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtCurrency(ctx.raw, c)}` } } },
      scales: axOpts(v => fmtCurrency(v, c)),
    },
  });

  // Cumulative return
  const ctx2 = document.getElementById('perf-return-chart');
  if (ctx2) returnChart = new Chart(ctx2, {
    type: 'line',
    data: {
      labels: dailyReturns.map(d => d.date),
      datasets: [{ data: dailyReturns.map(d => d.cumulative), borderColor: '#a855f7', fill: false, tension: 0.3, pointRadius: 0, borderWidth: 2 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => fmtPercent(ctx.raw) } } },
      scales: axOpts(v => `${v.toFixed(1)}%`),
    },
  });

  // Daily returns bar
  const ctx3 = document.getElementById('perf-daily-chart');
  if (ctx3) dailyChart = new Chart(ctx3, {
    type: 'bar',
    data: {
      labels: dailyReturns.slice(1).map(d => d.date),
      datasets: [{
        data: dailyReturns.slice(1).map(d => +d.daily.toFixed(2)),
        backgroundColor: dailyReturns.slice(1).map(d => d.daily >= 0 ? 'rgba(34,197,94,0.6)' : 'rgba(239,68,68,0.6)'),
        borderRadius: 2, maxBarThickness: 8,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => fmtPercent(ctx.raw) } } },
      scales: axOpts(v => `${v}%`),
    },
  });
}

export function destroy() {
  valueChart?.destroy(); valueChart = null;
  returnChart?.destroy(); returnChart = null;
  dailyChart?.destroy(); dailyChart = null;
}
