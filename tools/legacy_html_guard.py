"""Protect the canonical source tree from historical HTML rewrite scripts."""
from pathlib import Path


def require_legacy_checkout():
    script_root = Path(__file__).resolve().parents[1]
    cwd = Path.cwd().resolve()
    for root in (script_root, cwd, *cwd.parents):
        if (root / "src" / "runtime" / "order.json").is_file():
            raise SystemExit(
                "Historical HTML patch blocked: this checkout uses canonical src/ sources. "
                "Edit the responsible src/runtime module instead. "
                "Use the original historical revision to replay this patch."
            )
