"""Measure loopback inference with synthetic, exact-answer academic checks."""
import argparse
import os
import re
from math import ceil
from statistics import median
from time import perf_counter

from fastapi import HTTPException

from backend import local_ai
from backend.tutor import Chat, instructions

CASES = [
    ("Arithmetic", "What is 7 times 8? Give an integer.", "56"),
    ("Optics", "Which phenomenon bends light entering glass at an angle: reflection or refraction?", "refraction"),
    ("Graphs", "Which traversal finds shortest paths in unweighted graphs: BFS or DFS?", "bfs"),
    ("Recall", "Study note: The lab sample is labelled K17. What is its label?", "k17"),
    ("Algebra", "Solve 3x + 4 = 19. Give only the value of x.", "5"),
]


def score(name, answer, expected):
    value = answer.strip().casefold().removesuffix(".")
    exact = value == expected
    if name == "Algebra":
        value = re.sub(r"^x\s*=\s*", "", value)
    return value == expected, exact


def measure(question, system="Answer the academic question with only the requested value or term."):
    start = perf_counter()
    answer, data = local_ai.generate([
        {"role": "system", "content": system},
        {"role": "user", "content": question},
    ])
    elapsed = (perf_counter() - start) * 1000
    duration = data.get("eval_duration")
    rate = data["eval_count"] * 1e9 / duration if duration and data.get("eval_count") else None
    return answer, elapsed, rate


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", default=local_ai.model_name() or "qwen2.5:3b")
    parser.add_argument("--runs", type=int, default=3, choices=range(1, 21))
    args = parser.parse_args()
    os.environ["PRISM_OLLAMA_MODEL"] = args.model
    print(f"PRISM | Ollama {args.model} | {args.runs} rounds | temperature 0", flush=True)
    try:
        _, warmup, _ = measure("Say ready.")
    except HTTPException as error:
        raise SystemExit(error.detail) from error
    print(f"Warm-up {warmup:.0f} ms (excluded)")
    print("Case         Check    Wall ms   Decode tok/s   Expected   Actual")
    times, rates = [], []
    passed = exact_matches = 0
    total = len(CASES) * args.runs
    for _ in range(args.runs):
        for name, question, expected in CASES:
            try:
                answer, elapsed, rate = measure(question)
            except HTTPException as error:
                print(f"{name:12} ERROR    {error.detail}", flush=True)
                continue
            times.append(elapsed)
            if rate is not None:
                rates.append(rate)
            correct, exact = score(name, answer, expected)
            exact_matches += exact
            passed += correct
            speed = f"{rate:.1f}" if rate is not None else "n/a"
            print(f"{name:12} {'PASS' if correct else 'FAIL':5} {elapsed:9.0f} {speed:14}   "
                  f"{expected:10} {ascii(answer[:60])}", flush=True)
    print(f"Correct {passed}/{total} | Exact matches {exact_matches}/{total} | request errors {total-len(times)}")
    if times:
        print(f"Wall median {median(times):.0f} ms | p95 {sorted(times)[ceil(.95*len(times))-1]:.0f} ms")
    if rates:
        print(f"Median decode {median(rates):.1f} tok/s")
    chat = Chat(question="Explain breadth-first search with a small example in about 100 words.")
    try:
        answer, elapsed, rate = measure(chat.question, instructions(chat))
    except HTTPException as error:
        raise SystemExit(error.detail) from error
    speed = f"{rate:.1f} tok/s" if rate else "n/a"
    print(f"Tutor sample (unscored) | {elapsed:.0f} ms | {speed} | {len(answer.split())} words")
    return int(len(times) != total)


if __name__ == "__main__":
    raise SystemExit(main())
