import { setupAmbient } from './effects/ambient'
import { setupSpotlight } from './effects/spotlight'
import { videos } from './data/videos'
import { decks, type PresentationDeck } from './data/decks'
import { icon } from './ui/icons'

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const grid = byId('project-grid')
const cards = Array.from(grid.querySelectorAll<HTMLElement>('.project-card'))
const filters = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-filter]'))
const search = byId<HTMLInputElement>('search')
const empty = byId('empty-state')
const count = byId('result-count')
let category = ''

function normalize(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
}
const cardText = cards.map(card => normalize(card.textContent ?? ''))

function applyFilters(): void {
  const words = normalize(search.value).split(' ').filter(Boolean)
  let visible = 0
  cards.forEach((card, index) => {
    card.hidden = !!(category && card.dataset.category !== category) || !words.every(word => cardText[index].includes(word))
    if (!card.hidden) visible++
  })
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)))
  count.textContent = category || words.length ? `显示 ${visible} / ${cards.length} 个作品` : `共 ${cards.length} 个作品`
  empty.hidden = visible !== 0
}
filters.forEach(button => button.addEventListener('click', () => {
  category = button.dataset.filter ?? ''
  applyFilters()
}))
search.addEventListener('input', applyFilters)
byId('clear-filters').addEventListener('click', () => {
  category = ''
  search.value = ''
  applyFilters()
  search.focus()
})
document.addEventListener('keydown', event => {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
  if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable], dialog')) return
  event.preventDefault()
  search.focus()
})

const themeButton = byId<HTMLButtonElement>('theme-toggle')
function displayTheme(light: boolean): void {
  document.documentElement.dataset.theme = light ? 'light' : 'dark'
  const label = light ? '切换深色主题' : '切换浅色主题'
  themeButton.setAttribute('aria-label', label)
  themeButton.title = label
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f2f5fb' : '#090c14')
}
displayTheme(document.documentElement.dataset.theme === 'light')
themeButton.addEventListener('click', () => {
  const light = document.documentElement.dataset.theme !== 'light'
  displayTheme(light)
  try { localStorage.setItem('shuyun-lab-theme', light ? 'light' : 'dark') } catch {
    // The theme still works if browser storage is unavailable.
  }
})

const toast = byId('toast')
let toastTimer = 0
function showCopied(): void {
  window.clearTimeout(toastTimer)
  toast.innerHTML = `${icon('check')}<span>链接已复制，快去分享吧</span>`
  toast.classList.add('visible')
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('visible')
    toast.replaceChildren()
  }, 2400)
}

async function copyLink(url: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(url)
    showCopied()
    return
  } catch {
    // Use a selection when the asynchronous clipboard is unavailable.
  }
  const previous = document.activeElement
  const helper = document.createElement('textarea')
  helper.value = url
  helper.readOnly = true
  helper.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
  document.body.append(helper)
  helper.select()
  let copied = false
  try { copied = document.execCommand('copy') } catch {
    // A manual copy dialog is also available.
  }
  helper.remove()
  if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
  if (copied) {
    showCopied()
  } else {
    const dialog = byId<HTMLDialogElement>('copy-dialog')
    const input = byId<HTMLInputElement>('manual-link')
    input.value = url
    dialog.showModal()
    input.select()
  }
}
document.querySelectorAll<HTMLElement>('[data-copy]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.copy) void copyLink(button.dataset.copy)
}))

function displayLoadTime(): void {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const elapsed = navigation?.loadEventEnd
  if (elapsed && elapsed > 0) byId('load-time').textContent = `加载 ${Math.round(elapsed)} ms`
}
if (document.readyState === 'complete') window.setTimeout(displayLoadTime)
else window.addEventListener('load', () => window.setTimeout(displayLoadTime), { once: true })

const videoGrid = byId('video-grid')
const videoDialog = byId<HTMLDialogElement>('video-dialog')
const videoPlayer = byId<HTMLVideoElement>('video-player')
const videoTitle = byId('video-dialog-title')
const videoCategory = byId('video-dialog-category')
const videoDuration = byId('video-dialog-duration')
const videoDesc = byId('video-dialog-desc')
const videoTags = byId('video-dialog-tags')
const videoRelated = byId<HTMLAnchorElement>('video-dialog-related')
const videoShare = byId<HTMLButtonElement>('video-dialog-share')
const videoMap = new Map(videos.map(item => [item.id, item]))
let activeVideoShareUrl = ''

function stopVideoPlayer(): void {
  videoPlayer.pause()
  videoPlayer.removeAttribute('src')
  videoPlayer.load()
}

function openVideo(id: string, autoPlay = true): void {
  const item = videoMap.get(id)
  if (!item) return
  videoTitle.textContent = item.title
  videoCategory.textContent = item.category
  videoDuration.textContent = `${item.englishSubtitle.toUpperCase()} · ${item.duration}`
  videoDesc.textContent = item.description
  videoTags.replaceChildren(...item.tags.map(tag => {
    const li = document.createElement('li')
    li.textContent = tag
    return li
  }))
  if (item.relatedUrl) {
    videoRelated.hidden = false
    videoRelated.href = item.relatedUrl
    videoRelated.innerHTML = `${item.relatedLabel ?? '相关体验'} ${icon('external')}`
  } else {
    videoRelated.hidden = true
    videoRelated.removeAttribute('href')
  }
  activeVideoShareUrl = `${window.location.origin}${window.location.pathname}?video=${encodeURIComponent(item.id)}`
  videoPlayer.poster = item.posterSrc
  videoPlayer.src = item.videoSrc
  videoPlayer.currentTime = 0
  if (!videoDialog.open) videoDialog.showModal()
  if (autoPlay) {
    void videoPlayer.play().catch(() => {
      // Autoplay can be blocked on initial page-load deep links; user can press play manually.
    })
  }
}

document.querySelectorAll<HTMLElement>('[data-play-video]').forEach(trigger => {
  trigger.addEventListener('click', () => {
    const id = trigger.dataset.playVideo
    if (id) openVideo(id, true)
  })
})
byId('video-dialog-close').addEventListener('click', () => videoDialog.close())
videoDialog.addEventListener('close', stopVideoPlayer)
videoDialog.addEventListener('click', (event) => {
  if (event.target === videoDialog) videoDialog.close()
})
videoShare.addEventListener('click', () => {
  if (activeVideoShareUrl) void copyLink(activeVideoShareUrl)
})

const requestedVideo = new URLSearchParams(window.location.search).get('video')
if (requestedVideo && videoMap.has(requestedVideo)) {
  openVideo(requestedVideo, false)
}

const deckList = byId('deck-list')
const deckDialog = byId<HTMLDialogElement>('deck-dialog')
const deckTitle = byId('deck-dialog-title')
const deckCategory = byId('deck-dialog-category')
const deckCounter = byId('deck-dialog-counter')
const deckDownload = byId<HTMLAnchorElement>('deck-dialog-download')
const deckFullscreenBtn = byId<HTMLButtonElement>('deck-dialog-fullscreen')
const deckStage = byId('deck-stage')
const deckStageImg = byId<HTMLImageElement>('deck-stage-img')
const deckPrev = byId<HTMLButtonElement>('deck-prev')
const deckNext = byId<HTMLButtonElement>('deck-next')
const deckChapter = byId('deck-slide-chapter')
const deckSlideTitle = byId('deck-slide-title')
const deckSlideCaption = byId('deck-slide-caption')
const deckThumbs = byId('deck-thumbs')
const deckShare = byId<HTMLButtonElement>('deck-dialog-share')
const deckMap = new Map(decks.map(item => [item.id, item]))

let activeDeck: PresentationDeck | null = null
let activeSlideIndex = 0
let activeDeckShareUrl = ''
let slideTouchStartX = 0

function preloadSlide(deck: PresentationDeck, index: number): void {
  const target = deck.slides[index]
  if (!target) return
  const img = new Image()
  img.src = target.imageSrc
}

function renderActiveSlide(): void {
  if (!activeDeck) return
  const total = activeDeck.slides.length
  const slide = activeDeck.slides[activeSlideIndex]
  if (!slide) return

  deckCounter.textContent = `${String(activeSlideIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`
  deckChapter.textContent = slide.chapter
  deckSlideTitle.textContent = slide.title
  deckSlideCaption.textContent = slide.caption
  deckPrev.disabled = activeSlideIndex <= 0
  deckNext.disabled = activeSlideIndex >= total - 1

  deckStageImg.classList.add('is-switching')
  deckStageImg.src = slide.imageSrc
  deckStageImg.alt = `${activeDeck.title} - 第 ${activeSlideIndex + 1} 页：${slide.title}`
  window.requestAnimationFrame(() => deckStageImg.classList.remove('is-switching'))

  Array.from(deckThumbs.querySelectorAll<HTMLButtonElement>('.deck-thumb-btn')).forEach((btn, idx) => {
    const isCurrent = idx === activeSlideIndex
    btn.classList.toggle('is-active', isCurrent)
    btn.setAttribute('aria-selected', String(isCurrent))
    if (isCurrent) {
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    }
  })

  preloadSlide(activeDeck, activeSlideIndex + 1)
  preloadSlide(activeDeck, activeSlideIndex - 1)
}

function stepSlide(delta: number): void {
  if (!activeDeck) return
  const next = Math.max(0, Math.min(activeDeck.slides.length - 1, activeSlideIndex + delta))
  if (next === activeSlideIndex) return
  activeSlideIndex = next
  renderActiveSlide()
}

function openDeck(id: string, initialSlide = 0): void {
  const deck = deckMap.get(id)
  if (!deck) return
  activeDeck = deck
  activeSlideIndex = Math.max(0, Math.min(deck.slides.length - 1, initialSlide))
  activeDeckShareUrl = `${window.location.origin}${window.location.pathname}?deck=${encodeURIComponent(deck.id)}`

  deckTitle.textContent = deck.title
  deckCategory.textContent = deck.category
  deckDownload.href = deck.downloadSrc
  deckDownload.download = deck.downloadName

  deckThumbs.replaceChildren(...deck.slides.map((slide, idx) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'deck-thumb-btn'
    btn.setAttribute('role', 'tab')
    btn.setAttribute('aria-label', `第 ${idx + 1} 页：${slide.title}`)
    btn.title = `${String(idx + 1).padStart(2, '0')} · ${slide.title}`
    btn.innerHTML = `<img src="${slide.thumbSrc}" alt="" loading="lazy" decoding="async"><span>${String(idx + 1).padStart(2, '0')}</span>`
    btn.addEventListener('click', () => {
      activeSlideIndex = idx
      renderActiveSlide()
    })
    return btn
  }))

  if (!deckDialog.open) deckDialog.showModal()
  renderActiveSlide()
}

function toggleDeckFullscreen(): void {
  if (document.fullscreenElement === deckStage) {
    void document.exitFullscreen().catch(() => {})
  } else if (deckStage.requestFullscreen) {
    void deckStage.requestFullscreen().catch(() => {})
  }
}

document.querySelectorAll<HTMLElement>('[data-open-deck]').forEach(trigger => {
  trigger.addEventListener('click', () => {
    const id = trigger.dataset.openDeck
    const idx = Number.parseInt(trigger.dataset.slideIndex ?? '0', 10)
    if (id) openDeck(id, Number.isNaN(idx) ? 0 : idx)
  })
})
deckPrev.addEventListener('click', () => stepSlide(-1))
deckNext.addEventListener('click', () => stepSlide(1))
deckFullscreenBtn.addEventListener('click', toggleDeckFullscreen)
byId('deck-dialog-close').addEventListener('click', () => deckDialog.close())
deckDialog.addEventListener('click', event => {
  if (event.target === deckDialog) deckDialog.close()
})
deckDialog.addEventListener('close', () => {
  if (document.fullscreenElement === deckStage) {
    void document.exitFullscreen().catch(() => {})
  }
})
deckShare.addEventListener('click', () => {
  if (activeDeckShareUrl) void copyLink(activeDeckShareUrl)
})
deckStage.addEventListener('touchstart', event => {
  slideTouchStartX = event.changedTouches[0]?.clientX ?? 0
}, { passive: true })
deckStage.addEventListener('touchend', event => {
  const dx = (event.changedTouches[0]?.clientX ?? 0) - slideTouchStartX
  if (Math.abs(dx) > 42) stepSlide(dx < 0 ? 1 : -1)
}, { passive: true })

document.addEventListener('keydown', event => {
  if (!deckDialog.open) return
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === ' ') {
    event.preventDefault()
    stepSlide(1)
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'PageUp') {
    event.preventDefault()
    stepSlide(-1)
  } else if (event.key === 'Home') {
    event.preventDefault()
    activeSlideIndex = 0
    renderActiveSlide()
  } else if (event.key === 'End' && activeDeck) {
    event.preventDefault()
    activeSlideIndex = activeDeck.slides.length - 1
    renderActiveSlide()
  } else if (event.key === 'f' || event.key === 'F') {
    event.preventDefault()
    toggleDeckFullscreen()
  }
})

const params = new URLSearchParams(window.location.search)
const requestedDeck = params.get('deck')
if (requestedDeck && deckMap.has(requestedDeck)) {
  const requestedSlide = Number.parseInt(params.get('slide') ?? '1', 10)
  openDeck(requestedDeck, Number.isNaN(requestedSlide) ? 0 : Math.max(0, requestedSlide - 1))
}

setupSpotlight(grid)
setupSpotlight(videoGrid)
setupSpotlight(deckList)
setupAmbient(byId<HTMLCanvasElement>('ambient'))
