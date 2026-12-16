#!/usr/bin/env node
// ProofMRR (真金榜) — Local Zero-Leak CLI Verifier (Supports Stripe, Whop, LemonSqueezy)
// Usage: node cli_verify.mjs --provider lemonsqueezy --key <READ_ONLY_KEY> --name "My App" --domain "myapp.com"
import './lib/audit_engine.js';

const auditEngine = globalThis.PROOFMRR_AUDIT;

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith('--') && i + 1 < argv.length) {
      args[argv[i].slice(2)] = argv[i + 1];
      i++;
    }
  }
  return args;
}

async function verifyLemonSqueezy(apiKey, projectName, domain) {
  const nowSec = Math.floor(Date.now() / 1000);
  const resp = await fetch('https://api.lemonsqueezy.com/v1/orders?page[size]=100', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiKey.trim()}`,
      Accept: 'application/vnd.api+json'
    }
  });
  if (!resp.ok) {
    throw new Error(`LemonSqueezy API HTTP ${resp.status}`);
  }
  const json = await resp.json();
  const list = Array.isArray(json.data) ? json.data : [];
  const records = list.map((item) => {
    const a = item.attributes || {};
    const status = String(a.status || '').toLowerCase();
    return {
      id: item.id,
      amountCents: Number(a.total_usd || a.total || 0),
      amountRefundedCents: Number(a.refunded_amount_usd || 0),
      currency: 'usd',
      createdUnix: Math.floor(Date.parse(a.created_at || 0) / 1000),
      livemode: a.test_mode !== true,
      paid: status === 'paid',
      status: status === 'paid' ? 'succeeded' : status,
      disputed: status === 'refunded' || status === 'fraudulent',
      payerHash: auditEngine.simpleHash(a.user_email || a.customer_id || item.id)
    };
  });
  const audit = auditEngine.auditTransactions(records, nowSec);
  return {
    isSandbox: false,
    provider: 'lemonsqueezy',
    projectName: projectName || 'Verified LemonSqueezy Project',
    domain: domain || '',
    ...audit
  };
}

async function main() {
  const args = parseArgs(process.argv);
  const provider = (args.provider || 'stripe').toLowerCase();
  const apiKey = args.key || process.env.PROOFMRR_API_KEY || '';
  const name = args.name || 'My Project';
  const domain = args.domain || '';

  const check = auditEngine.validateKeySafety(provider, apiKey);
  if (!check.ok) {
    console.error(JSON.stringify(check, null, 2));
    process.exit(1);
  }

  let receipt;
  if (check.isSandbox) {
    receipt = auditEngine.buildSandboxResult(name, domain);
  } else if (provider === 'lemonsqueezy') {
    receipt = await verifyLemonSqueezy(apiKey, name, domain);
  } else {
    const res = await auditEngine.verifyLiveInBrowser({ provider, apiKey, projectName: name, domain });
    if (!res.ok) {
      console.error(JSON.stringify(res, null, 2));
      process.exit(1);
    }
    receipt = res.receipt;
  }

  auditEngine.assertNoSecretLeak(receipt);
  console.log(JSON.stringify(receipt, null, 2));
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('cli_verify.mjs')) {
  main().catch((err) => {
    console.error('Verification failed:', err.message);
    process.exit(1);
  });
}
