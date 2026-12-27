"""A portable, self-contained report of the checks and reviews actually recorded."""
from base64 import b64encode
from collections import defaultdict
from html import escape
import json
import re
from pathlib import Path

from review import BAR, accepts

LABELS = {'brief': 'Brief', 'art': 'Art direction', 'camera': 'Camera', 'play': 'Play', 'polish': 'Polish'}


def safe(value, limit=1600):
    """Keep local paths, log dumps, and executable markup out of a shared report."""
    s = str(value or '')
    s = re.sub(r'file://[^\s]+|/(?:Users|home|private/tmp|tmp|var/folders)/[^\s]+', '[local path]', s)
    s = re.sub(r'(?:data:|sk-)[^\s]{24,}', '[redacted]', s)
    return escape(s if len(s) <= limit else s[:limit] + '…')


def sheet(folder, name, title, caption, filename='sheet.jpg'):
    path = folder / name / filename
    if not path.is_file():
        return ''
    encoded = b64encode(path.read_bytes()).decode('ascii')
    return f"""<figure><button class="zoom" aria-label="Enlarge {title}">
    <img src="data:image/jpeg;base64,{encoded}" alt="{title}"><span>Enlarge ↗</span></button>
    <figcaption><strong>{title}</strong> {caption}</figcaption></figure>"""


def numbers(folder):
    try:
        result = json.loads((folder / 'gameplay/result.json').read_text())
        frames = int(result['frames'])
        seconds = float(result['simulatedSeconds'])
        if frames <= 0:
            return ''
        return f'<p class="sub">{frames:,} simulation steps over {seconds:,.1f} seconds of play.</p>'
    except (OSError, ValueError, TypeError, KeyError):
        return ''


def findings(checks):
    groups = defaultdict(list)
    for check in checks:
        groups[check.get('group', 'General')].append(check)
    body = '<h3>Automated checks</h3>'
    if not checks:
        return body + '<p class="sub">No results recorded.</p>'
    for label, items in groups.items():
        total = len(items)
        ok = sum(item['ok'] is True for item in items)
        tag = 'pass' if total == ok else 'fail'
        rows = []
        for item in sorted(items, key=lambda x: x['ok'] is True):
            verdict = 'Pass' if item['ok'] is True else 'Fail'
            detail = safe(item.get('detail'))
            rows.append(f'<li><b class="{verdict.lower()}">{verdict}</b><div><strong>{safe(item["name"])}</strong><p>{detail}</p></div></li>')
        body += f"""<details {'open' if ok < total else ''}><summary>
        <span>{safe(label).replace('_',' ')}</span><em class="{tag}">{ok} / {total}</em>
        </summary><ul>{''.join(rows)}</ul></details>"""
    return body


def assessment(data, index):
    ok = accepts(data)
    heading = 'Creative review' if index == 0 else 'Independent review'
    status = '<em class="pass">Pass</em>' if ok else '<em class="fail">Revise</em>'
    body = f'<details {"open" if not ok else ""}><summary><span>{heading}</span>{status}</summary><ul>'
    for key, value in data['observations'].items():
        n = value['score']
        tag = 'pass' if n >= BAR else 'fail'
        body += f"""<li><b class="{tag}">{n}/10</b><div><strong>{safe(LABELS.get(key,key))}</strong>
            <p>{safe(value['evidence'])}</p></div></li>"""
    for key, label in [('blockers','Blocker'),('regressions','Regression')]:
        for item in data[key]:
            body += f'<li><b class="fail">!</b><div><strong>{label}</strong><p>{safe(item)}</p></div></li>'
    return body + f'</ul><p class="note">{safe(data["next_step"])}</p></details>'


def round_panel(root, row, i, best, offline):
    folder = root / row['id']
    checks = row.get('checks', [])
    reviews = row.get('reviews', [])
    failed = [c for c in checks if c['ok'] is not True]
    passed = len(checks) - len(failed)
    title = f'Round {i+1:02d}'
    tally = f'{passed}/{len(checks)} checks' if checks else 'Awaiting checks'
    badge = '<span class="badge">Retained</span>' if row['id'] == best else ''
    ident = safe((row.get('digest') or row.get('fingerprint') or '')[:12])
    sec = row.get('seconds')
    timing = f' · {sec:.1f}s' if isinstance(sec, (float, int)) else ''
    link = f'<button type="button" data-number="{i}" aria-controls="round-{i}">{title} <small>{tally}</small></button>'
    visual = sheet(folder, 'visual', 'Scene captures', 'CPU rendering approximates lighting and omits the interface.')
    visual += sheet(folder, 'cast', 'Characters and exhibitions', 'CPU model close-ups and gameplay views with a scheduled cast, a visitor and changing artwork.')
    browser = sheet(folder, 'browser', 'Browser captures', 'WebGL and controls on desktop and portrait screens.')
    browser += sheet(folder, 'browser', 'Career captures', 'Bob’s visit, the offer, journal, next day and reload.', 'career.jpg')
    browser += sheet(folder, 'browser', 'Dialogue captures', 'Ruby and Bob on desktop and phone. The browser uses simulated service responses.', 'dialogue.jpg')
    if not offline and not browser:
        browser = '<p class="note">No browser captures recorded for this round.</p>'
    if not visual:
        visual = '<p class="note">No scene captures recorded for this round.</p>'
    change = safe(row.get('change') or ('Starting build' if i == 0 else 'New candidate'))
    verdict = ''.join(assessment(r, j) for j, r in enumerate(reviews))
    if not reviews:
        verdict = '<p class="sub">No review recorded.</p>'
    section = f"""<article id="round-{i}" aria-labelledby="heading-{i}">
      <header><h2 id="heading-{i}">{title}</h2>{badge}<small>{ident}{timing}</small></header>
      <p class="change">{change}</p>
      <div class="layout">
        <div class="evidence">{browser}{visual}</div>
        <div class="checks">
          <div class="totals"><b>{passed}<small> of {len(checks)}</small></b> checks passed
            <span>{len(reviews)} of 2 reviews</span></div>
          {numbers(folder)}
          {findings(checks)}
          <h3>Agent reviews</h3>{verdict}
        </div>
      </div></article>"""
    return link, section


def write_report(run: Path, state: dict):
    run = Path(run)
    offline = state['offline']
    rows = state['rounds']
    mode = 'Offline preview' if offline else 'Release checks'
    status = safe(state['status']).replace('_', ' ').capitalize()
    stage = 'Preview passed' if offline and status == 'Ready' else status
    hint = 'The preview excludes WebGL, screen controls and device performance. Release checks remain required.' if offline else (
        'A release requires the browser, scene, gameplay and build checks to pass.')
    note = safe(state.get('release_note'))
    task = safe(state.get('task'))
    message = safe(state.get('message'))
    pending = safe(state.get('pending'))
    tabs, panels = [], []
    for i, row in enumerate(rows):
        tab, panel = round_panel(run, row, i, state.get('best'), offline)
        tabs.append(tab)
        panels.append(panel)
    page = f"""<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
    <title>Gallery Row · Quality report</title><style>{STYLE}</style></head>
    <body><main><div class="mast"><div class="mark"></div>Art Tycoon v2 <small>Run {safe(state['id'])}</small></div>
      <div class="hero"><div><p class="kicker">Gallery Row &nbsp; / &nbsp; {mode}</p><h1>Quality report</h1></div>
      <div class="stage"><strong>{stage}</strong>
      <small>{len(rows)} of {int(state['max_rounds'])} rounds{' · Pending ' + pending if pending else ''}</small></div></div>
      {'<p class="change">' + task + '</p>' if task else ''}
      {'<p>' + message + '</p>' if message else ''}
      <p class="sub">{hint} Both reviews must give at least {BAR}/10 in each category, with no blockers or regressions.</p>
      {'<p class="note"><strong>WebGL</strong> · ' + note + '</p>' if note else ''}
      <nav aria-label="Select round">{''.join(tabs)}</nav>
      {''.join(panels) or '<p>Waiting for the first build.</p>'}
    </main><dialog aria-label="Enlarged captures"><div><button id="size">Actual size</button><button id="close">Close ×</button></div>
    <img alt="Enlarged captures"></dialog>
    <script>{SCRIPT}</script></body></html>"""
    tmp = run / 'index.html.tmp'
    tmp.write_text(page, encoding='utf-8')
    tmp.replace(run / 'index.html')


SCRIPT = """
const tabs = [...document.querySelectorAll('nav button')], rounds = [...document.querySelectorAll('article')];
function show(i) {
  tabs.forEach((b,n) => b.setAttribute('aria-pressed', n===i));
  rounds.forEach((r,n) => r.hidden = n!==i);
}
tabs.forEach((b,i) => b.onclick = () => show(i));
show(rounds.length-1);
const dialog = document.querySelector('dialog'), photo = dialog.querySelector('img');
const size = document.getElementById('size');
function fit(full) {
  photo.classList.toggle('full', full);
  size.textContent = full ? 'Fit to width' : 'Actual size';
  dialog.scrollTo(0,0);
}
document.querySelectorAll('.zoom').forEach(b => b.onclick = () => {
  photo.src = b.querySelector('img').src;
  dialog.showModal();
  fit(false);
});
document.getElementById('close').onclick = () => dialog.close();
size.onclick = photo.onclick = () => fit(!photo.classList.contains('full'));
let folds = [];
window.addEventListener('beforeprint', () => {
  folds = [...document.querySelectorAll('details:not([open])')]; folds.forEach(d => d.open = true);
});
window.addEventListener('afterprint', () => folds.forEach(d => d.open = false));
"""

STYLE = """
:root{--ink:#15372f;--quiet:#49645b;--red:#ad3d22;--line:#c9c8b2;--paper:#faf6e8;--gold:#f2bd59}
*{box-sizing:border-box}
body{background:var(--paper);color:var(--ink);font:16px/1.5 -apple-system,BlinkMacSystemFont,Arial,sans-serif;margin:0;overflow-wrap:anywhere}
main{width:min(1390px,92%);margin:0 auto;padding:26px 0 70px}
.mast,.hero,header,nav,.totals{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.mast,.kicker,small,h3,.badge,li b,em,.zoom span,dialog button{font:700 12px/1.4 ui-monospace,Menlo,monospace;text-transform:uppercase;letter-spacing:.065em}
.mast{border-bottom:2px solid var(--ink);padding-bottom:20px}
.mark{width:28px;height:28px;background:radial-gradient(circle,var(--paper) 36%,transparent 38%),#e65828}
small,.sub,figcaption,li p{color:var(--quiet)}
.mast small,header small,.totals span{margin-left:auto}.mast small{font-size:11px}
.hero{justify-content:space-between;margin:34px 0 18px}.kicker{color:var(--red);margin:0 0 6px}
h1,h2,.stage strong,.totals b,nav button{font:bold 36px/1.06 Georgia,serif;letter-spacing:-.035em;margin:0}
h1{font-size:clamp(43px,6.7vw,85px)}.stage{border-left:5px solid var(--gold);padding:2px 16px}
.stage strong{display:block;font-size:28px;margin-bottom:5px}
p{margin:8px 0}.sub{font-size:14px}.note{background:#f6e7c4;padding:12px 16px;font-size:14px}
nav{margin:24px 0;gap:8px;border-block:1px solid var(--line);padding:12px 0}
button{cursor:pointer;color:inherit;background:none;border:0;padding:0;font:inherit}
button:focus-visible,summary:focus-visible{outline:3px solid #c44f24;outline-offset:3px}
nav button{padding:12px 17px;font-size:20px;border-radius:5px;text-align:left}
nav button small{display:block;font-size:11px;margin-top:4px}
nav button:hover{background:#ece4cc}nav button[aria-pressed=true],dialog button{background:var(--ink);color:var(--paper)}
nav button[aria-pressed=true] small{color:var(--gold)}
.badge{border:1px solid var(--quiet);padding:4px 8px;font-size:10px}
.change{font:19px/1.45 Georgia,serif;max-width:80ch;margin:12px 0 22px}
.layout{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(365px,1fr);gap:3%}
figure{margin:0 0 26px}img,.zoom{width:100%;display:block}.zoom{position:relative}
.zoom span{position:absolute;right:12px;top:12px;background:var(--paper);padding:6px 10px;border-radius:3px;color:var(--ink);box-shadow:0 1px 8px #17362f30}
.zoom:hover span{background:var(--gold)}
figcaption{font-size:14px;margin-top:8px}figcaption strong{color:var(--ink);margin-right:6px}
.totals{gap:5px;align-items:baseline;font-size:14px}.totals b{font-size:28px}
.totals small{letter-spacing:0}.totals span{font-weight:600}
h3{margin:24px 0 8px;color:var(--quiet)}details{border-top:1px solid var(--line)}
summary{padding:12px 0;cursor:pointer;font-weight:650}
summary span{text-transform:capitalize}em{float:right;margin:4px 0 0 8px}
.fail{color:var(--red)}.pass{color:#166854}
ul{list-style:none;margin:0 0 12px;padding:0}
li{display:grid;grid-template-columns:43px 1fr;gap:10px;font-size:14px;padding:9px 0}
li b{padding-top:2px;letter-spacing:0}li p{margin:0;white-space:pre-wrap}
dialog{width:95vw;max-width:1960px;max-height:94vh;border:0;background:var(--ink);padding:0}
dialog::backdrop{background:#081d19cd}dialog div{display:flex;justify-content:space-between;position:sticky;top:0;left:0;background:var(--ink)}
dialog button{padding:16px;color:var(--paper)}dialog img{cursor:zoom-in}dialog img.full{width:auto;cursor:zoom-out}
@media(max-width:880px){.layout{display:block}.hero{margin:22px 0 12px}.stage strong{font-size:24px}.mast small{max-width:44%;text-align:right}header small{font-size:10px}nav button{font-size:18px;padding:9px 12px}}
@media print{body{background:white}article[hidden]{display:block!important}nav,dialog,.zoom span{display:none!important}.layout{display:block}article{break-before:page}figure,li{break-inside:avoid}figure img{max-height:78vh;object-fit:contain}main{width:100%}}
"""
