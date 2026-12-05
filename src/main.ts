import { setupAmbient } from './effects/ambient'
import { setupSpotlight } from './effects/spotlight'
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

setupSpotlight(grid)
setupAmbient(byId<HTMLCanvasElement>('ambient'))
