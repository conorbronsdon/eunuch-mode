#!/usr/bin/env python3
"""Check GitHub Actions supply-chain hardening. Stdlib only.

Run from anywhere: python3 scripts/check_workflow_pins.py
Exit 0 when every check passes, 1 otherwise.

Checks:
- every `uses:` in .github/workflows/* and .github/actions/** is pinned to a
  full 40-character commit SHA (local `./` actions and `docker://` are exempt);
- every workflow sets a top-level `permissions:` key;
- .github/dependabot.yml has an active `github-actions` entry (its directory,
  schedule and limits are not checked).

Each run first self-tests the parser (a tag, a short SHA, a branch ref refs that
only end in a SHA, such as v4@<sha>, and flow-style, quoted-key or next-line
refs must be flagged; a commented-out Dependabot entry must not count; a full SHA pin and a
local action must not; a top-level permissions block must be recognised and a
job-level one must not), so a parser that stopped matching cannot pass silently.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Any `uses` key on the line: block style, flow style ({uses: x}) or quoted. An
# empty value (the ref is on the next line) is captured as "" and flagged.
USES = re.compile(r"""(?:^|[\s{,])(?:["']uses["']\s*:|uses\s*:(?=\s|$))\s*["']?([^\s"'#,}]*)""")
DEPENDABOT = re.compile(
    r"""^(?!\s*#)[^#\n]*package-ecosystem["']?\s*:\s*["']?github-actions\b""", re.M
)
# Exactly owner/repo[/path]@<40-hex SHA>: one "@", and the whole version is the SHA.
FULL_SHA_PIN = re.compile(r"[^@\s]+@[0-9a-f]{40}")


def unpinned_uses(text):
    bad = []
    for line in text.replace("\r\n", "\n").split("\n"):
        if line.lstrip().startswith("#"):
            continue
        for ref in USES.findall(line):
            if ref.startswith("./") or ref.startswith("docker://"):
                continue
            if not FULL_SHA_PIN.fullmatch(ref):
                bad.append(ref or "(no ref on the uses line)")
    return bad


def has_top_level_permissions(text):
    return re.search(r"^permissions:", text, re.M) is not None


def self_test():
    errors = []
    sha = "11d5960a326750d5838078e36cf38b85af677262"
    must_fire = {
        "tag": "      - uses: actions/checkout@v4\n",
        "short SHA": "      - uses: actions/checkout@11d5960\n",
        "branch": "        uses: actions/setup-node@main\n",
        "tag before a SHA": "      - uses: actions/checkout@v4@%s # v4.4.0\n" % sha,
        "doubled SHA": "      - uses: actions/checkout@%s@%s # v4.4.0\n" % (sha, sha),
        "flow-style": "      - {uses: actions/checkout@v4}\n",
        "flow-style second key": "      - {name: Get code, uses: actions/checkout@v4}\n",
        "quoted key": '      - "uses": actions/checkout@v4\n',
        "compact JSON-style": '      - {"uses":"actions/checkout@v4"}\n',
        "next-line": "      - uses:\n          actions/checkout@v4\n",
    }
    for name, line in must_fire.items():
        if not unpinned_uses(line):
            errors.append("self-test: parser missed a %s ref" % name)
    must_not_fire = (
        "      - uses: actions/checkout@%s # v4.4.0\n" % sha
        + "      - {uses: actions/checkout@%s}\n" % sha
        + "      # - uses: actions/checkout@v4\n"
        + "      - uses: ./.github/actions/local\n"
        + "      - uses: docker://alpine:3.20\n"
    )
    if unpinned_uses(must_not_fire):
        errors.append("self-test: parser flagged a full SHA pin or local action")
    if has_top_level_permissions("jobs:\n  a:\n    permissions:\n      contents: read\n"):
        errors.append("self-test: job-level permissions counted as top-level")
    if not has_top_level_permissions("on: push\npermissions:\n  contents: read\njobs: {}\n"):
        errors.append("self-test: a top-level permissions block was not recognised")
    entry = "updates:\n  - package-ecosystem: github-actions\n"
    if not DEPENDABOT.search(entry):
        errors.append("self-test: a Dependabot github-actions entry was not recognised")
    if DEPENDABOT.search(entry.replace("  - ", "  # - ")):
        errors.append("self-test: a commented-out Dependabot entry counted")
    return errors


def main():
    errors = self_test()
    gh = ROOT / ".github"
    workflows = sorted(
        p for p in (gh / "workflows").glob("*") if p.suffix in (".yml", ".yaml")
    )
    if not workflows:
        errors.append("no workflows found under .github/workflows")
    actions = sorted(
        p for p in (gh / "actions").rglob("*") if p.suffix in (".yml", ".yaml")
    ) if (gh / "actions").is_dir() else []
    for path in workflows + actions:
        rel = path.relative_to(ROOT).as_posix()
        text = path.read_text(encoding="utf-8")
        for ref in unpinned_uses(text):
            errors.append("%s: not pinned to a full commit SHA: %s" % (rel, ref))
        if path in workflows and not has_top_level_permissions(text):
            errors.append("%s: no top-level permissions: key" % rel)
    dependabot = gh / "dependabot.yml"
    if not dependabot.is_file() or not DEPENDABOT.search(
        dependabot.read_text(encoding="utf-8")
    ):
        errors.append(".github/dependabot.yml does not watch github-actions")
    for e in errors:
        print("FAIL " + e)
    if errors:
        return 1
    print("ok: %d workflow(s), %d action file(s) pinned; permissions and dependabot set"
          % (len(workflows), len(actions)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
