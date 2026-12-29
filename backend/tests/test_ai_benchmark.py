import sys

from fastapi import HTTPException

from scripts import benchmark_ai


def test_benchmark_reports_errors_and_excludes_warmup(monkeypatch, capsys):
    monkeypatch.setattr(sys, "argv", ["benchmark_ai", "--runs", "1"])
    monkeypatch.setenv("PRISM_OLLAMA_MODEL", "fixture")
    replies = iter(["ready", "56", "reflection", "BFS.", "K17", None, "Example"])

    def generate(messages):
        answer = next(replies)
        if answer is None:
            raise HTTPException(503, "offline")
        return answer, {"eval_count": 10, "eval_duration": 500_000_000}

    monkeypatch.setattr(benchmark_ai.local_ai, "generate", generate)
    assert benchmark_ai.main() == 1
    output = capsys.readouterr().out
    assert "Exact matches 3/5 | request errors 1" in output
    assert "Median decode 20.0 tok/s" in output
    assert "Tutor sample (unscored)" in output


def test_algebra_score_distinguishes_equivalent_answer_from_format():
    assert benchmark_ai.score("Algebra", "x = 5", "5") == (True, False)
    assert benchmark_ai.score("Algebra", "5", "5") == (True, True)
    assert benchmark_ai.score("Algebra", "x = 15", "5") == (False, False)
