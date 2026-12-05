# SHUYUN LAB · 个人互动实验室

用 Vite、TypeScript 和模块化 CSS 构建的个人作品库。构建时生成首页 HTML，浏览器端脚本负责筛选、主题、复制链接和 Canvas 背景。页面使用系统字体和内联 SVG。

## 本地预览

使用 Node.js 22.12 或更新版本。

```powershell
npm ci
npm run dev
```

`npx tsc --noEmit` 检查类型，`npm run build` 生成 `dist/`，`npm run preview` 预览生产产物。

## 10 秒加入新作品

打开 `src/data/projects.ts`，复制一条现有记录，改好 `id`、标题、简介、分类、标签和链接。分类、站点作品总数、已上线数量会自动更新。

- `status` 接受 `live`、`building` 和 `planned`。填好链接并设为 `live` 后，卡片显示打开与复制按钮。
- `featured: true` 会将作品置顶并使用大卡片。通过 `accent` 配置强调色，`template` 可选 `race`、`vault`、`pulse`、`clip` 或 `generic`。
- 在 `src/data/profile.ts` 修改站名、简介、站长昵称和社交链接。空白 URL 自动隐藏。二维码可保存到 `public/` 后填写 `./wechat-qr.png` 等相对链接。
- LocalVault 的 GitHub Pages 路径为 `/LocalVault/`，迁移时可在对应记录里更新访问地址。

## 项目结构

| 路径 | 职责 |
| --- | --- |
| `src/data/` | 站点资料、社交链接、作品目录 |
| `src/ui/`、`src/styles/` | 页面组件、图标与响应式样式 |
| `src/visuals/` | 轨道球和四套程序化 SVG 封面 |
| `src/effects/`、`src/main.ts` | Canvas、悬停动效与页面交互 |
| `vite.config.ts` | 构建时渲染首页、配置相对资源路径 |
| `.github/workflows/deploy.yml` | 构建并部署 `dist/` |

## 三步上线

1. 在 GitHub 的 `user-shuyun` 账号下创建公开空仓库 `user-shuyun.github.io`。已有同名仓库时，先在其现有 `main` 上合入本站文件。
2. 若是空仓库，在项目目录执行以下命令。

   ```powershell
   git init -b main
   git add .
   git commit -m "Launch SHUYUN LAB"
   git remote add origin https://github.com/user-shuyun/user-shuyun.github.io.git
   git push -u origin main
   ```

3. 在仓库打开 **Settings → Pages**，将 **Source** 设为 **GitHub Actions**。回到 **Actions**，如首次推送早于启用 Pages，就手动运行 **Deploy SHUYUN LAB to Pages**。工作流成功后打开 [SHUYUN LAB 首页](https://user-shuyun.github.io/)。今后推送 `main` 会自动部署。 [GitHub Pages 自定义工作流文档](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
