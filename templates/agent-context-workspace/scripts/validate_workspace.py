#!/usr/bin/env python3
"""Validate the public Agent Context Workspace Template without reading secrets."""

from __future__ import annotations

import re
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
REQUIRED = [
    "README.md",
    "START_HERE.md",
    "workspace.yaml",
    "context-map.yaml",
    "profile/USER.md",
    "profile/RESPONSE_PREFERENCES.md",
    "rules/EVIDENCE_POLICY.md",
    "rules/PERMISSIONS.md",
    "rules/STATE_UPDATE_POLICY.md",
    "onboarding/FIELD_STATUS.yaml",
    "onboarding/PENDING_REVIEW.yaml",
    "projects/sample-project/CURRENT_STATE.yaml",
    "projects/sample-project/CANDIDATE_UPDATES.yaml",
    "skills/context-closeout/SKILL.md",
]
TEXT_EXTENSIONS = {".md", ".yaml", ".yml", ".json", ".txt", ".py"}
SECRET_PATTERNS = {
    "OpenAI-style key": re.compile(r"\bsk-[A-Za-z0-9_-]{20,}\b"),
    "GitHub token": re.compile(r"\bgh[pousr]_[A-Za-z0-9]{20,}\b"),
    "Private key": re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    "Generic secret assignment": re.compile(
        r"(?i)\b(password|passwd|secret|api[_-]?key|access[_-]?token)\s*[:=]\s*['\"]?[^\s'\"]{8,}"
    ),
}


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []

    for relative_path in REQUIRED:
        if not (ROOT / relative_path).exists():
            errors.append(f"Missing required file: {relative_path}")

    for path in ROOT.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in TEXT_EXTENSIONS:
            continue
        text = path.read_text(encoding="utf-8")
        for name, pattern in SECRET_PATTERNS.items():
            if pattern.search(text):
                errors.append(f"Possible secret ({name}): {path.relative_to(ROOT)}")
        if path.name == "CURRENT_STATE.yaml" and "updated_at:" not in text:
            warnings.append(f"State file has no updated_at: {path.relative_to(ROOT)}")

    if errors:
        print("[FAIL] Workspace validation failed:")
        for item in errors:
            print(f"  - {item}")
    else:
        print("[PASS] Required structure and secret scan passed.")

    if warnings:
        print("[WARN] Manual review needed:")
        for item in warnings:
            print(f"  - {item}")

    print("This script cannot replace a human privacy and factual review.")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
