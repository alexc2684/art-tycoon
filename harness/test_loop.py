"""Exercise both success and failure paths without an LLM, WebGL or production edits."""
import contextlib
import io
import json
import os
from pathlib import Path
import tempfile
import subprocess
import unittest
from unittest.mock import patch

import gates
import loop
import review


def edit(s, before='broken', after='fixed', file='World/main.js'):
    return dict(ticket=s['ticket'],hypothesis='Correct '+before+' in scene logic.',
                edits=[dict(file=file,before=before,after=after)])


def rating(s,low=9):
    return dict(ticket=s['ticket'],observations={k:dict(score=low if k=='camera' else 9,
                 evidence='Identifiable screenshot evidence for '+k) for k in review.AXES},
                blockers=[],regressions=[],next_step='Keep the tested behavior.')


class HarnessTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        root=Path(self.temp.name).resolve()
        self.root=root
        self.game=root/'source'
        for name in ['World','Content','QA','node_modules']:(self.game/name).mkdir(parents=True)
        for name in ['package.json','package-lock.json']:(self.game/name).write_text('{}')
        (self.game/'World/main.js').write_text('broken')
        for module,key,value in [(loop,'SOURCE',self.game),(gates,'SOURCE',self.game),(loop,'HOME',root/'results'),
                                 (loop,'RUNS',root/'results/runs'),(gates,'evaluate',self.simulated)]:
            self.enterContext(patch.object(module,key,value))
        self.enterContext(contextlib.redirect_stdout(io.StringIO()))

    @staticmethod
    def simulated(game,folder,offline,baseline):
        code=(game/'World/main.js').read_text()
        out=game/gates.BUNDLE
        out.parent.mkdir()
        out.write_text(code)
        rows=[dict(group=k,name=k,ok=k!='Gameplay' or code=='fixed', detail='simulated '+k)
              for k in ['Build','Game rules','Gameplay','Visuals']+([] if offline else ['Browser'])]
        (folder/'gameplay').mkdir()
        (folder/'gameplay/trace.json').write_text('fixture')
        return dict(checks=rows,digest=gates.file_hash(out),unavailable=[],seconds=.01)

    def start(self,*args):
        self.run_dir,self.s=loop.create(loop.parser().parse_args(['start',*args]))
        loop.begin(self.run_dir,self.s)
        return self.s

    def answer(self,data):
        loop.drive(self.run_dir,self.s,reply=data)

    def test_generated_web_checks(self):
        subprocess.run(['node',Path(__file__).with_name('test-web.cjs')],check=True,
                       timeout=10,stdout=subprocess.DEVNULL)

    def test_career_suites_cannot_be_silently_skipped(self):
        suite_names=lambda:[f for _,f,_ in gates.game_suites(self.game)]
        self.assertEqual(suite_names(),['quarry.mjs','quarry-scene.mjs','quarry-audio.cjs'])
        (self.game/'QA/catalog.mjs').touch()
        self.assertIn('catalog.mjs',suite_names())
        (self.game/'World/quarry').mkdir()
        (self.game/'World/quarry/foundation.js').touch()
        self.assertEqual(suite_names()[3:],['catalog.mjs','town.mjs','career.mjs','controls.mjs','desk.mjs'])
        for marker in ['intent.js','conversation.js','conversation-ui.js']:
            path=self.game/'World/quarry'/marker
            path.touch()
            self.assertEqual(suite_names()[8:],['intent.mjs','service.cjs','conversation.mjs'])
            path.unlink()

    def test_dialogue_snapshot_and_historical_inputs(self):
        original=gates.fingerprint(self.game)
        legacy=self.root/'legacy'
        gates.snapshot(self.game,legacy)
        self.assertEqual(gates.fingerprint(legacy),original)
        for name in ['server/dialogue-service.cjs','api/dialogue.js']:
            path=self.game/name
            path.parent.mkdir()
            path.write_text('first')
        snapshot=self.root/'snapshot'
        gates.snapshot(self.game,snapshot)
        expected=gates.fingerprint(self.game)
        self.assertNotEqual(expected,original)
        for name in ['server/dialogue-service.cjs','api/dialogue.js']:
            path=snapshot/name
            self.assertEqual(path.read_text(),'first')
            path.write_text('second')
            self.assertNotEqual(gates.fingerprint(snapshot),expected)
            path.write_text('first')
        self.assertEqual(gates.fingerprint(snapshot),expected)

    def test_dialogue_package_checks_browser_and_service_separation(self):
        quarry=self.game/'World/quarry'
        quarry.mkdir()
        (quarry/'conversation.js').touch()
        def checks(html):
            return {key:ok for key,ok,_ in gates.career_package(html,self.game)}
        ui='harborlight.dialogue.live /api/dialogue data-reply replyText replySend voiceMode data-turns'
        self.assertTrue(checks(ui)['Dialogue integration'])
        self.assertTrue(checks(ui)['Dialogue service isolation'])
        self.assertFalse(checks(ui.replace('replyText',''))['Dialogue integration'])
        self.assertFalse(checks(ui+' OPENAI_API_KEY')['Dialogue service isolation'])

    def test_dialogue_browser_evidence(self):
        (self.game/'World/quarry').mkdir()
        (self.game/'World/quarry/foundation.js').touch()
        out=self.root/'browser'
        out.mkdir()
        data={}
        def capture(key,sheet):
            data[key]=[f'{key}-{i}.png' for i in range(12)]
            for name in [sheet,*data[key]]:(out/name).write_bytes(b'X'*256)
        def validate():
            gates.check_captures(self.game,out,'browser',data)
        capture('shots','sheet.jpg')
        capture('careerShots','career.jpg')
        validate()  # A historical career has no short conversations.
        (self.game/'World/quarry/intent.js').touch()
        with self.assertRaisesRegex(ValueError,'dialogueShots'):validate()
        capture('dialogueShots','dialogue.jpg')
        validate()
        names=data['dialogueShots']
        for invalid in [names[:-1],names+[names[0]],names[:-1]+[names[0]],data['careerShots'],
                        names[:-1]+['../World/main.js'],names[:-1]+['missing.png']]:
            data['dialogueShots']=invalid
            with self.assertRaisesRegex(ValueError,'dialogueShots'):validate()
        data['dialogueShots']=names
        (out/'dialogue.jpg').unlink()
        with self.assertRaisesRegex(ValueError,'dialogue.jpg'):validate()

    def test_dialogue_evidence_given_to_reviewers(self):
        def simulation(game,folder,offline,baseline):
            result=self.simulated(game,folder,offline,baseline)
            (folder/'browser').mkdir()
            (folder/'browser/dialogue.jpg').write_bytes(b'fixture')
            return result
        with patch.object(gates,'evaluate',simulation):
            s=self.start()
            self.answer(edit(s))
        request=self.run_dir/'round-02/review'
        self.assertIn('round-02/browser/dialogue.jpg',json.loads((request/'images.json').read_text()))
        self.assertIn('Dialogue captures',(self.run_dir/'index.html').read_text())
        (self.run_dir/'round-02/browser/dialogue.jpg').write_bytes(b'changed')
        with self.assertRaisesRegex(ValueError,'evidence changed'):self.answer(rating(s))

    def test_automatic_editor_and_two_independent_reviews(self):
        s=self.start('--task','Fix navigation')
        calls=[]
        def adapter(req,game,images):
            calls.append(req.name)
            self.assertIn('Fix navigation',(req/'prompt.md').read_text())
            self.assertTrue((req/'schema.json').is_file())
            return edit(s) if req.name=='edit' else rating(s)
        loop.drive(self.run_dir,s,True,agent=adapter)
        self.assertEqual(calls,['edit','review','confirm'])
        self.assertEqual(s['status'],'ready')
        self.assertEqual(s['best'],'round-02')
        self.assertEqual((self.game/'World/main.js').read_text(),'broken')
        self.assertIn('+fixed',(self.run_dir/'round-02/changes.diff').read_text())
        self.assertEqual(loop.get_run(None)[1],s)

    def test_offline_never_releases(self):
        s=self.start('--offline')
        self.answer(edit(s))
        self.answer(rating(s))
        self.assertEqual(s['pending'],'confirm')
        self.answer(rating(s))
        self.assertEqual(s['status'],'preview_passed')

    def test_one_weak_category_or_regression_fails(self):
        s=self.start()
        self.answer(edit(s))
        a=rating(s,8)
        self.assertFalse(review.accepts(a))
        self.answer(a)
        self.assertEqual(s['pending'],'edit')
        perfect=rating(s)
        perfect['regressions']=['Occluded door']
        self.assertFalse(review.accepts(perfect))

    def test_second_reviewer_veto(self):
        s=self.start()
        self.answer(edit(s))
        stale=rating(s)
        self.answer(stale)
        with self.assertRaisesRegex(ValueError,'Stale'): self.answer(stale)
        veto=rating(s)
        veto['blockers']=['Unreachable destination']
        self.answer(veto)
        self.assertEqual(s['pending'],'edit')
        self.assertEqual(s['status'],'waiting')

    def test_bad_edits_and_false_repeat(self):
        s=self.start()
        for data in [edit(s,file='../QA/quarry.cjs'),edit(s,file='World/../QA/a.js'),
                     edit(s,after='process.exit()'),edit(s,before='nonexistent'),edit(s,after='broken')]:
            with self.assertRaises(ValueError): self.answer(data)
        self.answer(edit(s))
        self.answer(rating(s,7))
        with self.assertRaisesRegex(ValueError,'repeats'): self.answer(edit(s,'fixed','broken'))

    def test_report_or_game_tampering(self):
        s=self.start()
        for path in ['game/World/main.js','game/dist/Gallery-Row-3D.html','gameplay/trace.json','edit/prompt.md']:
            f=self.run_dir/'round-01'/path
            origin=f.read_bytes()
            f.write_text('changed')
            with self.assertRaisesRegex(ValueError,'changed'): self.answer(edit(s))
            f.write_bytes(origin)

    def test_reset_to_best_then_pause_on_stagnation(self):
        s=self.start()
        self.answer(edit(s))
        self.answer(rating(s,6))
        for k in range(3):
            self.assertEqual(s['working'],'round-02')
            self.answer(edit(s,'fixed','worse'+str(k)))
        self.assertEqual(s['best'],'round-02')
        self.assertEqual(s['status'],'paused')
        self.assertEqual(loop.main(['resume','--extend','2']),4)
        self.assertEqual(loop.get_run(None)[1]['pending'],'edit')

    def test_budget_and_score_validation(self):
        s=self.start('--max-rounds','1')
        self.assertEqual(s['status'],'paused')
        for code in [True,11,-1,8.5,'ten']:
            with self.assertRaises(ValueError): review.validate(rating(s,code),review.REVIEW,s['ticket'])

    def test_no_missing_browser_or_faked_availability(self):
        def missing(*args): return self.simulated(args[0],args[1],True,None)
        with patch.object(gates,'evaluate',missing):
            self.assertEqual(self.start()['status'],'blocked')
        self.assertEqual(loop.main(['resume','--retry']),4)
        self.assertEqual(loop.get_run(None)[1]['pending'],'edit')

    def test_cli_transport_and_interrupted_agent(self):
        s=self.start()
        def down(*args): raise RuntimeError('agent unavailable')
        with self.assertRaises(RuntimeError): loop.drive(self.run_dir,s,True,agent=down)
        self.assertEqual(loop.get_run(None)[1]['ticket'],s['ticket'])
        req=self.run_dir/'round-01/edit'
        def stub(cmd,**kwargs):
            self.assertIn('--ephemeral',cmd)
            self.assertEqual(cmd[cmd.index('--sandbox')+1],'read-only')
            self.assertEqual(cmd.count('--image'),2)
            self.assertIn(s['ticket'],kwargs['input'])
            Path(cmd[cmd.index('-o')+1]).write_text(json.dumps(edit(s)))
            return type('Result',(),{'returncode':0})()
        with patch.object(review.subprocess,'run',stub):
            self.assertEqual(review.codex(req,self.game,['a.jpg','b.jpg']),edit(s))

    def test_agent_instructions_and_report_cannot_inject_markup(self):
        self.start('--task','</h1><script>attack</script>')
        html=(self.run_dir/'index.html').read_text()
        self.assertNotIn('<script>attack',html)
        self.assertIn('&lt;script&gt;attack',html)

if __name__=='__main__': unittest.main()
