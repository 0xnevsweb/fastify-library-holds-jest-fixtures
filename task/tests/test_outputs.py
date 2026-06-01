"""Verifier for Fastify library holds Jest fixture harness."""

import os
import re
import subprocess
from pathlib import Path

PROJECT_ROOT = Path("/app/library-holds-api")


def _run_jest(extra_env=None):
    env = os.environ.copy()
    if extra_env:
        env.update(extra_env)
    return subprocess.run(
        ["npm", "test", "--", "--runInBand"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=180,
        env=env,
    )


def test_fixture_loader_exists():
    fixture_file = PROJECT_ROOT / "tests" / "fixtures" / "index.js"
    assert fixture_file.exists(), "tests/fixtures/index.js is missing"
    content = fixture_file.read_text()
    assert "withIsolatedDb" in content, "fixture API must expose withIsolatedDb"
    assert "INSERT INTO" in content or "execSqlFile" in content, (
        "fixture loader should seed data through SQL operations"
    )


def test_harness_layers_fixtures_after_create_app():
    content = (PROJECT_ROOT / "tests" / "fixtures" / "index.js").read_text()
    ready_idx = content.find("await app.ready()")
    assert ready_idx != -1, "fixture harness must wait for app.ready()"

    exec_calls = list(re.finditer(r"execSqlFile\s*\(", content))
    assert exec_calls, "fixture harness must load suite sql with execSqlFile"

    has_post_ready_exec = any(match.start() > ready_idx for match in exec_calls)
    assert has_post_ready_exec, (
        "fixture sql must be loaded after app.ready() using a handle to the test db"
    )


def test_limit_fixture_map_keeps_baseline_hold():
    content = (PROJECT_ROOT / "tests" / "fixtures" / "index.js").read_text()
    match = re.search(r"""['"]holds\.limit['"]\s*:\s*\[(.*?)\]""", content, re.S)
    assert match and "fixture_holds" in match.group(1), (
        "holds.limit must load fixture_holds for the patron-limit baseline"
    )


def test_no_skipped_tests_or_mocks():
    tests_dir = PROJECT_ROOT / "tests" / "integration"
    joined = "\n".join(path.read_text() for path in tests_dir.glob("*.test.js"))
    assert ".skip(" not in joined, "tests must not be skipped"
    assert "jest.mock(" not in joined, "integration tests must not mock app/db"


def test_test_suite_passes_default_seed():
    proc = _run_jest()
    assert proc.returncode == 0, (
        "npm test failed on default seed\n"
        f"stdout:\n{proc.stdout}\n"
        f"stderr:\n{proc.stderr}"
    )


def test_test_suite_passes_hidden_seed_variant():
    proc = _run_jest({"EXTRA_SEED_VARIANT": "1"})
    assert proc.returncode == 0, (
        "npm test failed on hidden seed variant\n"
        f"stdout:\n{proc.stdout}\n"
        f"stderr:\n{proc.stderr}"
    )


def test_expected_endpoint_coverage_present():
    files = [
        PROJECT_ROOT / "tests" / "integration" / "books.search.test.js",
        PROJECT_ROOT / "tests" / "integration" / "holds.lifecycle.test.js",
        PROJECT_ROOT / "tests" / "integration" / "holds.limit.test.js",
    ]
    for file in files:
        assert file.exists(), f"missing test file: {file.name}"
    text = "\n".join(file.read_text() for file in files)
    assert "/books" in text
    assert "/holds" in text
    assert "DELETE /holds" in text
    assert "SELECT" in text, "tests should directly verify DB side effects"
    assert "hold_limit_exceeded" in text
    assert "bookId: 1" not in text, "integration tests must not hardcode seed ids"
