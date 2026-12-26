/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');
const { NextRequest } = require('next/server');
const cache = new Map();
let saved = 0;
let lastLead;
function load(file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} }; cache.set(file, mod);
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const req = (name) => {
    if (name === 'server-only') return {};
    if (name === '@/lib/notion-leads') return { saveLeadToNotion: async (lead) => { saved++; lastLead = lead; } };
    if (name.startsWith('@/')) return load(name.slice(2) + '.ts');
    if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name) + '.ts');
    return require(name);
  };
  new Function('require', 'module', 'exports', source)(req, mod, mod.exports);
  return mod.exports;
}

(async () => {
  process.env.NODE_ENV = 'production';
  process.env.NEXT_PUBLIC_SITE_URL = 'https://vishnoi.doctorsatdoor.com';
  process.env.BOT_SESSION_SECRET = 'test-only-secret-'.repeat(4);
  process.env.TURNSTILE_SECRET_KEY = 'test-only';
  const origin = process.env.NEXT_PUBLIC_SITE_URL;
  const request = (pathname, body, extra = {}) => new NextRequest(origin + pathname, {
    method: 'POST', headers: { origin, 'content-type': 'application/json', 'x-forwarded-for': '192.0.2.10', ...extra }, body: JSON.stringify(body),
  });
  const security = load('lib/request-security.ts');
  assert.equal(security.isTrustedMutation(request('/api/leads', {})), true);
  assert.equal(security.isTrustedMutation(request('/api/leads', {}, { origin: 'https://evil.example', 'x-forwarded-host': 'evil.example' })), false);
  const missingOrigin = request('/api/leads', {}); missingOrigin.headers.delete('origin');
  assert.equal(security.isTrustedMutation(missingOrigin), false);
  const bot = load('lib/bot-protection.ts');
  assert.equal(bot.hasBotSession(request('/api/leads', {})), false);
  const token = bot.createBotSession(request('/api/leads', {}));
  const cookie = { cookie: `${bot.BOT_COOKIE}=${token}; dad_manual_payment_return=manual-review` };
  assert.equal(bot.hasBotSession(request('/api/leads', {}, cookie)), true);
  assert.equal(bot.hasBotSession(request('/api/leads', {}, { cookie: `${bot.BOT_COOKIE}=${token}x` })), false);
  assert.equal(bot.hasBotSession(request('/api/leads', {}, { ...cookie, 'x-forwarded-for': '192.0.2.11' })), false);
  const realNow = Date.now;
  Date.now = () => realNow() + 16 * 60_000;
  assert.equal(bot.hasBotSession(request('/api/leads', {}, cookie)), false);
  Date.now = realNow;
  const realFetch = global.fetch;
  global.fetch = async () => Response.json({ success: true, hostname: 'evil.example', action: 'ping' });
  assert.equal(await bot.verifyBotToken('fake', request('/api/bot-check', {})), false);
  global.fetch = async () => Response.json({ success: true, hostname: new URL(origin).hostname, action: 'other' });
  assert.equal(await bot.verifyBotToken('fake', request('/api/bot-check', {})), false);
  global.fetch = async () => Response.json({ success: true, hostname: new URL(origin).hostname, action: 'ping' });
  assert.equal(await bot.verifyBotToken('fake', request('/api/bot-check', {})), true);
  global.fetch = async () => { throw new Error('upstream unavailable'); };
  assert.equal(await bot.verifyBotToken('fake', request('/api/bot-check', {})), false);
  global.fetch = realFetch;
  const { boundedRequest } = load('lib/bounded-request.ts');
  await assert.rejects(() => boundedRequest(request('/api/leads', { text: 'x'.repeat(500) }), 100));
  const { isSupportedUpload } = load('lib/upload-validation.ts');
  assert.equal(await isSupportedUpload(new File(['<script>bad</script>'], 'fake.png', { type: 'image/png' })), false);
  assert.equal(await isSupportedUpload(new File(['<svg/>'], 'image.svg', { type: 'image/svg+xml' })), false);
  assert.equal(await isSupportedUpload(new File([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])], 'test.png', { type: 'image/png' })), true);
  const leads = load('app/api/leads/route.ts');
  const input = { fullName: 'Security Test', phone: '9000000001', whatsapp: '9000000001', address: 'Test address only', city: 'Kanpur', state: 'Uttar Pradesh', country: 'IN', pincode: '208012', concern: 'Test only', consent: true, website: '', startedAt: Date.now() - 10_000 };
  assert.equal((await leads.POST(request('/api/leads', input))).status, 402);
  assert.equal((await leads.POST(request('/api/leads', input, { cookie: 'dad_manual_payment_return=manual-review' }))).status, 403);
  const access = load('lib/consultation-access.ts');
  assert.equal(await access.hasConsultationAccess(request('/ping', {})), false);
  assert.equal(await access.hasConsultationAccess(request('/ping', {}, cookie)), true);
  const returned = load('app/api/consultation/return/route.ts').GET(new NextRequest(origin + '/api/consultation/return'));
  assert.equal(returned.status, 303);
  assert.equal(returned.headers.get('location'), origin + '/ping?status=success');
  assert.match(returned.headers.get('set-cookie'), /dad_manual_payment_return=manual-review/);
  assert.match(returned.headers.get('set-cookie'), /HttpOnly/i);
  assert.equal(saved, 0);
  assert.equal((await leads.POST(request('/api/leads', { ...input, website: 'spam.example' }, cookie))).status, 200);
  assert.equal(saved, 0);
  assert.equal((await leads.POST(request('/api/leads', { ...input, country: 'US' }, cookie))).status, 400);
  assert.equal((await leads.POST(request('/api/leads', input, cookie))).status, 201);
  assert.equal(saved, 1);
  assert.equal((await leads.POST(request('/api/leads', input, cookie))).status, 200);
  assert.equal(saved, 1);
  for (const name of ['location', 'summary', 'transcribe']) {
    assert.equal((await load(`app/api/${name}/route.ts`).POST(request(`/api/${name}`, {}))).status, 402);
  }

  // Consent. A separate address keeps these requests clear of the rate limits used above.
  const ip = { 'x-forwarded-for': '192.0.2.20' };
  const consentCookie = { ...ip, cookie: `${bot.BOT_COOKIE}=${bot.createBotSession(request('/', {}, ip))}; dad_manual_payment_return=manual-review` };
  const send = (body) => leads.POST(request('/api/leads', { ...input, phone: '9000000002', address: 'Second test address', ...body }, consentCookie));
  const refused = await send({ consent: false });
  assert.equal(refused.status, 400);
  assert.ok((await refused.json()).fields.consent);
  const child = await send({ forChild: true });
  assert.equal(child.status, 400);
  assert.ok((await child.json()).fields.guardianConfirmed);
  assert.equal(saved, 1);
  assert.equal((await send({ forChild: true, guardianConfirmed: true })).status, 201);
  assert.equal(saved, 2);
  assert.deepEqual([lastLead.consent, lastLead.aiConsent, lastLead.forChild, lastLead.guardianConfirmed], [true, false, true, true]);

  process.env.OPENAI_API_KEY = 'test-only';
  const openAiCalls = [];
  let summaryContent = JSON.stringify({ transcript: 'Test words', summaryEnglish: 'Test', summaryHindi: 'Test' });
  global.fetch = async (url, init) => {
    openAiCalls.push({ url: String(url), body: init.body });
    return Response.json(String(url).endsWith('/transcriptions') ? { text: 'Test words' } : { choices: [{ message: { content: summaryContent } }] });
  };
  const summary = (body) => load('app/api/summary/route.ts').POST(request('/api/summary', body, consentCookie));
  const transcribe = (aiConsent) => {
    const form = new FormData();
    if (aiConsent !== undefined) form.append('aiConsent', aiConsent);
    form.append('audio', new File([Buffer.from([0x1a, 0x45, 0xdf, 0xa3])], 'note.webm', { type: 'audio/webm' }));
    return load('app/api/transcribe/route.ts').POST(new NextRequest(origin + '/api/transcribe', { method: 'POST', headers: { origin, ...consentCookie }, body: form }));
  };
  assert.equal((await summary({ concern: 'Test words' })).status, 400);
  assert.equal((await summary({ concern: 'Test words', aiConsent: 'true' })).status, 400);
  assert.equal((await transcribe()).status, 400);
  assert.equal((await transcribe('false')).status, 400);
  assert.equal(openAiCalls.length, 0);
  assert.equal((await summary({ concern: 'Test words', aiConsent: true })).status, 200);
  assert.equal((await transcribe('true')).status, 200);
  const summaryCalls = openAiCalls.filter((call) => call.url.endsWith('/chat/completions'));
  assert.equal(summaryCalls.length, 2);
  for (const call of summaryCalls) assert.equal(JSON.parse(call.body).store, false);

  // Logs must not repeat patient details from a bad AI reply or a Notion error.
  const realError = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args.map((arg) => arg instanceof Error ? arg.stack : String(arg)).join(' '));
  summaryContent = 'PRIVATE-DETAIL';
  assert.equal((await summary({ concern: 'Test words', aiConsent: true })).status, 502);
  process.env.NOTION_API_KEY = 'test-only';
  process.env.NOTION_DATA_SOURCE_ID = 'test-only';
  global.fetch = async () => Response.json({ code: 'validation_error', message: 'PRIVATE-DETAIL is not valid' }, { status: 400 });
  const notion = load('lib/notion-leads.ts');
  await notion.saveLeadToNotion(lastLead, []).catch((error) => load('lib/log-error.ts').logError('Notion test', error));
  console.error = realError;
  assert.equal(logged.length, 2);
  assert.match(logged[1], /validation_error/);
  assert.doesNotMatch(logged.join(), /PRIVATE/);

  // Consent columns are written only when they exist in the Notion database.
  let columns = {};
  let page;
  global.fetch = async (url, init = {}) => {
    if (String(url).endsWith('/pages')) page = JSON.parse(init.body).properties;
    return Response.json({ id: 'x', url: 'x', properties: columns });
  };
  columns = { Consent: {} };
  await notion.saveLeadToNotion(lastLead, []);
  assert.deepEqual(Object.keys(page), ['Consent']);
  columns = { Consent: {}, 'AI Consent': {}, 'For Child': {}, 'Guardian Confirmed': {} };
  await notion.saveLeadToNotion(lastLead, []);
  assert.deepEqual(Object.values(page).map((value) => value.checkbox), [true, false, true, true]);
  global.fetch = realFetch;

  const { checkRateLimit } = load('lib/rate-limit.ts');
  assert.equal(checkRateLimit('test-limit', 1), true);
  assert.equal(checkRateLimit('test-limit', 1), false);
  console.log('PASS: origins, forged/expired/IP-bound sessions, hostname/action checks, upstream failure, body limits, file signatures, bot blocking, honeypot, India validation, duplicate suppression, rate limits, AI/enquiry/guardian consent, store:false and private logs. No live records or external API calls.');
})().catch(error => { console.error(error); process.exitCode = 1; });
