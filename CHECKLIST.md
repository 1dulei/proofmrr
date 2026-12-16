# ProofMRR（真金榜）交付与验证检查清单

## 已实测通过项
- [x] **JS 静态语法校验**：`data/projects.js`, `data/affiliate_config.js`, `lib/audit_engine.js`, `lib/brag_card.js`, `app.js`, `cli_verify.mjs` 全部通过 `node --check`。
- [x] **双语种子库完整性**：已校验包含 `50` 个 `global` 国际标的 + `61` 个 `cn_outbound` 华语出海标的（共 `111` 个），全部具备真实 `https://` 域名、中英定位、透明推算依据与合理区间；`OrderGuard` 如实标注 `$0` 创世打样。
- [x] **反注水审计引擎边界单测**（`uv run python verify_proofmrr.py`）：
  - [x] 拦截写权限密钥 `sk_live_*`（返回 `WRITE_KEY_FORBIDDEN`）；
  - [x] 拦截测试密钥 `rk_test_*`（返回 `TEST_KEY_FORBIDDEN`）；
  - [x] 混合测试单/失败单/拒付单/部分退款单精准净额计算；
  - [x] 单一付款方占比 >80% 自刷单集中度警告触发；
  - [x] 超 30 天未同步僵尸项目自动置灰沉底；
  - [x] 外发回执正则拦截任何敏感密钥前缀泄漏。
- [x] **零密钥留存安全扫描**：前端代码零 `localStorage`/`sessionStorage`/`cookie` 写入密钥。
- [x] **保密红线扫描**：全仓零前司内部代号泄露。
- [x] **本地零泄密 CLI 验真器**：`node cli_verify.mjs` 沙盒模式实跑通过。

## 明确标明「未验证」的外部真实边界（遵守规则 09）
- [ ] **真实第三方生产环境只读密钥（外部真实 `rk_live_` / `whop_` / `lemonsqueezy` 账户）实时拉取**：受限于目前尚未接入外部陌生号主的真实收款账号，仅验证了官方 CORS 预检头、沙盒演示流与算法边界单测，**真实生产账户实拉标为「未验证」**。
- [ ] **30 天冷启动市场转化验收线（≥15 个真实认领验真 或 卖出第 1 个 `$99/月` 早鸟赞助位）**：需发布 `LAUNCH_KIT_X_REDDIT.md` 并在真实社区运行 14~30 天后检验，**当前标为「未验证」**。
