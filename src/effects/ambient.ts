interface Star {
  x: number
  y: number
  depth: number
  phase: number
}

function makeStars(count: number): Star[] {
  let seed = 7183
  const next = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }

  return Array.from({ length: count }, () => ({
    x: next(),
    y: next(),
    depth: next(),
    phase: next() * Math.PI * 2,
  }))
}

export function setupAmbient(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext('2d', { alpha: true })
  if (!context) return
  const ctx = context
  canvas.style.pointerEvents = 'none'
  canvas.setAttribute('aria-hidden', 'true')

  const pointer = matchMedia('(hover: hover) and (pointer: fine)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const stars = makeStars(110)
  const cursor = { x: 0.5, y: 0.5, active: false }
  let panX = 0
  let panY = 0
  let frame = 0
  let timer = 0

  function stop(): void {
    window.clearTimeout(timer)
    cancelAnimationFrame(frame)
    frame = 0
  }

  function queue(): void {
    if (document.hidden || frame) return
    window.clearTimeout(timer)
    frame = requestAnimationFrame(draw)
  }

  function draw(now: number): void {
    frame = 0
    if (document.hidden) return
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height) return

    const animated = pointer.matches && !reduced.matches
    const ratio = Math.min(window.devicePixelRatio || 1, animated ? 1.5 : 1)
    const pixelWidth = Math.round(width * ratio)
    const pixelHeight = Math.round(height * ratio)
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth
      canvas.height = pixelHeight
    }

    const light = document.documentElement.dataset.theme === 'light'
    const tint = light ? '54, 101, 151' : '126, 173, 221'
    const time = animated ? now / 1000 : 0
    const targetX = animated && cursor.active ? (cursor.x - 0.5) * 14 : 0
    const targetY = animated && cursor.active ? (cursor.y - 0.5) * 12 : 0
    panX += (targetX - panX) * 0.16
    panY += (targetY - panY) * 0.16

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.clearRect(0, 0, width, height)
    const cell = animated ? 62 : 46
    ctx.lineWidth = 0.65
    ctx.strokeStyle = `rgba(${tint}, ${light ? 0.075 : 0.062})`
    ctx.beginPath()
    const gridX = panX * 0.24
    const gridY = panY * 0.24
    for (let x = gridX; x <= width; x += cell) {
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
    }
    for (let y = gridY; y <= height; y += cell) {
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
    }
    ctx.stroke()

    const visibleStars = Math.min(stars.length, Math.ceil(width * height / 12500))
    for (let i = 0; i < visibleStars; i++) {
      const star = stars[i]
      const intensity = 0.22 + 0.13 * star.depth + 0.06 * Math.sin(time * 0.38 + star.phase)
      ctx.fillStyle = `rgba(${tint}, ${intensity})`
      ctx.beginPath()
      ctx.arc(star.x * width + panX * star.depth, star.y * height + panY * star.depth,
        0.45 + star.depth * 0.58, 0, Math.PI * 2)
      ctx.fill()
    }

    if (animated) {
      const streakEnd = ((time * 24 + 165) % (width + 190)) - 20
      const streakY = Math.round(height * 0.38 / cell) * cell + gridY
      const trail = ctx.createLinearGradient(streakEnd - 125, 0, streakEnd, 0)
      trail.addColorStop(0, `rgba(${tint}, 0)`)
      trail.addColorStop(1, `rgba(${tint}, 0.24)`)
      ctx.fillStyle = trail
      ctx.fillRect(streakEnd - 125, streakY, 125, 0.9)

      if (cursor.active) {
        const x = cursor.x * width
        const y = cursor.y * height
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 155)
        glow.addColorStop(0, `rgba(${tint}, 0.055)`)
        glow.addColorStop(1, `rgba(${tint}, 0)`)
        ctx.fillStyle = glow
        ctx.fillRect(x - 155, y - 155, 310, 310)
      }
      timer = window.setTimeout(queue, 46)
    }
  }

  window.addEventListener('pointermove', (event) => {
    if (!pointer.matches || reduced.matches || event.pointerType === 'touch') return
    cursor.x = event.clientX / window.innerWidth
    cursor.y = event.clientY / window.innerHeight
    cursor.active = true
  }, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => { cursor.active = false })
  window.addEventListener('blur', () => { cursor.active = false })
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : queue())
  window.addEventListener('pagehide', stop)
  window.addEventListener('pageshow', queue)
  window.addEventListener('resize', queue, { passive: true })
  reduced.addEventListener('change', queue)
  pointer.addEventListener('change', queue)
  new MutationObserver(queue).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-theme'],
  })
  queue()
}
