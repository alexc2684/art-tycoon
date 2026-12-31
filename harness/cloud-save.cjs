'use strict';
// Exercise the real bundled client. Each "device" starts with empty browser
// storage. Only the intercepted email and database handlers share any state.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright-core');
const {views} = require('./browser-common.cjs');
const {isolateGame} = require('./browser-network.cjs');
const {testGame, createStore, host, player, token, betaPassword} = require('./cloud-fixture.cjs');
const errors = [];
const store = createStore({issue:error => errors.push(error)});
const table = '/rest/v1/gallery_saves';

async function exercise(browser, html, out, {name, width, height, touch}) {
  const context = await browser.newContext({viewport:{width,height}, hasTouch:touch,
    isMobile:touch, offline:true, serviceWorkers:'block', reducedMotion:'reduce'});
  try {
    const url = await isolateGame(context, html, error => errors.push(error));
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error));
    const origin = html.toString().match(/https:\/\/[a-z0-9-]+\.supabase\.co\b/)?.[0];
    assert(origin, 'Missing Supabase origin in cloud build');
    await page.route(origin+'/**', store.handler);
    await page.route('**/api/beta', store.betaHandler);
    // Advance the clock explicitly for autosave. All campaign changes use the UI.
    const now = Date.now();
    await page.clock.install({time:now});
    await page.clock.pauseAt(now + 60000);
    const folio = page.locator('#folio');
    const button = action => action === 'clock' ? page.locator('#almanac button') :
      folio.locator(action === 'close' ? '.quit' : '[data-career="'+action+'"]');
    const press = action => touch ? button(action).tap() : button(action).click();
    const capture = step => page.screenshot({path:path.join(out, name+'-'+step+'.png')});
    async function main() {
      await button('new').waitFor();
      await button('load').waitFor();
      for (const key of ['Escape','j','t','2','m']) {
        await page.keyboard.press(key);
        assert(await button('new').isVisible(), 'Bypassed main menu via '+key);
        assert(!await button('clock').isVisible());
      }
    }
    async function calendar(day) {
      await folio.waitFor({state:'hidden'});
      await page.clock.fastForward(20);
      await press('clock');
      await button('save').waitFor();
      assert.match(await folio.locator('h2').innerText(), new RegExp('Day '+day));
      assert.equal(await folio.locator('[data-career="export"],[data-career="import"]').count(), 0);
    }
    async function write(action, method='PATCH') {
      const [response] = await Promise.all([
        page.waitForResponse(r => r.url().startsWith(origin+table) && r.request().method() === method),
        press(action).then(() => page.clock.fastForward(3000))
      ]);
      assert(response.ok());
    }
    await page.goto(url, {waitUntil:'load', timeout:90000});
    await page.locator('#intro').waitFor({state:'hidden',timeout:90000});
    await main();
    await capture('menu');
    const before = store.row;
    await press(touch ? 'load' : 'new');
    await page.fill('#cloudEmail', player.email);
    await capture('email');
    if (touch) await press('cloud:send');
    else await page.press('#cloudEmail', 'Enter');
    if (touch) {
      await page.fill('#cloudCode', '000000');
      await press('cloud:verify');
      await folio.getByText(/invalid or expired/i).waitFor();
      assert.equal(store.row, before);
    }
    await page.fill('#cloudCode', token);
    if (touch) await press('cloud:verify');
    else await page.press('#cloudCode', 'Enter');
    if (name==='desktop') {
      await page.locator('#cloudBeta').waitFor();
      assert.equal(await page.locator('#cloudBeta').getAttribute('type'), 'password');
      await capture('beta');
      const beforeBetaReads = store.reads;
      const beforeBetaFailures = store.betaFailures;
      const beforeBetaUnlocks = store.betaUnlocks;
      await page.fill('#cloudBeta', 'wrong-beta-password');
      await press('cloud:unlock');
      await folio.getByText('Incorrect beta password.').waitFor();
      assert.equal(store.reads, beforeBetaReads, 'Beta lock allowed a cloud read');
      await page.fill('#cloudBeta', betaPassword);
      await page.press('#cloudBeta', 'Enter');
      await button('slot:1').waitFor();
      assert.equal(store.betaFailures, beforeBetaFailures+1, 'Wrong beta password was not rejected');
      assert.equal(store.betaUnlocks, beforeBetaUnlocks+1, 'Correct beta password did not unlock the account');
    } else {
      // The desktop login unlocked this account. A new device/login must
      // reach its slots without presenting another password prompt.
      await button('slot:1').waitFor();
      assert.equal(await page.locator('#cloudBeta').count(), 0, 'Touch login prompted for an already-unlocked account');
      assert.equal(store.betaUnlocks, 1, 'Touch login changed account beta access');
    }
    await capture('slots');
    assert.equal(store.row, before, 'Sign-in changed the cloud save');
    if (!touch) {
      for (const n of [1,2,3]) assert(await button('slot:'+n).isEnabled());
      await write('slot:1','POST');
      await calendar(1);
      assert.deepEqual(store.row.save.slots.slice(1), [null,null]);
      await press('sleep');
      await write('tomorrow');
      assert.equal(store.row.save.slots[0].state.day, 2, 'Day change did not autosave');
      await press('close');
      await calendar(2);
      const previous = store.row;
      store.failWrites = true;
      await write('save');
      await folio.getByText(/Unsaved progress/).waitFor();
      assert.equal(store.row, previous, 'A failed save replaced the stored campaign');
      assert.equal(await folio.locator('[data-career="export"]').count(), 0);
      store.failWrites = false;
      await write('save');
      await folio.getByText(/\bSaved\b/).first().waitFor();
      await capture('saved');
      const first = store.row.save.slots[0];
      await press('menu');
      await main();
      await press('new');
      await write('slot:2');
      await calendar(1);
      assert.deepEqual(store.row.save.slots[0], first);
      assert.equal(store.row.save.slots[1].state.day, 1);
      await press('load');
      await press('slot:1');
      await press('cloud:replace');
      await calendar(2);
    } else {
      await press('slot:1');
      await calendar(2);
    }
    // Reload with the same browser storage. No second email is required.
    const unlocksBeforeReload = store.betaUnlocks;
    const checksBeforeReload = store.betaChecks;
    await page.reload({timeout:90000});
    await main();
    await press('load');
    await press('slot:1');
    await calendar(2);
    assert.equal(store.betaUnlocks, unlocksBeforeReload,
      'Reload of an unlocked session asked for a new beta password');
    assert(store.betaChecks>checksBeforeReload,
      'Reload did not perform the remembered beta session check');
    if (touch) {
      await press('menu');
      await press('new');
      const existing = store.row;
      await press('slot:1');
      await button('cloud:replace').waitFor();
      await capture('replace');
      assert.equal(store.row, existing, 'Overwrote an occupied slot without confirmation');
      await write('cloud:replace');
      await calendar(1);
      assert.deepEqual(store.row.save.slots[1], existing.save.slots[1]);
      assert.equal(store.row.save.slots[0].state.day, 1);

      // A deployed single-campaign row remains loadable in slot 1.
      await press('menu');
      await main();
      const legacy = existing.save.slots[0].state;
      store.row = {user_id:player.id, save:legacy, updated_at:store.stamp()};
      await page.reload({timeout:90000});
      await main();
      await press('load');
      await press('slot:1');
      await calendar(2);
      await write('save');
      assert.deepEqual(store.row.save.slots[0].state, legacy);
      assert.deepEqual(store.row.save.slots.slice(1), [null,null]);
      await press('menu');
      await press('cloud:logout');
      await button('cloud:logout').waitFor({state:'hidden'});
      await press('load');
      await page.locator('#cloudEmail').waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(name+' cloud menu and campaign checks passed.');
  } catch (error) {
    throw errors[0] || error;
  } finally { await context.close(); }
}

(async () => {
  // A release candidate is exercised byte-for-byte with all network calls intercepted.
  const candidate = process.argv[2];
  const out = path.resolve(__dirname,'../.quality',candidate?'release-cloud-save':'cloud-save');
  fs.mkdirSync(out,{recursive:true});
  const html = candidate ? fs.readFileSync(candidate) : testGame();
  if (!candidate) assert(html.includes(host), 'Missing mock host in configured game bundle');
  const browser = await chromium.launch({chromiumSandbox:true, headless:true, executablePath:process.env.CHROMIUM_PATH});
  try { for (const view of views) await exercise(browser, html, out, view); }
  finally { await browser.close(); }
  assert(html.length <= 7 * 1048576, 'Configured game exceeds the 7 MiB budget');
})().catch(error => { console.error(error); process.exitCode = 1; });
