"""Build and evaluate a fresh, private copy of the playable slice."""
import hashlib
import base64
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import time

HARNESS = Path(__file__).resolve().parent
ROOT = HARNESS.parent
SOURCE = ROOT / 'sandboxes/gallery-row'
BUNDLE = Path('dist/Gallery-Row-3D.html')
SERVICE_INPUTS = ('server', 'api')
INPUTS = ('World', 'QA', 'Content', 'package.json', 'package-lock.json', *SERVICE_INPUTS)
CACHE = Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'


def file_hash(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def fingerprint(game):
    h = hashlib.sha256()
    for item in INPUTS:
        root = game/item
        for p in [root, *sorted(root.rglob('*'))]:
            if p.is_symlink():
                raise ValueError(f'Unexpected symlink in source {p}')
            if p.is_file():
                h.update(p.relative_to(game).as_posix().encode() + b'\0')
                h.update(hashlib.sha256(p.read_bytes()).digest())
    return h.hexdigest()


def snapshot(source, dest):
    expected = fingerprint(source)
    dest.mkdir(parents=True)
    for item in INPUTS:
        path = source/item
        # Historical snapshots predate the dialogue service. An absent
        # directory contributes no files to the original fingerprint.
        if item in SERVICE_INPUTS and not path.exists():
            continue
        (shutil.copytree if path.is_dir() else shutil.copy2)(path, dest/item)
    if expected != fingerprint(dest):
        raise ValueError('Project changed during copy. Please try again.')
    (dest/'node_modules').symlink_to((SOURCE/'node_modules').resolve(), target_is_directory=True)


def static_checks(html):
    markup = html.split('<script>')[0] + html.split('</script>')[-1]
    ids = re.findall(r'\bid=["\']([^"\']+)', markup)
    return [
        ('Standalone assets', all(x in html for x in ('data:audio/mpeg;base64,','data:image/webp;base64,','data:font/woff2;base64,'))
         and not re.search(r'@@[A-Z]+@@|<!--BUNDLE-->|<(?:script|link|img)\b[^>]*(?:src|href)=["\'](?!data:)', html, re.I),
         'Embedded score, type and paintings, no unresolved asset tags'),
        ('Interface IDs', len(ids)>0 and len(ids)==len(set(ids)), f'{len(ids)} controls and elements with IDs'),
    ]


def has_dialogue(game):
    return any((game/'World/quarry'/name).is_file() for name in ('intent.js','conversation.js','conversation-ui.js'))


def career_package(html, game):
    # A disconnected simulation can pass every Node test. Require the actual
    # bundled UI, save controls and exact artwork bytes in the playable page.
    tokens=('data-career','folio','almanac','actions','nudge')
    if (game/'World/quarry/cloud.js').is_file():
        tokens+=('data-cloud="required"','gallery_saves','slot:','New Game','Load Game','cloud:verify')
        if (game/'api/beta.js').is_file():
            tokens+=('cloud:unlock','/api/beta','cloudBeta')
        removed=('id="restore"','Load file','Save to cloud','Load from cloud')
        yield 'Cloud-only saves',not any(t in html for t in removed),'No file controls or separate cloud import/export'
    else:
        tokens+=('harborlight.alder.v2.1',)
    missing=[word for word in tokens if word not in html]
    linked=not missing and '/*CAREER*/' not in html
    yield 'Career integration',linked,'Career UI and save controls present' if linked else 'Missing or unresolved '+', '.join(missing)
    if has_dialogue(game):
        tokens=('harborlight.dialogue.live','/api/dialogue','data-reply','replyText','replySend','voiceMode','data-turns')
        missing=[word for word in tokens if word not in html]
        yield 'Dialogue integration',not missing,('Missing '+', '.join(missing) if missing else
              'Suggested and typed replies, turn counter and opt-in service present')
        server_only=('BETA_PASSWORD_SHA256','BETA_GRANT_KEY','OPENAI_API_KEY','OPENAI_KEY_FILE','KV_REST_API_TOKEN','api.openai.com')
        leaked=[word for word in server_only if word in html]
        yield 'Dialogue service isolation',not leaked,('Server references in bundle: '+', '.join(leaked) if leaked else
              'No provider endpoint or credential environment names in the browser bundle')
    folder=game/'Content/Gallery/art'
    images=sorted(folder.glob('*.webp'))
    patterns = re.findall(r'"([^"]{1,64})":"data:image/webp;base64,([a-zA-Z0-9+/=]+)"',html)
    encoded=dict(patterns)
    mismatch=[p.stem for p in images if encoded.get(p.stem)!=base64.b64encode(p.read_bytes()).decode('ascii')]
    exact=bool(images) and len(patterns)==len(encoded)==len(images) and not mismatch
    yield 'Full collection embedded',exact,(f'{len(patterns)} packed images for {len(images)} files'
          + (' · missing or changed '+', '.join(mismatch) if mismatch else ''))


def game_suites(game):
    # Keep historical street-only snapshots reproducible. A career build
    # must include all its suites, even if someone removes a QA file.
    yield 'routes','quarry.mjs','Destination routes'
    yield 'scene','quarry-scene.mjs','Cast, art and door alignment'
    yield 'audio','quarry-audio.cjs','Score and playback'
    career = (game/'World/quarry/foundation.js').exists()
    for name,title in [('catalog','Artwork and character data'),('town','Town interactions'),
                       ('career','Career and economy'),('controls','Journal and gameplay actions'),('desk','Mounted game controls')]:
        filename=name+'.mjs'
        if career or (game/'QA'/filename).exists():
            yield name,filename,title
    if (game/'World/quarry/cloud.js').is_file():
        yield 'cloud','cloud.mjs','Account and save conflict handling with mock storage'
    if (game/'World/quarry/collections.js').is_file():
        yield 'collections','collections.mjs','Collector stories, gifts and reloads'
    if (game/'World/quarry/awareness.js').is_file():
        yield 'awareness','awareness.mjs','Witnessed speech, artwork selection and scene awareness'
    dialogue = has_dialogue(game)
    for name,filename,title in [('intent','intent.mjs','Dialogue routing and character voices'),
                                ('service','service.cjs','Dialogue service and quotas with mock providers'),
                                ('conversation','conversation.mjs','Conversation turns, memory and consequences')]:
        if dialogue or (game/'QA'/filename).exists():
            yield name,filename,title


def check_captures(game, out, label, data):
    # Require separate files for every view. A repeated frame or a career
    # image reused as dialogue evidence cannot fill a missing slot.
    sheets=[('shots','sheet.jpg',{'visual':18,'cast':28,'browser':12}[label])]
    if label=='browser':
        if (game/'World/quarry/foundation.js').exists():
            sheets.append(('careerShots','career.jpg',12))
        if has_dialogue(game):
            sheets.append(('dialogueShots','dialogue.jpg',12))
    seen=set()
    for key,sheet,count in sheets:
        samples=data.get(key)
        if (not isinstance(samples,list) or len(samples)!=count or
                not all(isinstance(name,str) and name.endswith('.png') for name in samples) or
                len(set(samples))!=count or seen.intersection(samples)):
            raise ValueError(f'Expected {count} distinct {key}')
        for name in [sheet,*samples]:
            path=out/name
            if Path(name).name!=name or path.is_symlink() or not path.is_file() or path.stat().st_size<=100:
                raise ValueError(f'Missing or invalid capture for {key}: {name}')
        seen.update(samples)


def evaluate(game, folder, offline, baseline=None):
    checks, unavailable = [], []
    start = time.monotonic()
    env = {k: os.environ[k] for k in ('PATH','HOME','TMPDIR','LANG','CHROMIUM_PATH','DYLD_LIBRARY_PATH') if k in os.environ}
    env['NODE_PATH'] = os.pathsep.join(map(str,[ROOT/'node_modules',CACHE]))
    env['TZ'] = 'UTC'
    def add(group,name,ok,info):
        checks.append(dict(group=group,name=name,ok=bool(ok),detail=str(info)[:1400]))
    def invoke(label,args,timeout=60):
        log = folder/(label+'.log')
        try:
            build_env = env
            if label in ('build','repeat') and (game/'World/quarry/cloud.js').is_file():
                # Only the isolated test build uses the intercepted Supabase fixture.
                build_env = dict(env, SUPABASE_URL='https://gallery-test.supabase.co',
                                 SUPABASE_PUBLISHABLE_KEY='sb_publishable_mock_only_for_gallery_row_tests')
            with log.open('w') as out:
                # Preload the guard even when checking a snapshot made before
                # mock-only QA. The browser uses isolated contexts and routes.
                guard = []
                if str(args[0]).startswith('QA/') and label not in ('build', 'repeat'):
                    preload = game/'QA/mock-only.cjs'
                    if not preload.is_file():
                        preload = SOURCE/'QA/mock-only.cjs'
                    guard = ['--require', str(preload.resolve())]
                r = subprocess.run(['node',*guard,*map(str,args)],cwd=game,stdout=out,stderr=subprocess.STDOUT,
                                   env=build_env,timeout=timeout,stdin=subprocess.DEVNULL)
            msg = log.read_text(errors='replace').strip().replace(str(game),'game').replace(str(folder),'round')
            if any(s in msg for s in ("Cannot find package 'three'","Cannot find module 'esbuild'","Cannot find module '@napi-rs/canvas'",'Install the Node development headers','spawnSync clang++ ENOENT')):
                unavailable.append(label)
            return r.returncode, (msg[:1050] if r.returncode else msg.split('\n')[-1][:500])
        except subprocess.TimeoutExpired:
            return 124, f'{label} exceeded {timeout} seconds'
        except OSError as e:
            unavailable.append(label)
            return 127, str(e)

    print('  Packaging and checking assets, rooms, navigation and sound', flush=True)
    bundle = game/BUNDLE
    built, info = invoke('build',['QA/quarry.cjs'])
    valid = built==0 and bundle.is_file() and bundle.stat().st_size>0
    add('Build','Package game',valid,info)
    digest = ''
    if valid:
        digest = file_hash(bundle)
        second = folder/'repeat.html'
        rc, info = invoke('repeat',['QA/quarry.cjs',second])
        matches = not rc and second.is_file() and file_hash(second)==digest
        add('Build','Repeatable build',matches,('Identical bytes on two builds · '+digest[:12]) if matches else info)
        second.unlink(missing_ok=True)
        size = bundle.stat().st_size/1048576
        add('Build','Download size',size<=7,f'{size:.2f} MiB of 7 MiB')
        html=bundle.read_text()
        for chk in static_checks(html): add('Build',*chk)
        if (game/'World/quarry/foundation.js').exists():
            for chk in career_package(html,game): add('Build',*chk)

    for label, filename, title in game_suites(game):
        helper=[HARNESS/'web-career.cjs'] if label=='controls' else []
        rc, info = invoke(label,['QA/'+filename,*helper])
        add('Game rules',title,rc==0 and bool(info),info or 'No test output')
    suites = [('gameplay','gameplay.mjs','Gameplay',70), ('visual','visual/check.cjs','Visuals',140)]
    if (game/'World/quarry/foundation.js').exists():
        suites.append(('cast','visual/cast.cjs','Visuals',140))
    if not offline and valid: suites.append(('browser','browser.cjs','Browser',210))
    for label, script, group, timeout in suites:
        print('  Running '+group.lower(),flush=True)
        out = folder/label
        out.mkdir()
        extra = [baseline] if baseline and label=='visual' else []
        rc, msg = invoke(label,[HARNESS/script,game,out,*extra],timeout)
        try:
            data=json.loads((out/'result.json').read_text())
            rows=data['checks']
            if not isinstance(rows,list) or not rows or not all(isinstance(c,dict) and type(c.get('ok')) is bool and c.get('name') and 'detail' in c for c in rows):
                raise ValueError('Missing or invalid check records')
            if data.get('unavailable'): unavailable.append(label)
            for check in rows: add(group,check['name'],check['ok'],check['detail'])
            if not rc and data.get('ok') is True and all(c['ok'] for c in rows):
                if label=='gameplay':
                    trace=json.loads((out/'trace.json').read_text())
                    if len(rows)<8 or not trace.get('trace') or data['frames']<4000: raise ValueError('Simulation evidence incomplete')
                else:
                    check_captures(game,out,label,data)
            elif all(c['ok'] for c in rows) or rc not in (1,2):
                add(group,'Suite completion',False,msg or f'Exit code {rc}')
        except (OSError,KeyError,ValueError,TypeError) as e:
            add(group,'Suite evidence',False,f'{e} · {msg}')
    if not offline and not valid: add('Browser','Packaged game required',False,'Build failed before browser testing')
    result=dict(checks=checks,digest=digest,unavailable=sorted(set(unavailable)),seconds=round(time.monotonic()-start,1))
    (folder/'checks.json').write_text(json.dumps(result,indent=2)+'\n')
    return result
