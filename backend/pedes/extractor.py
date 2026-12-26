"""Builds and runs the C# analyzer that turns source code into facts.

The analyzer is a small .NET program that uses Roslyn (the C# compiler) and prints JSON facts.
The code is only analyzed: nothing is compiled to a file and nothing is executed here.
"""
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

DOTNET_MAJOR = 10  # The analyzer targets .NET 10, so a .NET 10 SDK must be installed.
TIMEOUT_SECONDS = 20
BUILD_TIMEOUT_SECONDS = 300
SOURCE = Path(__file__).resolve().parent.parent / "analyzer"
BUILD = SOURCE / "build"


class ExtractorError(Exception):
    """The analyzer could not analyze the code."""


def tool(name="dotnet"):
    """The full path of the dotnet program. PEDES_DOTNET can point to it when it is not on PATH."""
    override = os.environ.get("PEDES_DOTNET")
    if override and Path(override).is_file():
        return override
    path = shutil.which(override or name)
    if not path:
        raise ExtractorError(f"'{name}' was not found. Install the .NET {DOTNET_MAJOR} SDK or set PEDES_DOTNET.")
    return path


def _run(command, timeout=TIMEOUT_SECONDS, **options):
    try:
        done = subprocess.run(command, capture_output=True, timeout=timeout, **options)
    except subprocess.TimeoutExpired as error:
        raise ExtractorError(f"{Path(command[0]).name} did not finish within {timeout} seconds.") from error
    if done.returncode != 0:
        message = done.stderr.decode("utf-8", "replace") or done.stdout.decode("utf-8", "replace")
        raise ExtractorError(message[-2000:])
    return done.stdout


def _sdk_version():
    """The newest installed SDK, after checking that it can target .NET 10."""
    known = _run([tool(), "--list-sdks"], timeout=BUILD_TIMEOUT_SECONDS).decode("utf-8", "replace")
    versions = [line.split()[0] for line in known.splitlines() if line.strip()]
    if not any(version.startswith(f"{DOTNET_MAJOR}.") for version in versions):
        found = ", ".join(versions) or "none"
        raise ExtractorError(f".NET SDK {DOTNET_MAJOR} is required, found: {found}. Install the .NET {DOTNET_MAJOR} SDK.")
    return versions[0]


def _source_hash():
    digest = hashlib.sha256()
    files = sorted(path for path in SOURCE.rglob("*")
                   if path.is_file() and "build" not in path.relative_to(SOURCE).parts[:1])
    for path in files:
        digest.update(str(path.relative_to(SOURCE)).encode("utf-8"))
        digest.update(path.read_bytes())
    return digest.hexdigest()[:16]


def build():
    """Build the analyzer once per version of its source and return the folder with Analyzer.dll.

    It is built in a temporary folder and then renamed, so another process never sees half of it.
    """
    target = BUILD / _source_hash()
    if target.exists():
        return target
    _sdk_version()
    BUILD.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=BUILD) as folder:
        folder = Path(folder)
        project = folder / "project"
        shutil.copytree(SOURCE, project, ignore=shutil.ignore_patterns("build", "bin", "obj"))
        out = folder / "out"
        _run([tool(), "build", str(project / "Analyzer.csproj"), "-c", "Release", "-o", str(out),
              "--nologo", "-v", "q", "-p:UseSharedCompilation=false"], timeout=BUILD_TIMEOUT_SECONDS)
        try:
            out.rename(target)
        except OSError:
            if not target.exists():  # Otherwise another process finished first, which is fine.
                raise
    return target


def extract(code):
    """Return [{kind, line, start, end, message, facts, fix}] for each compiler error, in line order.

    `fix` is null or {edits: [{start, end, text}], before, after}: text edits that would repair
    the mistake in the student's own code, with the touched line before and after.
    """
    classes = build()
    analyzer = classes / "Analyzer.dll"
    facts = _run([tool(), str(analyzer)], input=code.encode("utf-8"))
    return sorted(json.loads(facts), key=lambda problem: problem["line"])
