"""Prove that gameplay.mjs reports five specific regressions in disposable games."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import tempfile


GATE = Path(__file__).resolve().with_name('gameplay.mjs')
PLAY = Path('World/quarry/play.js')
DOORS = ('Continuous streets and doorways 1440×810', 'Continuous streets and doorways 390×844')

# Name, unique source expression, replacement, required checks, diagnostic prefix.
# A crash, unrelated assertion or incomplete set of checks cannot count as a catch.
CASES = (
    ('slow walk', '4.95:2.68', '4.95:1.8',
     ('Walking, running, analog steering and braking',), '0.5 second walk expected'),
    ('broken pause', 'if(this.paused)return;\n   this.time+=dt;', 'this.time+=dt;',
     ('Pause, map, cancellation and input priority',), 'help failed to freeze simulation'),
    ('wrong map destination', "if(id)return {id:'go:'+id};", "if(id)return {id:'go:cafe'};",
     DOORS, 'expected go:insurance, got go:cafe'),
    ('reversed exit camera', 'this.yaw=throughDoor?PI:0', 'this.yaw=0',
     DOORS, 'wrong return point or exit orientation'),
    ('doorway teleport', 'this.p.set(room.doorX,0,2.69)', 'this.p.set(room.doorX,0,1.69)',
     DOORS, 'unexplained jump of '),
)


def evaluate(game):
    out = game.parent / (game.name + '-evidence')
    proc = subprocess.run(['node', str(GATE), str(game), str(out)], cwd=game,
                          timeout=30, capture_output=True, text=True)
    report = out/'result.json'
    if proc.returncode not in (0, 1) or not report.is_file():
        raise ValueError(f'gate exited {proc.returncode} without valid results. {proc.stderr[:400]}')
    result = json.loads(report.read_text())
    rows = result['checks']
    names = [c['name'] for c in rows]
    if not names or len(set(names)) != len(names) or any(type(c['ok']) is not bool for c in rows):
        raise ValueError('invalid gameplay check list')
    failed = {c['name']: c['detail'].splitlines()[0] for c in rows if not c['ok']}
    passed = not failed
    if result['ok'] is not passed or proc.returncode != int(bool(failed)):
        raise ValueError('gameplay report and exit status disagree')
    return names, failed


def explain(failed):
    return ' | '.join(f'{name} — {detail}' for name, detail in failed.items())


def run(source, temp):
    # Copy the simulation once. Only installed dependencies are shared.
    base = temp/'baseline'
    shutil.copytree(source/'World', base/'World')
    shutil.copyfile(source/'package.json', base/'package.json')
    (base/'node_modules').symlink_to(source/'node_modules', target_is_directory=True)
    names, failures = evaluate(base)
    if failures:
        print('BASELINE FAILED — no mutations tested. ' + explain(failures))
        return 1
    print(f'BASELINE PASSED — {len(names)} gameplay checks')
    original = (base/PLAY).read_text()
    caught = 0
    for index, (name, before, after, required, diagnostic) in enumerate(CASES, 1):
        if original.count(before) != 1 or not set(required).issubset(names):
            print(f'STALE FIXTURE — {name}. Check source expression and gameplay check names.')
            continue
        game = temp/f'case-{index}'
        shutil.copytree(base, game, symlinks=True)
        (game/PLAY).write_text(original.replace(before, after))
        checks, failed = evaluate(game)
        if checks != names:
            print(f'ERROR — {name}. Gameplay suite changed or stopped early. ' + explain(failed))
        elif not failed:
            print(f'MISSED — {name}. Mutated game passed all checks.')
        elif not all(failed.get(key, '').startswith(diagnostic) for key in required):
            print(f'WRONG FAILURE — {name}. ' + explain(failed))
        else:
            # Slower walking also limits sliding distance. A door jump may be
            # detected on other routes that use the same entrance.
            other = {k: v for k, v in failed.items() if k not in required
                     and not (name == 'slow walk' and v.startswith('caught on waterfront edge'))
                     and not (name == 'doorway teleport' and v.startswith(diagnostic))}
            if other:
                print(f'UNRELATED ERROR — {name}. ' + explain(other))
                continue
            caught += 1
            scope = ' (desktop and portrait)' if required == DOORS else ''
            print(f'CAUGHT — {name}{scope} — {failed[required[0]]}')
    print(f'{caught}/{len(CASES)} regressions caught by the expected gameplay checks')
    return int(caught != len(CASES))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('game', type=Path, help='Gallery Row project with installed dependencies')
    args = parser.parse_args()
    try:
        with tempfile.TemporaryDirectory(prefix='gallery-mutations-') as tmp:
            raise SystemExit(run(args.game.resolve(), Path(tmp)))
    except (OSError, KeyError, ValueError, TypeError, IndexError, AttributeError,
            subprocess.TimeoutExpired) as error:
        parser.exit(2, f'ERROR — mutation test could not complete. {error}\n')
