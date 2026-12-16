// ProofMRR (真金榜) — Pure Canvas 2D HD Brag Card (2400x1260) & Embeddable SVG Badge Generator
// Uses 100% native vector Canvas drawing (zero external images => zero Canvas taint errors).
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

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCrown(ctx, cx, cy, size, fill) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(cx - size, cy + size * 0.5);
    ctx.lineTo(cx - size * 0.85, cy - size * 0.45);
    ctx.lineTo(cx - size * 0.35, cy + size * 0.05);
    ctx.lineTo(cx, cy - size * 0.65);
    ctx.lineTo(cx + size * 0.35, cy + size * 0.05);
    ctx.lineTo(cx + size * 0.85, cy - size * 0.45);
    ctx.lineTo(cx + size, cy + size * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function renderBragCard(canvas, receipt, lang) {
    if (!canvas || !receipt) return;
    const isZh = lang === 'zh';
    const W = 2400;
    const H = 1260;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Luxury dark-obsidian gradient background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#070B14');
    bg.addColorStop(0.55, '#0F172A');
    bg.addColorStop(1, '#09111E');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle financial grid lines
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.055)';
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 120) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Ambient radial gold glow
    const glow = ctx.createRadialGradient(1850, 280, 60, 1850, 280, 860);
    glow.addColorStop(0, 'rgba(245, 197, 66, 0.16)');
    glow.addColorStop(1, 'rgba(245, 197, 66, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Outer metallic gold border
    roundRect(ctx, 56, 56, W - 112, H - 112, 42);
    ctx.strokeStyle = receipt.isSandbox ? 'rgba(148, 163, 184, 0.45)' : 'rgba(245, 197, 66, 0.55)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Header brand badge
    drawCrown(ctx, 160, 164, 34, receipt.isSandbox ? '#94A3B8' : '#F5C542');
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 54px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('ProofMRR', 222, 184);
    ctx.fillStyle = '#F5C542';
    ctx.font = '700 42px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('· 真金榜', 506, 182);

    // Verification pill on top-right
    const pillText = receipt.isSandbox
      ? (isZh ? '沙盒演示预览 · 不可上真榜' : 'SANDBOX DEMO PREVIEW')
      : (isZh ? '官方只读 API 反注水验真' : 'API VERIFIED · ANTI-WASH AUDITED');
    ctx.font = '700 32px -apple-system, "Microsoft YaHei", sans-serif';
    const pillW = ctx.measureText(pillText).width + 84;
    roundRect(ctx, W - 120 - pillW, 122, pillW, 76, 38);
    ctx.fillStyle = receipt.isSandbox ? 'rgba(148, 163, 184, 0.18)' : 'rgba(16, 185, 129, 0.18)';
    ctx.fill();
    ctx.strokeStyle = receipt.isSandbox ? '#94A3B8' : '#10B981';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = receipt.isSandbox ? '#E2E8F0' : '#34D399';
    ctx.fillText(pillText, W - 120 - pillW + 42, 171);

    // Project Title & Domain
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 84px -apple-system, BlinkMacSystemFont, "Microsoft YaHei", sans-serif';
    const titleStr = String(receipt.projectName || 'Verified Startup').slice(0, 32);
    ctx.fillText(titleStr, 130, 360);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 38px ui-monospace, SFMono-Regular, Menlo, monospace';
    const providerStr = String(receipt.provider || 'stripe').toUpperCase();
    ctx.fillText(`${receipt.domain || 'verified-via-api'}  ·  ${providerStr} READ-ONLY`, 132, 428);

    // Main Revenue Hero Panel
    roundRect(ctx, 130, 490, 1360, 410, 32);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.28)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 36px -apple-system, "Microsoft YaHei", sans-serif';
    ctx.fillText(isZh ? '近 30 天反注水真实净收入 (30-DAY NET REVENUE)' : '30-DAY VERIFIED NET REVENUE (USD)', 190, 578);

    ctx.fillStyle = '#F5C542';
    ctx.font = '900 162px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(fmtUsd(receipt.net30dUsd), 186, 765);

    ctx.fillStyle = '#34D399';
    ctx.font = '700 34px -apple-system, "Microsoft YaHei", sans-serif';
    const subNote = isZh
      ? `已自动剔除测试单、拒付单与退款 $${receipt.refundedDeductedUsd || 0} · 有效实付 ${receipt.validTxCount30d || 0} 笔`
      : `Excludes test/disputed & $${receipt.refundedDeductedUsd || 0} refunds · ${receipt.validTxCount30d || 0} valid net charges`;
    ctx.fillText(subNote, 190, 845);

    // Right Metrics Stack (Momentum + Payer Health)
    roundRect(ctx, 1540, 490, 730, 190, 28);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 32px -apple-system, "Microsoft YaHei", sans-serif';
    ctx.fillText(isZh ? '近 30 天活水增速 (30D MOMENTUM)' : '30-DAY LIVE MOMENTUM', 1595, 560);

    const momPos = Number(receipt.momentum30dPct || 0) >= 0;
    ctx.fillStyle = momPos ? '#34D399' : '#FB7185';
    ctx.font = '800 76px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(receipt.momentumLabel || '+0.0%', 1595, 646);

    roundRect(ctx, 1540, 710, 730, 190, 28);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fill();
    ctx.strokeStyle = receipt.concentrationWarning ? 'rgba(251, 146, 60, 0.55)' : 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 32px -apple-system, "Microsoft YaHei", sans-serif';
    ctx.fillText(isZh ? '防自刷单健康体检' : 'ANTI-WASH PAYER HEALTH', 1595, 780);

    ctx.fillStyle = receipt.concentrationWarning ? '#FDBA74' : '#F8FAFC';
    ctx.font = '700 38px -apple-system, "Microsoft YaHei", sans-serif';
    ctx.fillText(isZh ? (receipt.payerHealthTierZh || '分散健康') : (receipt.payerHealthTier || 'Healthy'), 1595, 852);

    // Footer watermark & audit fingerprint
    ctx.fillStyle = '#64748B';
    ctx.font = '600 30px ui-monospace, SFMono-Regular, Menlo, monospace';
    const stamp = `${receipt.auditFingerprint || 'PMRR-DEMO'}  ·  ${(receipt.auditedAt || '').slice(0, 10)}`;
    ctx.fillText(stamp, 132, 1095);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '700 32px -apple-system, "Microsoft YaHei", sans-serif';
    const wm = 'ProofMRR · 1dulei.github.io/proofmrr — Zero Fake Screenshots';
    const wmW = ctx.measureText(wm).width;
    ctx.fillText(wm, W - 130 - wmW, 1095);
  }

  function buildEmbedBadgeCode(receipt, siteUrl) {
    const base = siteUrl || 'https://1dulei.github.io/proofmrr/';
    const rev = fmtUsd(receipt.net30dUsd);
    const label = receipt.isSandbox ? 'ProofMRR Demo' : 'ProofMRR Verified';
    const color = receipt.isSandbox ? '64748B' : '10B981';
    const imgUrl = `https://img.shields.io/badge/${encodeURIComponent(label)}-${encodeURIComponent(rev + '/30d')}-${color}?style=for-the-badge&logo=stripe&logoColor=white`;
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
