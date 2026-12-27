#!/usr/bin/env python3
"""Check GitHub Actions supply-chain hardening. Needs PyYAML.

Run from anywhere: python3 scripts/check_workflow_pins.py
Exit 0 when every check passes, 1 otherwise.

Checks, on the parsed YAML, so spelling, quoting and comments don't matter:
- every job or step `uses` in .github/workflows/* and .github/actions/** is pinned
  to a full 40-character commit SHA (local `./` actions and `docker://` are exempt);
- every workflow sets a top-level `permissions` key;
- .github/dependabot.yml has a `github-actions` update entry (its directory,
  schedule and limits are not checked).

Each run first self-tests the checks, so one that stopped matching cannot pass
silently. A file that doesn't parse is an error.
"""
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
# Exactly owner/repo[/path]@<40-hex SHA>: one "@", and the whole version is the SHA.
FULL_SHA_PIN = re.compile(r"[^@\s]+@[0-9a-f]{40}")
SHA = "11d5960a326750d5838078e36cf38b85af677262"



def parse(text):
    """YAML with every scalar kept as text, so job ids such as `yes` and `on` stay distinct."""
    return yaml.load(text, Loader=yaml.BaseLoader)


def uses_values(doc):
    """Every action or reusable-workflow ref: `uses` on a job, on a job's steps, or
    on a composite action's steps. A `uses` key anywhere else (env, with) is data."""
    doc = doc if isinstance(doc, dict) else {}
    jobs = doc.get("jobs")
    holders = list(jobs.values()) if isinstance(jobs, dict) else []
    holders.append(doc.get("runs"))
    for holder in holders:
        if not isinstance(holder, dict):
            continue
        steps = holder.get("steps")
        for item in [holder] + (steps if isinstance(steps, list) else []):
            if isinstance(item, dict) and "uses" in item:
                yield item["uses"]


def unpinned_uses(doc):
    bad = []
    for ref in uses_values(doc):
        ref = ref if isinstance(ref, str) else repr(ref)
        if ref.startswith(("./", "docker://")):
            continue
        if not FULL_SHA_PIN.fullmatch(ref):
            bad.append(ref or "(empty)")
    return bad


def has_top_level_permissions(doc):
    return isinstance(doc, dict) and "permissions" in doc


def watches_actions(doc):
    updates = doc.get("updates") if isinstance(doc, dict) else None
    return isinstance(updates, list) and any(
        isinstance(u, dict) and u.get("package-ecosystem") == "github-actions"
        for u in updates
    )


def self_test():
    errors = []
    must_fire = {
        "tag": "- uses: actions/checkout@v4",
        "short SHA": "- uses: actions/checkout@11d5960",
        "branch": "- uses: actions/setup-node@main",
        "tag before a SHA": "- uses: actions/checkout@v4@%s # v4.4.0" % SHA,
        "doubled SHA": "- uses: actions/checkout@%s@%s" % (SHA, SHA),
        "text after a SHA": "- uses: actions/checkout@%s#v4" % SHA,
        "quoted text after a SHA": '- uses: "actions/checkout@%s,v4"' % SHA,
        "flow-style": "- {name: Get code, uses: actions/checkout@v4}",
        "compact JSON-style": '- {"uses":"actions/checkout@v4"}',
        "next-line": "- uses:\n    actions/checkout@v4",
        "explicit key": "- ? uses\n  : actions/checkout@v4",
        "escaped key": '- "\\u0075ses": actions/checkout@v4',
        "empty": "- uses:",
    }
    for name, text in must_fire.items():
        steps = parse(text)
        for doc in ({"jobs": {"a": {"steps": steps}}}, {"runs": {"steps": steps}}):
            if not unpinned_uses(doc):
                errors.append("self-test: missed a %s ref" % name)
    yes_and_on = "jobs:\n  yes: {uses: o/r/x.yml@v1}\n  on: {uses: o/r/x.yml@%s}" % SHA
    if not unpinned_uses(parse(yes_and_on)):
        errors.append("self-test: a job named yes was hidden by a job named on")
    if not unpinned_uses({"jobs": {"a": {"uses": "o/r/.github/workflows/x.yml@v1"}}}):
        errors.append("self-test: missed a tag on a reusable workflow")
    must_not_fire = (
        "- uses: actions/checkout@%s # was uses: actions/checkout@v4\n" % SHA
        + "- {uses: actions/checkout@%s}\n" % SHA
        + "# - uses: actions/checkout@v4\n"
        + "- run: |\n    echo 'uses: actions/checkout@v4'\n"
        + "- {run: 'true', env: {uses: production}, with: {uses: production}}\n"
        + "- uses: ./.github/actions/local\n"
        + "- uses: docker://alpine:3.20\n"
    )
    if unpinned_uses({"jobs": {"a": {"steps": parse(must_not_fire)}}}):
        errors.append("self-test: flagged a full SHA pin, local action, comment, script or data key")
    if has_top_level_permissions(parse("jobs: {a: {permissions: {contents: read}}}")):
        errors.append("self-test: job-level permissions counted as top-level")
    if not has_top_level_permissions(parse("permissions: {contents: read}\njobs: {}")):
        errors.append("self-test: a top-level permissions block was not recognised")
    entry = "updates:\n  - package-ecosystem: github-actions\n"
    if not watches_actions(parse(entry)):
        errors.append("self-test: a Dependabot github-actions entry was not recognised")
    for name, text in {
        "commented-out": entry.replace("  - ", "  # - "),
        "label-only": 'updates:\n  - package-ecosystem: npm\n    labels: ["package-ecosystem: github-actions"]\n',
    }.items():
        if watches_actions(parse(text)):
            errors.append("self-test: a %s Dependabot entry counted" % name)
    return errors


def load(path, errors):
    try:
        return parse(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, yaml.YAMLError) as e:
        errors.append("%s: cannot read as YAML: %s" % (path.relative_to(ROOT).as_posix(), e))
        return None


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
        doc = load(path, errors)
        for ref in unpinned_uses(doc):
            errors.append("%s: not pinned to a full commit SHA: %s" % (rel, ref))
        if path in workflows and not has_top_level_permissions(doc):
            errors.append("%s: no top-level permissions key" % rel)
    if not watches_actions(load(gh / "dependabot.yml", errors)):
        errors.append(".github/dependabot.yml has no github-actions update entry")
    for e in errors:
        print("FAIL " + e)
    if errors:
        return 1
    print("ok: %d workflow(s), %d action file(s) pinned; permissions and dependabot set"
          % (len(workflows), len(actions)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
