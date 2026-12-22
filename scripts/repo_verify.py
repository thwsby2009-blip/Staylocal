#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
repo_verify.py — 公開 repo 出貨前 fail-closed 驗證
模式取自 sonleaf 的 verify_public.py：檢查不過就擋下（exit 1），絕不警告後放行。

檢查四層：
  1. 危險檔名（金鑰檔／憑證檔／DB）：無條件擋，連基準都救不回
  2. 新增檔案白名單：新檔必須落在允許的目錄＋副檔名型態內
  3. 內容掃描：金鑰格式（Google/OpenAI/GitHub/Slack/Discord/Supabase/JWT/私鑰）＋個資（email/手機/身分證）
  4. （--history）歷史 commit 全物件掃金鑰：抓「已刪但留在歷史」的洩漏

用法：
  python3 scripts/repo_verify.py                   # 一般檢查（pre-push hook 自動跑）
  python3 scripts/repo_verify.py --update-baseline # 第一次建立基準；或刻意收錄新增檔後更新
  python3 scripts/repo_verify.py --history         # 定期深度審計
"""
import argparse
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
BASELINE = Path(__file__).resolve().parent / "verify_baseline.json"
MAX_SCAN_BYTES = 4 * 1024 * 1024  # 單檔掃描上限 4MB

# ── 1) 危險檔名：無條件擋 ──────────────────────────────────────
DENIED = re.compile(
    r"(^|/)\.env($|\.)"
    r"|\.jks$|\.keystore$|\.pem$|\.key$|\.p12$|\.pfx$|\.pfx$"
    r"|\.sqlite$|\.sqlite3$|\.db$"
    r"|(^|/)google-services\.json$"
    r"|(^|/)serviceAccount.*\.json$"
    r"|(^|/)key\.properties$"
    r"|local\.properties$"
)

# ── 2) 目錄級副檔名白名單（只約束「基準之後新增」的檔案）──────
DIR_RULES = {
    "android": {".gradle", ".kts", ".java", ".kt", ".xml", ".properties", ".pro",
                ".json", ".webp", ".png", ".ttf", ".otf", ".gitignore",
                ".jar", ".dm", ".bat", ""},  # jar=gradle wrapper, dm=baseline profile, 無副檔名=gradlew
    "src": {".ts", ".tsx", ".css", ".html", ".json", ".svg"},
    "screenshots": {".png", ".jpg", ".jpeg", ".webp"},
    "docs": {".md", ".png", ".jpg", ".jpeg", ".webp"},
    "store-assets": {".png", ".jpg", ".jpeg", ".webp"},
    "public": {".png", ".jpg", ".jpeg", ".webp", ".svg", ".ico", ".json", ".txt"},
    "scripts": {".sh", ".py", ".js", ".mjs", ".ts", ".json"},
}
ROOT_FILES = {
    ".gitignore", ".oxlintrc.json", "LICENSE", "PLAN-live-translation.md",
    "PLAN-speech-input.md", "README.md", "capacitor.config.ts", "cer-script.md",
    "fixes.json", "index.html", "package-lock.json", "package.json",
    "test-transcripts.md", "tsconfig.app.json", "tsconfig.json",
    "tsconfig.node.json", "vite.config.ts",
}

# 內容掃描跳過的二元檔副檔名（圖片字型影音掃金鑰無意義）
BINARY_EXT = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico", ".ttf", ".otf",
              ".mp3", ".mp4", ".m4a", ".wav", ".woff", ".woff2"}

# ── 3) 金鑰格式（阻擋級）──────────────────────────────────────
CRED_PATTERNS = [
    ("google_api_key", rb"AIza[0-9A-Za-z_\-]{35}"),
    ("openai_like_key", rb"sk-[A-Za-z0-9_\-]{20,}"),
    ("groq_key", rb"gsk_[A-Za-z0-9_\-]{20,}"),
    ("github_token", rb"gh[pousr]_[0-9A-Za-z]{30,}"),
    ("google_oauth_secret", rb"GOCSPX-[A-Za-z0-9_\-]{20,}"),
    ("slack_webhook", rb"hooks\.slack\.com/services/[A-Za-z0-9]{6,}"),
    ("discord_webhook", rb"discord(app)?\.com/api/webhooks/[0-9]+/[A-Za-z0-9_\-]{20,}"),
    ("supabase_secret", rb"sb_secret_[A-Za-z0-9_\-]{20,}"),
    ("private_key_block", rb"BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY"),
    ("jwt_hardcoded", rb"eyJhbGciOi[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]{20,}\.[A-Za-z0-9_\-]{20,}"),
]
# ── 3b) 個資格式（阻擋級，誤判用基準 allow 豁免）─────────────
PERSONAL_PATTERNS = [
    ("email_common", rb"(?i)[a-z0-9._%+\-]+@(gmail|yahoo|hotmail|outlook|icloud)\.[a-z]{2,}"),
    ("tw_mobile", rb"(?<!\d)09\d{2}-?\d{3}-?\d{3}(?!\d)"),
    ("tw_national_id", rb"(?<![A-Za-z0-9])[A-Z][12]\d{8}(?![0-9])"),
]


def git(*args: str) -> bytes:
    out = subprocess.run(["git", "-C", str(REPO), *args],
                         check=True, capture_output=True)
    return out.stdout


def git_text(*args: str) -> str:
    return git(*args).decode("utf-8", errors="replace")


def tracked_files() -> list:
    raw = git("ls-files", "-z")
    return [p.decode("utf-8", errors="replace") for p in raw.split(b"\0") if p]


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def load_baseline() -> dict:
    if not BASELINE.exists():
        return {}
    return json.loads(BASELINE.read_text(encoding="utf-8"))


def save_baseline(files: list) -> None:
    base = load_baseline()
    base.setdefault("version", 1)
    base["files"] = sorted(files)
    base.setdefault("allow", [])
    BASELINE.write_text(json.dumps(base, ensure_ascii=False, indent=1) + "\n",
                        encoding="utf-8")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--update-baseline", action="store_true",
                    help="建立/更新檔案基準（白名單收錄）")
    ap.add_argument("--history", action="store_true",
                    help="掃描所有歷史物件中的金鑰格式")
    args = ap.parse_args()

    files = tracked_files()
    problems = []      # 阻擋級
    base = load_baseline()
    known = set(base.get("files", []))
    allows = base.get("allow", [])

    if args.update_baseline:
        save_baseline(files)
        known = set(files)  # 收錄後以新基準為準，本次檢查聚焦「收錄當下是否乾淨」
        print(f"✅ 基準已更新：{len(files)} 個追蹤檔案收錄至 {BASELINE.name}")
        # 更新基準後繼續跑完整檢查，確保收錄當下也是乾淨的

    if not known and not args.update_baseline:
        print("❌ 尚無基準。先跑：python3 scripts/repo_verify.py --update-baseline")
        return 1

    # ── 1) 危險檔名（對全部追蹤檔案，基準也救不回）─────────────
    for f in files:
        if DENIED.search(f):
            problems.append(f"危險檔名：{f}")

    # ── 2) 新增檔案白名單（只約束基準之後的新檔）───────────────
    for f in files:
        if f in known:
            continue
        top, _, rest = f.partition("/")
        if not rest:  # 根目錄檔案：精確比對
            if f not in ROOT_FILES:
                problems.append(f"根目錄出現非白名單新檔：{f}")
            continue
        ext = Path(f).suffix.lower()
        name = Path(f).name
        allowed = DIR_RULES.get(top, set())
        if ext not in allowed and name not in {".gitignore"}:
            problems.append(
                f"新檔不符目錄白名單：{f}（{top}/ 不接受 .{ext.lstrip('.') or '無副檔名'}）")

    # ── 3) 內容掃描（全部追蹤檔案的純文字內容）─────────────────
    for f in files:
        if Path(f).suffix.lower() in BINARY_EXT:
            continue
        p = REPO / f
        if not p.is_file():
            continue
        blob = p.read_bytes()[:MAX_SCAN_BYTES]
        h = sha256(blob)
        for name, pat in CRED_PATTERNS + PERSONAL_PATTERNS:
            for m in re.finditer(pat, blob):
                hit = m.group(0)[:60]
                ok = any(a.get("path") == f and a.get("pattern") == name
                         and a.get("hash") == h for a in allows)
                if not ok:
                    problems.append(f"{name}：{f} →「{hit!r}」")

    # ── 4) 歷史物件掃描（可選，抓已刪但留在歷史的金鑰）─────────
    if args.history:
        objs = git_text("cat-file", "--batch-all-objects",
                        "--batch-check=%(objecttype) %(objectname) %(objectsize)")
        scanned = 0
        for line in objs.splitlines():
            parts = line.split()
            if len(parts) != 3 or parts[0] != "blob":
                continue
            if int(parts[2]) > MAX_SCAN_BYTES:
                continue
            blob = git("cat-file", "blob", parts[1])
            scanned += 1
            for name, pat in CRED_PATTERNS:
                m = re.search(pat, blob)
                if m:
                    problems.append(f"[歷史] {name}：物件 {parts[1][:12]} →「{m.group(0)[:60]!r}」")
        print(f"（歷史掃描：{scanned} 個 blob 物件）")

    # ── 裁決：fail-closed ───────────────────────────────────────
    if problems:
        print(f"\n❌ 驗證未通過，共 {len(problems)} 項：")
        for x in problems:
            print(f"  - {x}")
        print("\n處置：真洩漏 → 立即撤銷該金鑰並從歷史清除；誤判 → 在 "
              "scripts/verify_baseline.json 的 allow 加入 {path, pattern, hash, reason}")
        return 1

    print(f"✅ 出貨驗證通過：{len(files)} 個追蹤檔案"
          f"（危險檔名/白名單/金鑰/個資 全數乾淨）")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except SystemExit:
        raise
    except Exception as exc:  # fail-closed：腳本自己出錯也一律擋下
        print(f"❌ Public verification blocked: {type(exc).__name__}: {exc}")
        sys.exit(1)
