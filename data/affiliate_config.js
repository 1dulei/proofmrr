// ProofMRR (真金榜) — Monetization, Sponsor Slots & Affiliate Stack Config
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.PROOFMRR_MONETIZATION = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  return {
    brand: {
      name: 'ProofMRR',
      zhName: '真金榜',
      siteUrl: 'https://1dulei.github.io/proofmrr/',
      repoSlug: '1dulei/proofmrr',
      contactEmail: 'duzi18810007664@gmail.com',
      paypalEmail: 'duzi18810007664@gmail.com'
    },
    sponsorConfig: {
      earlyBirdPriceUsd: 99,
      regularPriceUsd: 299,
      totalSlots: 20,
      remainingSlots: 17,
      leftRailSlots: [
        {
          id: 'sponsor-orderguard',
          badgeEn: 'Founding Showcase',
          badgeZh: '创世打样席位',
          name: 'OrderGuard',
          descEn: 'Shopify PO Box & Order Edit Guard — Live on Shopify App Store.',
          descZh: 'Shopify 拦截 PO Box 丢件与自助改单插件（已上架官方商店）。',
          ctaEn: 'Install Free',
          ctaZh: '查看插件',
          url: 'https://apps.shopify.com/orderguard-8?ref=proofmrr'
        },
        {
          id: 'sponsor-slot-open-1',
          isOpenSlot: true,
          badgeEn: 'Early-Bird Slot · $99/mo',
          badgeZh: '早鸟黄金席位 · $99/月',
          name: 'Your Product Here',
          nameZh: '你的产品常驻曝光位',
          descEn: 'Pinned beside live Stripe/Whop verified revenue rankings. High-intent founders & buyers.',
          descZh: '常驻排行榜黄金侧栏，直面自带收款账户的出海开发者与高意愿买家。',
          ctaEn: 'Book Slot ($99)',
          ctaZh: '锁定早鸟位'
        }
      ],
      rightRailSlots: [
        {
          id: 'sponsor-whop-stack',
          badgeEn: 'Partner Stack',
          badgeZh: '官方生态底座',
          name: 'Launch on Whop',
          nameZh: '用 Whop 搭建付费社群',
          descEn: '0% monthly fee. Sell communities, AI tools & signals globally.',
          descZh: '零月租费，全球收款卖付费社群、交易信号与 AI 工具。',
          ctaEn: 'Start Selling →',
          ctaZh: '免费开店 →',
          url: 'https://whop.com/?ref=proofmrr'
        },
        {
          id: 'sponsor-slot-open-2',
          isOpenSlot: true,
          badgeEn: '17/20 Slots Left',
          badgeZh: '早鸟席位仅剩 17/20',
          name: 'Reach Verified Builders',
          nameZh: '精准触达高付费创业者',
          descEn: 'Zero fake clicks. Rotating Times-Square placement across EN & ZH leaderboards.',
          descZh: '中英双语榜同步曝光，拒绝刷量点击，明码标价按月自助预订。',
          ctaEn: 'Reserve Now',
          ctaZh: '立即预订'
        }
      ]
    },
    affiliateStacks: {
      Stripe: {
        labelEn: 'Accept global cards (Stripe)',
        labelZh: '同款全球收款 (Stripe)',
        url: 'https://stripe.com/?ref=proofmrr'
      },
      Whop: {
        labelEn: 'Launch community on Whop',
        labelZh: '同款社群变现 (Whop)',
        url: 'https://whop.com/?ref=proofmrr'
      },
      LemonSqueezy: {
        labelEn: 'Global MoR tax-free (LemonSqueezy)',
        labelZh: '免税全球收款 (LemonSqueezy)',
        url: 'https://www.lemonsqueezy.com/?ref=proofmrr'
      },
      Shopify: {
        labelEn: 'Build Shopify Store / App',
        labelZh: 'Shopify 生态开店/插件',
        url: 'https://www.shopify.com/?ref=proofmrr'
      }
    }
  };
});
