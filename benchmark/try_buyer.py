"""Small terminal REPL for trying a benchmark gallery buyer.

Run from the repository root with ``python benchmark/try_buyer.py``.  It keeps
conversation state only in memory and never records a sale or other outcome.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path
from typing import Any

try:
    import bench
    from providers import ModelError, completion
except ModuleNotFoundError:  # Also support ``import benchmark.try_buyer``.
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import bench
    from providers import ModelError, completion


MAX_HISTORY = 12  # six user/assistant turns, plus the system message
DEFAULT_SCENE = "Inside a New York gallery. You are looking at the current show."


def find_person(person_id: int) -> dict[str, Any]:
    for person in bench.PEOPLE:
        if person["id"] == person_id:
            return person
    raise ValueError(f"unknown buyer id {person_id}; choose 0–107")


def describe(person: dict[str, Any]) -> str:
    return f"{person['id']}: {person['name']} — {person['job']}"


def print_help() -> None:
    print("Commands: /buyer ID, /scene TEXT, /reset, /profile, /help, /quit")
    print("Type anything else to speak as the gallery owner.")


def run(model: str, person_id: int, scene: str) -> None:
    person = find_person(person_id)
    history: list[dict[str, str]] = []

    def reset() -> None:
        history.clear()
        history.append({"role": "system", "content": bench.prompt(person, scene)})

    reset()
    print(f"Buyer: {describe(person)}")
    print(f"Model: {model}")
    print("Type /help for commands.\n")

    while True:
        try:
            line = input("owner> ").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            return
        if not line:
            continue
        if line in {"/quit", "/exit", ":q"}:
            return
        if line in {"/help", "/?"}:
            print_help()
            continue
        if line == "/profile":
            print(bench.profile(person))
            continue
        if line == "/reset":
            reset()
            print("Conversation reset.")
            continue
        if line.startswith("/buyer"):
            _, _, value = line.partition(" ")
            try:
                new_id = int(value)
                person = find_person(new_id)
            except (TypeError, ValueError) as exc:
                print(f"{exc}. Use /buyer ID.")
                continue
            reset()
            print(f"Buyer changed to {describe(person)}.")
            continue
        if line.startswith("/scene"):
            _, _, value = line.partition(" ")
            if not value.strip():
                print(f"Scene: {scene}")
                continue
            scene = value.strip()
            reset()
            print(f"Scene changed to: {scene}")
            continue

        history.append({"role": "user", "content": line})
        try:
            result = completion(model, history, limit=132)
        except ModelError as exc:
            history.pop()
            print(f"model error: {exc}")
            continue
        reply = result.get("text", "").strip()
        if not reply:
            history.pop()
            print("model error: empty response")
            continue
        history.append({"role": "assistant", "content": reply})
        if len(history) > MAX_HISTORY + 1:
            history[1:] = history[-MAX_HISTORY:]
        print(f"buyer> {reply}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Chat with one benchmark gallery buyer; state stays in memory.",
        epilog="Default model is offline Ollama. OpenAI models require OPENAI_API_KEY or OPENAI_KEY_FILE.",
    )
    parser.add_argument("--buyer", type=int, default=0, metavar="ID", help="buyer persona ID (default: 0)")
    parser.add_argument("--model", default=bench.LOCAL[0], help=f"model name (default: {bench.LOCAL[0]})")
    parser.add_argument("--scene", default=DEFAULT_SCENE, help="opening setting for the conversation")
    args = parser.parse_args(argv)
    try:
        find_person(args.buyer)
    except ValueError as exc:
        parser.error(str(exc))
    run(args.model, args.buyer, args.scene)
    return 0


if __name__ == "__main__":
    sys.exit(main())
