#!/usr/bin/env python3
"""ProofMRR (真金榜) — Automated Verification, Anti-Wash Boundary Tests & Security Scan."""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
JS_FILES = [
    "data/projects.js",
    "data/affiliate_config.js",
    "lib/audit_engine.js",
    "lib/brag_card.js",
    "app.js",
    "cli_verify.mjs",
    "scripts/build_pseo.mjs",
]
FORBIDDEN_CODENAMES = [
    "lollipop",
    "hssenglish",
    "teach-web",
    "xiaohongben",
    "ktz01",
    "tloli",
]


def run_cmd(cmd, **kwargs):
    res = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", **kwargs)
    if res.returncode != 0:
        raise AssertionError(f"Command failed: {' '.join(cmd)}\nSTDOUT:\n{res.stdout}\nSTDERR:\n{res.stderr}")
    return res.stdout


def test_js_syntax():
    for rel in JS_FILES:
        p = ROOT / rel
        assert p.exists(), f"Missing file: {rel}"
        run_cmd(["node", "--check", str(p)])
    print(f"[PASS] 1. JS syntax check passed for all {len(JS_FILES)} files.")


def test_seed_data_and_confidentiality():
    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');
    const ctx = { globalThis: {} };
    vm.runInNewContext(fs.readFileSync('data/projects.js', 'utf8'), ctx);
    const data = ctx.globalThis.PROOFMRR_DATA;
    console.log(JSON.stringify(data));
    """
    raw = run_cmd(["node", "-e", node_script])
    data = json.loads(raw)
    projects = data["projects"]
    global_list = [p for p in projects if p["market"] == "global"]
    cn_list = [p for p in projects if p["market"] == "cn_outbound"]

    assert len(global_list) >= 50, f"Expected >=50 global projects, got {len(global_list)}"
    assert len(cn_list) >= 50, f"Expected >=50 cn_outbound projects, got {len(cn_list)}"

    seen_ids = set()
    for p in projects:
        pid = p["id"]
        assert pid not in seen_ids, f"Duplicate project id: {pid}"
        seen_ids.add(pid)
        assert p["url"].startswith("https://"), f"Non-HTTPS URL on {pid}: {p['url']}"
        assert p["taglineEn"].strip() and p["taglineZh"].strip(), f"Empty tagline on {pid}"
        assert p["estBasisEn"].strip() and p["estBasisZh"].strip(), f"Empty estBasis on {pid}"
        assert p["mrrLowUsd"] <= p["mrrPointUsd"] <= p["mrrHighUsd"], (
            f"Invalid MRR bounds on {pid}: {p['mrrLowUsd']} <= {p['mrrPointUsd']} <= {p['mrrHighUsd']}"
        )
        if pid == "orderguard":
            assert p["mrrPointUsd"] == 0, "OrderGuard must honestly show $0 new launch showcase!"

    # Confidentiality scan across tracked/public repo (excluding local-only distribution/)
    for path in ROOT.rglob("*"):
        if path.is_file() and ".git" not in path.parts and "distribution" not in path.parts and path.name != "verify_proofmrr.py":
            text = path.read_text(encoding="utf-8", errors="ignore").lower()
            for bad in FORBIDDEN_CODENAMES:
                assert bad not in text, f"Forbidden codename '{bad}' found in {path}"

    print(f"[PASS] 2. Bilingual seed dataset verified: {len(global_list)} global + {len(cn_list)} cn_outbound = {len(projects)} total; 0 confidential leaks.")


def test_audit_engine_boundaries():
    node_test = r"""
    const fs = require('fs');
    const vm = require('vm');
    const assert = require('assert');

    const ctx = { globalThis: {} };
    vm.runInNewContext(fs.readFileSync('lib/audit_engine.js', 'utf8'), ctx);
    const A = ctx.globalThis.PROOFMRR_AUDIT;

    // Boundary A: reject full write key sk_live_
    const rA = A.validateKeySafety('stripe', 'sk_live_51abc1234567890');
    assert.strictEqual(rA.ok, false);
    assert.strictEqual(rA.code, 'WRITE_KEY_FORBIDDEN');

    // Boundary B: reject test key rk_test_
    const rB = A.validateKeySafety('stripe', 'rk_test_51abc1234567890');
    assert.strictEqual(rB.ok, false);
    assert.strictEqual(rB.code, 'TEST_KEY_FORBIDDEN');

    // Boundary C: mixed test/failed/disputed/partial-refund -> exact $60 net
    const now = 1797400000;
    const mixed = [
      { id: 't1', amountCents: 10000, amountRefundedCents: 4000, currency: 'usd', createdUnix: now - 86400, livemode: true, paid: true, status: 'succeeded', disputed: false, payerHash: 'p1' },
      { id: 't2', amountCents: 99900, amountRefundedCents: 0, currency: 'usd', createdUnix: now - 86400, livemode: false, paid: true, status: 'succeeded', disputed: false, payerHash: 'p2' },
      { id: 't3', amountCents: 50000, amountRefundedCents: 0, currency: 'usd', createdUnix: now - 86400, livemode: true, paid: true, status: 'succeeded', disputed: true, payerHash: 'p3' },
      { id: 't4', amountCents: 30000, amountRefundedCents: 0, currency: 'usd', createdUnix: now - 86400, livemode: true, paid: false, status: 'failed', disputed: false, payerHash: 'p4' }
    ];
    const rC = A.auditTransactions(mixed, now);
    assert.strictEqual(rC.net30dUsd, 60);
    assert.strictEqual(rC.refundedDeductedUsd, 40);
    assert.strictEqual(rC.validTxCount30d, 1);
    assert.strictEqual(rC.filteredOutCount, 3);

    // Boundary D: single-payer self-wash concentration check ($2,000 from 1 payer)
    const wash = [
      { id: 'w1', amountCents: 200000, amountRefundedCents: 0, currency: 'usd', createdUnix: now - 86400, livemode: true, paid: true, status: 'succeeded', disputed: false, payerHash: 'same_guy' }
    ];
    const rD = A.auditTransactions(wash, now);
    assert.strictEqual(rD.net30dUsd, 2000);
    assert.strictEqual(rD.concentrationWarning, true);
    assert.strictEqual(rD.topPayerSharePct, 100);

    // Boundary E: stale >30d auto-demotion
    const nowMs = Date.parse('2026-12-16T00:00:00Z');
    const sorted = A.sortProjectsDefault([
      { id: 'stale_high', verificationStatus: 'estimated', momentum30dPct: 99, mrrPointUsd: 999999, lastSyncedAt: '2026-10-01T00:00:00Z' },
      { id: 'fresh_normal', verificationStatus: 'estimated', momentum30dPct: 5, mrrPointUsd: 1000, lastSyncedAt: '2026-12-15T00:00:00Z' }
    ], nowMs);
    assert.strictEqual(A.isProjectStale('2026-10-01T00:00:00Z', nowMs), true);
    assert.strictEqual(sorted[0].id, 'fresh_normal');
    assert.strictEqual(sorted[1].id, 'stale_high');

    // Boundary F: secret leak assertion
    let blocked = false;
    try { A.assertNoSecretLeak({ note: 'oops rk_live_123456789' }); } catch (e) { blocked = true; }
    assert.strictEqual(blocked, true);

    console.log('AUDIT_BOUNDARIES_OK');
    """
    out = run_cmd(["node", "-e", node_test])
    assert "AUDIT_BOUNDARIES_OK" in out
    print("[PASS] 3. Anti-wash audit engine passed all 6 boundary & self-wash & stale-demotion tests.")


def test_zero_key_storage_security():
    app_src = (ROOT / "app.js").read_text(encoding="utf-8")
    audit_src = (ROOT / "lib/audit_engine.js").read_text(encoding="utf-8")
    combined = app_src + "\n" + audit_src
    assert not re.search(r"localStorage\.setItem|sessionStorage\.setItem|document\.cookie\s*=", combined), (
        "Frontend must NOT persist API keys to localStorage, sessionStorage, or cookies!"
    )
    print("[PASS] 4. Zero-key-storage security scan passed (no localStorage/sessionStorage/cookie writes).")


def test_anti_ai_copy_and_zero_emoji():
    ui_files = [
        "index.html",
        "app.js",
        "lib/brag_card.js",
        "data/projects.js",
        "data/affiliate_config.js",
    ]
    banned_phrases = [
        "搞钱", "印钞机", "神作", "绝对标杆", "霸主", "常年霸榜",
        "现象级", "深受喜爱", "点亮皇冠", "抢早鸟", "防僵尸", "活水",
        "创世打样", "只认账单不听故事", "防 P 图造假", "装X", "闷声发大财",
        "人手一个", "独角兽", "Zero Fake Screenshots", "Brag Card",
        "Times-Square", "powerhouse",
    ]
    emoji_re = re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]")
    for rel in ui_files:
        text = (ROOT / rel).read_text(encoding="utf-8")
        m = emoji_re.search(text)
        assert not m, f"Found colored emoji {repr(m.group(0))} in {rel}"
        for phrase in banned_phrases:
            assert phrase not in text, f"Found banned AI-slop phrase '{phrase}' in {rel}"
    print("[PASS] 5. Anti-AI copy & zero-emoji audit passed across all UI and data files.")


def test_pseo_and_discovery_artifacts():
    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');
    const ctx = { globalThis: {} };
    vm.runInNewContext(fs.readFileSync('data/projects.js', 'utf8'), ctx);
    console.log(JSON.stringify(ctx.globalThis.PROOFMRR_DATA.projects.map(p => p.id)));
    """
    ids = json.loads(run_cmd(["node", "-e", node_script]))
    p_dir = ROOT / "p"
    assert (p_dir / "index.html").exists(), "Missing p/index.html"
    assert (ROOT / "sitemap.xml").exists(), "Missing sitemap.xml"
    assert (ROOT / "robots.txt").exists(), "Missing robots.txt"
    assert (ROOT / "llms.txt").exists(), "Missing llms.txt"
    assert (ROOT / "README.md").exists(), "Missing README.md"
    assert (ROOT / ".nojekyll").exists(), "Missing .nojekyll"

    sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    locs = re.findall(r"<loc>(.*?)</loc>", sitemap)
    assert len(locs) == len(ids) + 2, f"Expected {len(ids) + 2} <loc> entries in sitemap.xml, got {len(locs)}"

    emoji_re = re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]")
    banned_phrases = [
        "搞钱", "印钞机", "神作", "绝对标杆", "霸主", "常年霸榜",
        "现象级", "深受喜爱", "点亮皇冠", "抢早鸟", "防僵尸", "活水",
        "Zero Fake Screenshots", "Brag Card", "Times-Square",
    ]

    for pid in ids:
        fp = p_dir / f"{pid}.html"
        assert fp.exists(), f"Missing static pSEO profile: p/{pid}.html"
        txt = fp.read_text(encoding="utf-8")
        assert f"https://1dulei.github.io/proofmrr/p/{pid}.html" in txt, f"Missing canonical URL in p/{pid}.html"
        m = emoji_re.search(txt)
        assert not m, f"Found colored emoji {repr(m.group(0))} in p/{pid}.html"
        for phrase in banned_phrases:
            assert phrase not in txt, f"Found banned phrase '{phrase}' in p/{pid}.html"

    for extra in ["p/index.html", "llms.txt", "README.md"]:
        txt = (ROOT / extra).read_text(encoding="utf-8")
        m = emoji_re.search(txt)
        assert not m, f"Found colored emoji {repr(m.group(0))} in {extra}"
        for phrase in banned_phrases:
            assert phrase not in txt, f"Found banned phrase '{phrase}' in {extra}"

    print(f"[PASS] 6. pSEO & discovery artifacts verified: {len(ids)} profiles + p/index.html + sitemap.xml ({len(locs)} URLs) + robots.txt + llms.txt + README.md.")


def main():
    test_js_syntax()
    test_seed_data_and_confidentiality()
    test_audit_engine_boundaries()
    test_zero_key_storage_security()
    test_anti_ai_copy_and_zero_emoji()
    test_pseo_and_discovery_artifacts()
    print("\nALL PROOFMRR VERIFICATION CHECKS PASSED!")


if __name__ == "__main__":
    main()
