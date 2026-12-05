export function setupSpotlight(root: HTMLElement): void {
  const precise = matchMedia('(hover: hover) and (pointer: fine)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let active: HTMLElement | null = null
  let frame = 0
  let pointerX = 0
  let pointerY = 0

  function clear(): void {
    cancelAnimationFrame(frame)
    frame = 0
    if (!active) return
    active.classList.remove('is-lit')
    for (const key of ['--spot-x', '--spot-y', '--tilt-x', '--tilt-y']) {
      active.style.removeProperty(key)
    }
    active = null
  }

  function paint(): void {
    frame = 0
    if (!active) return
    const box = active.getBoundingClientRect()
    if (!box.width || !box.height) return clear()
    const x = Math.min(1, Math.max(0, (pointerX - box.left) / box.width))
    const y = Math.min(1, Math.max(0, (pointerY - box.top) / box.height))
    active.style.setProperty('--spot-x', `${(100 * x).toFixed(1)}%`)
    active.style.setProperty('--spot-y', `${(100 * y).toFixed(1)}%`)
    active.style.setProperty('--tilt-x', `${((0.5 - y) * 2.6).toFixed(2)}deg`)
    active.style.setProperty('--tilt-y', `${((x - 0.5) * 2.6).toFixed(2)}deg`)
    active.classList.add('is-lit')
  }

  root.addEventListener('pointermove', (event) => {
    if (!precise.matches || reduced.matches || event.pointerType === 'touch') return
    const target = event.target instanceof Element ? event.target : null
    const card = target?.closest<HTMLElement>('.project-card') ?? null
    if (active !== card) clear()
    if (!card) return
    active = card
    pointerX = event.clientX
    pointerY = event.clientY
    if (!frame) frame = requestAnimationFrame(paint)
  }, { passive: true })
  root.addEventListener('pointerout', (event) => {
    if (active && (!(event.relatedTarget instanceof Node) || !active.contains(event.relatedTarget))) clear()
  })
  root.addEventListener('pointercancel', clear)
  window.addEventListener('blur', clear)
  document.addEventListener('visibilitychange', clear)
  precise.addEventListener('change', clear)
  reduced.addEventListener('change', clear)
}
