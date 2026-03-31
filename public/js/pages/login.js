import { icons } from '../utils.js';

export function render() {
  return `
  <div class="text-center space-y-6">
    <!-- Logo -->
    <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white">
      <svg class="w-7 h-7 text-zinc-900" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
        <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>
      </svg>
    </div>
    <div>
      <h1 class="text-2xl font-bold">T212 Analytics</h1>
      <p class="text-sm text-zinc-400 mt-1">Advanced portfolio analytics for Trading 212</p>
    </div>

    <!-- Error -->
    <div id="login-error" class="hidden rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400 flex items-center gap-2">
      ${icons.alert('w-4 h-4 shrink-0')}
      <span id="login-error-text"></span>
    </div>

    <!-- Tabs -->
    <div class="bg-zinc-900 rounded-xl border border-zinc-800/50 overflow-hidden">
      <div class="flex border-b border-zinc-800/50">
        <button id="tab-signin" class="flex-1 py-2.5 text-sm font-medium bg-zinc-800 text-white" onclick="window.__switchTab('signin')">Sign In</button>
        <button id="tab-register" class="flex-1 py-2.5 text-sm font-medium text-zinc-400 hover:text-white transition" onclick="window.__switchTab('register')">Register</button>
      </div>

      <!-- Sign In Form -->
      <form id="form-signin" class="p-6 space-y-4">
        <div>
          <label class="text-sm font-medium text-zinc-300 block mb-1.5">Email</label>
          <div class="relative">
            <div class="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">${icons.mail('w-4 h-4')}</div>
            <input id="signin-email" type="email" placeholder="you@example.com" required
              class="w-full h-10 pl-10 pr-3 rounded-lg border border-zinc-700 bg-zinc-800/50 text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500">
          </div>
        </div>
        <div>
          <label class="text-sm font-medium text-zinc-300 block mb-1.5">Password</label>
          <div class="relative">
            <div class="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">${icons.lock('w-4 h-4')}</div>
            <input id="signin-password" type="password" placeholder="••••••••" required
              class="w-full h-10 pl-10 pr-3 rounded-lg border border-zinc-700 bg-zinc-800/50 text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500">
          </div>
        </div>
        <button type="submit" class="w-full h-10 rounded-lg bg-white text-zinc-900 text-sm font-semibold hover:bg-zinc-200 transition">Sign In</button>

        <div class="relative py-2">
          <div class="absolute inset-0 flex items-center"><span class="w-full border-t border-zinc-800"></span></div>
          <div class="relative flex justify-center text-xs"><span class="bg-zinc-900 px-2 text-zinc-500 uppercase">or</span></div>
        </div>

        <button type="button" id="btn-google" class="w-full h-10 rounded-lg border border-zinc-700 bg-zinc-800/50 text-sm font-medium hover:bg-zinc-800 transition flex items-center justify-center gap-2">
          <svg class="w-4 h-4" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
          Continue with Google
        </button>
      </form>

      <!-- Register Form -->
      <form id="form-register" class="p-6 space-y-4 hidden">
        <div>
          <label class="text-sm font-medium text-zinc-300 block mb-1.5">Name</label>
          <div class="relative">
            <div class="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">${icons.user('w-4 h-4')}</div>
            <input id="reg-name" type="text" placeholder="John Doe" required
              class="w-full h-10 pl-10 pr-3 rounded-lg border border-zinc-700 bg-zinc-800/50 text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500">
          </div>
        </div>
        <div>
          <label class="text-sm font-medium text-zinc-300 block mb-1.5">Email</label>
          <div class="relative">
            <div class="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">${icons.mail('w-4 h-4')}</div>
            <input id="reg-email" type="email" placeholder="you@example.com" required
              class="w-full h-10 pl-10 pr-3 rounded-lg border border-zinc-700 bg-zinc-800/50 text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500">
          </div>
        </div>
        <div>
          <label class="text-sm font-medium text-zinc-300 block mb-1.5">Password</label>
          <div class="relative">
            <div class="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">${icons.lock('w-4 h-4')}</div>
            <input id="reg-password" type="password" placeholder="At least 6 characters" minlength="6" required
              class="w-full h-10 pl-10 pr-3 rounded-lg border border-zinc-700 bg-zinc-800/50 text-sm placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-500">
          </div>
        </div>
        <button type="submit" class="w-full h-10 rounded-lg bg-white text-zinc-900 text-sm font-semibold hover:bg-zinc-200 transition">Create Account</button>
      </form>
    </div>
  </div>`;
}

export function init(actions) {
  // Tab switching
  window.__switchTab = (tab) => {
    const si = document.getElementById('form-signin');
    const rg = document.getElementById('form-register');
    const tSi = document.getElementById('tab-signin');
    const tRg = document.getElementById('tab-register');
    if (tab === 'signin') {
      si.classList.remove('hidden'); rg.classList.add('hidden');
      tSi.classList.add('bg-zinc-800', 'text-white'); tSi.classList.remove('text-zinc-400');
      tRg.classList.remove('bg-zinc-800', 'text-white'); tRg.classList.add('text-zinc-400');
    } else {
      rg.classList.remove('hidden'); si.classList.add('hidden');
      tRg.classList.add('bg-zinc-800', 'text-white'); tRg.classList.remove('text-zinc-400');
      tSi.classList.remove('bg-zinc-800', 'text-white'); tSi.classList.add('text-zinc-400');
    }
  };

  function showError(msg) {
    const el = document.getElementById('login-error');
    document.getElementById('login-error-text').textContent = msg;
    el.classList.remove('hidden');
  }

  document.getElementById('form-signin').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await actions.signIn(
        document.getElementById('signin-email').value,
        document.getElementById('signin-password').value,
      );
    } catch (err) {
      showError(err.message.includes('auth/') ? 'Invalid email or password' : err.message);
    }
  };

  document.getElementById('form-register').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await actions.signUp(
        document.getElementById('reg-email').value,
        document.getElementById('reg-password').value,
        document.getElementById('reg-name').value,
      );
    } catch (err) {
      showError(err.message.includes('email-already') ? 'Email already registered' :
        err.message.includes('weak-password') ? 'Password must be at least 6 characters' : err.message);
    }
  };

  document.getElementById('btn-google').onclick = async () => {
    try { await actions.signInWithGoogle(); }
    catch (err) { showError(err.message); }
  };
}
