import { profile } from '../data/profile'
import { projects, type Project } from '../data/projects'
import { videos, type VideoWork } from '../data/videos'
import { heroArt } from '../visuals/hero'
import { projectCover } from '../visuals/covers'
import { icon, type IconName } from './icons'

export function esc(value: string): string {
  const escapes: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
  return value.replace(/[&<>"']/g, char => escapes[char])
}

const statusLabels = { live: '已上线', building: '开发中', planned: '筹备中' }
const configuredSocials = profile.socials.filter(social => social.url.trim())
const categoryIcons: Record<string, IconName> = { '暗黑独立游戏': 'game', '3D 互动游戏': 'game', '纯本地工具': 'shield', '治愈轻应用': 'bell', '实验室预告': 'flask' }

function wordmark(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return esc(name)
  const last = parts.pop()!
  return `${esc(parts.join(' '))} <em>${esc(last)}</em>`
}

function projectCard(project: Project): string {
  const { id, title, englishSubtitle, description, category, tags, status, url, template } = project
  const hasLink = status === 'live' && url.trim()
  const accent = /^#[a-f\d]{6}$/i.test(project.accent) ? project.accent : '#9DABFF'
  const [brand, ...rest] = title.split(' · ')
  const titleParts = rest.length ? `<strong>${esc(brand)}</strong><span class="title-dot"> · </span>${esc(rest.join(' · '))}` : esc(title)
  return `<article class="project-card ${project.featured ? 'is-featured' : 'is-compact'}" data-category="${esc(category)}" style="--project-accent:${accent}" aria-labelledby="project-${esc(id)}">
    <div class="card-cover">
      ${project.coverImage
        ? `<img class="project-cover-image" src="${esc(project.coverImage)}" alt="" loading="lazy" decoding="async">`
        : projectCover(template, id)}
      <span class="status-badge status-${status}"><i></i>${statusLabels[status]}</span>
    </div>
    <div class="card-body">
      <p class="project-kind">${icon(categoryIcons[category] ?? 'grid')}${esc(category)}<span class="kind-divider">/</span><span lang="en">${esc(englishSubtitle)}</span></p>
      <h3 id="project-${esc(id)}">${titleParts}</h3>
      <p class="card-desc">${esc(description)}</p>
      <ul class="tags" aria-label="亮点">${tags.map(tag => `<li>${esc(tag)}</li>`).join('')}</ul>
      ${hasLink ? `<div class="card-actions"><a class="open-project" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="在新标签页打开 ${esc(brand)}">立即打开 ${icon('external')}</a><button type="button" class="copy-project" data-copy="${esc(url)}" aria-label="复制 ${esc(brand)} 链接">${icon('copy')}复制链接</button></div>` : `<p class="preview-status"><i></i>${statusLabels[status]}${status === 'live' ? ' · 链接待更新' : ' · 敬请期待'}</p>`}
    </div>
  </article>`
}

function videoCard(video: VideoWork): string {
  const { id, title, englishSubtitle, description, category, duration, tags, posterSrc, relatedUrl, relatedLabel } = video
  const accent = /^#[a-f\d]{6}$/i.test(video.accent) ? video.accent : '#9DABFF'
  const shareUrl = `${profile.siteUrl.replace(/\/+$/, '')}/?video=${encodeURIComponent(id)}`
  return `<article class="project-card video-card" style="--project-accent:${accent}" aria-labelledby="video-${esc(id)}">
    <button type="button" class="video-cover-btn" data-play-video="${esc(id)}" aria-label="站内播放：${esc(title)}">
      <img src="${esc(posterSrc)}" alt="${esc(title)}" width="1200" height="750" loading="lazy" decoding="async">
      <span class="video-cover-shade" aria-hidden="true"></span>
      <span class="status-badge status-live"><i></i>${esc(category)}</span>
      <span class="video-play-orb" aria-hidden="true">${icon('play')}</span>
      <span class="video-duration">${esc(duration)}</span>
    </button>
    <div class="card-body">
      <p class="project-kind">${icon('video')}${esc(category)}<span class="kind-divider">/</span><span lang="en">${esc(englishSubtitle)}</span></p>
      <h3 id="video-${esc(id)}">${esc(title)}</h3>
      <p class="card-desc">${esc(description)}</p>
      <ul class="tags" aria-label="亮点">${tags.map(tag => `<li>${esc(tag)}</li>`).join('')}</ul>
      <div class="card-actions">
        <button type="button" class="play-video-btn" data-play-video="${esc(id)}">${icon('play')}站内播放</button>
        ${relatedUrl ? `<a class="open-project" href="${esc(relatedUrl)}" target="_blank" rel="noopener noreferrer">${esc(relatedLabel ?? '相关体验')} ${icon('external')}</a>` : `<button type="button" class="copy-project" data-copy="${esc(shareUrl)}" aria-label="复制 ${esc(title)} 分享链接">${icon('copy')}复制链接</button>`}
      </div>
    </div>
  </article>`
}

export function renderHome(): string {
  const sorted = [...projects].sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
  const live = projects.filter(p => p.status === 'live').length
  const categories = [...new Set(projects.map(p => p.category))]
  const game = projects.find(p => p.id === profile.featuredGameId && p.status === 'live' && p.url.trim())
  const github = configuredSocials.find(social => social.kind === 'github')
  const brand = wordmark(profile.siteName)
  return `<a class="skip" href="#projects">跳到作品库</a>
    <canvas id="ambient" aria-hidden="true"></canvas>
    <header class="topbar">
      <div class="frame nav-inner">
        <a class="brand" href="#home" aria-label="${esc(profile.siteName)} 首页"><span class="brand-symbol">${icon('orbit')}</span><span>${brand}</span></a>
        <nav class="section-nav" aria-label="站内导航"><a href="#projects">作品库</a><a href="#videos">视频作品</a><a href="#about">关于实验室</a></nav>
        <div class="nav-tools">
          <a href="#projects" class="total-pill" aria-label="查看全部 ${projects.length} 个作品">${icon('layers')}<span>${projects.length} 个作品</span></a>
          <span class="nav-rule" aria-hidden="true"></span>
          <button class="icon-button theme-toggle" id="theme-toggle" type="button" title="切换深浅主题" aria-label="切换浅色主题">${icon('sun','sun-icon')}${icon('moon','moon-icon')}</button>
          ${github ? `<a class="icon-button" href="${esc(github.url)}" target="_blank" rel="noopener noreferrer" aria-label="在新标签页打开 GitHub">${icon('github')}</a>` : ''}
        </div>
      </div>
    </header>
    <main id="home" class="frame">
      <section class="hero" aria-labelledby="lab-title">
        <div class="hero-copy">
          <p class="hero-byline"><span class="online-light"></span>${esc(profile.nickname)}的独立开发作品集</p>
          <h1 id="lab-title"><span lang="en">${brand}</span><small>${esc(profile.subtitle)}</small></h1>
          <p class="hero-description">${esc(profile.description)}</p>
          <div class="hero-actions"><a class="button primary-button" href="#projects">探索全部作品 ${icon('arrow')}</a>
            ${game ? `<a class="button secondary-button" href="${esc(game.url)}" target="_blank" rel="noopener noreferrer">${icon('play')}一键试玩 3D 赛车</a>` : ''}</div>
          <ul class="hero-metrics"><li><i class="metric-light"></i><span><b>${live}</b> 个已上线作品</span></li><li>${icon('bolt')}100% 免费无广告</li><li>${icon('code')}纯本地 · 浏览器直玩</li></ul>
        </div>
        <div class="hero-visual" aria-hidden="true">${heroArt()}</div>
      </section>
      <section id="projects" class="project-section" aria-labelledby="works-title">
        <div class="section-head"><div class="heading-group"><span class="section-line"></span><h2 id="works-title">作品库</h2><span class="section-en" lang="en">Project index</span></div><span class="result-count" aria-live="polite" aria-atomic="true" id="result-count">共 ${projects.length} 个作品</span></div>
        <div class="filter-toolbar"><div class="filters" role="group" aria-label="按分类筛选">
          <button type="button" class="filter" data-filter="" aria-pressed="true">${icon('grid')}全部</button>
          ${categories.map(category => `<button type="button" class="filter" data-filter="${esc(category)}" aria-pressed="false">${icon(categoryIcons[category] ?? 'layers')}${esc(category)}</button>`).join('')}
        </div><label class="search-box">${icon('scan')}<input type="search" id="search" aria-label="搜索作品" placeholder="搜索作品、标签…" autocomplete="off" maxlength="100"><kbd aria-hidden="true">/</kbd></label></div>
        <div class="project-grid" id="project-grid">${sorted.map(projectCard).join('')}</div>
        <div class="empty-state" id="empty-state" hidden>${icon('scan')}<h3>没有找到匹配的作品</h3><button type="button" class="button secondary-button" id="clear-filters">清除筛选</button></div>
      </section>
      <section id="videos" class="video-section" aria-labelledby="videos-title">
        <div class="section-head"><div class="heading-group"><span class="section-line"></span><h2 id="videos-title">视频作品</h2><span class="section-en" lang="en">Selected videos</span></div><span class="result-count">共 ${videos.length} 部精选 · 站内原生播放</span></div>
        <div class="video-grid" id="video-grid">${videos.map(videoCard).join('')}</div>
      </section>
      <section id="about" class="follow-section" aria-labelledby="follow-title">
        <div class="follow-copy"><span class="follow-icon">${icon('orbit')}</span><div><h2 id="follow-title">关注实验室</h2><p>${esc(profile.about)}</p>
          <div class="socials">${configuredSocials.map(s => `<a href="${esc(s.url)}"${s.kind === 'mail' ? '' : ' target="_blank" rel="noopener noreferrer"'}>${icon(s.kind)}${esc(s.label)}${icon('external','tiny-arrow')}</a>`).join('')}</div></div></div>
        <button type="button" data-copy="${esc(profile.siteUrl)}" class="share-lab">${icon('link')}收藏 / 分享实验室${icon('arrow')}</button>
      </section>
    </main>
    <footer class="frame footer"><span>© ${new Date().getUTCFullYear()} ${esc(profile.siteName)} · ${esc(profile.nickname)}</span><span class="footer-tech"><span id="load-time"></span><i></i>纯前端 · 零追踪</span></footer>
    <div id="toast" class="toast" role="status" aria-atomic="true"></div>
    <dialog id="copy-dialog"><form method="dialog"><label for="manual-link">长按或选中复制链接</label><input id="manual-link" readonly><button class="button secondary-button">关闭</button></form></dialog>
    <dialog id="video-dialog" class="video-dialog" aria-labelledby="video-dialog-title">
      <div class="video-dialog-head">
        <div class="video-dialog-title-wrap">
          <div class="video-dialog-meta"><span class="video-dialog-badge" id="video-dialog-category">视频</span><span id="video-dialog-duration"></span></div>
          <h3 id="video-dialog-title"></h3>
        </div>
        <button type="button" class="icon-button video-dialog-close" id="video-dialog-close" aria-label="关闭视频播放窗口">${icon('close')}</button>
      </div>
      <div class="video-stage">
        <video id="video-player" controls playsinline preload="metadata"></video>
      </div>
      <div class="video-dialog-foot">
        <div class="video-dialog-info">
          <p class="video-dialog-desc" id="video-dialog-desc"></p>
          <ul class="video-dialog-tags" id="video-dialog-tags"></ul>
        </div>
        <div class="video-dialog-actions">
          <a class="button primary-button" id="video-dialog-related" href="#" target="_blank" rel="noopener noreferrer" hidden></a>
          <button type="button" class="button secondary-button" id="video-dialog-share">${icon('copy')}复制分享链接</button>
        </div>
      </div>
    </dialog>`
}
