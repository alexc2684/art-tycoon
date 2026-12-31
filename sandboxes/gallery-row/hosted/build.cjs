'use strict';
// Build only against the verified night edition, keeping the other public routes.
const fs = require('node:fs');
const {reconcile} = require('../QA/reconcile.cjs');
fs.writeFileSync('public/index.html',reconcile(fs.readFileSync('night.html')));
