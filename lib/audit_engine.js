// ProofMRR (真金榜) — Anti-Wash Read-Only Revenue Audit Engine
// Shared across browser (window.PROOFMRR_AUDIT) and Node.js (CommonJS / ESM)
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.PROOFMRR_AUDIT = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const SANDBOX_DEMO_KEY = 'rk_demo_proofmrr_sandbox';

  // Approximate FX rates to USD for multi-currency net normalization
  const FX_TO_USD = {
    usd: 1.0,
    eur: 1.08,
    gbp: 1.27,
    cad: 0.73,
    aud: 0.65,
    jpy: 0.0067,
    cny: 0.138,
    hkd: 0.128,
    sgd: 0.74
  };

  // Zero-decimal currencies (Stripe convention)
  const ZERO_DECIMAL_CURRENCIES = new Set(['jpy', 'krw', 'vnd']);

  const SENSITIVE_KEY_PATTERN = /(sk_live_|sk_test_|rk_live_|rk_test_|whop_[A-Za-z0-9_-]{8,}|apik_[A-Za-z0-9_-]{8,})/i;

  function simpleHash(input) {
    const str = String(input || '');
    let h1 = 0xdeadbeef ^ str.length;
    let h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    const hex = ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')).toUpperCase();
    return hex;
  }

  function validateKeySafety(provider, rawKey) {
    const p = String(provider || '').trim().toLowerCase();
    const k = String(rawKey || '').trim();

    if (!k) {
      return {
        ok: false,
        code: 'EMPTY_KEY',
        messageEn: 'Please paste a read-only API key or click the Sandbox Demo button.',
        messageZh: '请粘贴只读 API 密钥，或直接点击“沙盒演示密钥”体验全流程。'
      };
    }

    if (k === SANDBOX_DEMO_KEY) {
      return {
        ok: true,
        isSandbox: true,
        code: 'SANDBOX_DEMO',
        provider: p || 'stripe'
      };
    }

    if (p === 'stripe') {
      if (k.startsWith('sk_live_') || k.startsWith('sk_test_')) {
        return {
          ok: false,
          code: 'WRITE_KEY_FORBIDDEN',
          messageEn: 'Full secret keys (sk_*) are strictly rejected. Create a Restricted Read-Only key (rk_live_*) with only Charges: Read.',
          messageZh: '已安全拦截！严禁提交完整写权限密钥 (sk_*)。请到 Stripe 后台新建仅勾选“Charges: Read”的只读密钥 (rk_live_*)。'
        };
      }
      if (k.startsWith('rk_test_') || k.startsWith('pk_test_')) {
        return {
          ok: false,
          code: 'TEST_KEY_FORBIDDEN',
          messageEn: 'Stripe test-mode keys (rk_test_*) cannot enter the live leaderboard. Use a live read-only key (rk_live_*) or click Sandbox Demo.',
          messageZh: '测试环境密钥 (rk_test_*) 无法进入真实榜单！请使用生产环境只读密钥 (rk_live_*)，或点下方体验沙盒演示。'
        };
      }
      if (!k.startsWith('rk_live_')) {
        return {
          ok: false,
          code: 'INVALID_STRIPE_PREFIX',
          messageEn: 'Stripe keys must start with rk_live_ (Restricted Read-Only Key).',
          messageZh: 'Stripe 只读密钥必须以 rk_live_ 开头。'
        };
      }
    } else if (p === 'whop') {
      if (k.toLowerCase().startsWith('test_') || k.toLowerCase().includes('sandbox')) {
        return {
          ok: false,
          code: 'TEST_KEY_FORBIDDEN',
          messageEn: 'Whop test keys cannot enter the live leaderboard.',
          messageZh: 'Whop 测试密钥无法进入真实榜单。'
        };
      }
      if (k.length < 16) {
        return {
          ok: false,
          code: 'INVALID_WHOP_KEY',
          messageEn: 'Please enter a valid Whop Read-Only API key.',
          messageZh: '请输入有效的 Whop 只读 API 密钥。'
        };
      }
    } else if (p === 'lemonsqueezy') {
      if (k.length < 16) {
        return {
          ok: false,
          code: 'INVALID_LS_KEY',
          messageEn: 'Please enter a valid LemonSqueezy API key.',
          messageZh: '请输入有效的 LemonSqueezy 只读 API 密钥。'
        };
      }
    } else {
      return {
        ok: false,
        code: 'UNSUPPORTED_PROVIDER',
        messageEn: 'Unsupported provider. Supported: Stripe, Whop, LemonSqueezy.',
        messageZh: '暂不支持该渠道，当前支持：Stripe、Whop、LemonSqueezy。'
      };
    }

    return { ok: true, isSandbox: false, code: 'OK', provider: p };
  }

  function toUsdAmount(amountMinor, currency) {
    const cur = String(currency || 'usd').toLowerCase();
    const rate = FX_TO_USD[cur] || 1.0;
    const major = ZERO_DECIMAL_CURRENCIES.has(cur) ? Number(amountMinor || 0) : Number(amountMinor || 0) / 100;
    return major * rate;
  }

  function auditTransactions(records, nowUnixSec) {
    const now = Number(nowUnixSec || Math.floor(Date.now() / 1000));
    const day30 = 30 * 86400;
    const curWindowStart = now - day30;
    const prevWindowStart = now - 2 * day30;

    let net30dUsd = 0;
    let prev30dUsd = 0;
    let validTxCount30d = 0;
    let filteredOutCount = 0;
    let refundedDeductedUsd = 0;
    const payerSpend30d = Object.create(null);

    const list = Array.isArray(records) ? records : [];
    for (const rec of list) {
      if (!rec || typeof rec !== 'object') {
        filteredOutCount++;
        continue;
      }
      const isLive = rec.livemode !== false;
      const isPaid = rec.paid === true;
      const isSucceeded = String(rec.status || '').toLowerCase() === 'succeeded';
      const isDisputed = rec.disputed === true;

      if (!isLive || !isPaid || !isSucceeded || isDisputed) {
        filteredOutCount++;
        continue;
      }

      const grossCents = Math.max(0, Number(rec.amountCents || 0));
      const refundedCents = Math.max(0, Number(rec.amountRefundedCents || 0));
      const netCents = Math.max(0, grossCents - refundedCents);
      const netUsd = toUsdAmount(netCents, rec.currency);
      const refUsd = toUsdAmount(Math.min(grossCents, refundedCents), rec.currency);
      const ts = Number(rec.createdUnix || 0);

      if (ts >= curWindowStart && ts <= now + 300) {
        refundedDeductedUsd += refUsd;
        if (netUsd > 0) {
          net30dUsd += netUsd;
          validTxCount30d++;
          const ph = rec.payerHash ? String(rec.payerHash) : `anon_${rec.id || validTxCount30d}`;
          payerSpend30d[ph] = (payerSpend30d[ph] || 0) + netUsd;
        } else {
          filteredOutCount++;
        }
      } else if (ts >= prevWindowStart && ts < curWindowStart) {
        if (netUsd > 0) {
          prev30dUsd += netUsd;
        }
      }
    }

    net30dUsd = Math.round(net30dUsd * 100) / 100;
    prev30dUsd = Math.round(prev30dUsd * 100) / 100;
    refundedDeductedUsd = Math.round(refundedDeductedUsd * 100) / 100;

    let momentum30dPct = 0;
    let momentumLabel = '0.0%';
    if (prev30dUsd > 0) {
      momentum30dPct = Math.round(((net30dUsd - prev30dUsd) / prev30dUsd) * 1000) / 10;
      momentumLabel = (momentum30dPct >= 0 ? '+' : '') + momentum30dPct.toFixed(1) + '%';
    } else if (net30dUsd > 0) {
      momentum30dPct = 100.0;
      momentumLabel = 'NEW (+100%)';
    }

    const payerKeys = Object.keys(payerSpend30d);
    const uniquePayers30d = payerKeys.length;
    let maxPayerUsd = 0;
    for (const pk of payerKeys) {
      if (payerSpend30d[pk] > maxPayerUsd) maxPayerUsd = payerSpend30d[pk];
    }
    const topPayerSharePct = net30dUsd > 0 ? Math.round((maxPayerUsd / net30dUsd) * 1000) / 10 : 0;
    const concentrationWarning = net30dUsd >= 500 && (uniquePayers30d < 3 || topPayerSharePct > 80);

    let payerHealthTier = 'Healthy Distributed';
    let payerHealthTierZh = '分散健康';
    if (net30dUsd === 0) {
      payerHealthTier = 'Zero Net Volume';
      payerHealthTierZh = '暂无有效净额';
    } else if (concentrationWarning) {
      payerHealthTier = 'High Single-Payer Concentration';
      payerHealthTierZh = '单一付款方占比过高警告';
    } else if (uniquePayers30d >= 20) {
      payerHealthTier = 'Strong Broad Base (20+ Payers)';
      payerHealthTierZh = '高分散优质付费池 (20+ 独立客户)';
    }

    const auditedAt = new Date(now * 1000).toISOString();
    const auditFingerprint = 'PMRR-' + simpleHash(`${net30dUsd}|${prev30dUsd}|${validTxCount30d}|${uniquePayers30d}|${auditedAt.slice(0, 10)}`).slice(0, 10);

    return {
      net30dUsd,
      prev30dUsd,
      momentum30dPct,
      momentumLabel,
      validTxCount30d,
      filteredOutCount,
      refundedDeductedUsd,
      uniquePayers30d,
      topPayerSharePct,
      concentrationWarning,
      payerHealthTier,
      payerHealthTierZh,
      auditedAt,
      auditFingerprint
    };
  }

  function isProjectStale(lastSyncedAt, nowMs) {
    if (!lastSyncedAt) return true;
    const now = Number(nowMs || Date.now());
    const synced = Date.parse(lastSyncedAt);
    if (Number.isNaN(synced)) return true;
    return (now - synced) > 30 * 86400 * 1000;
  }

  function sortProjectsDefault(projects, nowMs) {
    const now = Number(nowMs || Date.now());
    return [...projects].sort((a, b) => {
      const aStale = isProjectStale(a.lastSyncedAt, now) ? 1 : 0;
      const bStale = isProjectStale(b.lastSyncedAt, now) ? 1 : 0;
      if (aStale !== bStale) return aStale - bStale; // Stale projects sink to bottom

      const aVer = a.verificationStatus === 'verified' ? 1 : 0;
      const bVer = b.verificationStatus === 'verified' ? 1 : 0;
      if (aVer !== bVer) return bVer - aVer; // Verified projects float above estimates

      const aMom = Number(a.momentum30dPct || 0);
      const bMom = Number(b.momentum30dPct || 0);
      if (bMom !== aMom) return bMom - aMom;

      return Number(b.mrrPointUsd || 0) - Number(a.mrrPointUsd || 0);
    });
  }

  function assertNoSecretLeak(payloadObj) {
    const serialized = typeof payloadObj === 'string' ? payloadObj : JSON.stringify(payloadObj || {});
    if (SENSITIVE_KEY_PATTERN.test(serialized)) {
      throw new Error('SECURITY_BLOCK: Sensitive API key pattern detected in outbound payload.');
    }
    return true;
  }

  function buildSandboxResult(projectName, domain) {
    const nowSec = Math.floor(Date.now() / 1000);
    const mockRecords = [];
    // 26 realistic current-30d paid transactions + 2 refunded + 1 test + 18 prev-30d transactions
    for (let i = 0; i < 26; i++) {
      mockRecords.push({
        id: `ch_demo_cur_${i}`,
        amountCents: (i % 3 === 0 ? 4900 : 2900),
        amountRefundedCents: i === 2 ? 1000 : 0,
        currency: 'usd',
        createdUnix: nowSec - (i + 1) * 86400,
        livemode: true,
        paid: true,
        status: 'succeeded',
        disputed: false,
        payerHash: simpleHash(`demo_buyer_${i}`)
      });
    }
    mockRecords.push({
      id: 'ch_demo_fake_test',
      amountCents: 999900,
      amountRefundedCents: 0,
      currency: 'usd',
      createdUnix: nowSec - 3 * 86400,
      livemode: false,
      paid: true,
      status: 'succeeded',
      disputed: false,
      payerHash: 'test_payer'
    });
    for (let j = 0; j < 18; j++) {
      mockRecords.push({
        id: `ch_demo_prev_${j}`,
        amountCents: 2900,
        amountRefundedCents: 0,
        currency: 'usd',
        createdUnix: nowSec - (33 + j) * 86400,
        livemode: true,
        paid: true,
        status: 'succeeded',
        disputed: false,
        payerHash: simpleHash(`demo_prev_${j}`)
      });
    }
    const audit = auditTransactions(mockRecords, nowSec);
    return {
      isSandbox: true,
      provider: 'stripe',
      projectName: projectName || 'Demo AI SaaS',
      domain: domain || 'demo-saas.example',
      ...audit
    };
  }

  async function verifyLiveInBrowser({ provider, apiKey, projectName, domain, fetchImpl }) {
    const check = validateKeySafety(provider, apiKey);
    if (!check.ok) return check;
    if (check.isSandbox) {
      return { ok: true, receipt: buildSandboxResult(projectName, domain) };
    }

    const doFetch = fetchImpl || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
    if (!doFetch) {
      return { ok: false, code: 'NO_FETCH', messageEn: 'Fetch API unavailable.', messageZh: '当前环境不支持 Fetch 请求。' };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const since60d = nowSec - 60 * 86400;

    if (check.provider === 'stripe') {
      const records = [];
      let startingAfter = null;
      let page = 0;
      while (page < 5) {
        const qs = new URLSearchParams({ limit: '100', 'created[gte]': String(since60d) });
        if (startingAfter) qs.set('starting_after', startingAfter);
        const resp = await doFetch(`https://api.stripe.com/v1/charges?${qs.toString()}`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${apiKey.trim()}` }
        });
        if (!resp.ok) {
          return {
            ok: false,
            code: `STRIPE_HTTP_${resp.status}`,
            messageEn: `Stripe API returned HTTP ${resp.status}. Ensure your rk_live_ key has Charges: Read permission.`,
            messageZh: `Stripe 接口返回 HTTP ${resp.status}，请确认你的 rk_live_ 密钥已勾选 Charges: Read 权限。`
          };
        }
        const json = await resp.json();
        const batch = Array.isArray(json.data) ? json.data : [];
        for (const ch of batch) {
          const rawPayer = ch.customer || (ch.billing_details && ch.billing_details.email) || ch.payment_method || ch.id;
          records.push({
            id: ch.id,
            amountCents: ch.amount,
            amountRefundedCents: ch.amount_refunded || 0,
            currency: ch.currency || 'usd',
            createdUnix: ch.created,
            livemode: ch.livemode,
            paid: ch.paid,
            status: ch.status,
            disputed: ch.disputed === true,
            payerHash: simpleHash(rawPayer)
          });
        }
        if (!json.has_more || batch.length === 0) break;
        startingAfter = batch[batch.length - 1].id;
        page++;
      }
      const audit = auditTransactions(records, nowSec);
      return {
        ok: true,
        receipt: {
          isSandbox: false,
          provider: 'stripe',
          projectName: projectName || 'Verified Stripe Project',
          domain: domain || '',
          ...audit
        }
      };
    }

    if (check.provider === 'whop') {
      const resp = await doFetch('https://api.whop.com/api/v5/payments?per=100', {
        method: 'GET',
        headers: { Authorization: `Bearer ${apiKey.trim()}` }
      });
      if (!resp.ok) {
        return {
          ok: false,
          code: `WHOP_HTTP_${resp.status}`,
          messageEn: `Whop API returned HTTP ${resp.status}. Verify your Whop Read-Only API key.`,
          messageZh: `Whop 接口返回 HTTP ${resp.status}，请检查你的 Whop 只读 API 密钥权限。`
        };
      }
      const json = await resp.json();
      const batch = Array.isArray(json.data) ? json.data : [];
      const records = batch.map((p) => {
        const finalAmt = Number(p.final_amount || p.subtotal || 0);
        const refundedAmt = Number(p.refunded_amount || 0);
        const amtCents = finalAmt > 1000 ? finalAmt : Math.round(finalAmt * 100);
        const refCents = refundedAmt > 1000 ? refundedAmt : Math.round(refundedAmt * 100);
        return {
          id: p.id,
          amountCents: amtCents,
          amountRefundedCents: refCents,
          currency: p.currency || 'usd',
          createdUnix: Number(p.paid_at || p.created_at || 0),
          livemode: true,
          paid: String(p.status || '').toLowerCase() === 'paid' || p.paid === true,
          status: (String(p.status || '').toLowerCase() === 'paid' || String(p.status || '').toLowerCase() === 'succeeded') ? 'succeeded' : 'failed',
          disputed: p.status === 'disputed',
          payerHash: simpleHash(p.user || p.user_id || p.id)
        };
      });
      const audit = auditTransactions(records, nowSec);
      return {
        ok: true,
        receipt: {
          isSandbox: false,
          provider: 'whop',
          projectName: projectName || 'Verified Whop Hub',
          domain: domain || '',
          ...audit
        }
      };
    }

    return {
      ok: false,
      code: 'CORS_CLI_REQUIRED',
      messageEn: 'LemonSqueezy blocks direct browser CORS for security. Run our zero-leak local command: node cli_verify.mjs --provider lemonsqueezy',
      messageZh: 'LemonSqueezy 官方接口不支持浏览器直连跨域（我们绝不使用不安全的第三方转发代理）。请使用本地一行命令验真：node cli_verify.mjs --provider lemonsqueezy'
    };
  }

  return {
    SANDBOX_DEMO_KEY,
    validateKeySafety,
    auditTransactions,
    isProjectStale,
    sortProjectsDefault,
    assertNoSecretLeak,
    buildSandboxResult,
    verifyLiveInBrowser,
    simpleHash
  };
});
