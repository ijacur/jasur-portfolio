import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const LANGUAGES = ['uz', 'en', 'ru'];
const APPEARANCES = ['light', 'dark'];
const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 360, height: 800 },
];

const EXPECTED_SECTION_ORDER = ['dossier', 'timeline', 'capabilities', 'systems', 'contact'];
const EXPECTED_DOSSIER_TABS = ['venture', 'engineering', 'origins'];
const EXPECTED_SYSTEM_CARDS = ['medloop', 'dorboz', 'agentic', 'vetloop', 'bots', 'commerce'];
const EXPECTED_FILTERS = [
  { filter: 'all', visibleCards: ['medloop', 'dorboz', 'agentic', 'vetloop', 'bots', 'commerce'] },
  { filter: 'medtech', visibleCards: ['medloop', 'vetloop'] },
  { filter: 'systems', visibleCards: ['dorboz', 'agentic'] },
  { filter: 'commerce', visibleCards: ['bots', 'commerce'] },
];

const EXPECTED_SYSTEM_LINKS = [
  { card: 'medloop', href: 'https://medloopai.vercel.app' },
  { card: 'medloop', href: 'https://turnir-launch-lab.vercel.app' },
  { card: 'dorboz', href: 'https://dorboz.vercel.app' },
  { card: 'agentic', href: 'https://samarkand-boutique.vercel.app' },
  { card: 'agentic', href: 'https://samarkand-courier.vercel.app' },
  { card: 'agentic', href: 'https://github.com/ijacur/samarkand-agentic-web' },
  { card: 'bots', href: 'https://jasur-bots-demo.vercel.app' },
  { card: 'bots', href: 'https://clinic-ai-bot-demo.vercel.app' },
  { card: 'commerce', href: 'https://cabani-shoes-outlet.vercel.app' },
  { card: 'commerce', href: 'https://marvarid-export.vercel.app' },
];

const REQUIRED_ASSETS = [
  '/index.html',
  '/i18n.json',
  '/jasur_shukurov.vcf',
  '/qr_shukurov_jasur.svg',
];

const FORBIDDEN_PLACEHOLDER_PATTERN = /\b(TODO|TBD|FIXME|lorem\s+ipsum|coming\s+soon|placeholder)\b/i;
const FORBIDDEN_LINK_PATTERN = /(example\.com|127\.0\.0\.1|localhost)/i;
const FORBIDDEN_LEGACY_PATTERN = /(american\s+psycho|pierce\s*&\s*pierce|patrick\s+bateman|silian\s+rail|romalian|epivision|\$2\s+vs\s+\$375|sammuleader\.uz|mcmlxxxvii|antigravity\s+systems)/i;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.vcf': 'text/vcard; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function extractInlineI18n(html) {
  const marker = 'const i18n =';
  const markerIndex = html.indexOf(marker);
  assert.notEqual(markerIndex, -1, 'Inline `const i18n =` not found in index.html');

  const startBrace = html.indexOf('{', markerIndex + marker.length);
  assert.notEqual(startBrace, -1, 'Opening brace for inline `const i18n` not found');

  let depth = 0;
  let inString = false;
  let escaped = false;
  let endBrace = -1;

  for (let i = startBrace; i < html.length; i += 1) {
    const ch = html[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        endBrace = i;
        break;
      }
    }
  }

  assert.notEqual(endBrace, -1, 'Closing brace for inline `const i18n` not found');
  return JSON.parse(html.slice(startBrace, endBrace + 1));
}

function assertSetsEqual(actualSet, expectedSet, label) {
  const missing = [...expectedSet].filter((k) => !actualSet.has(k));
  const extra = [...actualSet].filter((k) => !expectedSet.has(k));
  assert.deepEqual(
    { missing, extra },
    { missing: [], extra: [] },
    `${label} mismatch (missing: [${missing.join(', ')}], extra: [${extra.join(', ')}])`
  );
}

function verifyStaticSSOT() {
  const i18nPath = path.join(ROOT_DIR, 'i18n.json');
  const indexPath = path.join(ROOT_DIR, 'index.html');
  const vcfPath = path.join(ROOT_DIR, 'jasur_shukurov.vcf');

  const i18nFile = JSON.parse(fs.readFileSync(i18nPath, 'utf8'));
  const html = fs.readFileSync(indexPath, 'utf8');
  const vcf = fs.readFileSync(vcfPath, 'utf8');
  const inlineI18n = extractInlineI18n(html);

  assert.deepStrictEqual(
    inlineI18n,
    i18nFile,
    'Inline `const i18n` in index.html must strictly equal i18n.json'
  );

  for (const lang of LANGUAGES) {
    assert.ok(i18nFile[lang] && typeof i18nFile[lang] === 'object', `Missing language "${lang}" in i18n.json`);
  }

  const enKeys = new Set(Object.keys(i18nFile.en));
  const uzKeys = new Set(Object.keys(i18nFile.uz));
  const ruKeys = new Set(Object.keys(i18nFile.ru));

  assert.ok(enKeys.size >= 70, `Expected comprehensive i18n dictionary (>= 70 keys), got ${enKeys.size}`);
  assertSetsEqual(uzKeys, enKeys, 'i18n.uz vs i18n.en');
  assertSetsEqual(ruKeys, enKeys, 'i18n.ru vs i18n.en');

  assert.equal(FORBIDDEN_LEGACY_PATTERN.test(html), false, 'Legacy Option A / outdated text found in index.html');
  assert.equal(FORBIDDEN_LEGACY_PATTERN.test(vcf), false, 'Legacy Option A / outdated text found in jasur_shukurov.vcf');
  assert.equal(FORBIDDEN_PLACEHOLDER_PATTERN.test(html), false, 'Forbidden placeholder text found in index.html');

  // Verify updated VCard identity & coordinates
  for (const required of ['MedLoop AI', '+998882233334', 'jasurshukurov701@gmail.com', 'https://t.me/Shukurov_Jasur', 'https://t.me/jasurceo', 'https://github.com/ijacur']) {
    assert.ok(vcf.includes(required), `jasur_shukurov.vcf missing required entry: ${required}`);
  }

  for (const lang of LANGUAGES) {
    for (const [key, value] of Object.entries(i18nFile[lang])) {
      assert.equal(typeof value, 'string', `${lang}.${key} must be a string`);
      assert.ok(value.trim().length > 0, `${lang}.${key} must be a non-empty trimmed string`);
      assert.equal(FORBIDDEN_PLACEHOLDER_PATTERN.test(value), false, `Placeholder text found in ${lang}.${key}`);
      assert.equal(FORBIDDEN_LINK_PATTERN.test(value), false, `Forbidden local/example domain in ${lang}.${key}`);
      assert.equal(FORBIDDEN_LEGACY_PATTERN.test(value), false, `Legacy Option A / outdated text in ${lang}.${key}: ${value}`);
    }
  }

  return i18nFile;
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const relativePath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const resolvedPath = path.resolve(ROOT_DIR, relativePath);

      if (!resolvedPath.startsWith(ROOT_DIR + path.sep) && resolvedPath !== ROOT_DIR) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
        return;
      }

      fs.stat(resolvedPath, (err, stat) => {
        if (err || !stat.isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
          return;
        }
        const ext = path.extname(resolvedPath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': stat.size,
        });
        fs.createReadStream(resolvedPath).pipe(res);
      });
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${address.port}`,
      });
    });
  });
}

async function verifyLocalAssets(baseUrl) {
  for (const assetPath of REQUIRED_ASSETS) {
    const response = await fetch(`${baseUrl}${assetPath}`);
    assert.equal(response.status, 200, `Expected HTTP 200 for ${assetPath}, got ${response.status}`);
    const body = await response.arrayBuffer();
    assert.ok(body.byteLength > 0, `Expected non-empty body for ${assetPath}`);
  }
}

async function launchChrome() {
  const chromePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  assert.ok(fs.existsSync(chromePath), `Chrome binary not found at ${chromePath}`);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jasur-portfolio-v2-cdp-'));
  const proc = spawn(
    chromePath,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${tmpDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-background-networking',
      '--window-size=1280,800',
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );

  try {
    let stderrBuffer = '';
    const wsBrowserUrl = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Timed out waiting for Chrome DevTools URL. stderr:\n${stderrBuffer}`));
      }, 15000);

      proc.once('exit', (code, signal) => {
        clearTimeout(timeout);
        reject(new Error(`Chrome exited prematurely (code=${code}, signal=${signal}). stderr:\n${stderrBuffer}`));
      });

      proc.stderr.on('data', (chunk) => {
        stderrBuffer += chunk.toString();
        const match = stderrBuffer.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (match) {
          clearTimeout(timeout);
          resolve(match[1]);
        }
      });
    });

    const parsed = new URL(wsBrowserUrl);
    const targetsRes = await fetch(`http://127.0.0.1:${parsed.port}/json/list`);
    assert.equal(targetsRes.status, 200, 'Failed to query Chrome /json/list');
    const targets = await targetsRes.json();
    const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    assert.ok(pageTarget, 'No inspectable page target found in Chrome');

    return { proc, tmpDir, pageWsUrl: pageTarget.webSocketDebuggerUrl };
  } catch (err) {
    await shutdownChrome(proc, tmpDir);
    throw err;
  }
}

async function createCdpClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', (err) => reject(err.error || new Error('WebSocket connection error')), { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (typeof msg.id === 'number') {
      const handler = pending.get(msg.id);
      if (handler) {
        pending.delete(msg.id);
        if (msg.error) {
          handler.reject(new Error(`CDP ${handler.method} failed: ${msg.error.message}`));
        } else {
          handler.resolve(msg.result);
        }
      }
      return;
    }

    if (msg.method) {
      const eventHandlers = listeners.get(msg.method);
      if (eventHandlers) {
        for (const fn of eventHandlers) {
          fn(msg.params || {});
        }
      }
    }
  });

  function send(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject, method });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  function on(method, fn) {
    if (!listeners.has(method)) listeners.set(method, new Set());
    listeners.get(method).add(fn);
  }

  function off(method, fn) {
    const set = listeners.get(method);
    if (set) set.delete(fn);
  }

  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      const desc = result.exceptionDetails.exception?.description || result.exceptionDetails.text;
      throw new Error(`Page evaluation threw: ${desc}`);
    }
    return result.result ? result.result.value : undefined;
  }

  async function close() {
    if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
      ws.close();
    }
  }

  return { send, on, off, evaluate, close };
}

async function shutdownChrome(proc, tmpDir) {
  if (proc && proc.exitCode === null && !proc.killed) {
    await new Promise((resolve) => {
      const killTimer = setTimeout(() => {
        try {
          proc.kill('SIGKILL');
        } catch {
          // ignore
        }
      }, 2000);

      proc.once('exit', () => {
        clearTimeout(killTimer);
        resolve();
      });

      try {
        proc.kill('SIGTERM');
      } catch {
        clearTimeout(killTimer);
        resolve();
      }
    });
  }

  if (tmpDir) {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}

function isBenignExternalNetworkError(url, text) {
  const combined = `${url || ''} ${text || ''}`;
  return /fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(combined);
}

async function runBrowserSuite(baseUrl, i18nData) {
  const { proc, tmpDir, pageWsUrl } = await launchChrome();
  let cdp;

  try {
    cdp = await createCdpClient(pageWsUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Log.enable');

    const runtimeErrors = [];
    const localConsoleErrors = [];
    const httpFailures = [];
    const requestUrls = new Map();

    cdp.on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
      runtimeErrors.push(exceptionDetails?.exception?.description || exceptionDetails?.text || 'Unknown exception');
    });

    cdp.on('Network.requestWillBeSent', ({ requestId, request }) => {
      requestUrls.set(requestId, request.url);
    });

    cdp.on('Network.responseReceived', ({ response }) => {
      if (response.url.startsWith(baseUrl) && response.status >= 400) {
        httpFailures.push(`${response.status} ${response.url}`);
      }
    });

    cdp.on('Network.loadingFailed', ({ requestId, errorText }) => {
      const url = requestUrls.get(requestId) || '';
      if (url.startsWith(baseUrl)) {
        httpFailures.push(`loadingFailed ${url}: ${errorText}`);
      }
    });

    cdp.on('Runtime.consoleAPICalled', ({ type, args, stackTrace }) => {
      if (type !== 'error') return;
      const message = (args || []).map((a) => a.value ?? a.description ?? '').join(' ');
      const topUrl = stackTrace?.callFrames?.[0]?.url || '';
      if (!topUrl && isBenignExternalNetworkError('', message)) return;
      if (topUrl && !topUrl.startsWith(baseUrl) && isBenignExternalNetworkError(topUrl, message)) return;
      localConsoleErrors.push(`console.error (${topUrl || 'page'}): ${message}`);
    });

    cdp.on('Log.entryAdded', ({ entry }) => {
      if (entry.level !== 'error') return;
      if (entry.url && !entry.url.startsWith(baseUrl) && isBenignExternalNetworkError(entry.url, entry.text)) return;
      if (!entry.url || entry.url.startsWith(baseUrl)) {
        localConsoleErrors.push(`log.error (${entry.source}): ${entry.text}`);
      }
    });

    const loadDone = new Promise((resolve) => {
      const handler = () => {
        cdp.off('Page.loadEventFired', handler);
        resolve();
      };
      cdp.on('Page.loadEventFired', handler);
    });

    await cdp.send('Page.navigate', { url: `${baseUrl}/index.html` });
    await loadDone;
    await cdp.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');

    // 1. Structural & DOM contract check
    const domAudit = await cdp.evaluate(`(() => {
      const i18nNodes = [...document.querySelectorAll('[data-i18n]')];
      const domKeys = [...new Set(i18nNodes.map((el) => el.getAttribute('data-i18n')))];
      const sections = [...document.querySelectorAll('main section[id]')].map((s) => s.id);
      const systemsEl = document.getElementById('systems');
      const cards = systemsEl ? [...systemsEl.querySelectorAll('.system-card')].map((c) => c.getAttribute('data-system')) : [];
      const links = systemsEl ? [...systemsEl.querySelectorAll('a')].map((a) => ({
        card: a.closest('.system-card')?.getAttribute('data-system') || null,
        href: a.getAttribute('href'),
        target: a.getAttribute('target'),
        rel: (a.getAttribute('rel') || '').split(/\\s+/).filter(Boolean),
      })) : [];

      return {
        domKeys,
        sections,
        cards,
        links,
        hasQrSvg: Boolean(document.querySelector('#contact .qr-code-svg path')),
        hasVcardLink: Boolean(document.querySelector('a[href="jasur_shukurov.vcf"][download]')),
        appearanceAttr: document.documentElement.getAttribute('data-appearance'),
      };
    })()`);

    const enKeySet = new Set(Object.keys(i18nData.en));
    const domKeySet = new Set(domAudit.domKeys);
    assertSetsEqual(domKeySet, enKeySet, 'DOM [data-i18n] vs i18n.json');
    assert.deepEqual(domAudit.sections, EXPECTED_SECTION_ORDER, `Section order mismatch: ${domAudit.sections.join(' -> ')}`);
    assert.deepEqual(domAudit.cards, EXPECTED_SYSTEM_CARDS, 'Expected 6 .system-card elements in order');
    assert.equal(domAudit.links.length, EXPECTED_SYSTEM_LINKS.length, `Expected ${EXPECTED_SYSTEM_LINKS.length} system links`);
    assert.equal(domAudit.hasQrSvg, true, 'Missing #contact Telegram QR vector SVG');
    assert.equal(domAudit.hasVcardLink, true, 'Missing VCard download link');
    assert.equal(domAudit.appearanceAttr, 'light', 'Default appearance on first load must be light');

    for (let i = 0; i < EXPECTED_SYSTEM_LINKS.length; i += 1) {
      const actual = domAudit.links[i];
      const expected = EXPECTED_SYSTEM_LINKS[i];
      assert.equal(actual.card, expected.card, `System link #${i + 1} card mismatch`);
      assert.equal(actual.href, expected.href, `System link #${i + 1} href mismatch`);
      assert.equal(actual.target, '_blank', `System link ${actual.href} must open in new tab`);
      assert.ok(actual.rel.includes('noopener') && actual.rel.includes('noreferrer'), `System link ${actual.href} must include noopener noreferrer`);
    }

    // 2. Language default & live switching (uz -> en -> ru -> uz)
    const initLang = await cdp.evaluate(`(() => ({
      docLang: document.documentElement.lang,
      storedLang: localStorage.getItem('jasur_lang'),
      activeBtns: [...document.querySelectorAll('.lang-btn[aria-pressed="true"]')].map((b) => b.getAttribute('data-lang')),
    }))()`);
    assert.equal(initLang.docLang, 'uz');
    assert.equal(initLang.storedLang, 'uz');
    assert.deepEqual(initLang.activeBtns, ['uz']);

    async function switchAndVerifyLang(lang) {
      await cdp.evaluate(`document.querySelector('.lang-btn[data-lang="${lang}"]')?.click()`);
      await cdp.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');

      const mismatches = await cdp.evaluate(`((expectedMap, targetLang) => {
        if (document.documentElement.lang !== targetLang) return [{ key: 'html[lang]', actual: document.documentElement.lang, expected: targetLang }];
        if (localStorage.getItem('jasur_lang') !== targetLang) return [{ key: 'localStorage', actual: localStorage.getItem('jasur_lang'), expected: targetLang }];
        const out = [];
        const tmp = document.createElement('div');
        for (const el of document.querySelectorAll('[data-i18n]')) {
          const key = el.getAttribute('data-i18n');
          const expectedHtml = expectedMap[key];
          if (!expectedHtml) { out.push({ key, reason: 'missing' }); continue; }
          tmp.innerHTML = expectedHtml;
          if (el.innerHTML !== tmp.innerHTML) out.push({ key, actual: el.innerHTML, expected: tmp.innerHTML });
          if (!el.textContent.trim()) out.push({ key, reason: 'empty' });
        }
        return out;
      })(${JSON.stringify(i18nData[lang])}, "${lang}")`);

      assert.deepEqual(mismatches, [], `Translation mismatch in "${lang}"`);
    }

    for (const lang of ['uz', 'en', 'ru', 'uz']) {
      await switchAndVerifyLang(lang);
    }

    // 3. Appearance toggle (light -> dark -> light)
    for (const mode of APPEARANCES) {
      await cdp.evaluate(`document.querySelector('.theme-btn[data-appearance="${mode}"]')?.click()`);
      const modeState = await cdp.evaluate(`({
        attr: document.documentElement.getAttribute('data-appearance'),
        stored: localStorage.getItem('jasur_appearance'),
        active: [...document.querySelectorAll('.theme-btn[aria-pressed="true"]')].map((b) => b.getAttribute('data-appearance')),
      })`);
      assert.equal(modeState.attr, mode);
      assert.equal(modeState.stored, mode);
      assert.deepEqual(modeState.active, [mode]);
    }
    await cdp.evaluate(`document.querySelector('.theme-btn[data-appearance="light"]')?.click()`);

    // 4. Interactive Hero Dossier tabs (venture, engineering, origins)
    for (const tab of EXPECTED_DOSSIER_TABS) {
      await cdp.evaluate(`document.querySelector('.dossier-tab[data-tab="${tab}"]')?.click()`);
      const tabState = await cdp.evaluate(`({
        selectedTabs: [...document.querySelectorAll('.dossier-tab[aria-selected="true"]')].map((b) => b.getAttribute('data-tab')),
        visiblePanes: [...document.querySelectorAll('.dossier-pane')].filter((p) => !p.hidden).map((p) => p.getAttribute('data-pane')),
      })`);
      assert.deepEqual(tabState.selectedTabs, [tab], `Expected tab "${tab}" selected`);
      assert.deepEqual(tabState.visiblePanes, [tab], `Expected pane "${tab}" visible`);
    }
    await cdp.evaluate(`document.querySelector('.dossier-tab[data-tab="venture"]')?.click()`);

    // 5. Shipped Systems category filtering
    for (const { filter, visibleCards } of EXPECTED_FILTERS) {
      await cdp.evaluate(`document.querySelector('.filter-btn[data-filter="${filter}"]')?.click()`);
      const filterState = await cdp.evaluate(`({
        active: [...document.querySelectorAll('.filter-btn[aria-pressed="true"]')].map((b) => b.getAttribute('data-filter')),
        visible: [...document.querySelectorAll('.system-card')].filter((c) => !c.hidden).map((c) => c.getAttribute('data-system')),
      })`);
      assert.deepEqual(filterState.active, [filter]);
      assert.deepEqual(filterState.visible, visibleCards, `Filter "${filter}" card visibility mismatch`);
    }
    await cdp.evaluate(`document.querySelector('.filter-btn[data-filter="all"]')?.click()`);

    // 6. Responsive geometry checks across 1280x800 and 360x800 for uz, en, ru
    for (const vp of VIEWPORTS) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.width < 768,
      });

      for (const lang of LANGUAGES) {
        await switchAndVerifyLang(lang);
        const m = await cdp.evaluate(`(() => {
          const docEl = document.documentElement;
          const br = document.querySelector('.nav-brand')?.getBoundingClientRect();
          const cr = document.querySelector('.nav-controls')?.getBoundingClientRect();
          const navBrand = br ? { left: br.left, right: br.right, width: br.width, height: br.height } : null;
          const navControls = cr ? { left: cr.left, right: cr.right, width: cr.width, height: cr.height } : null;
          const navLinks = [...document.querySelectorAll('.nav-links a')].map((a) => {
            const r = a.getBoundingClientRect();
            const cs = getComputedStyle(a);
            return { key: a.getAttribute('data-i18n'), display: cs.display, left: r.left, right: r.right, top: r.top, width: r.width, height: r.height };
          });
          const cards = [...document.querySelectorAll('.system-card')].map((c) => {
            const r = c.getBoundingClientRect();
            return { id: c.getAttribute('data-system'), left: r.left, right: r.right, width: r.width, height: r.height };
          });
          return {
            scrollWidth: docEl.scrollWidth,
            clientWidth: docEl.clientWidth,
            navBrand,
            navControls,
            navLinks,
            cards,
            btnHeights: [...document.querySelectorAll('.hero-actions a, .system-links a, .filter-btn')].map((el) => el.getBoundingClientRect().height),
          };
        })()`);

        assert.ok(m.scrollWidth <= m.clientWidth, `Horizontal overflow at ${vp.width}px (${lang}): ${m.scrollWidth} > ${m.clientWidth}`);
        assert.ok(m.navControls && m.navControls.left >= 0 && m.navControls.right <= vp.width, `Nav controls clipped at ${vp.width}px (${lang})`);
        assert.equal(m.cards.length, 6);
        for (const card of m.cards) {
          assert.ok(card.width > 0 && card.height > 0 && card.left >= 0 && card.right <= vp.width, `Card ${card.id} out of bounds at ${vp.width}px (${lang})`);
        }
        assert.ok(Math.min(...m.btnHeights) >= 38, `Touch/click control height too small at ${vp.width}px (${lang}): ${Math.min(...m.btnHeights)}`);

        if (vp.width === 1280) {
          assert.equal(m.navLinks.length, 5, 'Expected 5 nav links on desktop');
          const tops = new Set(m.navLinks.map((l) => Math.round(l.top)));
          assert.equal(tops.size, 1, `Desktop nav links wrapped across lines (${lang})`);
          const minLeft = Math.min(...m.navLinks.map((l) => l.left));
          const maxRight = Math.max(...m.navLinks.map((l) => l.right));
          assert.ok(m.navBrand.right <= minLeft + 2, `Nav links overlap brand at 1280px (${lang})`);
          assert.ok(maxRight <= m.navControls.left + 2, `Nav links overlap controls at 1280px (${lang})`);
        }
      }
    }

    assert.deepEqual(runtimeErrors, [], `Runtime errors: ${runtimeErrors.join(' | ')}`);
    assert.deepEqual(localConsoleErrors, [], `Console errors: ${localConsoleErrors.join(' | ')}`);
    assert.deepEqual(httpFailures, [], `HTTP failures: ${httpFailures.join(' | ')}`);
  } finally {
    if (cdp) {
      try { await cdp.send('Browser.close'); } catch { /* ignore */ }
      await cdp.close();
    }
    await shutdownChrome(proc, tmpDir);
  }
}

async function main() {
  const i18nData = verifyStaticSSOT();
  const { server, baseUrl } = await startStaticServer();
  try {
    await verifyLocalAssets(baseUrl);
    await runBrowserSuite(baseUrl, i18nData);
    console.log('ALL FOUNDER DOSSIER V2 VERIFICATION CHECKS PASSED (SSOT, legacy purge, VCard, uz/en/ru, light/dark, dossier tabs, system filters, 1280px/360px).');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error('PORTFOLIO VERIFICATION FAILED:', err);
  process.exit(1);
});
