"""Optional pytest plugin to compare exercised methods and paths with OpenAPI."""

from backend.main import app

successes = set()


@app.middleware("http")
async def record_operation(request, call_next):
    response = await call_next(request)
    route = request.scope.get("route")
    if route and 200 <= response.status_code < 300:
        successes.add((request.method, route.path))
    return response


def pytest_sessionfinish(session, exitstatus):
    documented = {
        (method.upper(), path)
        for path, operations in app.openapi()["paths"].items()
        for method in operations
        if method in {"get", "post", "put", "patch", "delete", "head", "options", "trace"}
    }
    missing = documented - successes
    reporter = session.config.pluginmanager.get_plugin("terminalreporter")
    if reporter:
        reporter.write_line(f"{len(documented) - len(missing)}/{len(documented)} API operations returned 2xx")
        for method, path in sorted(missing):
            reporter.write_line(f"No successful request for {method} {path}")
    if missing and not exitstatus:
        session.exitstatus = 1
