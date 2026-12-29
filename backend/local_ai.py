"""Loopback-only Ollama inference for the tutor and its terminal benchmark."""
import os

import httpx
from fastapi import HTTPException


def model_name():
    return os.getenv("PRISM_OLLAMA_MODEL", "").strip()


def generate(messages, structured=False):
    model = model_name()
    if not model:
        raise HTTPException(503, "Set PRISM_OLLAMA_MODEL on the API server.")
    payload = {
        "model": model, "messages": messages, "stream": False, "keep_alive": "10m",
        "options": {"temperature": 0, "seed": 42, "num_ctx": 8192, "num_predict": 768},
    }
    if structured:
        payload["format"] = structured if isinstance(structured, dict) else "json"
    try:
        with httpx.Client(base_url="http://127.0.0.1:11434", trust_env=False, timeout=90) as client:
            info = client.post("/api/show", json={"model": model})
            if info.status_code == 404:
                raise HTTPException(503, "Install the configured model with ollama pull.")
            info.raise_for_status()
            details = info.json()
            if not details.get("model_info") or details.get("remote_model") or details.get("remote_host"):
                raise HTTPException(503, "Choose an installed local Ollama model.")
            response = client.post("/api/chat", json=payload)
            response.raise_for_status()
            data = response.json()
            answer = data["message"]["content"].strip()
            if not answer or not data["done"] or data["done_reason"] != "stop":
                raise HTTPException(502, "Incomplete Ollama answer. Try a shorter question.")
            return answer, data
    except httpx.RequestError as exc:
        raise HTTPException(503, "Check that Ollama is running locally and retry.") from exc
    except (httpx.HTTPError, ValueError, KeyError, TypeError, AttributeError) as exc:
        raise HTTPException(502, "Invalid response from local Ollama.") from exc
