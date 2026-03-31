const http = require('http');
const fs = require('fs');
const path = require('path');
const https = require('https');
const { URL } = require('url');

const PORT = 3000;

const MIME = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

// Read .env file
const envPath = path.join(__dirname, '.env');
const env = {};
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf-8').split('\n').forEach(line => {
    const [key, ...val] = line.split('=');
    if (key && val.length) env[key.trim()] = val.join('=').trim();
  });
}

function serveStatic(req, res) {
  let urlPath = req.url.split('?')[0];
  let filePath = path.join(__dirname, 'public', urlPath === '/' ? 'index.html' : urlPath);
  const ext = path.extname(filePath);

  // Inject env into config endpoint
  if (urlPath === '/js/config.js') {
    const configJS = `
export const firebaseConfig = {
  apiKey: "${env.VITE_FIREBASE_API_KEY || ''}",
  authDomain: "${env.VITE_FIREBASE_AUTH_DOMAIN || ''}",
  projectId: "${env.VITE_FIREBASE_PROJECT_ID || ''}",
  storageBucket: "${env.VITE_FIREBASE_STORAGE_BUCKET || ''}",
  messagingSenderId: "${env.VITE_FIREBASE_MESSAGING_SENDER_ID || ''}",
  appId: "${env.VITE_FIREBASE_APP_ID || ''}",
};
`;
    res.writeHead(200, { 'Content-Type': 'application/javascript' });
    res.end(configJS);
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      // SPA fallback
      if (err.code === 'ENOENT' && !ext) {
        fs.readFile(path.join(__dirname, 'public', 'index.html'), (e2, d2) => {
          if (e2) { res.writeHead(500); res.end('Error'); return; }
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(d2);
        });
        return;
      }
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

function proxyT212(req, res) {
  const apiKey = (req.headers['authorization'] || '').trim();
  const mode = req.headers['x-t212-mode'] || 'live';
  const endpoint = req.url.replace('/api/t212', '');
  const host = mode === 'demo' ? 'demo.trading212.com' : 'live.trading212.com';
  const target = `https://${host}/api/v0${endpoint}`;
  const parsed = new URL(target);

  console.log(`[PROXY] ${req.method} ${target}`);
  console.log(`[PROXY] Mode: ${mode} | Key length: ${apiKey.length} | Key preview: ${apiKey.substring(0, 6)}...${apiKey.substring(apiKey.length - 4)}`);

  const opts = {
    hostname: parsed.hostname,
    port: 443,
    path: parsed.pathname + parsed.search,
    method: req.method,
    headers: { Authorization: apiKey, 'Content-Type': 'application/json' },
  };

  const proxy = https.request(opts, (pRes) => {
    console.log(`[PROXY] Response: ${pRes.statusCode} ${pRes.statusMessage}`);
    // If T212 returns 401, send a helpful message
    if (pRes.statusCode === 401) {
      res.writeHead(401, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ error: 'Unauthorized — check that you pasted the API Key (not the Secret Key), and that the account mode (Live/Demo) matches where the key was generated.' }));
      pRes.resume();
      return;
    }
    res.writeHead(pRes.statusCode, {
      'Content-Type': pRes.headers['content-type'] || 'application/json',
      'Access-Control-Allow-Origin': '*',
    });
    pRes.pipe(res);
  });

  proxy.on('error', (err) => {
    res.writeHead(502);
    res.end(JSON.stringify({ error: err.message }));
  });

  req.pipe(proxy);
}

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-T212-Mode',
    });
    res.end();
    return;
  }

  if (req.url === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url.startsWith('/api/t212')) {
    proxyT212(req, res);
  } else {
    serveStatic(req, res);
  }
}).listen(PORT, () => {
  console.log(`\n  ✦ T212 Analytics\n`);
  console.log(`  → http://localhost:${PORT}\n`);
  console.log(`  Ready. Open the URL above in your browser.\n`);
});
