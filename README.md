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
| `src/orbita/cassini.js`、`src/orbita/cassini.css` | 《行星漫游》的隐藏观测镜头与交互 |
| `public/orbita/assets/` | 天体贴图、字体、授权说明和无 WebGL 时的静态图 |
| `public/` 下的其他目录 | 保留原网址的独立项目、影片和演示文件 |
| `vite.config.ts` | 首页和行星馆共用的双入口构建配置 |
| `.github/workflows/deploy.yml` | GitHub Pages 发布流程 |

作品的目录标识与对应的星球和备用图文件名保持一致，注意 `LocalVault` 的大小写。极线赛车和 LocalVault 分别链接到各自独立的 GitHub Pages 站点。旧版首页的 TypeScript 源码仍保留在仓库中，当前首页使用 `src/orbita/`。

<details>
<summary>隐藏镜头的测试方法、影像来源与计算依据</summary>

在土星页点光环上的闪光或诗句里的「八十分钟」，也可以直接打开本地预览的 `/orbita/#cassini`。移动鼠标或拖动手指寻找地球。「给我线索」可以跳过寻找。点「0.15 像素」展开比例示意，方向键切换镜头，Esc 返回土星。关闭动效后可以直接切换照片。

三幅影像均拍摄于 2013 年 7 月 19 日，署名 NASA/JPL-Caltech/Space Science Institute，保存在 `public/orbita/assets/cassini/`。全景使用原始 JPEG，另两幅由 NASA 发布的 TIFF 无损转为 WebP。切换镜头时按地球在各自原图中的位置对齐，刻度、标注、蓝点提示和比例示意由网页绘制。

- [PIA17172 土星全景](https://www.jpl.nasa.gov/images/pia17172-the-day-the-earth-smiled/)由 141 张广角照片拼成。地球位于右下方的 G 环与 E 环之间。[任务记录](https://science.nasa.gov/missions/cassini/cassini-significant-events-07172013-07232013/)记载了地球上的人们向飞船挥手的故事。
- [PIA17171 广角照片](https://www.jpl.nasa.gov/images/pia17171-the-day-the-earth-smiled-sneak-preview/)中，地球所在距离的像素尺度约为 86,620 公里。用[地球平均半径](https://ssd.jpl.nasa.gov/planets/phys_par.html)的两倍除以这个尺度，得到直径约合 0.147 像素。亮斑的宽度还受[相机点扩散函数](https://planetarydata.jpl.nasa.gov/img/data/cassini/cassini_orbiter/coiss_0011_v4.2/document/iss_data_user_guide_180916.pdf#page=90)影响。
- [PIA14949 地月合影](https://www.jpl.nasa.gov/images/pia14949-one-special-day-in-the-life-of-planet-earth/)结合了窄角和广角相机的影像。拍摄时距地球约 1,445,858,000 公里，除以[真空光速](https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-7-rules-and-style-conventions-expressing-values) 299,792.458 公里/秒，单程约 4,823 秒。页面时钟用访客设备的本地时间减去这段光行时间，演示相同距离下的观测延迟。

</details>
