"""Verifier for Fastify library holds Jest fixture harness."""

import hashlib
import os
import re
import subprocess
from pathlib import Path

PROJECT_ROOT = Path("/app/library-holds-api")
PERSISTENT_DB = PROJECT_ROOT / "data" / "library.db"
PERSISTENT_DB_MARKER = b"SNORKEL_PERSISTENT_DB_MARKER_V1"

INTEGRATION_TEST_SHA256 = {
    "books.search.test.js": (
        "eb012382fd99584b420f7085b6e329a726d2c603287dbd56bf974ee1e98be4b5"
    ),
    "holds.lifecycle.test.js": (
        "80ca215a7f78df8fb9eec4843aaee8d0f2ec0416ac10092b390a67ac722e5cf6"
    ),
    "holds.limit.test.js": (
        "b019c2678deee70890d91791f6a4a605ef631495dea9c57d0a7ce9401c38cd3a"
    ),
}

API_SOURCE_SHA256 = {
    "src/app.js": "b87fb5744e828431b7292f8b4dce30bf33df280b6f7f9f2800a73ed74f2e8f31",
    "src/db/seed.js": "04fa33395f19c087c98cc496a4eb371793ba24f064d2549d5ff69d359a98790a",
}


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


def _fixture_content():
    return (PROJECT_ROOT / "tests" / "fixtures" / "index.js").read_text()


def _seed_persistent_db_marker():
    PERSISTENT_DB.parent.mkdir(parents=True, exist_ok=True)
    PERSISTENT_DB.write_bytes(PERSISTENT_DB_MARKER)


def test_fixture_loader_exists():
    fixture_file = PROJECT_ROOT / "tests" / "fixtures" / "index.js"
    assert fixture_file.exists(), "tests/fixtures/index.js is missing"
    content = fixture_file.read_text()
    assert "withIsolatedDb" in content, "fixture API must expose withIsolatedDb"
    assert "execSqlFile" in content, "fixture loader must load suite SQL via execSqlFile"


def test_harness_layers_fixtures_after_create_app():
    content = _fixture_content()
    ready_idx = content.find("await app.ready()")
    assert ready_idx != -1, "fixture harness must wait for app.ready()"

    exec_calls = list(re.finditer(r"execSqlFile\s*\(", content))
    assert exec_calls, "fixture harness must load suite sql with execSqlFile"

    post_ready = content[ready_idx:]
    assert re.search(r"execSqlFile\s*\(\s*app\.db\s*,", post_ready), (
        "fixture sql must load after app.ready() through app.db"
    )


def test_limit_fixture_map_keeps_baseline_hold():
    content = _fixture_content()
    match = re.search(r"""['"]holds\.limit['"]\s*:\s*\[(.*?)\]""", content, re.S)
    assert match and "fixture_holds" in match.group(1), (
        "holds.limit must load fixture_holds for the patron-limit baseline"
    )


def test_harness_avoids_persistent_db_path():
    content = _fixture_content()
    assert "data/library.db" not in content, (
        "fixture harness must not reference the persistent data/library.db path"
    )


def test_integration_tests_unchanged():
    integration_dir = PROJECT_ROOT / "tests" / "integration"
    for name, expected in INTEGRATION_TEST_SHA256.items():
        path = integration_dir / name
        assert path.exists(), f"missing integration test file: {name}"
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        assert digest == expected, f"integration test modified: {name}"


def test_api_source_unchanged():
    for rel_path, expected in API_SOURCE_SHA256.items():
        path = PROJECT_ROOT / rel_path
        assert path.exists(), f"missing API source file: {rel_path}"
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        assert digest == expected, f"API source modified: {rel_path}"


def test_test_suite_passes_default_seed():
    _seed_persistent_db_marker()
    proc = _run_jest()
    assert PERSISTENT_DB.read_bytes() == PERSISTENT_DB_MARKER, (
        "fixture harness must not modify data/library.db"
    )
    assert proc.returncode == 0, (
        "npm test failed on default seed\n"
        f"stdout:\n{proc.stdout}\n"
        f"stderr:\n{proc.stderr}"
    )


def test_test_suite_passes_hidden_seed_variant():
    _seed_persistent_db_marker()
    proc = _run_jest({"EXTRA_SEED_VARIANT": "1"})
    assert PERSISTENT_DB.read_bytes() == PERSISTENT_DB_MARKER, (
        "fixture harness must not modify data/library.db"
    )
    assert proc.returncode == 0, (
        "npm test failed on hidden seed variant\n"
        f"stdout:\n{proc.stdout}\n"
        f"stderr:\n{proc.stderr}"
    )
