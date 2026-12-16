# SHUYUN LAB · 个人互动实验室

[ORBITA 引力漫游](https://user-shuyun.github.io/) 从地球出发，穿过深空，抵达舒韫的互动实验室。滚轮和触屏滑动控制镜头，左右方向键切换章节，右上角的目录可直接选择天体或作品。

[作品星系](https://user-shuyun.github.io/#works) · [影像](https://user-shuyun.github.io/#videos) · [演示](https://user-shuyun.github.io/#decks) · [认识舒韫](https://user-shuyun.github.io/#about) · [独立行星馆](https://user-shuyun.github.io/orbita/)

首页和旧书签 `/#projects` 打开时都从地球出发。需要从独立作品返回作品星系时，请使用 `/#works`。

## 本地预览

使用 Node.js 22.12 或更新版本。安装依赖后启动 Vite。

```powershell
npm ci
npm run dev
```

运行 `npm run build` 生成 `dist/`，再用 `npm run preview` 在浏览器预览发布版本。推送到 `main` 会触发已有的 GitHub Actions 工作流，把 `dist/` 发布到 GitHub Pages。

## 维护网站

| 路径 | 内容 |
| --- | --- |
| `index.html` | 首页、个人介绍、访谈和媒体播放器 |
| `src/orbita/gravity.js` | 漫游章节、作品目录、影像清单和导航 |
| `src/orbita/worlds.js` | 各作品星球的材质与运动 |
| `src/orbita/gravity.css`、`src/orbita/kinetics.css` | 响应式排版与交互动效 |
| `orbita/index.html`、`src/orbita/main.js` | 独立行星馆 |
| `public/orbita/assets/` | 天体贴图、字体、授权说明和无 WebGL 时的静态图 |
| `public/` 下的其他目录 | 保留原网址的独立项目、影片和演示文件 |
| `vite.config.ts` | 首页和行星馆共用的双入口构建配置 |
| `.github/workflows/deploy.yml` | GitHub Pages 发布流程 |

作品的目录标识与对应的星球和备用图文件名保持一致，注意 `LocalVault` 的大小写。极线赛车和 LocalVault 分别链接到各自独立的 GitHub Pages 站点。旧版首页的 TypeScript 源码仍保留在仓库中，当前首页使用 `src/orbita/`。
