"""Read-only repository review. Never import, build or run repository modules."""

import ast
import base64
import hashlib
import posixpath
import re
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import PurePosixPath

import httpx
from fastapi import HTTPException

SAMPLE = {
    "app/main.py": """from app.stats import average
import sys

def dashboard(scores):
    return average(scores)
    print('done')
""",
    "app/stats.py": """def average(values):
    \"\"\"Return a mean, or zero for an empty input.\"\"\"
    if not values:
        return 0
    return sum(values) / len(values)

def matching(left, right):
    pairs = []
    for a in left:
        for b in right:
            if a == b:
                pairs.append(a)
    return pairs
""",
    "app/report.py": """from app.stats import average

def summarize(scores):
    return average(scores)
""",
    "app/legacy.py": """def old_mean(values):
    \"\"\"Return a mean, or zero for an empty input.\"\"\"
    if not values:
        return 0
    return sum(values) / len(values)
""",
}
EXT = (".py", ".js", ".jsx", ".ts", ".tsx")


def github(repo):
    if not re.fullmatch(r"[\w-]+/[\w.-]+", repo, re.ASCII) or repo.split("/")[1] in (".", ".."):
        raise HTTPException(422, "Enter a public owner/repository.")
    base = "https://api.github.com/repos/" + repo + "/git/"

    def fetch(path, limit):
        with httpx.stream(
            "GET", base + path, timeout=10, headers={"Accept": "application/vnd.github+json"}
        ) as response:
            response.raise_for_status()
            buffer = bytearray()
            for chunk in response.iter_bytes():
                buffer.extend(chunk)
                if len(buffer) > limit:
                    raise ValueError()
            import json

            return json.loads(buffer)

    def read(row):
        try:
            if not re.fullmatch("[0-9a-f]{40}", row["sha"]):
                return None
            blob = fetch("blobs/" + row["sha"], 100000)
            source = base64.b64decode(blob["content"]).decode()
            if len(source) <= 40000 and "\x00" not in source:
                return row["path"], source
        except (ValueError, KeyError, httpx.HTTPError, TypeError):
            return None

    try:
        tree = fetch("trees/HEAD?recursive=1", 4_000_000)
        entries = [r for r in tree["tree"] if r["type"] == "blob"]
        paths = [r["path"] for r in entries[:4000]]
        eligible = [
            r
            for r in entries
            if r["path"].endswith(EXT)
            and r.get("size", 0) <= 40000
            and r.get("mode") != "120000"
            and not set(r["path"].split("/")) & {"node_modules", "dist", "vendor", ".venv", "build"}
        ]
        with ThreadPoolExecutor(max_workers=3) as pool:
            files = dict(filter(None, pool.map(read, eligible[:12])))
        if eligible and not files:
            raise ValueError()
        return paths, files, tree["sha"], tree.get("truncated", False) or len(entries) > 4000, len(eligible)
    except (KeyError, ValueError, TypeError, httpx.HTTPError) as exc:
        raise HTTPException(
            503,
            "GitHub could not load the public tree or blobs. Check the name and quota, or try the sample.",
        ) from exc


def inspect_file(path, source, seen):
    issues = []
    functions = []
    dependencies = []
    tests = []
    routes = []
    lines = source.splitlines()
    optimized = source
    nesting = 0

    def issue(line, msg):
        issues.append(f"L{line} · {msg}")

    if not path.endswith(".py"):
        dependencies = re.findall(r"""(?:from\s*|require\(\s*|import\s*)['"]([^'"]+)""", source)
        for name in re.findall(r"(?:function\s+|(?:const|let)\s+)(\w+)\s*(?:=\s*(?:async\s*)?)?\(", source)[
            :40
        ]:
            functions.append(
                {
                    "name": name,
                    "description": "JavaScript/TypeScript declaration. Inspect its callers in the dependency map.",
                }
            )
    else:
        try:
            tree = ast.parse(source)
            nodes = list(ast.walk(tree))
            if len(nodes) > 10000:
                raise ValueError()
            used = {n.id for n in nodes if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load)}
            remove = set()
            for node in nodes:
                if isinstance(node, (ast.Import, ast.ImportFrom)):
                    prefix = (
                        "." * node.level + (node.module or "") if isinstance(node, ast.ImportFrom) else ""
                    )
                    for alias in node.names:
                        dependencies.append(
                            prefix + alias.name if prefix.endswith(".") else prefix or alias.name
                        )
                        name = alias.asname or alias.name.split(".")[0]
                        if name not in used and name != "*" and prefix != "__future__":
                            issue(
                                node.lineno,
                                f"Possibly unused import {name}. Check re-exports and side effects before removal.",
                            )
                            if (
                                node in tree.body
                                and len(node.names) == 1
                                and node.lineno == node.end_lineno
                                and ";" not in lines[node.lineno - 1]
                            ):
                                remove.add(node.lineno)
                if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    args = [a.arg for a in node.args.posonlyargs + node.args.args + node.args.kwonlyargs]
                    calls = list(
                        dict.fromkeys(
                            n.func.id
                            for n in ast.walk(node)
                            if isinstance(n, ast.Call) and isinstance(n.func, ast.Name)
                        )
                    )
                    desc = (
                        ast.get_docstring(node)
                        or f"Accepts {', '.join(args) or 'no named inputs'}. Calls {', '.join(calls[:6]) or 'no direct named functions'}."
                    )
                    functions.append(
                        dict(name=node.name, line=node.lineno, description=desc[:250], args=args)
                    )
                    for d in node.decorator_list:
                        if (
                            isinstance(d, ast.Call)
                            and isinstance(d.func, ast.Attribute)
                            and d.func.attr in ("get", "post", "put", "delete", "patch")
                            and d.args
                            and isinstance(d.args[0], ast.Constant)
                        ):
                            routes.append(f"{d.func.attr.upper()} {str(d.args[0].value)[:120]} → {node.name}")
                    if len(node.body) >= 2:
                        digest = hashlib.sha256(repr([ast.dump(n) for n in node.body]).encode()).hexdigest()
                        if digest in seen:
                            issue(
                                node.lineno,
                                "Repeated function body from " + seen[digest] + ". Extract a shared helper.",
                            )
                        seen[digest] = path + " · " + node.name
                    module = path[:-3].replace("/", ".")
                    if node in tree.body and all(s.isidentifier() for s in module.split(".")):
                        tests.append(
                            f"def test_{node.name}_contract():\n    import inspect\n    from {module} import {node.name}\n    assert callable({node.name})\n    assert set({args!r}) <= set(inspect.signature({node.name}).parameters)"
                        )
                body = getattr(node, "body", None)
                if isinstance(body, list):
                    for prev, after in zip(body, body[1:]):
                        if isinstance(prev, (ast.Return, ast.Raise, ast.Continue, ast.Break)):
                            issue(
                                after.lineno, "Unreachable statement. Move it before the exit or remove it."
                            )
                if (
                    isinstance(node, ast.Call)
                    and isinstance(node.func, ast.Name)
                    and node.func.id in ("eval", "exec")
                ):
                    issue(
                        node.lineno, "Defensive review: prefer a constrained parser over dynamic evaluation."
                    )
                if isinstance(node, ast.ExceptHandler) and node.type is None:
                    issue(node.lineno, "Catch a specific exception to preserve debugging information.")
            stack = [(tree, 0)]
            while stack:
                node, depth = stack.pop()
                if isinstance(node, (ast.For, ast.While, ast.AsyncFor, ast.comprehension)):
                    depth += 1
                    nesting = max(nesting, depth)
                    if depth == 2:
                        issue(
                            getattr(node, "lineno", 1),
                            "Nested iteration. Consider indexing by key before scanning for matches.",
                        )
                stack.extend((child, depth) for child in ast.iter_child_nodes(node))
            if len(remove) < len(lines):
                optimized = "\n".join(line for i, line in enumerate(lines, 1) if i not in remove)
        except (SyntaxError, ValueError, RecursionError, OverflowError) as exc:
            issue(getattr(exc, "lineno", 1) or 1, getattr(exc, "msg", "File exceeds safe parsing limits."))
    return dict(
        path=path,
        lines=len(lines),
        functions=functions[:40],
        imports=list(dict.fromkeys(dependencies))[:60],
        findings=issues[:40],
        routes=routes[:40],
        tests="\n\n".join(tests[:12])[:8000],
        depth=nesting,
        original=source,
        proposal=optimized,
    )


def review(repo):
    if repo == "sample":
        paths, files, sha, limited, count = list(SAMPLE), SAMPLE, "practice", False, len(SAMPLE)
    else:
        paths, files, sha, limited, count = github(repo)
    seen = {}
    records = [inspect_file(p, s, seen) for p, s in files.items()]
    edges = []
    questions = []
    for i, file in enumerate(records):
        path = file["path"]
        for dep in file["imports"]:
            if path.endswith(".py"):
                module = dep.lstrip(".").replace(".", "/")
                if dep.startswith("."):
                    module = posixpath.join(
                        posixpath.dirname(path), "../" * (len(dep) - len(dep.lstrip(".")) - 1) + module
                    )
            elif dep.startswith("."):
                module = posixpath.join(posixpath.dirname(path), dep)
            else:
                continue
            stem = posixpath.normpath(module)
            for j, other in enumerate(records):
                if (
                    i != j
                    and other["path"]
                    in {
                        stem,
                        *(stem + ext for ext in EXT),
                        stem + "/__init__.py",
                        stem + "/index.js",
                        stem + "/index.ts",
                    }
                    and [i, j] not in edges
                ):
                    edges.append([i, j])
        for fn in file["functions"][:2]:
            questions.append(
                dict(question=f"Which file declares {fn['name']}? Enter the relative path.", answer=path)
            )
        if file["imports"]:
            questions.append(dict(question=f"Name one imported module in {path}.", answer=file["imports"]))
    types = Counter(PurePosixPath(p).suffix or "other" for p in paths)
    summary = f"{len(paths)} paths · {len(files)}/{count} eligible sources reviewed · {len(edges)} local dependencies · {sum(len(r['findings']) for r in records)} review items"
    incoming = Counter(j for _, j in edges)
    architecture = (
        " · ".join(f"{records[i]['path']} serves {n} importing files" for i, n in incoming.most_common(3))
        or "No local imports resolved within this sample."
    )
    api = [p["path"] + " · " + r for p in records for r in p["routes"]]
    if api:
        architecture += ". Decorator-based HTTP routing detected."
    readme = "\n".join(
        [f"# {repo}", summary, architecture, "## Modules"]
        + [f"- {f['path']} — " + ", ".join(fn["name"] for fn in f["functions"]) for f in records]
        + ["## HTTP handlers", *api]
    )
    return dict(
        repo=repo,
        sha=sha,
        paths=paths,
        limited=limited,
        files=records,
        edges=edges,
        summary=summary,
        types=types.most_common(8),
        architecture=architecture,
        readme=readme,
        questions=questions[:8],
    )
