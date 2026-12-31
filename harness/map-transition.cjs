'use strict';

// Check the first instant a destination can receive a click, before a frame
// update can hide a stale walking toolbar. Also verify the settled map and exit.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright-core');
const {views, hudProblems} = require('./browser-common.cjs');
const {isolateGame} = require('./browser-network.cjs');
const {testGame,installCloud} = require('./cloud-fixture.cjs');

const production = process.argv[2] === '--production';
const file = process.argv[production ? 3 : 2] || path.join(__dirname,'../sandboxes/gallery-row/dist/Gallery-Row-3D.html');
const html = production || process.argv[2] ? fs.readFileSync(file) : testGame();
const destinations = ['go:insurance','go:gallery','go:steps','go:cafe'];
// The deployed night edition also has a fifth destination next to Quarry Coffee.
if (production || html.includes('The Copper Harp')) destinations.push('go:tavern');

function observeMap() {
  const bar = document.getElementById('bar');
  const actions = document.getElementById('actions');
  const observer = new MutationObserver(() => {
    if (bar.hidden) return;
    observer.disconnect();
    window.firstMap = {
      actionsHidden: actions.hidden,
      targets: [...bar.querySelectorAll('button')].map(button => {
        const r = button.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width/2, r.y + r.height/2);
        return button.contains(hit) ? button.dataset.act : null;
      })
    };
  });
  observer.observe(bar, {attributes:true, attributeFilter:['hidden']});
}

async function checkView(browser, {name, width, height, touch}) {
  const context = await browser.newContext({viewport:{width,height}, hasTouch:touch,
    isMobile:touch, offline:true, serviceWorkers:'block'});
  try {
    const errors = [];
    const url = await isolateGame(context, html, error => errors.push(error), production);
    const page = await context.newPage();
    const cloud = await installCloud(page, html, touch, error => errors.push(error));
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(url, {waitUntil:'load'});
    assert.equal(response.status(),200);
    assert((await response.body()).equals(html), name+' served a different build');
    if (cloud) await cloud.enter('new');
    await page.waitForFunction(() => document.querySelector('#intro').hidden && !document.querySelector('#actions').hidden);
    const toggle = () => touch ? page.locator('#map').tap() : page.keyboard.press('m');
    for (let trial=1;trial<=3;trial++) {
      if (touch) await page.touchscreen.tap(Math.round(width*.38), Math.round(height*.76));
      else await page.keyboard.down('a');
      await page.waitForTimeout(380);
      if (!touch) await page.keyboard.up('a');
      await page.evaluate(observeMap);
      await page.keyboard.press('r');
      await toggle();
      const first = await page.evaluate(() => {
        const sample = window.firstMap;
        delete window.firstMap;
        return sample;
      });
      assert.deepEqual(first,{actionsHidden:true, targets:destinations},name+' immediate map on trial '+trial);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(()=>resolve()))));
      assert.deepEqual(await page.evaluate(hudProblems),[],name+' settled map');
      await toggle();
      assert(await page.evaluate(touch => document.querySelector('#bar').hidden &&
        !document.querySelector('#foot').hidden && !document.querySelector('#actions').hidden &&
        document.querySelector('#map span').textContent==='Map' &&
        (!touch || !document.querySelector('#pad').hidden), touch),name+' return to walk');
    }
    assert.deepEqual(errors,[]);
    console.log(name+' passed 3 reset, immediate map, settled map and walk cycles on '+url);
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({chromiumSandbox:true, headless:true, executablePath:process.env.CHROMIUM_PATH});
  try { for (const view of views) await checkView(browser, view); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
