#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
AI学习站 (AI Learning Hub) — Automated Official Resource Discovery Script
Checks machine-readable feeds (GitHub Atom/API, llms.txt) across the 10 AI Labs,
deduplicates against data/resources.json & data/catalog.json, and generates:
  1. updates_report.md (for GitHub Issue / PR body)
  2. Optional bilingual draft entries in data/pending_updates.json when LLM_API_KEY is set.
"""

import argparse
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
UA = "Mozilla/5.0 (compatible; AI-Learning-Hub-Bot/1.0; +https://github.com/fantoagi/ai-learning-hub)"

# Machine-readable official sources for the 10 covered AI Labs
SOURCES = [
    # GitHub Atom feeds (zero API rate-limit issues, no token needed)
    {"labId": "anthropic", "type": "cookbook", "kind": "atom", "name": "anthropics/claude-cookbooks", "url": "https://github.com/anthropics/claude-cookbooks/commits/main.atom", "baseUrl": "https://github.com/anthropics/claude-cookbooks"},
    {"labId": "openai", "type": "cookbook", "kind": "atom", "name": "openai/openai-cookbook", "url": "https://github.com/openai/openai-cookbook/commits/main.atom", "baseUrl": "https://github.com/openai/openai-cookbook"},
    {"labId": "google", "type": "cookbook", "kind": "atom", "name": "google-gemini/cookbook", "url": "https://github.com/google-gemini/cookbook/commits/main.atom", "baseUrl": "https://github.com/google-gemini/cookbook"},
    {"labId": "meta", "type": "cookbook", "kind": "atom", "name": "meta-llama/llama-cookbook", "url": "https://github.com/meta-llama/llama-cookbook/commits/main.atom", "baseUrl": "https://github.com/meta-llama/llama-cookbook"},
    {"labId": "deepseek", "type": "cookbook", "kind": "atom", "name": "deepseek-ai/deepseek-recipe", "url": "https://github.com/deepseek-ai/deepseek-recipe/commits/main.atom", "baseUrl": "https://github.com/deepseek-ai/deepseek-recipe"},
    {"labId": "tencent", "type": "cookbook", "kind": "atom", "name": "Tencent-Hunyuan/Hunyuan3D-2", "url": "https://github.com/Tencent-Hunyuan/Hunyuan3D-2/commits/main.atom", "baseUrl": "https://github.com/Tencent-Hunyuan/Hunyuan3D-2"},
    {"labId": "kimi", "type": "cookbook", "kind": "atom", "name": "MoonshotAI/kimi-code", "url": "https://github.com/MoonshotAI/kimi-code/releases.atom", "baseUrl": "https://github.com/MoonshotAI/kimi-code/releases"},
    {"labId": "zhipu", "type": "cookbook", "kind": "atom", "name": "zai-org/ZCode", "url": "https://github.com/zai-org/ZCode/releases.atom", "baseUrl": "https://github.com/zai-org/ZCode/releases"},
    # Official llms.txt documentation indexes
    {"labId": "kimi", "type": "tutorial", "kind": "llms_txt", "name": "Kimi Docs llms.txt", "url": "https://platform.kimi.com/docs/llms.txt", "domain": "https://platform.kimi.com"},
    {"labId": "zhipu", "type": "tutorial", "kind": "llms_txt", "name": "Zhipu BigModel llms.txt", "url": "https://docs.bigmodel.cn/llms.txt", "domain": "https://docs.bigmodel.cn"},
    # GitHub Org latest updated repos (Alibaba QwenLM, ByteDance)
    {"labId": "alibaba", "type": "cookbook", "kind": "gh_org", "name": "QwenLM GitHub", "url": "https://api.github.com/orgs/QwenLM/repos?sort=updated&per_page=5"},
    {"labId": "bytedance", "type": "cookbook", "kind": "gh_org", "name": "Volcengine GitHub", "url": "https://api.github.com/orgs/volcengine/repos?sort=updated&per_page=5"},
]


def fetch_text(url: str, timeout: int = 15) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def load_existing_urls() -> set:
    urls = set()
    res_file = BASE / "data/resources.json"
    if res_file.exists():
        for r in json.loads(res_file.read_text(encoding="utf-8")):
            if r.get("url"):
                urls.add(r["url"].rstrip("/"))
    cat_file = BASE / "data/catalog.json"
    if cat_file.exists():
        cat = json.loads(cat_file.read_text(encoding="utf-8"))
        for g in cat.get("guides", []):
            for s in g.get("sources", []):
                if s.get("url"):
                    urls.add(s["url"].rstrip("/"))
    return urls


def parse_atom(source: dict) -> list:
    items = []
    xml_text = fetch_text(source["url"])
    root = ET.fromstring(xml_text)
    ns = {"atom": "http://www.w3.org/2005/Atom"}
    for entry in root.findall("atom:entry", ns)[:5]:
        title_el = entry.find("atom:title", ns)
        link_el = entry.find("atom:link", ns)
        upd_el = entry.find("atom:updated", ns)
        title = (title_el.text or "").strip() if title_el is not None else ""
        href = link_el.attrib.get("href", "") if link_el is not None else ""
        updated = (upd_el.text or "")[:10] if upd_el is not None else ""
        if title and href:
            items.append({
                "labId": source["labId"],
                "type": source["type"],
                "source": source["name"],
                "title": title,
                "url": href.rstrip("/"),
                "date": updated
            })
    return items


def parse_llms_txt(source: dict) -> list:
    items = []
    text = fetch_text(source["url"])
    # Match Markdown links like - [Title](https://... or /path)
    for m in re.finditer(r"\[([^\]]{4,90})\]\(([^)\s]+)\)", text):
        title, href = m.group(1).strip(), m.group(2).strip()
        if href.startswith("/"):
            href = source["domain"].rstrip("/") + href
        if href.startswith("https://") and "/guide" in href.lower():
            items.append({
                "labId": source["labId"],
                "type": source["type"],
                "source": source["name"],
                "title": title,
                "url": href.rstrip("/"),
                "date": datetime.now(timezone.utc).strftime("%Y-%m-%d")
            })
    return items[:15]


def parse_gh_org(source: dict) -> list:
    items = []
    data = json.loads(fetch_text(source["url"]))
    if isinstance(data, list):
        for repo in data[:5]:
            items.append({
                "labId": source["labId"],
                "type": source["type"],
                "source": source["name"],
                "title": f"{repo.get('full_name')}: {(repo.get('description') or '')[:80]}",
                "url": (repo.get("html_url") or "").rstrip("/"),
                "date": (repo.get("pushed_at") or "")[:10]
            })
    return items


def draft_with_llm(new_items: list) -> list:
    """Optional L2 enrichment: uses an OpenAI-compatible endpoint if LLM_API_KEY is configured."""
    api_key = os.environ.get("LLM_API_KEY", "").strip()
    if not api_key or not new_items:
        return []
    base_url = os.environ.get("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.environ.get("LLM_MODEL", "gpt-4o-mini")

    prompt = (
        "Convert these newly discovered official AI Lab resources into a JSON array matching "
        '{"id": "res-auto-...", "labId": "...", "type": "tutorial|cookbook|blog", '
        '"title": {"zh": "...", "en": "..."}, "desc": {"zh": "...", "en": "..."}, "url": "..."}. '
        "Keep descriptions concise and factual. Input:\n" + json.dumps(new_items[:10], ensure_ascii=False)
    )
    body = json.dumps({
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.2
    }).encode("utf-8")

    req = urllib.request.Request(
        f"{base_url}/chat/completions",
        data=body,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
            "User-Agent": UA
        }
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        res = json.loads(resp.read().decode("utf-8"))
    content = res["choices"][0]["message"]["content"]
    m = re.search(r"\[[\s\S]*\]", content)
    return json.loads(m.group(0)) if m else []


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--report", default="updates_report.md", help="Output markdown report path")
    parser.add_argument("--draft-pr", action="store_true", help="Draft bilingual entries into data/pending_updates.json if LLM_API_KEY is set")
    args = parser.parse_args()

    existing = load_existing_urls()
    discovered = []
    errors = []

    for src in SOURCES:
        try:
            if src["kind"] == "atom":
                found = parse_atom(src)
            elif src["kind"] == "llms_txt":
                found = parse_llms_txt(src)
            elif src["kind"] == "gh_org":
                found = parse_gh_org(src)
            else:
                found = []
            for item in found:
                if item["url"] and item["url"] not in existing:
                    discovered.append(item)
        except Exception as e:
            errors.append(f"{src['name']}: {e}")

    # Deduplicate by URL
    unique = []
    seen = set()
    for item in discovered:
        if item["url"] not in seen:
            seen.add(item["url"])
            unique.append(item)

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    lines = [
        f"# AI学习站 · 官方资源自动巡检报告 ({today})",
        "",
        f"- 本次共发现 **{len(unique)}** 条未收录的官方更新/新文档。",
        ""
    ]

    if unique:
        lines.append("## 候选新增官方资源")
        for it in unique[:30]:
            lines.append(f"- [{it['labId']}] **{it['title']}** ({it['date']}) — {it['url']} *(来源: {it['source']})*")
        lines.append("")

    if errors:
        lines.append("## 抓取异常（可忽略临时超时）")
        for err in errors:
            lines.append(f"- {err}")

    report_path = BASE / args.report
    report_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Report written to {report_path} ({len(unique)} new candidates, {len(errors)} fetch warnings)")

    if args.draft_pr and unique:
        try:
            drafts = draft_with_llm(unique)
            if drafts:
                pending_path = BASE / "data/pending_updates.json"
                pending_path.write_text(json.dumps(drafts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
                print(f"Drafted {len(drafts)} bilingual items to {pending_path}")
        except Exception as e:
            print(f"LLM draft skipped: {e}", file=sys.stderr)

    # Emit GitHub Actions output flag if running in CI
    gh_out = os.environ.get("GITHUB_OUTPUT")
    if gh_out:
        with open(gh_out, "a", encoding="utf-8") as f:
            f.write(f"has_updates={'true' if unique else 'false'}\n")
            f.write(f"update_count={len(unique)}\n")


if __name__ == "__main__":
    main()