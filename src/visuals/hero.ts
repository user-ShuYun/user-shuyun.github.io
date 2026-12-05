const globe = { x: 302, y: 158, r: 111 }
const turn = Math.PI * 2
const trim = (value: number) => String(Math.round(value * 10) / 10)

// Orthographic projection with a tilted polar axis. Both families of lines share
// the same small displacement, so the surface stays continuous at the crossovers.
function surface(latitude: number, longitude: number) {
  const latitudeWarp = latitude + 0.15 * Math.cos(latitude) ** 2 * Math.sin(2 * longitude + 2.6 * latitude)
  const longitudeWarp = longitude + 0.4 * Math.sin(2.4 * latitude + 0.6)
  const x = Math.cos(latitudeWarp) * Math.cos(longitudeWarp)
  const latitudeY = Math.sin(latitudeWarp)
  const longitudeZ = Math.cos(latitudeWarp) * Math.sin(longitudeWarp)
  const y = latitudeY * 0.961 - longitudeZ * 0.276
  const z = latitudeY * 0.276 + longitudeZ * 0.961
  return {
    x: globe.x + globe.r * (x * 0.907 - y * 0.421),
    y: globe.y - globe.r * (x * 0.421 + y * 0.907),
    z,
  }
}

function meshPath(direction: 'latitude' | 'longitude', fixed: number) {
  const count = direction === 'latitude' ? 56 : 30
  let path = ''
  let visible = false
  for (let index = 0; index <= count; index++) {
    const progress = index / count
    const point = direction === 'latitude'
      ? surface(fixed, progress * turn)
      : surface((progress - 0.5) * Math.PI, fixed)
    if (point.z > -0.04) {
      path += `${visible ? ' ' : 'M'}${trim(point.x)},${trim(point.y)}`
      visible = true
    } else {
      visible = false
    }
  }
  return path
}

function starField() {
  let seed = 921
  const random = () => {
    seed = (seed * 48271) % 2147483647
    return seed / 2147483647
  }
  return Array.from({ length: 64 }, () => {
    const x = trim(38 + random() * 504)
    const y = trim(12 + random() * 286)
    return `<circle cx="${x}" cy="${y}" r="${trim(0.4 + random() * 0.7)}" opacity="${trim(0.16 + random() * 0.56)}"/>`
  }).join('')
}

// This module renders once during the Vite HTML transform. The browser receives
// ordinary SVG paths and never needs to recalculate the mesh while scrolling.
export function heroArt(): string {
  const parallels = Array.from({ length: 27 }, (_, i) => meshPath('latitude', ((i - 13) / 28) * Math.PI))
  const meridians = Array.from({ length: 44 }, (_, i) => meshPath('longitude', (i / 44) * turn))
  const brightBands = [3, 9, 15, 21, 25].map(index => parallels[index]).join('')
  return `<svg class="lab-orb" width="580" height="316" viewBox="0 0 580 316" fill="none" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="lab-orb-space"><stop stop-color="#3862f8" stop-opacity=".34"/><stop offset=".49" stop-color="#384fe4" stop-opacity=".15"/><stop offset="1" stop-color="#283caa" stop-opacity="0"/></radialGradient>
      <radialGradient id="lab-orb-body" cx=".28" cy=".24" r=".88"><stop class="lab-orb-lit"/><stop offset=".43" class="lab-orb-mid"/><stop offset=".8" class="lab-orb-shade"/><stop offset="1" class="lab-orb-rim"/></radialGradient>
      <linearGradient id="lab-orb-wire" x1="194" y1="78" x2="406" y2="226" gradientUnits="userSpaceOnUse"><stop stop-color="#72f6ff"/><stop offset=".22" stop-color="#4ac9ff"/><stop offset=".49" stop-color="#5b7dff"/><stop offset=".76" stop-color="#a896ff"/><stop offset="1" stop-color="#52d8ff"/></linearGradient>
      <linearGradient id="lab-orb-path" x1="-214" y1="0" x2="214" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#2c76ba" stop-opacity=".45"/><stop offset=".26" stop-color="#68d8ff"/><stop offset=".58" stop-color="#8ca5ff"/><stop offset=".84" stop-color="#b7b8ff"/><stop offset="1" stop-color="#6898d9" stop-opacity=".5"/></linearGradient>
      <radialGradient id="lab-orb-halo"><stop stop-color="#dcfdff"/><stop offset=".14" stop-color="#89efff"/><stop offset=".28" stop-color="#42c7ff" stop-opacity=".64"/><stop offset="1" stop-color="#329eff" stop-opacity="0"/></radialGradient>
      <clipPath id="lab-orb-disc"><circle cx="302" cy="158" r="111"/></clipPath>
      <path id="lab-orb-bands" d="${brightBands}"/>
    </defs>
    <ellipse class="lab-orb-haze" cx="301" cy="165" rx="244" ry="152" fill="url(#lab-orb-space)"/>
    <g class="lab-orb-stars">${starField()}</g>
    <g class="lab-orb-guides" stroke-width=".7">
      <path d="M48 201h6m-3-3v6m463-114h6m-3-3v6M136 28h6m-3-3v6m316 251h6m-3-3v6"/>
      <ellipse cx="302" cy="158" rx="239" ry="76" transform="rotate(-18 302 158)" stroke-dasharray="1 6"/>
    </g>
    <g transform="translate(302 158) rotate(-18)" stroke="url(#lab-orb-path)">
      <ellipse rx="215" ry="55" stroke-width=".84"/>
      <ellipse rx="208" ry="53" stroke-width=".5" opacity=".46"/>
    </g>
    <g class="lab-orb-inclined" transform="translate(302 158) rotate(36)" stroke-width=".78"><ellipse rx="152" ry="47"/></g>
    <circle cx="302" cy="158" r="113" stroke="url(#lab-orb-wire)" opacity=".09" stroke-width="7"/>
    <circle cx="302" cy="158" r="111" fill="url(#lab-orb-body)"/>
    <g clip-path="url(#lab-orb-disc)" stroke="url(#lab-orb-wire)" stroke-linejoin="round" stroke-linecap="round">
      <path d="${meridians.join('')}" stroke-width=".63" class="lab-orb-longitudes"/>
      <path d="${parallels.join('')}" stroke-width=".82" class="lab-orb-latitudes"/>
      <use href="#lab-orb-bands" stroke-width="3.6" opacity=".11"/>
      <use href="#lab-orb-bands" stroke-width="1" opacity=".86"/>
    </g>
    <circle cx="302" cy="158" r="110.9" stroke="url(#lab-orb-wire)" stroke-width="1.1" opacity=".78"/>
    <g transform="translate(302 158) rotate(36)" class="lab-orb-inclined"><path d="M-152 0a152 47 0 0 0 304 0" stroke-width=".85"/><circle cx="107.5" cy="33.2" r="2" fill="currentColor" stroke="none"/></g>
    <g transform="translate(302 158) rotate(-18)" stroke="url(#lab-orb-path)">
      <path d="M-215 0a215 55 0 0 0 430 0" stroke-width="4.5" opacity=".1"/>
      <path d="M-215 0a215 55 0 0 0 430 0" stroke-width="1.45"/>
      <g class="lab-orb-ticks" stroke-width="2.6" stroke-dasharray="1 5.5"><path d="M-205.5 16.2a215 55 0 0 0 51.7 22.2"/></g>
      <circle cx="-195" cy="23.2" r="2.3" fill="#b5f8ff" stroke="none"/>
      <g transform="translate(180 30.1)"><circle class="lab-orb-pulse" r="13" fill="url(#lab-orb-halo)" stroke="none"/><circle r="2.5" fill="#e3fcff" stroke="none"/></g>
    </g>
  </svg>`
}
