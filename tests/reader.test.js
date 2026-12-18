// Browser tests for the Reader demo. Run: npm install && npm test
// Set CHROME_PATH to use an installed Chrome instead of Playwright's browser.
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
let failed = 0;
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + (extra || ''))); if (!cond) failed++; };

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const ctx = await browser.newContext();
  await ctx.grantPermissions([]);
  const page = await ctx.newPage();
  const requests = [], errors = [];
  page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) requests.push(r.url()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.install();
  await page.goto(URL);

  const tab = n => page.click(`#tabs button:has-text("${n}")`);
  const read = () => page.click('#read');
  const text = s => page.innerText(s);

  // 1. reads the allowed fields from a case page
  await read();
  let body = await text('#groups');
  ok('reads the name from Case A', body.includes('Alex Rivera'));
  ok('reads the order number', body.includes('DEMO-70041'));

  // 2. shows only the fixed list of fields
  const labels = await page.$$eval('#groups .grp h4', hs => hs.map(h => h.textContent));
  ok('groups are exactly Customer, Contact, Order, Delivery', JSON.stringify(labels) === JSON.stringify(['Customer', 'Contact', 'Order', 'Delivery']), labels.join(','));

  // 3. a page from another site is refused
  await page.click('#newc');
  await tab('Other site');
  await read();
  const st = (await text('#status')) + (await text('#banner'));
  ok('another site gives no customer data', !st.includes('Not a customer page') && !(await text('#groups')).includes('Not a customer page'));

  // 4. a different case asks before mixing
  await tab('Case A'); await read();
  await tab('Case B'); await read();
  const banner = await text('#banner');
  ok('a different case triggers a warning', /case 48377.*48211|different|Mixing/i.test(banner) || banner.includes('Mixing'), banner);
  await page.click('#banner button:last-child'); // keep the old session
  ok('keeping the session keeps case A', (await text('#groups')).includes('Alex Rivera'));

  // 5. same client, other tab (account) adds fields
  await page.click('#newc'); await tab('Case A'); await read();
  await tab('Alex: account'); await read();
  body = await text('#groups');
  ok('account tab adds class and tier to the same session', body.includes('Class 2') && body.includes('Gold'));

  // 6. New client clears everything
  await page.click('#newc');
  body = await text('#groups');
  ok('New client clears all values', !body.includes('Alex Rivera') && !body.includes('DEMO-70041'));

  // 7. clears when idle (demo speed: 20 s)
  await tab('Case A'); await read();
  ok('data is there before idle', (await text('#groups')).includes('Alex Rivera'));
  await page.clock.fastForward(25000);
  ok('data is cleared after the idle time', !(await text('#groups')).includes('Alex Rivera'));

  // 8. diagnostics hold no customer data
  await read();
  await page.click('#diag');
  const diag = await text('#diagout');
  ok('diagnostics do not contain customer values', !/Alex|Rivera|DEMO-7|example\.test/.test(diag), diag.slice(0, 120));

  // 9. nothing leaves the page
  ok('no network requests', requests.length === 0, requests.join(', '));
  ok('no page errors', errors.length === 0, errors.join('; '));

  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
})();
