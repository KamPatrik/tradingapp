import { icons, spinner, fmtCurrency } from '../utils.js';

export function render(state) {
  const s = state.settings || {};
  return `
  <div class="max-w-2xl space-y-6 animate-fade-in">
    <!-- Message -->
    <div id="settings-msg" class="hidden rounded-lg border p-3 text-sm flex items-center gap-2"></div>

    <!-- API Key Card -->
    <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50">
      <div class="p-5 border-b border-zinc-800/30">
        <h3 class="flex items-center gap-2 font-semibold">${icons.key('w-5 h-5')} Trading 212 API Key</h3>
        <p class="text-xs text-zinc-500 mt-1">Stored securely in your Firebase account.</p>
      </div>
      <div class="p-5 space-y-4">
        <div>
          <label class="text-sm font-medium text-zinc-300 block mb-1.5">API Key</label>
          <div class="flex gap-2">
            <div class="relative flex-1">
              <input id="set-apikey" type="password" placeholder="Paste your Trading 212 API key"
                value="${s.apiKey || ''}"
                class="w-full h-9 px-3 pr-10 rounded-lg border border-zinc-700 bg-zinc-800/50 text-sm font-mono placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500">
              <button id="btn-toggle-key" type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300">
                ${icons.eye('w-4 h-4')}
              </button>
            </div>
            <button id="btn-test" class="h-9 px-4 rounded-lg border border-zinc-700 bg-zinc-800/50 text-sm font-medium hover:bg-zinc-800 transition">Test</button>
          </div>
        </div>

        <div class="rounded-lg bg-zinc-800/30 p-3 space-y-2">
          <h4 class="text-sm font-medium flex items-center gap-1.5">
            <svg class="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            How to get your API key
          </h4>
          <ol class="text-xs text-zinc-500 space-y-1 list-decimal list-inside">
            <li>Open Trading 212 app → <strong class="text-zinc-300">Settings</strong> → <strong class="text-zinc-300">API (Beta)</strong></li>
            <li>Generate a new key</li>
            <li>Copy the <strong class="text-zinc-300">API Key</strong> (long alphanumeric string)</li>
            <li><strong class="text-red-400">Do NOT use the Secret Key</strong> — that's only for webhook verification</li>
            <li>Paste the API key above</li>
          </ol>
          <div class="mt-2 rounded bg-zinc-800/50 p-2 text-xs text-zinc-400">
            <strong class="text-zinc-300">Tip:</strong> If you see both "API Key" and "Secret Key", use only the <strong class="text-zinc-300">API Key</strong>.
          </div>
          <a href="https://helpcentre.trading212.com/hc/en-us/articles/15802645498653-API" target="_blank"
            class="inline-flex items-center gap-1 text-xs text-blue-400 hover:underline mt-1">
            Trading 212 API Docs ${icons.arrowRight('w-3 h-3')}
          </a>
        </div>
      </div>
    </div>

    <!-- Preferences Card -->
    <div class="rounded-xl border border-zinc-800/50 bg-zinc-900/50">
      <div class="p-5 border-b border-zinc-800/30">
        <h3 class="font-semibold">Account Preferences</h3>
      </div>
      <div class="p-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label class="text-sm font-medium text-zinc-300 block mb-1.5">Account Mode</label>
          <select id="set-mode" class="w-full h-9 px-3 rounded-lg border border-zinc-700 bg-zinc-800/50 text-sm text-zinc-300 focus:outline-none">
            <option value="live" ${s.accountMode === 'live' ? 'selected' : ''}>Live Account</option>
            <option value="demo" ${s.accountMode === 'demo' ? 'selected' : ''}>Demo Account</option>
          </select>
          <p class="text-xs text-zinc-500 mt-1">Use "Demo" for practice accounts</p>
        </div>
        <div>
          <label class="text-sm font-medium text-zinc-300 block mb-1.5">Display Currency</label>
          <select id="set-currency" class="w-full h-9 px-3 rounded-lg border border-zinc-700 bg-zinc-800/50 text-sm text-zinc-300 focus:outline-none">
            ${['EUR', 'USD', 'GBP', 'CZK', 'PLN', 'BGN', 'RON'].map(cur =>
              `<option value="${cur}" ${s.currency === cur ? 'selected' : ''}>${cur}</option>`
            ).join('')}
          </select>
          <p class="text-xs text-zinc-500 mt-1">Auto-detected on test</p>
        </div>
      </div>
    </div>

    <!-- Save -->
    <div class="flex justify-end">
      <button id="btn-save-settings" class="h-9 px-5 rounded-lg bg-white text-zinc-900 text-sm font-semibold hover:bg-zinc-200 transition flex items-center gap-2">
        ${icons.save('w-4 h-4')} Save Settings
      </button>
    </div>
  </div>`;
}

export function init(state, actions) {
  let showKey = false;

  function msg(type, text) {
    const el = document.getElementById('settings-msg');
    el.className = `rounded-lg border p-3 text-sm flex items-center gap-2 ${
      type === 'ok' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : 'border-red-500/30 bg-red-500/10 text-red-400'}`;
    el.innerHTML = `${type === 'ok' ? icons.check('w-4 h-4') : icons.alert('w-4 h-4')} ${text}`;
    el.classList.remove('hidden');
  }

  document.getElementById('btn-toggle-key').onclick = () => {
    showKey = !showKey;
    const input = document.getElementById('set-apikey');
    input.type = showKey ? 'text' : 'password';
  };

  document.getElementById('btn-test').onclick = async () => {
    const key = document.getElementById('set-apikey').value.trim();
    if (!key) { msg('err', 'Enter an API key first'); return; }
    const mode = document.getElementById('set-mode').value;
    const btn = document.getElementById('btn-test');
    btn.innerHTML = spinner('w-4 h-4');
    try {
      const res = await fetch(`/api/t212/equity/account/info`, {
        headers: { Authorization: key, 'X-T212-Mode': mode },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const info = await res.json();
      if (info.error) throw new Error(info.error);
      msg('ok', `Connected! Account currency: ${info.currencyCode}`);
      document.getElementById('set-currency').value = info.currencyCode;
    } catch (e) {
      msg('err', `Failed: ${e.message}`);
    }
    btn.textContent = 'Test';
  };

  document.getElementById('btn-save-settings').onclick = async () => {
    const btn = document.getElementById('btn-save-settings');
    btn.innerHTML = spinner('w-4 h-4');
    try {
      await actions.saveSettings({
        apiKey: document.getElementById('set-apikey').value.trim(),
        accountMode: document.getElementById('set-mode').value,
        currency: document.getElementById('set-currency').value,
      });
      msg('ok', 'Settings saved!');
    } catch (e) {
      msg('err', e.message);
    }
    btn.innerHTML = `${icons.save('w-4 h-4')} Save Settings`;
  };
}

export function destroy() {}
