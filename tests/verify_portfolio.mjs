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

const EXPECTED_I18N_KEY_COUNT = 115;
const LANGUAGES = ['uz', 'en', 'ru'];
const THEMES = ['bone', 'eggshell', 'nimbus', 'noir'];
const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 360, height: 800 },
];

const EXPECTED_DEMO_CARDS = ['bots', 'boutique', 'courier', 'cabani'];
const EXPECTED_DEMO_LINKS = [
  { demo: 'bots', href: 'https://jasur-bots-demo.vercel.app' },
  { demo: 'boutique', href: 'https://samarkand-boutique.vercel.app' },
  { demo: 'boutique', href: 'https://github.com/ijacur/samarkand-agentic-web' },
  { demo: 'courier', href: 'https://samarkand-courier.vercel.app' },
  { demo: 'courier', href: 'https://github.com/ijacur/samarkand-agentic-web' },
  { demo: 'cabani', href: 'https://cabani-shoes-outlet.vercel.app' },
];

const REQUIRED_ASSETS = [
  '/index.html',
  '/jasur_shukurov.vcf',
  '/Jasur_Shukurov_Business_Card_3.5x2.pdf',
  '/Jasur_Shukurov_Business_Card_A4_Sheet.pdf',
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.vcf': 'text/vcard; charset=utf-8',
  '.pdf': 'application/pdf',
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
  const jsonText = html.slice(startBrace, endBrace + 1);
  return JSON.parse(jsonText);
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

  const i18nFile = JSON.parse(fs.readFileSync(i18nPath, 'utf8'));
  const html = fs.readFileSync(indexPath, 'utf8');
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

  assert.equal(enKeys.size, EXPECTED_I18N_KEY_COUNT, `Expected ${EXPECTED_I18N_KEY_COUNT} keys in en, got ${enKeys.size}`);
  assert.equal(uzKeys.size, EXPECTED_I18N_KEY_COUNT, `Expected ${EXPECTED_I18N_KEY_COUNT} keys in uz, got ${uzKeys.size}`);
  assert.equal(ruKeys.size, EXPECTED_I18N_KEY_COUNT, `Expected ${EXPECTED_I18N_KEY_COUNT} keys in ru, got ${ruKeys.size}`);
  assertSetsEqual(uzKeys, enKeys, 'i18n.uz vs i18n.en');
  assertSetsEqual(ruKeys, enKeys, 'i18n.ru vs i18n.en');

  const forbiddenPattern = /\b(TODO|TBD|FIXME|lorem\s+ipsum|coming\s+soon|placeholder)\b/i;
  const forbiddenLinkPattern = /(example\.com|127\.0\.0\.1|localhost)/i;

  for (const lang of LANGUAGES) {
    for (const [key, value] of Object.entries(i18nFile[lang])) {
      assert.equal(typeof value, 'string', `${lang}.${key} must be a string`);
      assert.ok(value.trim().length > 0, `${lang}.${key} must be a non-empty trimmed string`);
      assert.equal(
        forbiddenPattern.test(value),
        false,
        `Forbidden placeholder text found in ${lang}.${key}: ${value}`
      );
      assert.equal(
        forbiddenLinkPattern.test(value),
        false,
        `Forbidden local/example domain found in ${lang}.${key}: ${value}`
      );
    }
  }

  assert.equal(
    forbiddenPattern.test(html),
    false,
    'Forbidden placeholder text found in index.html'
  );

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

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jasur-portfolio-cdp-'));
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
    if (!listeners.has(method)) {
      listeners.set(method, new Set());
    }
    listeners.get(method).add(fn);
  }

  function off(method, fn) {
    const set = listeners.get(method);
    if (set) {
      set.delete(fn);
    }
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
          // Process already exited.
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
      const description = exceptionDetails?.exception?.description || exceptionDetails?.text || 'Unknown exception';
      runtimeErrors.push(description);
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
      if (entry.url && !entry.url.startsWith(baseUrl) && isBenignExternalNetworkError(entry.url, entry.text)) {
        return;
      }
      if (!entry.url || entry.url.startsWith(baseUrl)) {
        localConsoleErrors.push(`log.error (${entry.source}): ${entry.text} [${entry.url || 'no-url'}]`);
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

    // 1. DOM i18n key parity + #demos structure & link integrity
    const domAudit = await cdp.evaluate(`(() => {
      const i18nNodes = [...document.querySelectorAll('[data-i18n]')];
      const domKeys = [...new Set(i18nNodes.map((el) => el.getAttribute('data-i18n')))];
      const sections = [...document.querySelectorAll('section[id]')].map((s) => s.id);
      const demosEl = document.getElementById('demos');
      const demosTitle = document.getElementById('demos-title');
      const cards = demosEl ? [...demosEl.querySelectorAll('.demo-card')].map((c) => c.getAttribute('data-demo')) : [];
      const links = demosEl ? [...demosEl.querySelectorAll('a')].map((a) => ({
        demo: a.closest('.demo-card')?.getAttribute('data-demo') || null,
        href: a.getAttribute('href'),
        target: a.getAttribute('target'),
        rel: (a.getAttribute('rel') || '').split(/\\s+/).filter(Boolean),
      })) : [];

      return {
        domKeys,
        sections,
        hasDemosSection: Boolean(demosEl),
        demosAriaLabelledBy: demosEl?.getAttribute('aria-labelledby') || null,
        hasDemosTitleInside: Boolean(demosEl && demosTitle && demosEl.contains(demosTitle)),
        cards,
        links,
        demosText: demosEl ? demosEl.textContent : '',
      };
    })()`);

    const enKeySet = new Set(Object.keys(i18nData.en));
    const domKeySet = new Set(domAudit.domKeys);
    assert.equal(domKeySet.size, EXPECTED_I18N_KEY_COUNT, `Expected ${EXPECTED_I18N_KEY_COUNT} unique DOM [data-i18n] keys, got ${domKeySet.size}`);
    assertSetsEqual(domKeySet, enKeySet, 'DOM [data-i18n] vs i18n.json');

    assert.ok(domAudit.hasDemosSection, 'Missing #demos section');
    assert.equal(domAudit.demosAriaLabelledBy, 'demos-title', '#demos must have aria-labelledby="demos-title"');
    assert.ok(domAudit.hasDemosTitleInside, '#demos must contain #demos-title');

    const pillarsIdx = domAudit.sections.indexOf('pillars');
    const demosIdx = domAudit.sections.indexOf('demos');
    const channelIdx = domAudit.sections.indexOf('channel');
    assert.ok(pillarsIdx !== -1 && demosIdx !== -1 && channelIdx !== -1, `Expected #pillars, #demos, #channel sections, found: ${domAudit.sections.join(', ')}`);
    assert.equal(demosIdx, pillarsIdx + 1, `#demos must appear directly after #pillars (sections: ${domAudit.sections.join(' -> ')})`);
    assert.equal(channelIdx, demosIdx + 1, `#demos must appear directly before #channel (sections: ${domAudit.sections.join(' -> ')})`);

    assert.deepEqual(domAudit.cards, EXPECTED_DEMO_CARDS, 'Expected 4 .demo-card elements in order: bots, boutique, courier, cabani');
    assert.equal(domAudit.links.length, EXPECTED_DEMO_LINKS.length, `Expected exact ${EXPECTED_DEMO_LINKS.length} <a> links inside #demos`);
    for (let i = 0; i < EXPECTED_DEMO_LINKS.length; i += 1) {
      const actual = domAudit.links[i];
      const expected = EXPECTED_DEMO_LINKS[i];
      assert.equal(actual.demo, expected.demo, `Demo link #${i + 1} belongs to card "${actual.demo}", expected "${expected.demo}"`);
      assert.equal(actual.href, expected.href, `Demo link #${i + 1} href mismatch`);
      assert.equal(actual.target, '_blank', `Demo link ${actual.href} must have target="_blank"`);
      assert.ok(actual.rel.includes('noopener'), `Demo link ${actual.href} rel must contain noopener`);
      assert.ok(actual.rel.includes('noreferrer'), `Demo link ${actual.href} rel must contain noreferrer`);
    }

    // 2. Default language must be 'uz'
    const initialLangState = await cdp.evaluate(`(() => ({
      storedLang: localStorage.getItem('jasur_lang'),
      activeButtons: [...document.querySelectorAll('.lang-btn.active')].map((b) => b.getAttribute('data-lang')),
    }))()`);
    assert.equal(initialLangState.storedLang, 'uz', 'Default language in localStorage must be "uz"');
    assert.deepEqual(initialLangState.activeButtons, ['uz'], 'Default active language button must be "uz"');

    // 3. Language switching sequence uz -> en -> ru -> uz
    async function switchAndVerifyLang(lang) {
      await cdp.evaluate(`(() => {
        const btn = document.querySelector('.lang-btn[data-lang="${lang}"]');
        if (!btn) throw new Error('Missing lang button for ${lang}');
        btn.click();
      })()`);
      await cdp.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');

      const langSnapshot = await cdp.evaluate(`(() => ({
        docLang: document.documentElement.lang,
        storedLang: localStorage.getItem('jasur_lang'),
        activeButtons: [...document.querySelectorAll('.lang-btn.active')].map((b) => b.getAttribute('data-lang')),
        entries: [...document.querySelectorAll('[data-i18n]')].map((el) => ({
          key: el.getAttribute('data-i18n'),
          html: el.innerHTML,
          text: el.textContent.trim(),
          inDemos: Boolean(el.closest('#demos')),
        })),
      }))()`);

      assert.equal(langSnapshot.docLang, lang, `html[lang] must equal "${lang}"`);
      assert.equal(langSnapshot.storedLang, lang, `localStorage.jasur_lang must equal "${lang}"`);
      assert.deepEqual(langSnapshot.activeButtons, [lang], `Active .lang-btn must be ["${lang}"]`);

      const normalizedCheck = await cdp.evaluate(`((expectedMap) => {
        const mismatches = [];
        const tmp = document.createElement('div');
        for (const el of document.querySelectorAll('[data-i18n]')) {
          const key = el.getAttribute('data-i18n');
          const rawExpected = expectedMap[key];
          if (!rawExpected) {
            mismatches.push({ key, reason: 'missing in i18n map' });
            continue;
          }
          tmp.innerHTML = rawExpected;
          if (el.innerHTML !== tmp.innerHTML) {
            mismatches.push({ key, actual: el.innerHTML, expected: tmp.innerHTML });
          }
          if (!el.textContent.trim()) {
            mismatches.push({ key, reason: 'empty textContent' });
          }
        }
        return mismatches;
      })(${JSON.stringify(i18nData[lang])})`);

      assert.deepEqual(normalizedCheck, [], `i18n DOM translation mismatch for "${lang}"`);
    }

    for (const lang of ['uz', 'en', 'ru', 'uz']) {
      await switchAndVerifyLang(lang);
    }

    // 4. Multi-viewport + multi-language layout checks (1280x800 & 360x800 across uz, en, ru)
    for (const vp of VIEWPORTS) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.width < 768,
      });

      for (const lang of LANGUAGES) {
        await switchAndVerifyLang(lang);

        const metrics = await cdp.evaluate(`(() => {
          const docEl = document.documentElement;
          const navControls = document.querySelector('.nav-controls');
          const navBrand = document.querySelector('.nav-brand');
          const navLinks = [...document.querySelectorAll('.nav-links a')].map((a) => {
            const style = getComputedStyle(a);
            const r = a.getBoundingClientRect();
            return {
              key: a.getAttribute('data-i18n'),
              href: a.getAttribute('href'),
              display: style.display,
              visibility: style.visibility,
              left: r.left,
              right: r.right,
              top: r.top,
              width: r.width,
              height: r.height,
            };
          });
          const demoCards = [...document.querySelectorAll('#demos .demo-card')].map((card) => {
            const r = card.getBoundingClientRect();
            return {
              demo: card.getAttribute('data-demo-id') || card.getAttribute('data-demo'),
              left: r.left,
              right: r.right,
              width: r.width,
              height: r.height,
            };
          });
          const controlsRect = navControls ? navControls.getBoundingClientRect() : null;
          const brandRect = navBrand ? navBrand.getBoundingClientRect() : null;
          return {
            scrollWidth: docEl.scrollWidth,
            clientWidth: docEl.clientWidth,
            innerWidth: window.innerWidth,
            demoCards,
            demoCtaHeights: [...document.querySelectorAll('#demos .demo-cta')].map((a) => a.getBoundingClientRect().height),
            controlsRect: controlsRect ? {
              left: controlsRect.left,
              right: controlsRect.right,
              width: controlsRect.width,
              height: controlsRect.height,
            } : null,
            brandRect: brandRect ? {
              left: brandRect.left,
              right: brandRect.right,
            } : null,
            navLinks,
          };
        })()`);

        assert.ok(
          metrics.scrollWidth <= metrics.clientWidth,
          `Horizontal overflow at ${vp.width}x${vp.height} (${lang}): scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`
        );

        assert.equal(metrics.demoCards.length, 4, 'Expected 4 demo cards in layout metrics');
        for (const card of metrics.demoCards) {
          assert.ok(card.width > 0 && card.height > 0, `Card ${card.demo} must have positive dimensions`);
          assert.ok(
            card.left >= 0 && card.right <= vp.width,
            `Card ${card.demo} out of bounds at ${vp.width}px (${lang}): [${card.left}, ${card.right}]`
          );
        }
        assert.ok(
          Math.min(...metrics.demoCtaHeights) >= 44,
          `Expected .demo-cta height >= 44px at ${vp.width}px (${lang}), got ${metrics.demoCtaHeights.join(', ')}`
        );
        if (vp.width === 1280) {
          const roundedHeights = new Set(metrics.demoCards.map((c) => Math.round(c.height)));
          assert.equal(
            roundedHeights.size,
            1,
            `Expected equal .demo-card heights at 1280px (${lang}), got ${metrics.demoCards.map((c) => Math.round(c.height)).join(', ')}`
          );
        }

        assert.ok(metrics.controlsRect && metrics.controlsRect.width > 0, '.nav-controls must be visible');
        assert.ok(
          metrics.controlsRect.left >= 0 && metrics.controlsRect.right <= vp.width,
          `.nav-controls out of bounds at ${vp.width}px (${lang}): [${metrics.controlsRect.left}, ${metrics.controlsRect.right}]`
        );

        if (vp.width === 1280) {
          assert.equal(metrics.navLinks.length, 6, `Expected 6 .nav-links a items at 1280px, got ${metrics.navLinks.length}`);
          for (const link of metrics.navLinks) {
            assert.notEqual(link.display, 'none', `Nav link ${link.key} must not be display:none at 1280px`);
            assert.notEqual(link.visibility, 'hidden', `Nav link ${link.key} must not be hidden at 1280px`);
            assert.ok(link.width > 0 && link.height > 0, `Nav link ${link.key} must have positive dimensions at 1280px`);
          }
          const roundedTops = new Set(metrics.navLinks.map((l) => Math.round(l.top)));
          assert.equal(
            roundedTops.size,
            1,
            `Expected all 6 nav links on a single row at 1280px (${lang}), got top positions: ${metrics.navLinks.map((l) => Math.round(l.top)).join(', ')}`
          );
          const minLinkLeft = Math.min(...metrics.navLinks.map((l) => l.left));
          const maxLinkRight = Math.max(...metrics.navLinks.map((l) => l.right));
          assert.ok(
            metrics.brandRect.right <= minLinkLeft + 1,
            `Nav links overlap brand at 1280px (${lang}): brandRight=${metrics.brandRect.right}, linkLeft=${minLinkLeft}`
          );
          assert.ok(
            maxLinkRight <= metrics.controlsRect.left + 1,
            `Nav links overlap controls at 1280px (${lang}): linkRight=${maxLinkRight}, controlsLeft=${metrics.controlsRect.left}`
          );
        }
      }
    }

    // Reset to desktop 1280x800 and 'uz' for regression checks
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await switchAndVerifyLang('uz');

    // 5. Theme switching regression check
    for (const theme of THEMES) {
      await cdp.evaluate(`(() => {
        const opt = document.querySelector('.theme-opt[data-theme="${theme}"]');
        if (!opt) throw new Error('Missing theme option ${theme}');
        opt.click();
      })()`);
      const themeState = await cdp.evaluate(`(() => ({
        bodyTheme: document.body.getAttribute('data-theme'),
        activeThemes: [...document.querySelectorAll('.theme-opt.active')].map((o) => o.getAttribute('data-theme')),
      }))()`);
      assert.equal(themeState.bodyTheme, theme, `body[data-theme] must be "${theme}"`);
      assert.deepEqual(themeState.activeThemes, [theme], `Active .theme-opt must be ["${theme}"]`);
    }

    // 6. Card flip via Space key with document.body focused + playVoiceQuote check
    await cdp.evaluate(`(() => {
      if (document.activeElement && document.activeElement !== document.body) {
        document.activeElement.blur();
      }
      document.body.focus();
    })()`);

    const focusCheck = await cdp.evaluate('document.activeElement === document.body');
    assert.equal(focusCheck, true, 'document.activeElement must be document.body before dispatching Space');

    const flippedBefore = await cdp.evaluate("document.getElementById('cardScene').classList.contains('flipped')");
    assert.equal(flippedBefore, false, 'Card must start unflipped');

    async function pressSpace() {
      await cdp.send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: ' ',
        code: 'Space',
        windowsVirtualKeyCode: 32,
        nativeVirtualKeyCode: 32,
      });
      await cdp.send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: ' ',
        code: 'Space',
        windowsVirtualKeyCode: 32,
        nativeVirtualKeyCode: 32,
      });
    }

    await pressSpace();
    const flippedAfterFirst = await cdp.evaluate("document.getElementById('cardScene').classList.contains('flipped')");
    assert.equal(flippedAfterFirst, true, 'First Space press must flip #cardScene');

    await pressSpace();
    const flippedAfterSecond = await cdp.evaluate("document.getElementById('cardScene').classList.contains('flipped')");
    assert.equal(flippedAfterSecond, false, 'Second Space press must unflip #cardScene');

    const voiceFnType = await cdp.evaluate('typeof window.playVoiceQuote');
    assert.equal(voiceFnType, 'function', 'window.playVoiceQuote must be a function');

    // 7. Preserved capabilities: 3D tilt + specular glare, downloads, Telegram QR SVGs, playVoiceQuote()
    const preserved = await cdp.evaluate(`(() => {
      const card = document.getElementById('cardScene');
      const spec = document.getElementById('cardSpecular');
      const rect = card.getBoundingClientRect();
      card.dispatchEvent(new MouseEvent('mousemove', {
        bubbles: true,
        clientX: rect.left + rect.width * 0.75,
        clientY: rect.top + rect.height * 0.25,
      }));
      const tiltTransform = card.style.transform;
      const mouseX = spec?.style.getPropertyValue('--mouse-x') || '';
      const mouseY = spec?.style.getPropertyValue('--mouse-y') || '';
      card.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));

      window.playVoiceQuote();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();

      const qrCard = document.querySelector('#cardBack .qr-code-svg');
      const qrChannel = document.querySelector('#channel .qr-code-svg');
      return {
        tiltTransform,
        mouseX,
        mouseY,
        hasVcard: Boolean(document.querySelector('a[href="jasur_shukurov.vcf"][download]')),
        hasPdf35: Boolean(document.querySelector('a[href="Jasur_Shukurov_Business_Card_3.5x2.pdf"][download]')),
        hasPdfA4: Boolean(document.querySelector('a[href="Jasur_Shukurov_Business_Card_A4_Sheet.pdf"][download]')),
        hasQrCard: Boolean(qrCard && qrCard.querySelector('path')),
        hasQrChannel: Boolean(qrChannel && qrChannel.querySelector('path')),
      };
    })()`);

    assert.ok(preserved.tiltTransform.includes('rotateY(') && preserved.tiltTransform.includes('rotateX('), '3D tilt transform missing on mousemove');
    assert.ok(preserved.mouseX.endsWith('%') && preserved.mouseY.endsWith('%'), 'Specular glare CSS variables missing on mousemove');
    assert.equal(preserved.hasVcard, true, 'Missing VCard download link');
    assert.equal(preserved.hasPdf35, true, 'Missing 3.5x2 PDF download link');
    assert.equal(preserved.hasPdfA4, true, 'Missing A4 PDF download link');
    assert.equal(preserved.hasQrCard, true, 'Missing #cardBack Telegram QR SVG');
    assert.equal(preserved.hasQrChannel, true, 'Missing #channel Telegram QR SVG');

    assert.deepEqual(runtimeErrors, [], `Uncaught runtime exceptions: ${runtimeErrors.join(' | ')}`);
    assert.deepEqual(localConsoleErrors, [], `Console/Log errors from local origin: ${localConsoleErrors.join(' | ')}`);
    assert.deepEqual(httpFailures, [], `HTTP >=400 or failed local requests: ${httpFailures.join(' | ')}`);
  } finally {
    if (cdp) {
      try {
        await cdp.send('Browser.close');
      } catch {
        // Ignore if target/browser already disconnected.
      }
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
    console.log('ALL PORTFOLIO VERIFICATION CHECKS PASSED (115 i18n keys, #demos DOM & links, 1280px/360px uz/en/ru, themes, card flip, assets).');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error('PORTFOLIO VERIFICATION FAILED:', err);
  process.exit(1);
});
