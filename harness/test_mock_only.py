"""Fail closed if a game test could contact a provider or touch a player's quota."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

import gates

GAME = gates.SOURCE


class MockOnlyTests(unittest.TestCase):
    def run_probe(self, source, *args):
        with tempfile.TemporaryDirectory() as temp:
            env = dict(PATH=os.environ["PATH"], TMPDIR=temp, OPENAI_API_KEY="mock-sentinel",
                       OPENAI_KEY_FILE="/does-not-exist", OLLAMA_MODEL="fixture",
                       KV_REST_API_TOKEN="fixture", DIALOGUE_ENABLED="1")
            # Even if the guard regresses, network methods in this probe are inert.
            script = """
const assert = require('node:assert/strict');
const net = require('node:net');
const os = require('node:os');
const playerDir = os.tmpdir();
globalThis.fetch = net.Socket.prototype.connect = () => { throw Error('unguarded') };
require('./QA/mock-only.cjs');
assert.equal(process.env.DIALOGUE_ENABLED, '0');
for (const key of ['OPENAI_API_KEY','OPENAI_KEY_FILE','OLLAMA_MODEL','KV_REST_API_TOKEN'])
    assert.equal(process.env[key], undefined);
assert.notEqual(os.tmpdir(), playerDir);
""" + source
            p = subprocess.run(["node", "-e", script, "probe", *args], env=env, cwd=GAME,
                               capture_output=True, text=True, timeout=10)
            self.assertEqual(list(Path(temp).glob('alder-*')), [])
            return p

    def test_no_metered_entrypoints(self):
        for folder in [gates.ROOT, GAME, gates.ROOT/'sandboxes/bob']:
            scripts = json.loads((folder/'package.json').read_text())['scripts']
            self.assertNotIn('test:live', scripts)
            for name, cmd in scripts.items():
                if name.startswith('test') or name in ('check','loop','resume','preview'):
                    self.assertNotIn('--live', cmd)
                    self.assertNotIn('--auto', cmd)
        self.assertFalse((GAME/'QA/live-dialogue.mjs').exists())
        self.assertNotIn('--auto', (gates.ROOT/'Run-Quality-Loop.command').read_text())
        for _, name, _ in gates.game_suites(GAME):
            self.assertIn('mock-only.cjs', ' '.join((GAME/'QA'/name).read_text().splitlines()[:2]), name)
        for option in ('--live', '--diagnostic'):
            result = self.run_probe('', option)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn('testing is mock-only', result.stderr)

    def test_qa_ignores_credentials_and_isolates_the_counter(self):
        result = self.run_probe("""
const {quota} = require('./server/quota.cjs');
quota({}, false, null)('fixture').then(reason => assert.equal(reason, null));
""")
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_caught_network_attempt_still_fails_qa(self):
        for call in ["fetch('/api/dialogue')", "net.Socket.prototype.connect()"]:
            result = self.run_probe("try { " + call + " } catch {}")
            self.assertEqual(result.returncode, 1, result.stderr)
            self.assertIn('Mock-only QA blocked network access', result.stderr)
