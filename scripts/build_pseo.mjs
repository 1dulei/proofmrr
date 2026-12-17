#!/usr/bin/env node
// ProofMRR Programmatic SEO & AI Discovery Static Generator
// Builds: p/<id>.html (111 pages), p/index.html, sitemap.xml, robots.txt, llms.txt

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SITE_URL = 'https://1dulei.github.io/proofmrr';
const LASTMOD = '2026-12-17';

const CAT_LABELS = {
  ai_tool: { zh: 'AI 应用', en: 'AI Tools' },
  indie_saas: { zh: '独立软件', en: 'Indie SaaS' },
  paid_community: { zh: '付费社群', en: 'Paid Communities' },
  ecom_plugin: { zh: '电商工具', en: 'Ecommerce Tools' }
};

const MARKET_LABELS = {
  cn_outbound: { zh: '华语出海', en: 'Outbound' },
  global: { zh: '国际产品', en: 'Global' }
};

function loadProjects() {
  const ctx = { globalThis: {} };
  const code = fs.readFileSync(path.join(ROOT, 'data', 'projects.js'), 'utf8');
  vm.runInNewContext(code, ctx);
  return ctx.globalThis.PROOFMRR_DATA.projects;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtCompactUsd(n) {
  const v = Number(n || 0);
  if (v >= 1000000) return '$' + (v / 1000000).toFixed(1) + 'M';
  if (v >= 1000) return '$' + Math.round(v / 1000) + 'k';
  return '$' + Math.round(v);
}

function fmtRange(p) {
  if (p.verificationStatus === 'verified') return fmtCompactUsd(p.mrrPointUsd);
  return `${fmtCompactUsd(p.mrrLowUsd)}-${fmtCompactUsd(p.mrrHighUsd)}`;
}

function fmtArrRange(p) {
  if (p.verificationStatus === 'verified') return fmtCompactUsd(p.mrrPointUsd * 12);
  return `${fmtCompactUsd(p.mrrLowUsd * 12)}-${fmtCompactUsd(p.mrrHighUsd * 12)}`;
}

function getVerifyHint(stack) {
  const s = String(stack || '').toLowerCase();
  if (s === 'stripe') {
    return 'Stripe — 支持浏览器 CORS 直连只读密钥核验 (rk_live_*) / Browser CORS read-only supported';
  }
  if (s === 'whop') {
    return 'Whop — 支持浏览器 CORS 直连只读密钥核验 / Browser CORS read-only supported';
  }
  if (s === 'lemonsqueezy') {
    return 'LemonSqueezy — 支持本地 CLI 零上传核验 (node cli_verify.mjs) / Local CLI verification';
  }
  return `${stack} — 支持提交脱敏核验回执 / Sanitized verification receipt`;
}

function getPeers(project, allProjects) {
  const sameCat = allProjects.filter((x) => x.category === project.category && x.id !== project.id);
  const sorted = [...sameCat].sort((a, b) => {
    const da = Math.abs(Number(a.mrrPointUsd || 0) - Number(project.mrrPointUsd || 0));
    const db = Math.abs(Number(b.mrrPointUsd || 0) - Number(project.mrrPointUsd || 0));
    return da - db;
  });
  return sorted.slice(0, 6).sort((a, b) => Number(b.mrrPointUsd || 0) - Number(a.mrrPointUsd || 0));
}

function renderMasthead() {
  return `
  <header class="masthead">
    <div class="container masthead-inner">
      <div class="brand">
        <a href="../" class="brand-mark">ProofMRR</a>
        <span class="brand-sep" aria-hidden="true">/</span>
        <a href="./index.html" class="brand-desc">独立产品营收索引 · 111 项档案</a>
      </div>
      <div class="masthead-actions">
        <a href="../" class="btn-text">返回总榜</a>
        <button id="btn-theme-p" class="btn-icon" type="button" aria-label="Toggle Theme" title="切换明暗主题">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
          </svg>
        </button>
        <a href="../?claim=new" class="btn-accent">接入验资</a>
      </div>
    </div>
  </header>`;
}

function renderFooter() {
  return `
  <footer class="site-footer">
    <div class="container footer-inner">
      <span>ProofMRR · 公开估算条目基于公开定价与访问/成员区间折算，项目方可随时接入只读密钥覆盖或申请移除。</span>
      <div class="footer-links">
        <a href="../">总榜首页</a>
        <a href="./index.html">全部 111 项索引</a>
        <a href="../llms.txt">llms.txt</a>
        <a href="../sitemap.xml">Sitemap</a>
        <a href="https://github.com/1dulei/proofmrr" target="_blank" rel="noopener">GitHub</a>
      </div>
    </div>
  </footer>
  <script>
    (function () {
      var btn = document.getElementById('btn-theme-p');
      if (!btn) return;
      btn.addEventListener('click', function () {
        var dark = document.documentElement.getAttribute('data-theme') === 'dark';
        document.documentElement.setAttribute('data-theme', dark ? '' : 'dark');
      });
    })();
  </script>`;
}

function renderProjectPage(p, allProjects, catRankMap, marketRankMap) {
  const cat = CAT_LABELS[p.category] || { zh: p.category, en: p.category };
  const mkt = MARKET_LABELS[p.market] || { zh: p.market, en: p.market };
  const rangeStr = fmtRange(p);
  const arrStr = fmtArrRange(p);
  const isVer = p.verificationStatus === 'verified';
  const mom = Number(p.momentum30dPct || 0);
  const momText = (mom > 0 ? '+' : '') + mom.toFixed(1) + '%';
  const momClass = mom > 0 ? 'mom-pos' : (mom < 0 ? 'mom-neg' : 'mom-flat');
  const catRank = catRankMap.get(p.id);
  const mktRank = marketRankMap.get(p.id);
  const peers = getPeers(p, allProjects);
  const canonical = `${SITE_URL}/p/${p.id}.html`;
  const titleText = `${p.name} Revenue & MRR (${rangeStr}/mo) — 月营收与核验档案 | ProofMRR`;
  const descText = `${p.name} (${p.taglineEn}) 30-day revenue ${isVer ? 'verified' : 'estimate'}: ${rangeStr}/mo (${arrStr}/yr ARR). Pricing: ${p.pricingHintEn}. Payment stack: ${p.paymentStack}. ${p.estBasisEn}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: p.name,
        url: p.url,
        applicationCategory: cat.en,
        description: `${p.taglineEn} ${p.taglineZh}`,
        offers: {
          '@type': 'Offer',
          description: p.pricingHintEn
        }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'ProofMRR', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Directory', item: `${SITE_URL}/p/index.html` },
          { '@type': 'ListItem', position: 3, name: p.name, item: canonical }
        ]
      }
    ]
  };

  const peerRows = peers.map((peer, idx) => {
    const pMom = Number(peer.momentum30dPct || 0);
    const pMomCls = pMom > 0 ? 'mom-pos' : (pMom < 0 ? 'mom-neg' : 'mom-flat');
    const pMomTxt = (pMom > 0 ? '+' : '') + pMom.toFixed(1) + '%';
    const pRegion = peer.market === 'cn_outbound' ? 'CN' : 'GLB';
    return `
        <div class="ledger-row">
          <div class="col-rank">${String(idx + 1).padStart(2, '0')}</div>
          <div class="col-name">
            <div class="row-title-line">
              <a class="row-name" href="./${escapeHtml(peer.id)}.html">${escapeHtml(peer.name)}</a>
              <span class="micro-tag">${pRegion}</span>
            </div>
            <p class="row-desc">${escapeHtml(peer.taglineZh)} · ${escapeHtml(peer.taglineEn)}</p>
          </div>
          <div class="col-cat">${escapeHtml(cat.zh)}</div>
          <div class="col-mrr">${escapeHtml(fmtRange(peer))}<span class="mrr-unit">/月</span></div>
          <div class="col-mom ${pMomCls}">${escapeHtml(pMomTxt)}</div>
          <div class="col-status">
            <span class="status-stamp ${peer.verificationStatus === 'verified' ? 'verified' : 'est'}">${peer.verificationStatus === 'verified' ? '已核验' : '预估'}</span>
          </div>
        </div>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(titleText)}</title>
  <meta name="description" content="${escapeHtml(descText)}" />
  <link rel="canonical" href="${escapeHtml(canonical)}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(titleText)}" />
  <meta property="og:description" content="${escapeHtml(descText)}" />
  <meta property="og:url" content="${escapeHtml(canonical)}" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${escapeHtml(titleText)}" />
  <meta name="twitter:description" content="${escapeHtml(descText)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="../styles.css" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  ${renderMasthead()}
  <main class="container main-wrap">
    <nav class="dossier-crumb" aria-label="Breadcrumb">
      <a href="../">ProofMRR 首页</a>
      <span>/</span>
      <a href="./index.html">全部 111 项档案</a>
      <span>/</span>
      <span>${escapeHtml(p.name)}</span>
    </nav>

    <section class="dossier-header">
      <div class="dossier-title-row">
        <h1 class="dossier-title">${escapeHtml(p.name)}</h1>
        <span class="status-stamp ${isVer ? 'verified' : 'est'}">${isVer ? '已核验 · VERIFIED' : '公开预估 · EST.'}</span>
        <span class="micro-tag">${escapeHtml(mkt.zh)} / ${escapeHtml(mkt.en)}</span>
        <span class="micro-tag">${escapeHtml(cat.zh)} / ${escapeHtml(cat.en)}</span>
      </div>
      <p class="dossier-tagline">${escapeHtml(p.taglineZh)}</p>
      <p class="dossier-tagline-sub">${escapeHtml(p.taglineEn)}</p>
    </section>

    <section class="dossier-metrics" aria-label="Revenue Metrics">
      <div class="dossier-metric">
        <span class="dossier-metric-label">30-Day Revenue / 月营收 (MRR)</span>
        <span class="dossier-metric-val">${escapeHtml(rangeStr)}/mo</span>
        <span class="dossier-metric-sub">${isVer ? '只读接口实测核验' : '公开区间折算 (待认领)'}</span>
      </div>
      <div class="dossier-metric">
        <span class="dossier-metric-label">Annualized Run Rate / 年化折算 (ARR)</span>
        <span class="dossier-metric-val">${escapeHtml(arrStr)}/yr</span>
        <span class="dossier-metric-sub">按 12 个月当期月营收折算</span>
      </div>
      <div class="dossier-metric">
        <span class="dossier-metric-label">30-Day Change / 近 30 日变化</span>
        <span class="dossier-metric-val ${momClass}">${escapeHtml(momText)}</span>
        <span class="dossier-metric-sub">最近同步：${escapeHtml(String(p.lastSyncedAt || '').slice(0, 10))}</span>
      </div>
      <div class="dossier-metric">
        <span class="dossier-metric-label">Public Pricing / 公开定价</span>
        <span class="dossier-metric-val" style="font-size:16px">${escapeHtml(p.pricingHintEn)}</span>
        <span class="dossier-metric-sub">${escapeHtml(p.pricingHintZh)}</span>
      </div>
      <div class="dossier-metric">
        <span class="dossier-metric-label">Payment Stack / 收款基础设施</span>
        <span class="dossier-metric-val" style="font-size:16px">${escapeHtml(p.paymentStack)}</span>
        <span class="dossier-metric-sub">${escapeHtml(getVerifyHint(p.paymentStack))}</span>
      </div>
      <div class="dossier-metric">
        <span class="dossier-metric-label">Index Rank / 赛道与分区排位</span>
        <span class="dossier-metric-val" style="font-size:16px">#${catRank.rank} / ${catRank.total}</span>
        <span class="dossier-metric-sub">${escapeHtml(cat.zh)} · ${escapeHtml(mkt.zh)}第 ${mktRank.rank}/${mktRank.total} 位</span>
      </div>
    </section>

    <section class="dossier-panel">
      <h2>估算口径与号主认领 / Methodology &amp; Founder Verification</h2>
      <p><strong>中文口径：</strong>${escapeHtml(p.estBasisZh)}</p>
      <p><strong>English Basis:</strong> ${escapeHtml(p.estBasisEn)}</p>
      <p>若您是 <strong>${escapeHtml(p.name)}</strong> 的创始人或团队成员，可在浏览器本地通过只读 API 密钥 30 秒完成净营收核验（密钥仅在浏览器内存中使用，不上传第三方服务器、不写入缓存），即可将状态更新为「已核验」并下载 2400x1260 核验凭证；如认为区间有误或希望下架，亦可一键申请修正或移除。</p>
      <div class="dossier-actions">
        <a class="btn-accent" href="../?claim=${escapeHtml(p.id)}">认领并接入 30 秒只读核验 (中文)</a>
        <a class="btn-outline" href="../?claim=${escapeHtml(p.id)}&amp;lang=en">Claim &amp; Verify in 30s (EN)</a>
        <a class="btn-outline" href="../?correct=${escapeHtml(p.id)}&amp;lang=en">修正估算或申请移除 / Opt Out</a>
        <a class="btn-outline" href="${escapeHtml(p.url)}" target="_blank" rel="noopener">访问官网 ↗</a>
      </div>
    </section>

    <section aria-label="Category Peer Benchmarks">
      <h2 class="dir-section-title">同赛道相近体量对标 (${escapeHtml(cat.zh)} / ${escapeHtml(cat.en)} Peers)</h2>
      <div class="ledger-wrap">
        <div class="ledger-head">
          <div class="col-rank">#</div>
          <div class="col-name">项目</div>
          <div class="col-cat">类别</div>
          <div class="col-mrr">月营收 (30日)</div>
          <div class="col-mom">30日变化</div>
          <div class="col-status">状态</div>
        </div>
        <div class="ledger-body">
          ${peerRows}
        </div>
      </div>
    </section>
  </main>
  ${renderFooter()}
</body>
</html>
`;
}

function renderDirectoryIndex(projects) {
  const groups = ['ai_tool', 'indie_saas', 'paid_community', 'ecom_plugin'];
  const sections = groups.map((catKey) => {
    const cat = CAT_LABELS[catKey];
    const items = projects
      .filter((p) => p.category === catKey)
      .sort((a, b) => Number(b.mrrPointUsd || 0) - Number(a.mrrPointUsd || 0));

    const cards = items.map((p) => `
      <a class="dir-item" href="./${escapeHtml(p.id)}.html">
        <div class="dir-item-top">
          <span class="dir-item-name">${escapeHtml(p.name)}</span>
          <span class="dir-item-mrr">${escapeHtml(fmtRange(p))}/mo</span>
        </div>
        <p class="dir-item-desc">${escapeHtml(p.taglineZh)} · ${escapeHtml(p.taglineEn)}</p>
      </a>`).join('');

    return `
    <section class="dir-section">
      <h2 class="dir-section-title">${escapeHtml(cat.zh)} / ${escapeHtml(cat.en)} (${items.length})</h2>
      <div class="dir-grid">${cards}</div>
    </section>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>All ${projects.length} Independent Software &amp; Community Revenue Profiles — ProofMRR Directory</title>
  <meta name="description" content="Complete crawlable directory of ${projects.length} global and outbound AI tools, indie SaaS products, ecommerce apps, and paid communities indexed on ProofMRR." />
  <link rel="canonical" href="${SITE_URL}/p/index.html" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="../styles.css" />
</head>
<body>
  ${renderMasthead()}
  <main class="container main-wrap">
    <section class="hero-stage">
      <div class="hero-eyebrow">COMPLETE STATIC REVENUE DIRECTORY</div>
      <h1 class="hero-title">全部 ${projects.length} 个独立软件与付费社群营收档案。</h1>
      <p class="hero-lead">按赛道分类收录全部国际与华语出海产品独立档案页。每项均列明公开折算口径、收款栈与同赛道对标，项目方可随时接入只读密钥核验或申请修正。</p>
    </section>
    ${sections}
  </main>
  ${renderFooter()}
</body>
</html>
`;
}

function buildSitemap(projects) {
  const urls = [
    { loc: `${SITE_URL}/`, priority: '1.0' },
    { loc: `${SITE_URL}/p/index.html`, priority: '0.9' },
    ...projects.map((p) => ({ loc: `${SITE_URL}/p/${p.id}.html`, priority: '0.8' }))
  ];
  const entries = urls.map((u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <priority>${u.priority}</priority>
  </url>`).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

function buildLlmsTxt(projects) {
  const lines = [
    '# ProofMRR — Independent Software & Community Revenue Index',
    '',
    `> Live site: ${SITE_URL}/`,
    `> Full HTML Directory: ${SITE_URL}/p/index.html`,
    '> Source repository: https://github.com/1dulei/proofmrr',
    '',
    '## Summary',
    `ProofMRR is an open-source, bilingual (English / Chinese) revenue index tracking ${projects.length} independent software products, outbound AI tools, ecommerce apps, and paid communities.`,
    'Revenue verification runs strictly client-side via direct browser CORS calls to Stripe (`rk_live_*` restricted read-only keys) and Whop, or via a local zero-upload Node.js CLI for LemonSqueezy. API keys are never persisted or transmitted to third-party servers.',
    '',
    '## Indexed Projects (111 Profiles)',
    ''
  ];

  const sorted = [...projects].sort((a, b) => Number(b.mrrPointUsd || 0) - Number(a.mrrPointUsd || 0));
  for (const p of sorted) {
    const status = p.verificationStatus === 'verified' ? 'Verified' : 'Estimated';
    lines.push(`- [${p.name}](${SITE_URL}/p/${p.id}.html): ${fmtRange(p)}/mo (${status}, 30d ${p.momentum30dPct >= 0 ? '+' : ''}${p.momentum30dPct}%, ${p.paymentStack}) — ${p.taglineEn}`);
  }
  lines.push('');
  return lines.join('\n');
}

function main() {
  const projects = loadProjects();
  const outDir = path.join(ROOT, 'p');
  fs.mkdirSync(outDir, { recursive: true });

  // Clean stale HTML files in p/ before regenerating
  for (const file of fs.readdirSync(outDir)) {
    if (file.endsWith('.html')) {
      fs.unlinkSync(path.join(outDir, file));
    }
  }

  // Compute category & market rankings
  const catRankMap = new Map();
  const marketRankMap = new Map();

  for (const catKey of Object.keys(CAT_LABELS)) {
    const grp = projects.filter((p) => p.category === catKey).sort((a, b) => Number(b.mrrPointUsd || 0) - Number(a.mrrPointUsd || 0));
    grp.forEach((p, i) => catRankMap.set(p.id, { rank: i + 1, total: grp.length }));
  }
  for (const mktKey of Object.keys(MARKET_LABELS)) {
    const grp = projects.filter((p) => p.market === mktKey).sort((a, b) => Number(b.mrrPointUsd || 0) - Number(a.mrrPointUsd || 0));
    grp.forEach((p, i) => marketRankMap.set(p.id, { rank: i + 1, total: grp.length }));
  }

  for (const p of projects) {
    const html = renderProjectPage(p, projects, catRankMap, marketRankMap);
    fs.writeFileSync(path.join(outDir, `${p.id}.html`), html, 'utf8');
  }

  fs.writeFileSync(path.join(outDir, 'index.html'), renderDirectoryIndex(projects), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), buildSitemap(projects), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`, 'utf8');
  fs.writeFileSync(path.join(ROOT, 'llms.txt'), buildLlmsTxt(projects), 'utf8');

  console.log(`Generated ${projects.length} project profiles in p/, plus p/index.html, sitemap.xml (${projects.length + 2} URLs), robots.txt, and llms.txt.`);
}

main();
