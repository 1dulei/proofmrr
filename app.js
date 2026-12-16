// ProofMRR (真金榜) — Main Frontend Controller
// Zero API key storage: read-only keys stay strictly in-memory during verification and are never persisted.
(function () {
  const DATA = window.PROOFMRR_DATA || { projects: [] };
  const MON = window.PROOFMRR_MONETIZATION || {};
  const AUDIT = window.PROOFMRR_AUDIT;
  const BRAG = window.PROOFMRR_BRAG;

  const state = {
    lang: 'zh',
    tab: 'all',
    cat: 'all',
    search: '',
    sort: 'default',
    lastReceipt: null
  };

  const I18N = {
    zh: {
      subtitle: '防 P 图造假的出海与搞钱生态真金验资榜 · 只认账单不听故事',
      btnSponsor: '🔥 抢早鸟赞助位 ($99/月)',
      btnVerify: '⚡ 30秒只读验真上榜',
      statTracked: '已收录标的',
      statGlobal: '国际榜 / 华语出海',
      statVerified: '官方验真项目',
      statSecurity: '密钥安全承诺',
      statZeroStorage: '浏览器直连 · 零留存',
      heroNote: '默认按「🔥 近 30 天活水增速 + 验真权重」排序；超过 30 天未同步自动降权标灰防僵尸。公开估算项均透明标明推算口径，欢迎号主 30 秒认领验真或申诉修正。',
      tabs: {
        all: '🔥 全部总榜',
        cn_outbound: '🇨🇳 华语出海榜',
        global: '🌍 Global 国际榜',
        verified: '👑 官方已验真',
        momentum: '🚀 30天黑马增速',
        offers: '💰 可收购标的'
      },
      cats: {
        all: '全部赛道',
        ai_tool: 'AI 工具 / Agent',
        paid_community: '付费搞钱社群',
        ecom_plugin: '电商与插件',
        indie_saas: '独立 SaaS'
      },
      searchPlaceholder: '搜索项目名 / 赛道 / 收款栈...',
      staleLegend: '⏸️ 超 30 天未同步自动降权标灰',
      resultCount: (n) => `当前展示 ${n} 个真实项目`,
      verifiedBadge: '👑 官方已验真',
      showcaseBadge: '👑 001号创世实况',
      estBadge: '📊 公开信号预估（未验真）',
      staleBadge: '⏸️ 超30天未同步',
      offerBadge: '💰 接受收购询价',
      claimBtn: '⚡ 我是号主：30秒验真点亮皇冠',
      viewCardBtn: '👑 查看防伪战绩卡',
      visitSite: '访问官网 ↗',
      correctLink: '修正估算 / 申诉隐藏',
      emptyList: '没有找到匹配的项目，试试切换赛道或清空搜索词。'
    },
    en: {
      subtitle: 'Verified Startup & Creator Revenue Leaderboard · Zero Fake Screenshots',
      btnSponsor: '🔥 Book Early-Bird Sponsor ($99/mo)',
      btnVerify: '⚡ Verify via Read-Only API (30s)',
      statTracked: 'Tracked Projects',
      statGlobal: 'Global / CN Outbound',
      statVerified: 'API Verified',
      statSecurity: 'Key Security',
      statZeroStorage: 'In-Browser · Zero Storage',
      heroNote: 'Default ranking prioritizes 30-day live momentum & verified status; projects unsynced >30 days are auto-demoted as Stale. Every estimate shows its transparent public formula.',
      tabs: {
        all: '🔥 All Projects',
        cn_outbound: '🇨🇳 CN Outbound',
        global: '🌍 Global',
        verified: '👑 API Verified',
        momentum: '🚀 Top 30D Momentum',
        offers: '💰 Open to Offers'
      },
      cats: {
        all: 'All Categories',
        ai_tool: 'AI Tools / Agents',
        paid_community: 'Paid Communities',
        ecom_plugin: 'Ecom & Plugins',
        indie_saas: 'Indie SaaS'
      },
      searchPlaceholder: 'Search startup, category, or stack...',
      staleLegend: '⏸️ Unsynced >30d auto-demoted',
      resultCount: (n) => `Showing ${n} live projects`,
      verifiedBadge: '👑 API Verified',
      showcaseBadge: '👑 #001 Founding Live',
      estBadge: '📊 Public Signal Estimate',
      staleBadge: '⏸️ Stale (>30d)',
      offerBadge: '💰 Open to Offers',
      claimBtn: '⚡ Founder? Verify in 30s',
      viewCardBtn: '👑 View Brag Card',
      visitSite: 'Visit Site ↗',
      correctLink: 'Correct Estimate / Opt-Out',
      emptyList: 'No matching projects. Try switching filters or clearing search.'
    }
  };

  function fmtCompactUsd(n) {
    const v = Number(n || 0);
    if (v >= 1000000) return '$' + (v / 1000000).toFixed(1) + 'M';
    if (v >= 1000) return '$' + Math.round(v / 1000) + 'k';
    return '$' + Math.round(v);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderSponsorCardHtml(slot) {
    const isZh = state.lang === 'zh';
    const badge = isZh ? slot.badgeZh : slot.badgeEn;
    const name = isZh && slot.nameZh ? slot.nameZh : slot.name;
    const desc = isZh ? slot.descZh : slot.descEn;
    const cta = isZh ? slot.ctaZh : slot.ctaEn;

    if (slot.isOpenSlot) {
      return `
        <div class="sponsor-card open-slot">
          <span class="sponsor-badge">${escapeHtml(badge)}</span>
          <div class="sponsor-name">${escapeHtml(name)}</div>
          <p class="sponsor-desc">${escapeHtml(desc)}</p>
          <button class="btn btn-gold-outline btn-sm" data-open-sponsor="true" type="button">${escapeHtml(cta)}</button>
        </div>
      `;
    }
    return `
      <div class="sponsor-card">
        <span class="sponsor-badge">${escapeHtml(badge)}</span>
        <div class="sponsor-name">${escapeHtml(name)}</div>
        <p class="sponsor-desc">${escapeHtml(desc)}</p>
        <a class="btn btn-ghost btn-sm" href="${escapeHtml(slot.url)}" target="_blank" rel="noopener">${escapeHtml(cta)}</a>
      </div>
    `;
  }

  function renderRails() {
    const sc = MON.sponsorConfig || { leftRailSlots: [], rightRailSlots: [] };
    const leftHtml = (sc.leftRailSlots || []).map(renderSponsorCardHtml).join('');
    const rightHtml = (sc.rightRailSlots || []).map(renderSponsorCardHtml).join('');
    document.getElementById('left-rail').innerHTML = leftHtml;
    document.getElementById('right-rail').innerHTML = rightHtml;
    document.getElementById('mobile-sponsor-strip').innerHTML = leftHtml + rightHtml;

    document.querySelectorAll('[data-open-sponsor="true"]').forEach((btn) => {
      btn.addEventListener('click', openSponsorModal);
    });
  }

  function applyI18nStatic() {
    const t = I18N[state.lang];
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    document.getElementById('hero-subtitle').textContent = t.subtitle;
    document.getElementById('btn-book-sponsor').textContent = t.btnSponsor;
    document.getElementById('btn-open-verify').textContent = t.btnVerify;
    document.getElementById('hero-note').textContent = t.heroNote;
    document.getElementById('search-input').placeholder = t.searchPlaceholder;
    document.getElementById('stale-legend').textContent = t.staleLegend;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (t[key]) el.textContent = t[key];
    });

    document.querySelectorAll('#market-tabs .tab-btn').forEach((btn) => {
      const k = btn.getAttribute('data-tab');
      if (t.tabs[k]) btn.textContent = t.tabs[k];
    });
    document.querySelectorAll('#category-pills .pill').forEach((btn) => {
      const k = btn.getAttribute('data-cat');
      if (t.cats[k]) btn.textContent = t.cats[k];
    });

    const sortSel = document.getElementById('sort-select');
    sortSel.options[0].textContent = state.lang === 'zh' ? '排序：活水增速 + 验真优先' : 'Sort: Live Momentum + Verified';
    sortSel.options[1].textContent = state.lang === 'zh' ? '排序：月收入从高到低' : 'Sort: Est./Verified MRR High→Low';
    sortSel.options[2].textContent = state.lang === 'zh' ? '排序：30天增速从高到低' : 'Sort: 30D Momentum High→Low';
  }

  function updateHeroCounters() {
    const all = DATA.projects || [];
    const globalCount = all.filter((p) => p.market === 'global').length;
    const cnCount = all.filter((p) => p.market === 'cn_outbound').length;
    const verCount = all.filter((p) => p.verificationStatus === 'verified').length;
    document.getElementById('stat-total').textContent = String(all.length);
    document.getElementById('stat-split').textContent = `${globalCount} / ${cnCount}`;
    document.getElementById('stat-verified').textContent = String(verCount);
  }

  function getFilteredProjects() {
    const all = DATA.projects || [];
    const q = state.search.trim().toLowerCase();

    let list = all.filter((p) => {
      if (state.tab === 'global' && p.market !== 'global') return false;
      if (state.tab === 'cn_outbound' && p.market !== 'cn_outbound') return false;
      if (state.tab === 'verified' && p.verificationStatus !== 'verified') return false;
      if (state.tab === 'momentum' && Number(p.momentum30dPct || 0) < 15) return false;
      if (state.tab === 'offers' && !p.openToOffers) return false;
      if (state.cat !== 'all' && p.category !== state.cat) return false;
      if (q) {
        const hay = `${p.name} ${p.taglineEn} ${p.taglineZh} ${p.paymentStack} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const nowMs = Date.now();
    if (state.sort === 'mrr_desc') {
      list = [...list].sort((a, b) => Number(b.mrrPointUsd || 0) - Number(a.mrrPointUsd || 0));
    } else if (state.sort === 'momentum_desc') {
      list = [...list].sort((a, b) => Number(b.momentum30dPct || 0) - Number(a.momentum30dPct || 0));
    } else {
      list = AUDIT.sortProjectsDefault(list, nowMs);
    }
    return list;
  }

  function renderBoard() {
    const t = I18N[state.lang];
    const isZh = state.lang === 'zh';
    const list = getFilteredProjects();
    const nowMs = Date.now();

    document.getElementById('result-count').textContent = t.resultCount(list.length);
    const container = document.getElementById('project-list');

    if (list.length === 0) {
      container.innerHTML = `<div class="empty-preview">${escapeHtml(t.emptyList)}</div>`;
      return;
    }

    const affMap = MON.affiliateStacks || {};
    container.innerHTML = list.map((p, idx) => {
      const rank = idx + 1;
      const stale = AUDIT.isProjectStale(p.lastSyncedAt, nowMs);
      const isVer = p.verificationStatus === 'verified';
      const tagline = isZh ? p.taglineZh : p.taglineEn;
      const basis = isZh ? p.estBasisZh : p.estBasisEn;
      const pricingHint = isZh ? p.pricingHintZh : p.pricingHintEn;
      const mom = Number(p.momentum30dPct || 0);
      const momClass = mom > 0 ? 'mom-up' : (mom < 0 ? 'mom-down' : 'mom-flat');
      const momText = (mom > 0 ? '+' : '') + mom.toFixed(1) + '% / 30d';

      const mrrDisplay = isVer
        ? `${fmtCompactUsd(p.mrrPointUsd)}/mo`
        : `${fmtCompactUsd(p.mrrLowUsd)} – ${fmtCompactUsd(p.mrrHighUsd)}/mo`;

      const statusBadge = isVer
        ? `<span class="badge badge-verified">${escapeHtml(p.isFoundingShowcase ? t.showcaseBadge : t.verifiedBadge)}</span>`
        : `<span class="badge badge-est">${escapeHtml(t.estBadge)}</span>`;

      const marketBadge = p.market === 'cn_outbound'
        ? `<span class="badge badge-market">🇨🇳 ${isZh ? '华语出海' : 'CN Outbound'}</span>`
        : `<span class="badge badge-market">🌍 Global</span>`;

      const aff = affMap[p.paymentStack];
      const affLink = aff
        ? `<a class="text-link" href="${escapeHtml(aff.url)}" target="_blank" rel="noopener">${escapeHtml(isZh ? aff.labelZh : aff.labelEn)}</a>`
        : '';

      return `
        <article class="project-card ${isVer ? 'is-verified' : ''} ${stale ? 'is-stale' : ''}" data-id="${escapeHtml(p.id)}">
          <div class="rank-num ${rank <= 3 ? 'top3' : ''}">#${rank}</div>
          <div>
            <div class="proj-head">
              <a class="proj-name" href="${escapeHtml(p.url)}" target="_blank" rel="noopener">${escapeHtml(p.name)}</a>
              ${statusBadge}
              ${marketBadge}
              ${stale ? `<span class="badge badge-stale">${escapeHtml(t.staleBadge)}</span>` : ''}
              ${p.openToOffers ? `<span class="badge badge-offer">${escapeHtml(t.offerBadge)}</span>` : ''}
            </div>
            <p class="proj-tagline">${escapeHtml(tagline)}</p>
            <div class="proj-basis">${escapeHtml(pricingHint)} · ${escapeHtml(basis)}</div>
            <div class="proj-foot-links">
              <a class="text-link" href="${escapeHtml(p.url)}" target="_blank" rel="noopener">${escapeHtml(t.visitSite)}</a>
              ${affLink}
              <button class="text-link" data-correct-id="${escapeHtml(p.id)}" type="button">${escapeHtml(t.correctLink)}</button>
            </div>
          </div>
          <div class="proj-metrics">
            <div class="mrr-val ${isVer ? 'verified' : ''}">${escapeHtml(mrrDisplay)}</div>
            <span class="mom-chip ${momClass}">${escapeHtml(momText)}</span>
            <button class="btn ${isVer ? 'btn-ghost' : 'btn-gold-outline'} btn-sm" data-claim-id="${escapeHtml(p.id)}" type="button">
              ${escapeHtml(isVer ? t.viewCardBtn : t.claimBtn)}
            </button>
          </div>
        </article>
      `;
    }).join('');

    container.querySelectorAll('[data-claim-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const proj = (DATA.projects || []).find((x) => x.id === btn.getAttribute('data-claim-id'));
        openVerifyModal(proj);
      });
    });

    container.querySelectorAll('[data-correct-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const proj = (DATA.projects || []).find((x) => x.id === btn.getAttribute('data-correct-id'));
        openCorrectModal(proj);
      });
    });
  }

  function updateProviderGuide() {
    const p = document.getElementById('v-provider').value;
    const isZh = state.lang === 'zh';
    const box = document.getElementById('provider-guide');
    if (p === 'stripe') {
      box.innerHTML = isZh
        ? '<strong>Stripe 15 秒只读步骤：</strong>登录 Stripe Dashboard → Developers → API keys → Create restricted key → 仅勾选 <code>Charges: Read</code> → 复制 <code>rk_live_...</code>（绝不接受 sk_* 写密钥）。'
        : '<strong>Stripe 15s Guide:</strong> Stripe Dashboard → Developers → API keys → Create restricted key → enable ONLY <code>Charges: Read</code> → paste <code>rk_live_...</code>.';
    } else if (p === 'whop') {
      box.innerHTML = isZh
        ? '<strong>Whop 15 秒只读步骤：</strong>登录 Whop Dashboard → Developer → API Keys → 创建只读 Key（Payments Read）→ 直接在浏览器核验近 30 天净收入。'
        : '<strong>Whop 15s Guide:</strong> Whop Dashboard → Developer → API Keys → create a Read-Only key with Payments Read scope.';
    } else {
      box.innerHTML = isZh
        ? '<strong>LemonSqueezy 本地零泄密验真：</strong>因官方 API 拒绝浏览器跨域（我们绝不使用不安全的第三方转发代理），请在本地终端运行：<br /><code>node cli_verify.mjs --provider lemonsqueezy --key YOUR_KEY --name "项目名"</code>'
        : '<strong>LemonSqueezy Local Zero-Leak CLI:</strong> LemonSqueezy blocks browser CORS (we never route keys through third-party proxies). Run locally:<br /><code>node cli_verify.mjs --provider lemonsqueezy --key YOUR_KEY --name "App"</code>';
    }
  }

  function openVerifyModal(project) {
    document.getElementById('verify-modal').classList.remove('hidden');
    document.getElementById('verify-error').classList.add('hidden');
    if (project) {
      document.getElementById('v-project-name').value = project.name || '';
      document.getElementById('v-domain').value = (project.url || '').replace(/^https?:\/\//, '');
      const stack = String(project.paymentStack || 'stripe').toLowerCase();
      if (['stripe', 'whop', 'lemonsqueezy'].includes(stack)) {
        document.getElementById('v-provider').value = stack;
      }
      if (project.verificationStatus === 'verified') {
        const showcaseReceipt = {
          isSandbox: false,
          provider: String(project.paymentStack || 'shopify').toLowerCase(),
          projectName: project.name,
          domain: (project.url || '').replace(/^https?:\/\//, ''),
          net30dUsd: project.mrrPointUsd,
          prev30dUsd: 0,
          momentum30dPct: project.momentum30dPct,
          momentumLabel: 'LIVE #001',
          validTxCount30d: 0,
          filteredOutCount: 0,
          refundedDeductedUsd: 0,
          uniquePayers30d: 0,
          concentrationWarning: false,
          payerHealthTier: 'Founding Launch Showcase',
          payerHealthTierZh: '001号创世透明示范',
          auditedAt: project.lastSyncedAt,
          auditFingerprint: 'PMRR-FOUNDING01'
        };
        showVerificationSuccess(showcaseReceipt);
      }
    }
    updateProviderGuide();
  }

  function showVerificationSuccess(receipt) {
    state.lastReceipt = receipt;
    document.getElementById('verify-empty-state').classList.add('hidden');
    document.getElementById('verify-success-state').classList.remove('hidden');

    const isZh = state.lang === 'zh';
    document.getElementById('audit-summary').innerHTML = `
      <div class="audit-kpi">
        <span>${isZh ? '30天反注水净收入' : '30D Net Revenue'}</span>
        <strong style="color:var(--gold)">${BRAG.fmtUsd(receipt.net30dUsd)}</strong>
      </div>
      <div class="audit-kpi">
        <span>${isZh ? '30天活水增速' : '30D Momentum'}</span>
        <strong style="color:var(--emerald)">${escapeHtml(receipt.momentumLabel)}</strong>
      </div>
      <div class="audit-kpi">
        <span>${isZh ? '已过滤测试/无效单' : 'Filtered Wash/Test Tx'}</span>
        <strong>${receipt.filteredOutCount} · ${escapeHtml(isZh ? receipt.payerHealthTierZh : receipt.payerHealthTier)}</strong>
      </div>
    `;

    const canvas = document.getElementById('brag-canvas');
    BRAG.renderBragCard(canvas, receipt, state.lang);
  }

  async function runVerification(useSandbox) {
    const errEl = document.getElementById('verify-error');
    errEl.classList.add('hidden');

    const provider = document.getElementById('v-provider').value;
    const projectName = document.getElementById('v-project-name').value.trim() || 'Demo AI Startup';
    const domain = document.getElementById('v-domain').value.trim() || 'my-startup.ai';
    const keyInput = document.getElementById('v-api-key');
    const apiKey = useSandbox ? AUDIT.SANDBOX_DEMO_KEY : keyInput.value.trim();

    const res = await AUDIT.verifyLiveInBrowser({ provider, apiKey, projectName, domain });
    // Immediately clear password field from DOM after live run for zero lingering secrets
    if (!useSandbox) keyInput.value = '';

    if (!res.ok) {
      errEl.textContent = state.lang === 'zh' ? (res.messageZh || res.messageEn) : (res.messageEn || res.messageZh);
      errEl.classList.remove('hidden');
      return;
    }
    showVerificationSuccess(res.receipt);
  }

  function openSponsorModal() {
    const isZh = state.lang === 'zh';
    const sc = MON.sponsorConfig || {};
    const b = MON.brand || {};
    document.getElementById('sponsor-modal-title').textContent = isZh
      ? '🔥 抢占 ProofMRR · 真金榜早鸟黄金赞助位'
      : '🔥 Book an Early-Bird Sponsor Slot on ProofMRR';

    const subject = encodeURIComponent('[ProofMRR Sponsor] Reserve $99/mo Early-Bird Slot');
    const body = encodeURIComponent('Hi ProofMRR Team,\n\nI would like to reserve an Early-Bird Sponsor Slot ($99/mo).\nProduct Name:\nWebsite URL:\nOne-line Pitch:\n');

    document.getElementById('sponsor-modal-body').innerHTML = isZh ? `
      <p style="margin-top:0;color:#cbd5e1">你的产品卡片将常驻 <strong>ProofMRR · 真金榜</strong> 桌面端左右黄金侧栏及移动端顶部横幅，中英双语榜同步轮播展示。</p>
      <div class="guide-box" style="margin-bottom:14px">
        <div>🎯 <strong>核心受众：</strong>自带 Stripe/Whop/Shopify 收款账户的独立开发者、AI 创业者、出海团队与付费社群主理人</div>
        <div>💰 <strong>首发早鸟价：</strong><strong style="color:var(--gold)">$99 / 月</strong>（满 20 席恢复原价 $${sc.regularPriceUsd || 299}/月，当前剩余 ${sc.remainingSlots || 17}/${sc.totalSlots || 20} 席）</div>
        <div>💳 <strong>收款方式：</strong>PayPal 直付（<code>${escapeHtml(b.paypalEmail)}</code>）或邮件确认后 2 小时内上线</div>
      </div>
      <div class="verify-actions">
        <a class="btn btn-primary" href="mailto:${escapeHtml(b.contactEmail)}?subject=${subject}&body=${body}">📧 一键发邮件锁定早鸟位</a>
        <a class="btn btn-gold-outline" href="https://github.com/${escapeHtml(b.repoSlug)}/issues/new?title=${subject}" target="_blank" rel="noopener">GitHub 快速登记</a>
      </div>
    ` : `
      <p style="margin-top:0;color:#cbd5e1">Get pinned in the Times-Square left & right sponsor rails across both our Global English and Chinese Outbound leaderboards.</p>
      <div class="guide-box" style="margin-bottom:14px">
        <div>🎯 <strong>Audience:</strong> Revenue-focused indie hackers, AI founders, SaaS operators & Whop community builders</div>
        <div>💰 <strong>Early-Bird Rate:</strong> <strong style="color:var(--gold)">$${sc.earlyBirdPriceUsd || 99}/month</strong> (Regular $${sc.regularPriceUsd || 299}/mo · ${sc.remainingSlots || 17}/${sc.totalSlots || 20} slots left)</div>
        <div>💳 <strong>Payment:</strong> Direct PayPal (<code>${escapeHtml(b.paypalEmail)}</code>) — live within 2 hours</div>
      </div>
      <div class="verify-actions">
        <a class="btn btn-primary" href="mailto:${escapeHtml(b.contactEmail)}?subject=${subject}&body=${body}">📧 Book Early-Bird Slot via Email</a>
        <a class="btn btn-gold-outline" href="https://github.com/${escapeHtml(b.repoSlug)}/issues/new?title=${subject}" target="_blank" rel="noopener">Reserve via GitHub</a>
      </div>
    `;
    document.getElementById('sponsor-modal').classList.remove('hidden');
  }

  function openCorrectModal(project) {
    if (!project) return;
    const isZh = state.lang === 'zh';
    const b = MON.brand || {};
    const subj = encodeURIComponent(`[ProofMRR Correction/Opt-Out] ${project.name} (${project.id})`);
    const body = encodeURIComponent(`Project: ${project.name}\nRequest Type: (Correct Public Estimate / Remove Listing)\nPublic Evidence URL or Notes:\n`);
    document.getElementById('correct-modal-title').textContent = isZh
      ? `📝 修正估算 / 申诉隐藏：${project.name}`
      : `📝 Correct Estimate / Opt-Out: ${project.name}`;

    document.getElementById('correct-modal-body').innerHTML = isZh ? `
      <p style="margin-top:0;color:#cbd5e1">我们绝不伪造数据，也绝不强行展示任何创始人的非公开信息。当前估算依据为：</p>
      <div class="guide-box" style="margin-bottom:14px">${escapeHtml(project.estBasisZh)}</div>
      <div class="verify-actions">
        <button class="btn btn-primary" id="btn-jump-verify" type="button">⚡ 改为 30 秒只读 API 验真覆盖</button>
        <a class="btn btn-ghost" href="mailto:${escapeHtml(b.contactEmail)}?subject=${subj}&body=${body}">📧 发邮件修正或申请隐藏</a>
      </div>
    ` : `
      <p style="margin-top:0;color:#cbd5e1">We never fabricate private revenue. Current public signal basis:</p>
      <div class="guide-box" style="margin-bottom:14px">${escapeHtml(project.estBasisEn)}</div>
      <div class="verify-actions">
        <button class="btn btn-primary" id="btn-jump-verify" type="button">⚡ Override with 30s Read-Only API Verification</button>
        <a class="btn btn-ghost" href="mailto:${escapeHtml(b.contactEmail)}?subject=${subj}&body=${body}">📧 Email Correction / Removal Request</a>
      </div>
    `;

    document.getElementById('correct-modal').classList.remove('hidden');
    document.getElementById('btn-jump-verify').addEventListener('click', () => {
      document.getElementById('correct-modal').classList.add('hidden');
      openVerifyModal(project);
    });
  }

  function bindEvents() {
    document.getElementById('btn-lang').addEventListener('click', () => {
      state.lang = state.lang === 'zh' ? 'en' : 'zh';
      applyI18nStatic();
      renderRails();
      renderBoard();
      if (state.lastReceipt) {
        BRAG.renderBragCard(document.getElementById('brag-canvas'), state.lastReceipt, state.lang);
      }
    });

    document.getElementById('btn-book-sponsor').addEventListener('click', openSponsorModal);
    document.getElementById('btn-open-verify').addEventListener('click', () => openVerifyModal(null));
    document.getElementById('v-provider').addEventListener('change', updateProviderGuide);
    document.getElementById('btn-run-verify').addEventListener('click', () => runVerification(false));
    document.getElementById('btn-run-sandbox').addEventListener('click', () => runVerification(true));

    document.querySelectorAll('.modal-close').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-close');
        document.getElementById(id).classList.add('hidden');
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', (e) => {
        if (e.target === bg) bg.classList.add('hidden');
      });
    });

    document.querySelectorAll('#market-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#market-tabs .tab-btn').forEach((x) => x.classList.remove('active'));
        btn.classList.add('active');
        state.tab = btn.getAttribute('data-tab');
        renderBoard();
      });
    });

    document.querySelectorAll('#category-pills .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#category-pills .pill').forEach((x) => x.classList.remove('active'));
        btn.classList.add('active');
        state.cat = btn.getAttribute('data-cat');
        renderBoard();
      });
    });

    document.getElementById('search-input').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderBoard();
    });

    document.getElementById('sort-select').addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderBoard();
    });

    document.getElementById('btn-download-png').addEventListener('click', () => {
      if (!state.lastReceipt) return;
      const canvas = document.getElementById('brag-canvas');
      const link = document.createElement('a');
      const slug = String(state.lastReceipt.projectName || 'proofmrr').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      link.download = `proofmrr-${slug}-verified.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    });

    document.getElementById('btn-share-x').addEventListener('click', () => {
      if (!state.lastReceipt) return;
      const r = state.lastReceipt;
      const url = (MON.brand && MON.brand.siteUrl) || 'https://1dulei.github.io/proofmrr/';
      const text = state.lang === 'zh'
        ? `拒绝 P 图吹牛！刚用只读 API 在 ProofMRR 真金榜完成反注水验真：${r.projectName} 近 30 天真实净收入 ${BRAG.fmtUsd(r.net30dUsd)}（环比 ${r.momentumLabel}）。防伪指纹 ${r.auditFingerprint} 👉 ${url}`
        : `Zero fake screenshots. Just verified ${r.projectName} via read-only API on ProofMRR: ${BRAG.fmtUsd(r.net30dUsd)} 30-day net revenue (${r.momentumLabel} MoM). Audit ID ${r.auditFingerprint} 👉 ${url}`;
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    });

    document.getElementById('btn-copy-badge').addEventListener('click', async () => {
      if (!state.lastReceipt) return;
      const siteUrl = (MON.brand && MON.brand.siteUrl) || 'https://1dulei.github.io/proofmrr/';
      const { markdown } = BRAG.buildEmbedBadgeCode(state.lastReceipt, siteUrl);
      const toast = document.getElementById('copy-toast');
      try {
        await navigator.clipboard.writeText(markdown);
        toast.textContent = state.lang === 'zh'
          ? '✅ 已复制 Markdown 防伪徽章代码，可直接粘贴到 GitHub README 或官网！'
          : '✅ Copied Markdown badge snippet! Paste directly into your README or site.';
      } catch {
        toast.textContent = markdown;
      }
      toast.classList.remove('hidden');
    });

    document.getElementById('btn-submit-claim').addEventListener('click', () => {
      if (!state.lastReceipt) return;
      const toast = document.getElementById('copy-toast');
      if (state.lastReceipt.isSandbox) {
        toast.textContent = state.lang === 'zh'
          ? '⚠️ 当前为沙盒演示回执，仅供预览海报，无法提交进入真实排行榜。请换用真实只读密钥验真。'
          : '⚠️ Sandbox demo receipts cannot enter the live leaderboard. Verify with a live read-only key first.';
        toast.classList.remove('hidden');
        return;
      }
      const sanitized = {
        projectName: state.lastReceipt.projectName,
        domain: state.lastReceipt.domain,
        provider: state.lastReceipt.provider,
        net30dUsd: state.lastReceipt.net30dUsd,
        momentum30dPct: state.lastReceipt.momentum30dPct,
        validTxCount30d: state.lastReceipt.validTxCount30d,
        uniquePayers30d: state.lastReceipt.uniquePayers30d,
        concentrationWarning: state.lastReceipt.concentrationWarning,
        auditedAt: state.lastReceipt.auditedAt,
        auditFingerprint: state.lastReceipt.auditFingerprint
      };
      AUDIT.assertNoSecretLeak(sanitized);
      const repoSlug = (MON.brand && MON.brand.repoSlug) || '1dulei/proofmrr';
      const title = encodeURIComponent(`[Verified Claim] ${sanitized.projectName} — $${sanitized.net30dUsd}/30d`);
      const body = encodeURIComponent(`\`\`\`json\n${JSON.stringify(sanitized, null, 2)}\n\`\`\`\n\n*(Zero API keys included — aggregate anti-wash receipt only.)*`);
      window.open(`https://github.com/${repoSlug}/issues/new?labels=verified-claim&title=${title}&body=${body}`, '_blank', 'noopener');
    });
  }

  applyI18nStatic();
  updateHeroCounters();
  renderRails();
  renderBoard();
  bindEvents();
})();
