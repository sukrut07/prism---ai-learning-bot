"""Optional macOS renderer. Only accept source produced by the approved template."""

from pathlib import Path
from subprocess import run, DEVNULL, TimeoutExpired
from tempfile import TemporaryDirectory
from threading import BoundedSemaphore
import os
import sys

LIMIT = BoundedSemaphore(2)
POLICY = """
(version 1)
(deny default)
(import "dyld-support.sb")
(allow sysctl-read)

(allow file-read-metadata)
(allow file-read* (subpath "/usr/local/texlive") (subpath "/System/Library") (subpath "/usr/lib")
    (subpath "/Library/Fonts") (subpath "/Library/TeX") (subpath "/usr/share")
    (literal "/dev/null") (literal "/dev/urandom") (literal "/dev/random"))
(allow file-read* file-write* (subpath (param "WORK")))
(allow process-exec (literal (param "ENGINE")) (literal (param "DRIVER")))
(allow mach-lookup (global-name "com.apple.FontObjectsServer")
                   (global-name "com.apple.system.logger"))
"""


def available():
    return (
        sys.platform == "darwin"
        and os.getenv("PRISM_LOCAL_TEX") == "1"
        and Path("/usr/bin/sandbox-exec").is_file()
        and Path("/Library/TeX/texbin/xelatex").is_file()
    )


def render(source):
    if not available() or not LIMIT.acquire(blocking=False):
        return None
    try:
        with TemporaryDirectory() as temp:
            work = Path(temp).resolve()
            binary = Path("/Library/TeX/texbin").resolve()
            engine = binary / "xelatex"
            driver = binary / "xdvipdfmx"
            (work / "main.tex").write_bytes(source)
            env = dict(
                PATH=str(binary),
                HOME=str(work),
                TMPDIR=str(work),
                TEXMFHOME=str(work),
                openin_any="p",
                openout_any="p",
            )
            # Set hard limits in a fresh process, never in the multithreaded API.
            launch = [
                "/bin/sh",
                "-c",
                'ulimit -t 8 && ulimit -f 16384 && ulimit -n 64 && exec "$@"',
                "prism",
                "/usr/bin/sandbox-exec",
                "-D",
                "WORK=" + str(work),
                "-D",
                "ENGINE=" + str(engine.resolve()),
                "-D",
                "DRIVER=" + str(driver.resolve()),
                "-p",
                POLICY,
            ]
            for step in [
                [
                    str(engine),
                    "-no-shell-escape",
                    "-no-pdf",
                    "-halt-on-error",
                    "-interaction=batchmode",
                    "main.tex",
                ],
                [str(driver), "-q", "-o", "main.pdf", "main.xdv"],
            ]:
                result = run(
                    launch + step,
                    cwd=work,
                    env=env,
                    stdin=DEVNULL,
                    stdout=DEVNULL,
                    stderr=DEVNULL,
                    timeout=12,
                )
                if result.returncode:
                    return None
            body = (work / "main.pdf").read_bytes()
            return body if body.startswith(b"%PDF") else None
    except (TimeoutExpired, OSError):
        return None
    finally:
        LIMIT.release()
