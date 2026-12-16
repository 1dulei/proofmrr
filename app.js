// ProofMRR — Editorial Financial Ledger Controller
// Zero API key storage: read-only keys remain strictly in-memory during live verification.
(function () {
  const DATA = window.PROOFMRR_DATA || { projects: [] };
  const MON = window.PROOFMRR_MONETIZATION || {};
  const AUDIT = window.PROOFMRR_AUDIT;
  const BRAG = window.PROOFMRR_BRAG;

  const state = {
    lang: 'zh',
    theme: 'light',
    tab: 'all',
    cat: 'all',
    search: '',
    sort: 'mrr_desc',
    lastReceipt: null
  };

  const I18N = {
    zh: {
      subtitle: '独立软件与数字社群营收索引',
      langBtn: 'EN',
      sponsorBtn: '赞助席位',
      verifyBtn: '接入验资',
      datelineSecurity: 'Stripe / Whop 只读密钥浏览器直连核验 · 不留存任何密钥',
      tabs: {
        all: '全部',
        cn_outbound: '出海产品',
        global: '国际产品',
        verified: '已核验',
        momentum: '高增长',
        offers: '意向转让'
      },
      cats: {
        all: '全部类别',
        ai_tool: 'AI 应用',
        paid_community: '付费社群',
        ecom_plugin: '电商工具',
        indie_saas: '独立软件'
      },
      sorts: {
        mrr_desc: '按月营收排序',
        momentum_desc: '按30日变化排序',
        verified_first: '已核验优先'
      },
      cols: {
        colProject: '项目',
        colCategory: '类别',
        colMrr: '月营收 (30日)',
        colMomentum: '30日变化',
        colStatus: '状态'
      },
      searchPlaceholder: '筛选名称、类别或收款栈...',
      resultCount: (n) => `当前显示 ${n} 项`,
      staleLegend: '超过 30 天未更新的数据自动标灰并沉底',
      footerCopy: 'ProofMRR · 公开估算条目均基于公开定价与访问/成员区间折算，项目方可随时接入只读密钥覆盖或申请修正。',
      verifiedStamp: '已核验',
      estStamp: '预估',
      staleTag: '过期',
      offerTag: '可转让',
      claimAction: '认领',
      certAction: '凭证',
      correctAction: '修正',
      emptyList: '没有找到匹配的项目，请调整筛选条件。'
    },
    en: {
      subtitle: 'Revenue index for independent software & communities',
      langBtn: '中文',
      sponsorBtn: 'Sponsor',
      verifyBtn: 'Verify revenue',
      datelineSecurity: 'In-browser read-only Stripe / Whop verification · Zero key storage',
      tabs: {
        all: 'All',
        cn_outbound: 'Outbound',
        global: 'Global',
        verified: 'Verified',
        momentum: 'Fastest Growing',
        offers: 'For Sale'
      },
      cats: {
        all: 'All categories',
        ai_tool: 'AI Tools',
        paid_community: 'Communities',
        ecom_plugin: 'Ecommerce',
        indie_saas: 'SaaS'
      },
      sorts: {
        mrr_desc: 'Sort by revenue',
        momentum_desc: 'Sort by 30d change',
        verified_first: 'Verified first'
      },
      cols: {
        colProject: 'Product',
        colCategory: 'Category',
        colMrr: '30d Revenue',
        colMomentum: '30d Change',
        colStatus: 'Status'
      },
      searchPlaceholder: 'Filter by name, category, or stack...',
      resultCount: (n) => `Showing ${n} entries`,
      staleLegend: 'Entries unsynced for >30 days are dimmed and demoted',
      footerCopy: 'ProofMRR · Estimates are derived from public pricing and traffic/member bands. Founders may verify via read-only API or request corrections anytime.',
      verifiedStamp: 'VERIFIED',
      estStamp: 'EST.',
      staleTag: 'STALE',
      offerTag: 'FOR SALE',
      claimAction: 'Claim',
      certAction: 'Proof',
      correctAction: 'Edit',
      emptyList: 'No matching entries found.'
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

  function renderSponsors() {
    const sc = MON.sponsorConfig || { inlineSlots: [] };
    const isZh = state.lang === 'zh';
    const el = document.getElementById('sponsor-strip');
    el.innerHTML = (sc.inlineSlots || []).map((slot) => {
      const tag = isZh ? slot.labelZh : slot.labelEn;
      const title = isZh && slot.nameZh ? slot.nameZh : slot.name;
      const desc = isZh ? slot.descZh : slot.descEn;
      const cta = isZh ? slot.ctaZh : slot.ctaEn;
      if (slot.isOpenSlot) {
        return `
          <div class="sponsor-item">
            <div class="sponsor-copy">
              <div><span class="sponsor-tag">${escapeHtml(tag)}</span><span class="sponsor-title">${escapeHtml(title)}</span></div>
              <p class="sponsor-desc">${escapeHtml(desc)}</p>
            </div>
            <button class="sponsor-cta" data-open-sponsor="true" type="button">${escapeHtml(cta)}</button>
          </div>
        `;
      }
      return `
        <div class="sponsor-item">
          <div class="sponsor-copy">
            <div><span class="sponsor-tag">${escapeHtml(tag)}</span><span class="sponsor-title">${escapeHtml(title)}</span></div>
            <p class="sponsor-desc">${escapeHtml(desc)}</p>
          </div>
          <a class="sponsor-cta" href="${escapeHtml(slot.url)}" target="_blank" rel="noopener">${escapeHtml(cta)}</a>
        </div>
      `;
    }).join('');

    el.querySelectorAll('[data-open-sponsor="true"]').forEach((btn) => {
      btn.addEventListener('click', openSponsorModal);
    });
  }

  function applyI18n() {
    const t = I18N[state.lang];
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    document.getElementById('hero-subtitle').textContent = t.subtitle;
    document.getElementById('btn-lang').textContent = t.langBtn;
    document.getElementById('btn-book-sponsor').textContent = t.sponsorBtn;
    document.getElementById('btn-open-verify').textContent = t.verifyBtn;
    document.getElementById('dateline-security').textContent = t.datelineSecurity;
    document.getElementById('search-input').placeholder = t.searchPlaceholder;
    document.getElementById('stale-legend').textContent = t.staleLegend;
    document.getElementById('footer-copy').textContent = t.footerCopy;

    const all = DATA.projects || [];
    const globalCount = all.filter((p) => p.market === 'global').length;
    const cnCount = all.filter((p) => p.market === 'cn_outbound').length;
    const verCount = all.filter((p) => p.verificationStatus === 'verified').length;
    document.getElementById('dateline-summary').innerHTML = state.lang === 'zh'
      ? `收录 <strong>${all.length}</strong> 个项目（出海 ${cnCount} · 国际 ${globalCount} · 已核验 ${verCount}）`
      : `<strong>${all.length}</strong> indexed products (${cnCount} Outbound · ${globalCount} Global · ${verCount} Verified)`;

    document.querySelectorAll('#market-tabs .tab').forEach((btn) => {
      const k = btn.getAttribute('data-tab');
      if (t.tabs[k]) btn.textContent = t.tabs[k];
    });

    const catSel = document.getElementById('cat-select');
    Array.from(catSel.options).forEach((opt) => {
      if (t.cats[opt.value]) opt.textContent = t.cats[opt.value];
    });

    const sortSel = document.getElementById('sort-select');
    Array.from(sortSel.options).forEach((opt) => {
      if (t.sorts[opt.value]) opt.textContent = t.sorts[opt.value];
    });

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (t.cols[k]) el.textContent = t.cols[k];
    });
  }

  function getFilteredProjects() {
    const all = DATA.projects || [];
    const q = state.search.trim().toLowerCase();
    const nowMs = Date.now();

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

    if (state.sort === 'verified_first') {
      return AUDIT.sortProjectsDefault(list, nowMs);
    }

    return [...list].sort((a, b) => {
      const aStale = AUDIT.isProjectStale(a.lastSyncedAt, nowMs) ? 1 : 0;
      const bStale = AUDIT.isProjectStale(b.lastSyncedAt, nowMs) ? 1 : 0;
      if (aStale !== bStale) return aStale - bStale;

      if (state.sort === 'momentum_desc') {
        const d = Number(b.momentum30dPct || 0) - Number(a.momentum30dPct || 0);
        if (d !== 0) return d;
      }
      return Number(b.mrrPointUsd || 0) - Number(a.mrrPointUsd || 0);
    });
  }

  function renderBoard() {
    const t = I18N[state.lang];
    const isZh = state.lang === 'zh';
    const list = getFilteredProjects();
    const nowMs = Date.now();

    document.getElementById('result-count').textContent = t.resultCount(list.length);
    const container = document.getElementById('project-list');

    if (list.length === 0) {
      container.innerHTML = `<div class="empty-box" style="margin:20px">${escapeHtml(t.emptyList)}</div>`;
      return;
    }

    container.innerHTML = list.map((p, idx) => {
      const rank = idx + 1;
      const stale = AUDIT.isProjectStale(p.lastSyncedAt, nowMs);
      const isVer = p.verificationStatus === 'verified';
      const desc = isZh ? p.taglineZh : p.taglineEn;
      const basis = isZh ? p.estBasisZh : p.estBasisEn;
      const catLabel = t.cats[p.category] || p.category;
      const regionTag = p.market === 'cn_outbound' ? 'CN' : 'GLB';

      const mrrDisplay = isVer
        ? `${fmtCompactUsd(p.mrrPointUsd)}`
        : `${fmtCompactUsd(p.mrrLowUsd)}–${fmtCompactUsd(p.mrrHighUsd)}`;

      const mom = Number(p.momentum30dPct || 0);
      const momClass = mom > 0 ? 'mom-pos' : (mom < 0 ? 'mom-neg' : 'mom-flat');
      const momText = (mom > 0 ? '+' : '') + mom.toFixed(1) + '%';

      const statusHtml = isVer
        ? `<span class="status-stamp verified" title="${escapeHtml(basis)}">${escapeHtml(t.verifiedStamp)}</span>`
        : `<span class="status-stamp est" title="${escapeHtml(basis)}">${escapeHtml(t.estStamp)}</span>`;

      return `
        <div class="ledger-row ${stale ? 'is-stale' : ''}" data-id="${escapeHtml(p.id)}">
          <div class="col-rank ${rank <= 3 ? 'top3' : ''}">${String(rank).padStart(2, '0')}</div>
          <div class="col-name">
            <div class="row-title-line">
              <a class="row-name" href="${escapeHtml(p.url)}" target="_blank" rel="noopener">${escapeHtml(p.name)}</a>
              <span class="micro-tag">${regionTag}</span>
              ${stale ? `<span class="micro-tag">${escapeHtml(t.staleTag)}</span>` : ''}
              ${p.openToOffers ? `<span class="micro-tag offer">${escapeHtml(t.offerTag)}</span>` : ''}
            </div>
            <p class="row-desc">${escapeHtml(desc)}</p>
          </div>
          <div class="col-cat">${escapeHtml(catLabel)}</div>
          <div class="col-mrr">${escapeHtml(mrrDisplay)}</div>
          <div class="col-mom ${momClass}">${escapeHtml(momText)}</div>
          <div class="col-status">
            ${statusHtml}
            <button class="row-action" data-claim-id="${escapeHtml(p.id)}" type="button">${escapeHtml(isVer ? t.certAction : t.claimAction)}</button>
            ${!isVer ? `<button class="row-action" data-correct-id="${escapeHtml(p.id)}" type="button">${escapeHtml(t.correctAction)}</button>` : ''}
          </div>
        </div>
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
        ? '<strong>Stripe 只读密钥路径：</strong>Developers → API keys → Create restricted key → 仅勾选 <code>Charges: Read</code> → 复制 <code>rk_live_...</code>。'
        : '<strong>Stripe Read-Only Key:</strong> Developers → API keys → Create restricted key → enable ONLY <code>Charges: Read</code> → paste <code>rk_live_...</code>.';
    } else if (p === 'whop') {
      box.innerHTML = isZh
        ? '<strong>Whop 只读密钥路径：</strong>Whop Dashboard → Developer → API Keys → 创建仅含 Payments Read 权限的密钥。'
        : '<strong>Whop Read-Only Key:</strong> Whop Dashboard → Developer → API Keys → create a key scoped to Payments Read.';
    } else {
      box.innerHTML = isZh
        ? '<strong>LemonSqueezy 本地核验：</strong>官方接口不支持浏览器跨域，请在本地终端运行：<br /><code>node cli_verify.mjs --provider lemonsqueezy --key YOUR_KEY --name "App"</code>'
        : '<strong>LemonSqueezy Local CLI:</strong> Run locally without exposing keys to any proxy:<br /><code>node cli_verify.mjs --provider lemonsqueezy --key YOUR_KEY --name "App"</code>';
    }
  }

  function openVerifyModal(project) {
    const isZh = state.lang === 'zh';
    document.getElementById('verify-modal-title').textContent = isZh ? '营收只读核验' : 'Read-Only Revenue Verification';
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
        showVerificationSuccess({
          isSandbox: false,
          provider: String(project.paymentStack || 'shopify').toLowerCase(),
          projectName: project.name,
          domain: (project.url || '').replace(/^https?:\/\//, ''),
          net30dUsd: project.mrrPointUsd,
          prev30dUsd: 0,
          momentum30dPct: project.momentum30dPct,
          momentumLabel: '0.0%',
          validTxCount30d: 0,
          filteredOutCount: 0,
          refundedDeductedUsd: 0,
          uniquePayers30d: 0,
          concentrationWarning: false,
          payerHealthTier: 'Initial Listing',
          payerHealthTierZh: '新上架核验样本',
          auditedAt: project.lastSyncedAt,
          auditFingerprint: 'PMRR-SAMPLE01'
        });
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
        <span>${isZh ? '30日净收入' : '30D Net Revenue'}</span>
        <strong>${BRAG.fmtUsd(receipt.net30dUsd)}</strong>
      </div>
      <div class="audit-kpi">
        <span>${isZh ? '30日环比' : '30D Change'}</span>
        <strong>${escapeHtml(receipt.momentumLabel)}</strong>
      </div>
      <div class="audit-kpi">
        <span>${isZh ? '剔除异常单' : 'Filtered Tx'}</span>
        <strong>${receipt.filteredOutCount} · ${escapeHtml(isZh ? receipt.payerHealthTierZh : receipt.payerHealthTier)}</strong>
      </div>
    `;

    BRAG.renderBragCard(document.getElementById('brag-canvas'), receipt, state.lang, state.theme);
  }

  async function runVerification(useSandbox) {
    const errEl = document.getElementById('verify-error');
    errEl.classList.add('hidden');

    const provider = document.getElementById('v-provider').value;
    const projectName = document.getElementById('v-project-name').value.trim() || 'Sample SaaS';
    const domain = document.getElementById('v-domain').value.trim() || 'sample.app';
    const keyInput = document.getElementById('v-api-key');
    const apiKey = useSandbox ? AUDIT.SANDBOX_DEMO_KEY : keyInput.value.trim();

    const res = await AUDIT.verifyLiveInBrowser({ provider, apiKey, projectName, domain });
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
    document.getElementById('sponsor-modal-title').textContent = isZh ? '赞助席位预订' : 'Sponsor Placement';

    const subject = encodeURIComponent('[ProofMRR Sponsor] Monthly Placement Inquiry');
    const body = encodeURIComponent('Product Name:\nWebsite URL:\nOne-line factual description:\n');

    document.getElementById('sponsor-modal-body').innerHTML = isZh ? `
      <p style="margin-top:0;color:var(--ink-secondary)">主表顶部双列常驻展示，覆盖中英双语视图。</p>
      <div class="guide-note" style="margin-bottom:14px">
        <div>费用：<strong>$${sc.monthlyPriceUsd || 99} / 月</strong>（当前剩余 ${sc.remainingSlots || 17}/${sc.totalSlots || 20} 席）</div>
        <div>结算：PayPal（<code>${escapeHtml(b.paypalEmail)}</code>），确认后 2 小时内上线。</div>
      </div>
      <div class="btn-row">
        <a class="btn-accent" href="mailto:${escapeHtml(b.contactEmail)}?subject=${subject}&body=${body}">邮件联系预订</a>
        <a class="btn-outline" href="https://github.com/${escapeHtml(b.repoSlug)}/issues/new?title=${subject}" target="_blank" rel="noopener">GitHub 登记</a>
      </div>
    ` : `
      <p style="margin-top:0;color:var(--ink-secondary)">Pinned directly above the ledger across both English and Chinese views.</p>
      <div class="guide-note" style="margin-bottom:14px">
        <div>Rate: <strong>$${sc.monthlyPriceUsd || 99}/month</strong> (${sc.remainingSlots || 17}/${sc.totalSlots || 20} slots available)</div>
        <div>Billing: Direct PayPal (<code>${escapeHtml(b.paypalEmail)}</code>), live within 2 hours.</div>
      </div>
      <div class="btn-row">
        <a class="btn-accent" href="mailto:${escapeHtml(b.contactEmail)}?subject=${subject}&body=${body}">Book via Email</a>
        <a class="btn-outline" href="https://github.com/${escapeHtml(b.repoSlug)}/issues/new?title=${subject}" target="_blank" rel="noopener">Reserve on GitHub</a>
      </div>
    `;
    document.getElementById('sponsor-modal').classList.remove('hidden');
  }

  function openCorrectModal(project) {
    if (!project) return;
    const isZh = state.lang === 'zh';
    const b = MON.brand || {};
    const subj = encodeURIComponent(`[ProofMRR Edit/Opt-Out] ${project.name} (${project.id})`);
    const body = encodeURIComponent(`Project: ${project.name}\nAction: (Update Estimate / Remove Listing)\nNotes:\n`);
    document.getElementById('correct-modal-title').textContent = isZh
      ? `修正或移除：${project.name}`
      : `Edit or remove: ${project.name}`;

    document.getElementById('correct-modal-body').innerHTML = isZh ? `
      <p style="margin-top:0;color:var(--ink-secondary)">当前估算依据：</p>
      <div class="guide-note" style="margin-bottom:14px">${escapeHtml(project.estBasisZh)}</div>
      <div class="btn-row">
        <button class="btn-accent" id="btn-jump-verify" type="button">用只读 API 核验覆盖</button>
        <a class="btn-outline" href="mailto:${escapeHtml(b.contactEmail)}?subject=${subj}&body=${body}">邮件申请修正或移除</a>
      </div>
    ` : `
      <p style="margin-top:0;color:var(--ink-secondary)">Current estimation basis:</p>
      <div class="guide-note" style="margin-bottom:14px">${escapeHtml(project.estBasisEn)}</div>
      <div class="btn-row">
        <button class="btn-accent" id="btn-jump-verify" type="button">Verify via Read-Only API</button>
        <a class="btn-outline" href="mailto:${escapeHtml(b.contactEmail)}?subject=${subj}&body=${body}">Email Correction / Removal</a>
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
      applyI18n();
      renderSponsors();
      renderBoard();
      if (state.lastReceipt) {
        BRAG.renderBragCard(document.getElementById('brag-canvas'), state.lastReceipt, state.lang, state.theme);
      }
    });

    document.getElementById('btn-theme').addEventListener('click', () => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', state.theme === 'dark' ? 'dark' : '');
      if (state.lastReceipt) {
        BRAG.renderBragCard(document.getElementById('brag-canvas'), state.lastReceipt, state.lang, state.theme);
      }
    });

    document.getElementById('btn-book-sponsor').addEventListener('click', openSponsorModal);
    document.getElementById('btn-open-verify').addEventListener('click', () => openVerifyModal(null));
    document.getElementById('v-provider').addEventListener('change', updateProviderGuide);
    document.getElementById('btn-run-verify').addEventListener('click', () => runVerification(false));
    document.getElementById('btn-run-sandbox').addEventListener('click', () => runVerification(true));

    document.querySelectorAll('.modal-close').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.getAttribute('data-close')).classList.add('hidden');
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', (e) => {
        if (e.target === bg) bg.classList.add('hidden');
      });
    });

    document.querySelectorAll('#market-tabs .tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#market-tabs .tab').forEach((x) => x.classList.remove('active'));
        btn.classList.add('active');
        state.tab = btn.getAttribute('data-tab');
        renderBoard();
      });
    });

    document.getElementById('cat-select').addEventListener('change', (e) => {
      state.cat = e.target.value;
      renderBoard();
    });

    document.getElementById('sort-select').addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderBoard();
    });

    document.getElementById('search-input').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderBoard();
    });

    document.getElementById('btn-download-png').addEventListener('click', () => {
      if (!state.lastReceipt) return;
      const canvas = document.getElementById('brag-canvas');
      const link = document.createElement('a');
      const slug = String(state.lastReceipt.projectName || 'proofmrr').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      link.download = `proofmrr-${slug}-certificate.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    });

    document.getElementById('btn-share-x').addEventListener('click', () => {
      if (!state.lastReceipt) return;
      const r = state.lastReceipt;
      const url = (MON.brand && MON.brand.siteUrl) || 'https://1dulei.github.io/proofmrr/';
      const text = state.lang === 'zh'
        ? `${r.projectName} 已通过只读 API 完成 30 日营收核验：净收入 ${BRAG.fmtUsd(r.net30dUsd)}（环比 ${r.momentumLabel}），审计编号 ${r.auditFingerprint} — ${url}`
        : `${r.projectName} verified via read-only API on ProofMRR: ${BRAG.fmtUsd(r.net30dUsd)} 30-day net revenue (${r.momentumLabel}). Audit ID ${r.auditFingerprint} — ${url}`;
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
          ? '已复制 Markdown 徽章代码，可直接粘贴至 README 或官网。'
          : 'Copied Markdown badge snippet to clipboard.';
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
          ? '当前为示例数据，仅供预览凭证。请使用真实只读密钥核验后再提交上榜。'
          : 'Sample data is preview-only. Verify with a live read-only key to submit.';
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
      const body = encodeURIComponent(`\`\`\`json\n${JSON.stringify(sanitized, null, 2)}\n\`\`\`\n\n*(Sanitized aggregate receipt only — zero API keys included.)*`);
      window.open(`https://github.com/${repoSlug}/issues/new?labels=verified-claim&title=${title}&body=${body}`, '_blank', 'noopener');
    });
  }

  applyI18n();
  renderSponsors();
  renderBoard();
  bindEvents();
})();
