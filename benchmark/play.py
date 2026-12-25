"""Local-only live conversation sandbox for the gallery benchmark.

The server binds to loopback, keeps all state in memory, and permits only the
three configured local Ollama models. It never creates a transaction or writes
conversation history to disk.
"""

from __future__ import annotations

import argparse
import json
import secrets
import subprocess
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import bench
import trial
from providers import ModelError, completion


ROOT = Path(__file__).resolve().parent
ALLOWED_MODELS = tuple(bench.LOCAL[:3])
DEFAULT_MODEL = ALLOWED_MODELS[2]
MAX_BODY = 16_000
STOCK = list(range(len(bench.CAT["works"])))


def json_bytes(value: Any) -> bytes:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def node_step(request: dict[str, Any]) -> dict[str, Any]:
    proc = subprocess.run(
        ["node", str(ROOT / "step.cjs")],
        input=json.dumps(request), text=True, capture_output=True, timeout=8,
        check=False,
    )
    try:
        result = json.loads(proc.stdout)
    except (json.JSONDecodeError, TypeError) as exc:
        raise RuntimeError(f"mind engine returned invalid JSON: {exc}") from None
    if not result.get("ok"):
        raise RuntimeError(result.get("error", "mind engine error"))
    return result["value"]


def compact_people() -> list[dict[str, Any]]:
    return [{"id": p["id"], "name": p["name"], "job": p["job"],
             "voice": p["voice"], "motive": p["motive"], "trust": p["trust"]}
            for p in bench.PEOPLE]


def compact_works() -> list[dict[str, Any]]:
    return [{"id": i, "title": w[0], "price": w[1], "artist": w[2], "medium": w[3]}
            for i, w in enumerate(bench.CAT["works"])]


def snapshot(state: dict[str, Any], person: dict[str, Any], scene: str) -> dict[str, Any]:
    owner = state["relationships"]["owner"]
    emotion = state["emotion"]
    decision = state.get("decision") or {"intent": "listen", "amount": None, "work": None}
    return {
        "buyer": {"id": person["id"], "name": person["name"], "job": person["job"],
                  "voice": person["voice"], "motive": person["motive"], "trust": person["trust"]},
        "scene": scene, "day": max(1,state["day"]), "nextVisit": state.get("nextVisit"),
        "trust": round(owner["trust"], 3), "familiarity": round(owner["familiarity"], 3),
        "mood": round(emotion["mood"], 3), "frustration": round(emotion["frustration"], 3),
        "readiness": state.get("readiness", 0),
        "deal": {"intent": decision.get("intent", "listen"), "amount": decision.get("amount"),
                 "work": decision.get("work")},
    }


class App:
    def __init__(self, model: str):
        self.model = model
        self.people = compact_people()
        self.works = compact_works()
        self.sessions: dict[str, dict[str, Any]] = {}

    def new_session(self, person_id: int, scene: str) -> dict[str, Any]:
        person = bench.PEOPLE[person_id]
        state = node_step({"op": "start", "id": person_id})
        session = {"person": person_id, "scene": scene, "state": state,
                   "history": [], "model": self.model}
        if len(self.sessions)>=64:self.sessions.pop(next(iter(self.sessions)))
        self.sessions[secrets.token_urlsafe(18)] = session
        return session

    def turn(self, session: dict[str, Any], message: str, controls: dict[str, Any]) -> dict[str, Any]:
        person = bench.PEOPLE[session["person"]]
        state = session["state"]
        work = controls.get("work")
        if not isinstance(work, int) or work < 0 or work >= len(self.works):
            work = None
        event: dict[str, Any] = {"day": max(1,state["day"]), "place": "gallery", "stock": STOCK}
        action = controls.get("action") if isinstance(controls.get("action"), str) else ""
        if action == "next_visit":
            event["day"] = max(state["day"], state.get("nextVisit") or state["day"] + person["days"])
        if action in ("offer","close","peer","withdraw") and work is None:
            raise ValueError("Choose a work first.")
        if action in ("offer","close") and (type(controls.get("price")) is not int or controls["price"]<1):
            raise ValueError("Enter a positive whole-dollar amount.")
        if work is not None and action!="social":
            event.update(work=work,detail=action not in ("welcome","next_visit"))
        if action=='promise': event['promise']='framed dimensions'
        if action=='deliver': event.update(delivered='framed dimensions',proof=True)
        if action=='break': event.update(broken='framed dimensions')
        if action=='space': event['space']=True
        if action=='withdraw': event['stock']=[i for i in STOCK if i!=work]
        if action=='peer':
            peer=trial.seeds[str(person["id"])]["peer"]
            event.update(peer=peer,experience=bench.PEOPLE[peer]["name"]+" brought you to see the artist at work.",day=state.get('nextVisit') or person['days']+1)
        if action == "welcome": event["welcome"] = True
        if action == "proof": event["proof"] = True
        if action == "social": event["social"] = True
        if action == "pressure": event["pressure"] = True
        if action == "boundary": event["boundary"] = True
        if action == "offer":
            price = controls.get("price")
            if isinstance(price, int) and price > 0: event["price"] = price
        if action == "close":
            price = controls.get("price")
            if isinstance(price, int) and price > 0:
                event.update(price=price, close=True)
        step = node_step({"op": "advance", "state": state, "event": event})
        history=session["history"]+[{"role":"user","content":message}]
        facts=session['scene']+' Day '+str(step['day'])+'.'
        if work is not None and action!='social':
            w=self.works[work]
            facts+=f" The proposed edition is {w['title']} by {bench.CAT['tastes'][w['artist']].split(' — ')[0]}."
        if event.get('price'):facts+=f" Owner's total offer is ${event['price']:,}."
        if event.get('social'):facts='An informal conversation between neighbors. No transaction.'
        # trial.instruction consumes the benchmark plan shape; adapt the
        # engine's deliberately nested state without changing engine state.
        prompt_step = {**step, "owner": step["relationships"]["owner"],
                       "experiences": step["memory"]["experiences"],
                       "promises": step["memory"]["promises"]}
        system = trial.instruction(person, prompt_step, facts, False)
        result = completion(session["model"], [{"role": "system", "content": system}, *history], limit=156)
        reply = result.get("text", "").strip()
        if not trial.valid_line(step["decision"], reply):
            retry_system = trial.instruction(person, prompt_step, facts, True)
            result = completion(session["model"], [{"role": "system", "content": retry_system}, *history], limit=156)
            reply = result.get("text", "").strip()
        if not trial.valid_line(step["decision"], reply):
            raise ModelError("reply failed the deterministic money check")
        session["state"] = node_step({"op": "remember", "state": step, "owner": message, "reply": reply})
        session["history"] = (history+[{"role":"assistant","content":reply}])[-12:]
        return {"reply": reply, "snapshot": snapshot(session["state"], person, session["scene"]),
                "unscored": True, "classifier": "none", "history": [h["content"] for h in session["history"]]}


def make_handler(app: App, token: str):
    class Handler(BaseHTTPRequestHandler):
        server_version = "ArtTycoonLocal/1"
        def _allowed(self) -> bool:
            host = self.headers.get("Host", "")
            origin = self.headers.get("Origin")
            expected = {f"127.0.0.1:{self.server.server_port}", f"localhost:{self.server.server_port}"}
            return host in expected and (origin is None or origin in {f"http://{h}" for h in expected})
        def _send(self, status: int, body: bytes, content_type: str = "application/json") -> None:
            self.send_response(status); self.send_header("Content-Type", content_type)
            self.send_header("Cache-Control", "no-store"); self.send_header("Content-Length", str(len(body)))
            self.end_headers(); self.wfile.write(body)
        def _json(self) -> dict[str, Any]:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > MAX_BODY: raise ValueError("request too large")
            return json.loads(self.rfile.read(length))
        def do_GET(self) -> None:
            if not self._allowed(): return self._send(403, b'{"error":"forbidden"}')
            path = urlparse(self.path).path
            if path == f"/s/{token}/" or path == f"/s/{token}/play.html":
                return self._send(200, (ROOT / "play.html").read_bytes(), "text/html; charset=utf-8")
            if path == f"/s/{token}/report":
                return self._send(200, (ROOT / "report" / "Dialogue benchmark.html").read_bytes(), "text/html; charset=utf-8")
            if path == f"/s/{token}/api/bootstrap":
                return self._send(200, json_bytes({"ok": True, "people": app.people,
                                                   "works": app.works, "model": app.model}))
            self._send(404, b'{"error":"not found"}')
        def do_POST(self) -> None:
            if not self._allowed(): return self._send(403, b'{"error":"forbidden"}')
            try:
                data = self._json(); path = urlparse(self.path).path
                if path == f"/s/{token}/api/start":
                    pid = data.get("person", 0); scene = str(data.get("scene", "Inside a New York gallery."))[:400]
                    if not isinstance(pid, int) or not 0 <= pid < len(bench.PEOPLE): raise ValueError("invalid buyer")
                    session = app.new_session(pid, scene)
                    key = next(k for k, v in app.sessions.items() if v is session)
                    value = {"session": key, "people": app.people, "works": app.works,
                             "model": app.model, "snapshot": snapshot(session["state"], bench.PEOPLE[pid], scene)}
                elif path == f"/s/{token}/api/turn":
                    key = data.get("session"); session = app.sessions.get(key)
                    if not session: raise ValueError("unknown session")
                    message = str(data.get("message", ""))[:1200].strip()
                    if not message: raise ValueError("empty owner line")
                    value = app.turn(session, message, data.get("controls") or {})
                else: return self._send(404, b'{"error":"not found"}')
                self._send(200, json_bytes({"ok": True, **value}))
            except (ValueError, ModelError, RuntimeError, subprocess.SubprocessError) as exc:
                self._send(400, json_bytes({"ok": False, "error": str(exc)[:240]}))
        def log_message(self, *_args: Any) -> None: return
    return Handler


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run the local-only Art Tycoon conversation journal.")
    parser.add_argument("--model", choices=ALLOWED_MODELS, default=DEFAULT_MODEL,
                        help=f"one of the three local models (default: {DEFAULT_MODEL})")
    args = parser.parse_args(argv)
    token = secrets.token_urlsafe(24)
    server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(App(args.model), token))
    url = f"http://127.0.0.1:{server.server_port}/s/{token}/"
    print(url, flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()
    return 0


if __name__ == "__main__": sys.exit(main())
