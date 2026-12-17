# ProofMRR — Independent Software & Community Revenue Index

[Live Index (Online)](https://1dulei.github.io/proofmrr/) · [111 Project Profiles](https://1dulei.github.io/proofmrr/p/index.html) · [AI Search Index (`llms.txt`)](https://1dulei.github.io/proofmrr/llms.txt)

ProofMRR is an open-source, bilingual (English / Chinese) revenue ledger for independent software, outbound AI tools, and paid communities. Revenue verification runs **locally inside the user's browser via direct CORS requests** (or via a zero-dependency local Node.js CLI) — API keys are held strictly in memory during the check and are **never sent to a backend server or written to browser storage**.

---

## Why This Exists / 设计初衷

Revenue directories usually hit two friction points:
1. **Unverifiable screenshots** make it difficult to separate real net revenue from edited images or gross volume that includes refunds and test charges.
2. **Server-side key custody** asks founders to paste Stripe or Whop API keys into an opaque third-party backend.

Because Stripe (`rk_live_*` restricted read-only keys) and Whop both support direct browser CORS, ProofMRR moves the entire 30-day audit to client-side JavaScript hosted statically on GitHub Pages.

ProofMRR 是一个面向独立软件、出海 AI 应用与付费社群的中英双语开源营收索引。营收核验完全在用户当前浏览器内存（或本地 Node.js 命令行）中直连官方支付接口完成，**无后端服务器留存密钥，也不写入 `localStorage` / `sessionStorage` / Cookie**。

---

## Architecture & Security Invariants / 架构与安全边界

| Provider | Verification Path | Key Scope Required |
| :--- | :--- | :--- |
| **Stripe** | Direct browser CORS (`https://api.stripe.com/v1/charges`) | Restricted read-only key (`rk_live_*` with `Charges: Read` only) |
| **Whop** | Direct browser CORS (`https://api.whop.com/api/v5/...`) | Read-only API key (`Payments: Read`) |
| **LemonSqueezy** | Local CLI (`node cli_verify.mjs`) — API does not send browser CORS headers | Read-only API key (executed strictly on your local machine) |

### Built-in Anti-Wash & Key-Safety Guards (`lib/audit_engine.js`)
- **Write & Test Key Rejection**: Immediately blocks full secret keys (`sk_live_*`, `sk_test_*`) and test restricted keys (`rk_test_*`) before any network call.
- **Net Revenue Filtering**: Excludes `livemode: false` test charges, failed charges, disputed charges, and deducts full/partial refunds.
- **Single-Payer Concentration Warning**: Flags accounts where a single payer accounts for more than 80% of 30-day net volume.
- **Stale Demotion**: Entries not refreshed for over 30 days are automatically flagged and demoted.
- **Zero Persistence & Secret-Leak Guard**: No writes to `localStorage`, `sessionStorage`, or cookies; outgoing sanitized claim receipts pass a regex secret-leak assertion (`assertNoSecretLeak`) before opening a GitHub Issue.

---

## Local Usage & Verification / 本地运行与校验

### 1. Run the Automated Test & Security Suite
Requires Node.js >= 18 and Python 3:

```bash
python verify_proofmrr.py
```

The suite verifies:
1. JS syntax across all runtime and build scripts (`node --check`).
2. Dataset schema integrity across all 111 bilingual entries.
3. All 6 audit-engine boundary cases (write-key rejection, test-key rejection, mixed refund/dispute net calculation, single-payer concentration warning, >30d stale demotion, and secret-leak assertion).
4. Static scan confirming zero `localStorage` / `sessionStorage` / `document.cookie` writes.
5. Static SEO profile pages (`p/*.html`), `sitemap.xml`, `robots.txt`, and `llms.txt` integrity.

### 2. Local CLI Verification (LemonSqueezy / Stripe / Whop)

```bash
# Preview with built-in sandbox sample
node cli_verify.mjs --sandbox

# Verify a live LemonSqueezy or Stripe read-only key locally
node cli_verify.mjs --provider lemonsqueezy --key YOUR_READ_ONLY_KEY --name "Your App" --domain "yourapp.com"
```

### 3. Rebuild Static Project Profiles & Sitemap

```bash
npm run build:pseo
```

---

## Transparent Estimates, Claims & Opt-Out / 公开估算说明与认领移除

Unclaimed projects display transparent public range estimates derived from public pricing tiers and traffic/member bands, clearly marked as `EST.` (`预估`).
- **Claim & Verify**: Click **Claim** on any entry (or open `https://1dulei.github.io/proofmrr/?claim=<project-id>&lang=en`) to run a 30-second client-side read-only verification and generate a `2400x1260` PNG certificate + Markdown badge.
- **Corrections or Opt-Out**: Founders can request an estimate update or full removal anytime via the in-page **Correct estimate or opt out** link or by opening a GitHub Issue.

## License

MIT — see [LICENSE](./LICENSE).
