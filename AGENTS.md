# 维护钩子

| 触发 | 同步动作 |
| --- | --- |
| 改编、增删第三方组件、直接依赖库或自托管字体 | 更新 `THIRD_PARTY_NOTICES.md`（同步版本、许可证标识、引用路径、改动说明与协议原文） |
| `assets/` 顶层子目录增删或用途调整 | 核对 `vite.config.ts` 中 `README_ONLY_DIRS` 过滤列表与 `README.md` 对应引用 |
| 根目录入口文件/目录、构建输出目录或资产路径变更 | 同步 `wrangler.toml`、`vite.config.ts`、`.github/workflows/deploy.yml` 及本文件 |
| `.github/workflows/` 新增、重命名或触发规则变更 | 核对输出分支与自动提交路径，并同步本文件备注 |

## 备注

- `README.md` 为 GitHub Profile 主页，不改写为项目三模块说明，不设 `README.zh-CN.md`。
- 不设 `docs/`：该目录保留在 `.gitignore` 中供本地规划草稿使用。
- 不设开源 `LICENSE`：`package.json` 保持 `UNLICENSED`。
- 定时数据更新 workflow 保持分拆命名：`.github/workflows/snake.yml` 与 `.github/workflows/stats-cards.yml`。
