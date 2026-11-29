#!/usr/bin/env python3
"""CI & local validator for AI学习站 (AI Learning Hub). Supports --check-links for scheduled link health audits."""
import argparse
import json
import sys
import urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
errors = []

def check_json(rel):
    p = BASE / rel
    if not p.exists():
        errors.append(f"Missing file: {rel}")
        return None
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:
        errors.append(f"Invalid JSON in {rel}: {e}")
        return None

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check-links", action="store_true", help="Verify external official URLs return non-404 responses")
    args = parser.parse_args()

    check_json("i18n/zh.json")
    check_json("i18n/en.json")
    catalog = check_json("data/catalog.json")
    comparisons = check_json("data/comparisons.json")
    glossary = check_json("data/glossary.json")

    urls = set()
    if catalog:
        lab_ids = {l["id"] for l in catalog.get("labs", [])}
        mod_ids = {m["id"] for m in catalog.get("modules", [])}
        for l in catalog.get("labs", []):
            if l.get("portalUrl"):
                urls.add(l["portalUrl"])
        seen_guides = set()
        for g in catalog.get("guides", []):
            gid = g["id"]
            if gid in seen_guides:
                errors.append(f"Duplicate guide id: {gid}")
            seen_guides.add(gid)
            if g["labId"] not in lab_ids:
                errors.append(f"Unknown labId {g['labId']} in {gid}")
            if g["moduleId"] not in mod_ids:
                errors.append(f"Unknown moduleId {g['moduleId']} in {gid}")
            if not g.get("verifiedAt"):
                errors.append(f"Missing verifiedAt date in {gid}")
            if not g.get("promptExample"):
                errors.append(f"Missing promptExample in {gid}")
            if len(g.get("quiz", [])) < 2:
                errors.append(f"Expected >=2 quiz items in {gid}")
            if not g.get("sources"):
                errors.append(f"No official sources for {gid}")
            for s in g.get("sources", []):
                u = s.get("url", "")
                if not u.startswith("https://"):
                    errors.append(f"Invalid source URL in {gid}: {u}")
                else:
                    urls.add(u)
            for lang in ("zh", "en"):
                md_path = BASE / "content" / lang / f"{gid}.md"
                if not md_path.exists() or len(md_path.read_text(encoding="utf-8").strip()) < 100:
                    errors.append(f"Missing or empty bilingual markdown: content/{lang}/{gid}.md")

    if args.check_links:
        dead = []
        for u in sorted(urls):
            try:
                req = urllib.request.Request(u, method="HEAD", headers={"User-Agent": "Mozilla/5.0 (AI-Learning-Hub-Validator)"})
                with urllib.request.urlopen(req, timeout=12) as resp:
                    if resp.status == 404:
                        dead.append((u, 404))
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    dead.append((u, 404))
            except Exception:
                pass  # Ignore transient network timeouts/bot blocks in CI
        if dead:
            for u, code in dead:
                errors.append(f"Dead link ({code}): {u}")

    if errors:
        print("VALIDATION FAILED:")
        for e in errors:
            print(" -", e)
        sys.exit(1)

    print(
        f"VALIDATION PASSED: {len(catalog['labs'])} labs, {len(catalog['modules'])} modules, "
        f"{len(catalog['guides'])} bilingual guides (ZH+EN + Prompt + Quiz), "
        f"{len(catalog.get('quickPaths', []))} quick paths, {len(comparisons)} comparisons, "
        f"{len(glossary)} glossary terms."
    )

if __name__ == "__main__":
    main()
