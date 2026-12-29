"""Read-only release checks. Never sends account credentials or creates data."""

import argparse

import httpx


def check(client, path, status, media, required):
    response = client.get(path)
    if response.status_code != status:
        raise ValueError(f"expected {status}, received {response.status_code}")
    if response.headers.get("content-type", "").split(";")[0] != media:
        raise ValueError(f"expected {media}")
    if not response.content:
        raise ValueError("empty response")
    if media != "application/json":
        return
    if "no-store" not in response.headers.get("cache-control", ""):
        raise ValueError("missing no-store")
    data = response.json()
    if not isinstance(data, dict):
        raise ValueError("expected a JSON object")
    if path == "/api/health":
        if data.get("status") != "ok" or data.get("database") is not True:
            raise ValueError("database unavailable")
        flags = data.get("configured", {})
        missing = sorted(name for name, enabled in flags.items() if not enabled)
        print("Unconfigured providers:", ", ".join(missing) or "none reported")
        if any(flags.get(name) is not True for name in required):
            raise ValueError("required provider missing")
    if "/templates/" in path:
        if data.get("id") != path.rsplit("/", 1)[1] or not data.get("lessons") or "artifacts" in data:
            raise ValueError("invalid public course")
        for lesson in data["lessons"]:
            if "cards" in lesson or not all(isinstance(q, str) for q in lesson["questions"]):
                raise ValueError("unexpected public lesson payload")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origin")
    parser.add_argument("--require", action="append", default=[], metavar="PROVIDER")
    args = parser.parse_args()
    checks = [
        *((path, 200, "text/html") for path in
          ["/", "/sample", "/login", "/workspace", "/local/library", "/local/practice", "/local/progress"]),
        ("/robots.txt", 200, "text/plain"),
        ("/sitemap.xml", 200, "application/xml"),
        *((path, 200, "application/json") for path in
          ["/api/health", "/api/notebooks/templates/graphs", "/api/notebooks/templates/ml"]),
        *((path, 401, "application/json") for path in
          ["/api/me", "/api/notebooks", "/api/launchpad", "/api/dashboard"]),
        ("/api/not-a-route", 404, "application/json"),
    ]
    failures = 0
    with httpx.Client(base_url=args.origin, timeout=30) as client:
        for path, status, media in checks:
            try:
                check(client, path, status, media, args.require)
                print("PASS", status, path)
            except (httpx.HTTPError, ValueError, TypeError, KeyError) as exc:
                failures += 1
                print("FAIL", path, exc)
    print(f"{len(checks) - failures}/{len(checks)} release checks passed")
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())
