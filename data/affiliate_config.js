// ProofMRR — Monetization, Sponsor Strip & Payment Stack Config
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
      zhName: 'ProofMRR',
      siteUrl: 'https://1dulei.github.io/proofmrr/',
      repoSlug: '1dulei/proofmrr',
      contactEmail: 'duzi18810007664@gmail.com',
      paypalEmail: 'duzi18810007664@gmail.com'
    },
    sponsorConfig: {
      monthlyPriceUsd: 99,
      regularPriceUsd: 299,
      totalSlots: 20,
      remainingSlots: 17,
      inlineSlots: [
        {
          id: 'sponsor-orderguard',
          labelEn: 'FEATURED',
          labelZh: '推荐应用',
          name: 'OrderGuard',
          descEn: 'Shopify checkout PO Box validation and self-serve order editing.',
          descZh: 'Shopify 结账地址校验与自助改单应用。',
          ctaEn: 'App Store',
          ctaZh: '查看应用',
          url: 'https://apps.shopify.com/orderguard-8?ref=proofmrr'
        },
        {
          id: 'sponsor-open',
          isOpenSlot: true,
          labelEn: 'SPONSOR · $99/MO',
          labelZh: '赞助席位 · $99/月',
          name: 'Reserve a placement',
          nameZh: '赞助位开放预订',
          descEn: 'Fixed placement above the ledger across both English and Chinese views.',
          descZh: '常驻中英双语主表顶部，触达独立开发者与出海产品团队。',
          ctaEn: 'Book slot',
          ctaZh: '预订席位'
        }
      ]
    },
    affiliateStacks: {
      Stripe: {
        labelEn: 'Stripe',
        labelZh: 'Stripe',
        url: 'https://stripe.com/?ref=proofmrr'
      },
      Whop: {
        labelEn: 'Whop',
        labelZh: 'Whop',
        url: 'https://whop.com/?ref=proofmrr'
      },
      LemonSqueezy: {
        labelEn: 'LemonSqueezy',
        labelZh: 'LemonSqueezy',
        url: 'https://www.lemonsqueezy.com/?ref=proofmrr'
      },
      Shopify: {
        labelEn: 'Shopify',
        labelZh: 'Shopify',
        url: 'https://www.shopify.com/?ref=proofmrr'
      }
    }
  };
});
