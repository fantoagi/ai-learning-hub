#!/usr/bin/env python3
"""CI & local validator for AI学习站 (AI Learning Hub)."""
import argparse, json, sys, urllib.request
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
    parser.add_argument("--check-links", action="store_true")
    args = parser.parse_args()

    check_json("i18n/zh.json")
    check_json("i18n/en.json")
    catalog = check_json("data/catalog.json")
    resources = check_json("data/resources.json")
    comparisons = check_json("data/comparisons.json")
    glossary = check_json("data/glossary.json")

    urls = set()
    lab_ids = set()
    if catalog:
        lab_ids = {l["id"] for l in catalog.get("labs", [])}
        mod_ids = {m["id"] for m in catalog.get("modules", [])}
        seen_guides = set()
        for g in catalog.get("guides", []):
            gid = g["id"]
            if gid in seen_guides: errors.append(f"Duplicate guide id: {gid}")
            seen_guides.add(gid)
            if g["labId"] not in lab_ids: errors.append(f"Unknown labId {g['labId']} in {gid}")
            if g["moduleId"] not in mod_ids: errors.append(f"Unknown moduleId {g['moduleId']} in {gid}")
            for s in g.get("sources", []):
                if s.get("url", "").startswith("https://"): urls.add(s["url"])
                else: errors.append(f"Invalid source URL in {gid}")
            for lang in ("zh", "en"):
                md_path = BASE / "content" / lang / f"{gid}.md"
                if not md_path.exists() or len(md_path.read_text(encoding="utf-8").strip()) < 100:
                    errors.append(f"Missing/empty markdown: content/{lang}/{gid}.md")

    if resources:
        seen_res = set()
        for r in resources:
            rid = r["id"]
            if rid in seen_res: errors.append(f"Duplicate resource id: {rid}")
            seen_res.add(rid)
            if r["labId"] not in lab_ids: errors.append(f"Unknown labId {r['labId']} in {rid}")
            if not r.get("url", "").startswith("https://"): errors.append(f"Invalid URL in {rid}")
            else: urls.add(r["url"])

    if args.check_links:
        for u in sorted(urls):
            try:
                req = urllib.request.Request(u, method="HEAD", headers={"User-Agent": "Mozilla/5.0 (AI-Learning-Hub-Validator)"})
                with urllib.request.urlopen(req, timeout=12) as resp:
                    if resp.status == 404: errors.append(f"Dead link (404): {u}")
            except urllib.error.HTTPError as e:
                if e.code == 404: errors.append(f"Dead link (404): {u}")
            except Exception:
                pass

    if errors:
        print("VALIDATION FAILED:")
        for e in errors: print(" -", e)
        sys.exit(1)

    print(
        f"VALIDATION PASSED: {len(catalog['labs'])} labs, {len(resources)} official public resources, "
        f"{len(catalog['guides'])} bilingual guides (ZH+EN), {len(catalog['modules'])} modules, "
        f"{len(comparisons)} comparisons, {len(glossary)} glossary terms."
    )

if __name__ == "__main__":
    main()
