// ProofMRR — Editorial Revenue Verification Certificate Generator (2400x1260 Canvas 2D)
// Pure vector rendering (zero external images => zero Canvas taint errors).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.PROOFMRR_BRAG = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function fmtUsd(val) {
    const n = Number(val || 0);
    if (n >= 1000000) return '$' + (n / 1000000).toFixed(2) + 'M';
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  function renderBragCard(canvas, receipt, lang, theme) {
    if (!canvas || !receipt) return;
    const isZh = lang === 'zh';
    const isDark = theme === 'dark';
    const W = 2400;
    const H = 1260;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const pal = isDark
      ? {
          bg: '#0B0B0C',
          surface: '#111113',
          border: '#27272A',
          borderStrong: '#3F3F46',
          ink: '#EDEDEF',
          secondary: '#A1A1AA',
          muted: '#71717A',
          accent: '#EDEDEF',
          verified: '#10B981',
          neg: '#F87171'
        }
      : {
          bg: '#F6F4EF',
          surface: '#FCFBF8',
          border: '#E3DFD5',
          borderStrong: '#C5BEB0',
          ink: '#161615',
          secondary: '#57534E',
          muted: '#8A847B',
          accent: '#C84B31',
          verified: '#135D4B',
          neg: '#991B1B'
        };

    // Paper / Graphite background
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);

    // Inner certificate sheet
    ctx.fillStyle = pal.surface;
    ctx.fillRect(72, 72, W - 144, H - 144);
    ctx.strokeStyle = pal.borderStrong;
    ctx.lineWidth = 3;
    ctx.strokeRect(72, 72, W - 144, H - 144);

    // Top rule
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(140, 210);
    ctx.lineTo(W - 140, 210);
    ctx.stroke();

    // Masthead wordmark
    ctx.fillStyle = pal.ink;
    ctx.font = '600 54px Georgia, "Songti SC", serif';
    ctx.fillText('ProofMRR', 140, 166);
    const wmWidth = ctx.measureText('ProofMRR').width;

    ctx.fillStyle = pal.muted;
    ctx.font = '500 26px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('/  REVENUE VERIFICATION CERTIFICATE', 140 + wmWidth + 26, 162);

    // Rectangular stamp top-right
    const stampText = receipt.isSandbox
      ? (isZh ? 'SAMPLE PREVIEW' : 'SAMPLE PREVIEW')
      : (isZh ? 'API VERIFIED · READ-ONLY' : 'API VERIFIED · READ-ONLY');
    ctx.font = '700 26px ui-monospace, SFMono-Regular, Menlo, monospace';
    const stampW = ctx.measureText(stampText).width + 56;
    const stampX = W - 140 - stampW;
    ctx.strokeStyle = receipt.isSandbox ? pal.muted : pal.verified;
    ctx.lineWidth = 3;
    ctx.strokeRect(stampX, 118, stampW, 60);
    ctx.fillStyle = receipt.isSandbox ? pal.muted : pal.verified;
    ctx.fillText(stampText, stampX + 28, 157);

    // Entity name & provider
    ctx.fillStyle = pal.ink;
    ctx.font = '700 78px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(String(receipt.projectName || 'Verified Product').slice(0, 32), 140, 345);

    ctx.fillStyle = pal.secondary;
    ctx.font = '500 32px ui-monospace, SFMono-Regular, Menlo, monospace';
    const providerStr = String(receipt.provider || 'stripe').toUpperCase();
    ctx.fillText(`${receipt.domain || 'verified'}  /  ${providerStr} READ-ONLY`, 142, 405);

    // Mid divider
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(140, 470);
    ctx.lineTo(W - 140, 470);
    ctx.stroke();

    // Primary Metric: 30-day Net Revenue
    ctx.fillStyle = pal.muted;
    ctx.font = '600 28px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(isZh ? '30-DAY NET REVENUE (USD)' : '30-DAY NET REVENUE (USD)', 140, 565);

    ctx.fillStyle = pal.ink;
    ctx.font = '700 176px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(fmtUsd(receipt.net30dUsd), 136, 755);

    ctx.fillStyle = pal.secondary;
    ctx.font = '500 30px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    const detailLine = isZh
      ? `已剔除测试单、拒付单及退款 $${receipt.refundedDeductedUsd || 0} · 有效实付 ${receipt.validTxCount30d || 0} 笔`
      : `Excludes test, disputed & $${receipt.refundedDeductedUsd || 0} refunds · ${receipt.validTxCount30d || 0} net charges`;
    ctx.fillText(detailLine, 140, 835);

    // Right Column Vertical Divider
    ctx.strokeStyle = pal.border;
    ctx.beginPath();
    ctx.moveTo(1560, 520);
    ctx.lineTo(1560, 910);
    ctx.stroke();

    // Right Column Metrics
    ctx.fillStyle = pal.muted;
    ctx.font = '600 26px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(isZh ? '30-DAY CHANGE' : '30-DAY CHANGE', 1630, 565);

    const momPos = Number(receipt.momentum30dPct || 0) >= 0;
    ctx.fillStyle = momPos ? pal.verified : pal.neg;
    ctx.font = '700 72px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(receipt.momentumLabel || '0.0%', 1630, 650);

    ctx.fillStyle = pal.muted;
    ctx.font = '600 26px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(isZh ? 'PAYER DISTRIBUTION' : 'PAYER DISTRIBUTION', 1630, 760);

    ctx.fillStyle = pal.ink;
    ctx.font = '600 34px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(isZh ? (receipt.payerHealthTierZh || '分散健康') : (receipt.payerHealthTier || 'Distributed'), 1630, 822);

    // Bottom rule & Audit footer
    ctx.strokeStyle = pal.border;
    ctx.beginPath();
    ctx.moveTo(140, 1015);
    ctx.lineTo(W - 140, 1015);
    ctx.stroke();

    ctx.fillStyle = pal.muted;
    ctx.font = '500 26px ui-monospace, SFMono-Regular, Menlo, monospace';
    const stamp = `AUDIT ID: ${receipt.auditFingerprint || 'PMRR-DEMO'}   ·   DATE: ${(receipt.auditedAt || '').slice(0, 10)}`;
    ctx.fillText(stamp, 140, 1095);

    ctx.fillStyle = pal.secondary;
    ctx.font = '600 26px ui-monospace, SFMono-Regular, Menlo, monospace';
    const domainMark = '1dulei.github.io/proofmrr';
    const dw = ctx.measureText(domainMark).width;
    ctx.fillText(domainMark, W - 140 - dw, 1095);
  }

  function buildEmbedBadgeCode(receipt, siteUrl) {
    const base = siteUrl || 'https://1dulei.github.io/proofmrr/';
    const rev = fmtUsd(receipt.net30dUsd);
    const label = receipt.isSandbox ? 'ProofMRR Sample' : 'ProofMRR Verified';
    const color = receipt.isSandbox ? '71717A' : '135D4B';
    const imgUrl = `https://img.shields.io/badge/${encodeURIComponent(label)}-${encodeURIComponent(rev + '/30d')}-${color}?style=flat-square`;
    const markdown = `[![${label} ${rev}/30d](${imgUrl})](${base})`;
    const html = `<a href="${base}" target="_blank" rel="noopener"><img src="${imgUrl}" alt="${label} ${rev}/30d" /></a>`;
    return { markdown, html, imgUrl };
  }

  return {
    renderBragCard,
    buildEmbedBadgeCode,
    fmtUsd
  };
});
