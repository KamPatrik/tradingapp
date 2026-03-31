# T212 Analytics — Trading 212 Portfolio Dashboard

A modern, sleek portfolio analytics dashboard for Trading 212. Built with React, TypeScript, Tailwind CSS, Recharts, and Firebase.

![Dashboard Preview](https://img.shields.io/badge/Stack-React%20%2B%20Firebase%20%2B%20T212%20API-blue)

## Features

- 📊 **Dashboard** — Total value, P&L, allocation pie chart, performance over time
- 📈 **Performance** — Cumulative returns, daily returns, drawdown analysis
- 💼 **Portfolio** — Searchable/sortable cards for each position with P&L, weight, prices
- 💰 **Dividends** — Monthly/yearly charts, dividends by stock, recent dividend list
- 🔄 **Transactions** — Deposits, withdrawals, net flow
- 🔐 **Auth** — Firebase Email/Password + Google sign-in
- 💾 **Data Persistence** — All data synced to Firestore for historical tracking
- 🕒 **Auto-Snapshots** — Firebase Cloud Function creates a daily portfolio snapshot (weekdays at 22:00 UTC)
- 🌙 **Dark Mode** — Beautiful dark theme by default

---

## Prerequisites

- **Node.js** 18+ (recommended: 20)
- **npm** or **pnpm**
- A **Trading 212** account (with API access enabled)
- A **Firebase** project (free Spark plan works for auth + Firestore; Blaze plan needed for Cloud Functions)

---

## Step 1: Create a Firebase Project

1. Go to **[Firebase Console](https://console.firebase.google.com/)**
2. Click **"Create a project"** → name it (e.g. `t212-analytics`)
3. Disable Google Analytics (optional, not needed)
4. Wait for the project to create

### Enable Authentication

1. In Firebase Console → **Authentication** → **Get Started**
2. Enable **Email/Password** sign-in method
3. Enable **Google** sign-in method (optional but nice to have)

### Enable Firestore

1. In Firebase Console → **Firestore Database** → **Create Database**
2. Start in **production mode** (our security rules are already set up)
3. Choose the closest region to you

### Get Firebase Config

1. Firebase Console → **Project Settings** (gear icon) → scroll down
2. Click **"Add app"** → choose **Web** (</> icon)
3. Name it `t212-analytics` → click **Register**
4. Copy the `firebaseConfig` object — you'll need these values

---

## Step 2: Get Your Trading 212 API Key

1. Open **Trading 212** app or web platform
2. Go to **Settings** → **API (Beta)**
3. Click **"Generate API Key"**
4. Copy the key (keep it safe!)

> **Note:** The API is currently in beta. If you don't see it, you may need to request access from Trading 212 support.

---

## Step 3: Project Setup

```bash
# Clone or download the project, then:
cd 212

# Install dependencies
npm install

# Copy the example env file
cp .env.example .env
```

Edit `.env` with your Firebase config:

```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=t212-analytics.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=t212-analytics
VITE_FIREBASE_STORAGE_BUCKET=t212-analytics.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123
```

> **DO NOT** put your Trading 212 API key in the `.env` file. You'll enter it in the app's Settings page after logging in. It's stored securely in Firestore.

---

## Step 4: Run the App

```bash
npm run dev
```

Open **http://localhost:5173** in your browser.

1. **Register** an account (or sign in with Google)
2. Go to **Settings**
3. Paste your **Trading 212 API key**
4. Click **Test** to verify the connection
5. Click **Save Settings**
6. Go to **Dashboard** and click **Sync** to pull your data!

---

## Step 5: Deploy Firebase Functions (Optional)

For production use, you'll want to deploy the Cloud Functions that act as a secure API proxy.

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Initialize (select your project)
firebase use your-project-id

# Install function dependencies
cd functions
npm install
cd ..

# Deploy functions
firebase deploy --only functions

# Deploy Firestore rules
firebase deploy --only firestore:rules
```

### Deploy the Frontend to Firebase Hosting

```bash
# Build
npm run build

# Deploy
firebase deploy --only hosting
```

---

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Browser    │────▶│  Vite Dev Proxy  │────▶│  Trading 212    │
│  (React App) │     │  (dev only)      │     │  REST API       │
└──────┬───────┘     └──────────────────┘     └─────────────────┘
       │                                              ▲
       │ (production)                                 │
       ▼                                              │
┌──────────────┐     ┌──────────────────┐             │
│   Firebase   │────▶│  Cloud Functions │─────────────┘
│   Hosting    │     │  (API Proxy)     │
└──────────────┘     └──────┬───────────┘
                            │
                     ┌──────▼───────────┐
                     │    Firestore     │
                     │  (User Data,     │
                     │   Snapshots,     │
                     │   Dividends...)  │
                     └──────────────────┘
```

### How Data Flows

1. **Local dev:** Vite's dev server proxies Trading 212 API requests to bypass CORS
2. **Production:** Firebase Cloud Functions act as the proxy (authenticated via Firebase Auth)
3. **Sync button:** Fetches all data from T212 API → saves to Firestore → updates UI
4. **Historical data:** Each sync saves a daily snapshot to Firestore, enabling performance charts over time
5. **Auto-snapshots:** A scheduled Cloud Function can automatically create daily snapshots

---

## Project Structure

```
212/
├── src/
│   ├── components/
│   │   ├── auth/          # ProtectedRoute
│   │   ├── dashboard/     # StatsCards, PerformanceChart, AllocationPie, DividendChart, TopMovers
│   │   ├── layout/        # Sidebar, Header, Layout
│   │   └── ui/            # shadcn/ui components (Button, Card, Input, etc.)
│   ├── context/           # AuthContext (Firebase Auth)
│   ├── hooks/             # usePortfolio (main data hook)
│   ├── lib/
│   │   ├── firebase.ts    # Firebase initialization
│   │   ├── firestore.ts   # Firestore CRUD operations
│   │   ├── trading212.ts  # Trading 212 API client
│   │   └── utils.ts       # Formatting, colors, helpers
│   ├── pages/             # Dashboard, Portfolio, Dividends, Transactions, Performance, Settings, Login
│   ├── types/             # TypeScript types for T212 API responses
│   ├── App.tsx            # Router setup
│   ├── main.tsx           # Entry point
│   └── index.css          # Tailwind + CSS variables
├── functions/             # Firebase Cloud Functions (API proxy + auto-snapshot)
├── .env.example           # Environment variables template
├── firebase.json          # Firebase config
├── firestore.rules        # Security rules
└── package.json
```

---

## Troubleshooting

| Issue | Solution |
|-------|---------|
| CORS errors in browser | In dev, the Vite proxy handles this. In production, use Cloud Functions. |
| "Rate limited" error | Trading 212 allows ~30 reqs/min. Wait a bit and try again. |
| API key not working | Make sure you're using the right mode (Live vs Demo) in Settings. |
| No data after sync | Check the browser console for errors. Ensure your API key has the right permissions. |
| Firestore permission denied | Make sure you're logged in and the Firestore rules are deployed. |

---

## Trading 212 API Rate Limits

- **~30 requests per minute** globally
- The "Sync" button fetches all paginated data in one go — use sparingly
- Daily auto-snapshots only make 2 requests per user

---

## License

MIT — use it however you like.
