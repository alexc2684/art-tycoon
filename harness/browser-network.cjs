'use strict';
const assert = require('node:assert/strict');

const standalone = 'https://gallery-row.invalid/standalone.html';
const published = 'https://art-tycoon.vercel.app/';

// Browser pages always run offline. Only the explicit production map check
// reads a public file, before any page exists. Never follow it to another URL.
async function isolateGame(context, html, issue, production=false) {
  const url = production ? published : standalone;
  let document = {body:html, contentType:'text/html; charset=utf-8'};
  if (production) {
    const response = await context.request.get(published, {maxRedirects:0});
    assert.equal(response.status(), 200, 'Production must serve the game directly');
    assert((await response.body()).equals(html), 'Production served a different build');
    document = {response};
  }
  // Playwright's page-level dialogue fixture takes precedence. Before it is
  // installed, after teardown, and for every unmatched request, fail closed.
  await context.route('**/*', route => {
    const req = route.request();
    if (req.url() === url && req.method() === 'GET' && req.isNavigationRequest())
      return route.fulfill(document);
    if (/^(data|blob|about):/.test(req.url())) return route.continue();
    issue('Unexpected network request: '+req.url().split(/[?#]/)[0]);
    return route.abort('blockedbyclient');
  });
  await context.routeWebSocket('**/*', socket => {
    issue('Unexpected WebSocket');
    return socket.close();
  });
  return url;
}

module.exports = {isolateGame};
