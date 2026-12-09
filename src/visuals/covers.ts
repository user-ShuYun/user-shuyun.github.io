// Tokens such as @paint are scoped to each project when the SVG is rendered.
// All paths are authored in a 560 × 212 frame, shared by the gallery covers.
function wheel(x: number, y: number, scale: number): string {
  const spokes = Array.from({ length: 9 }, (_, i) =>
    `<path d="M-1-2 1-16 3-12 1 0Z" transform="rotate(${40 * i})"/>`,
  ).join('')
  return `<g transform="translate(${x} ${y}) rotate(-13) scale(${scale * 0.69} ${scale})">
    <ellipse rx="23" ry="25" fill="#09090d" stroke="#3b2826" stroke-width="2"/>
    <circle r="18" fill="#131621" stroke="#979398" stroke-width="1.6"/>
    <circle r="12" fill="#292b32"/><path d="m-9 7-3-4 2-8 5-2Z" fill="#ff703c"/>
    <g fill="#a8a6a4">${spokes}</g><circle r="3" fill="#ded0be"/></g>`
}

function racing(): string {
  return `<defs>
    <linearGradient id="@sky" x2="0" y2="1">
      <stop stop-color="#191625"/><stop offset=".41" stop-color="#793533"/><stop offset=".77" stop-color="#f06e37"/><stop offset="1" stop-color="#e9a065"/></linearGradient>
    <radialGradient id="@sunlight"><stop stop-color="#ffca73" stop-opacity=".75"/><stop offset="1" stop-color="#ff7044" stop-opacity="0"/></radialGradient>
    <linearGradient id="@sun" x2="0" y2="1"><stop stop-color="#fff4bb"/><stop offset=".52" stop-color="#ffaa53"/><stop offset="1" stop-color="#ee6755"/></linearGradient>
    <linearGradient id="@road" x2=".2" y2="1"><stop stop-color="#49353a"/><stop offset=".48" stop-color="#31252a"/><stop offset="1" stop-color="#151723"/></linearGradient>
    <linearGradient id="@body" x1=".15" y1="0" x2=".88" y2="1"><stop stop-color="#ffcc88"/><stop offset=".24" stop-color="#ff8337"/><stop offset=".64" stop-color="#ea4124"/><stop offset="1" stop-color="#772025"/></linearGradient>
    <linearGradient id="@side" x1=".2" y1="0" x2=".55" y2="1"><stop stop-color="#fd873b"/><stop offset=".56" stop-color="#e84324"/><stop offset="1" stop-color="#6c1d22"/></linearGradient>
    <linearGradient id="@glass" x1="0" y1=".15" x2="1" y2=".8"><stop stop-color="#d98d63"/><stop offset=".24" stop-color="#565563"/><stop offset=".58" stop-color="#252c39"/><stop offset="1" stop-color="#10141d"/></linearGradient>
    <linearGradient id="@rear" x1="0" x2=".65" y2="1"><stop stop-color="#bd3023"/><stop offset=".55" stop-color="#651c21"/><stop offset="1" stop-color="#1d1a23"/></linearGradient>
    <pattern id="@lines" width="8" height="4" patternUnits="userSpaceOnUse"><path d="M0 0H8" stroke="#ffd996" opacity=".09" stroke-width=".65"/></pattern>
  </defs>
  <path fill="url(#@sky)" d="M0 0h560v131H0z"/>
  <ellipse cx="193" cy="79" rx="170" ry="85" fill="url(#@sunlight)"/>
  <circle cx="193" cy="72" r="36" fill="url(#@sun)"/>
  <path d="M150 72h84m-83 6h82m-78 6h75m-72 5h68m-63 5h58" fill="none" stroke="#ce6752" stroke-width="1.8" opacity=".68"/>
  <path d="m0 77 27-13 22 6 35-20 27 13 43 19 28-7 22 5 33-14 29 11 28-11 21 4 28-18 19 5 29-16 20 5 21-9 26 12 30 1 32-17 40 9v69H0Z" fill="#754345"/>
  <path d="m0 55 25 6 35 22 25-10 27 11 28 3 23 11 35-4 32-21 25 6 32-17 24 11 32-3 35-28 24 6 25-13 24 17 22 5 33-24 23-5 31-20v103H0Z" fill="#45303a"/>
  <path d="m0 68 29 7 30 14 28-5 51 16 26-2 26 4 18-3 40-9 25-5 28 3 29-6 39-23 26 7 30-11 25 7 31-6 26-15 27 2 36-13v83H0Z" fill="#292630"/>
  <path d="M0 104q95-7 177 0t176-2 207-10v120H0Z" fill="url(#@road)"/>
  <path d="M0 105q82-5 162-2m-162 15 195-13m-195 21 138-17m67-2 355 45M279 102l281 26" fill="none" stroke="#b36d56" stroke-width="1" opacity=".58"/>
  <path d="m0 169 132-46 29-7L0 177zM0 195l86-41-33 20-53 28z" fill="#ff9a54" opacity=".8"/>
  <path d="m515 145 45 8v6l-63-13zM397 126l45 6-12 1-43-6z" fill="#ffd19d" opacity=".75"/>
  <g class="lab-cover-streak" fill="none" stroke-linecap="round"><path d="m8 144 83-17m309 51 150 16m-80-57 83 7" stroke="#ff8655" stroke-width="1.3"/><path d="m7 151 47-11m390 41 74 9m-50-55 63 4" stroke="#f0b193" opacity=".6"/></g>
  <path d="M0 0h560v109H0z" fill="url(#@lines)" opacity=".7"/>
  <g transform="translate(97 45) scale(.94)">
    <path d="M39 101q62 26 201 46 82-8 153-38-89-14-164-10Z" fill="#100f18" opacity=".53"/>
    <path d="M39 91q-1-12 11-20l71-16 33-16q29-13 59-14 38 0 77 16l36 14 29 6 18 8 4 33-7 8-115 29-46-5-130-26-38-9Z" fill="url(#@body)" stroke="#4c2428" stroke-width="1.2"/>
    <path d="m70 65 53-10 36-16 35-8q35-5 63 4l37 13 29 12-61 18Z" fill="#fb8b4b"/>
    <path d="m121 60 36-21q25-11 54-12 42 1 76 17l25 12-49 19-27-8-36-13-46 9Z" fill="#f4a16c"/>
    <path d="m130 59 29-17 28-7 29-1-11 9-25 16-37 3Z" fill="url(#@glass)" stroke="#432c34" stroke-width="1.5"/>
    <path d="m188 58 22-16 18-7q28 4 51 14l-31 15Z" fill="url(#@glass)" stroke="#412b31" stroke-width="1.8"/>
    <path d="m250 65 35-14 22 8-32 13Z" fill="#272b35"/>
    <path d="m155 45 28-8 22-2m34 3 29 9" fill="none" stroke="#ffdbad" opacity=".76"/>
    <path d="m40 84 5-10q16-9 44-12l60 1 61 8 44 9 1 42-5 14-24-3q0-22-16-28-17-4-16 20L102 108q0-22-11-29-15-9-18 12l-1 7-29-8Z" fill="url(#@side)"/>
    <path d="m44 90 28 7 3 8-32-8-5-5Zm54 14 94 18 8 8-99-20Z" fill="#221c23"/>
    <path d="M50 74q12-6 28-6l-7 4-21 6Z" fill="#fff0bb"/><path d="m45 80 15-3-4 5-13 2Z" fill="#5c2827"/>
    <path d="M105 72q37 2 81 10l-21 17-45-10Z" fill="#e64b2b"/><path d="m109 73 22 4 59 6-17 9-12 13-41-8-6-5Z" fill="none" stroke="#943227" stroke-width=".95"/>
    <path d="m137 77 12 1-2 2-9-1Z" fill="#58292c"/><path d="m163 106 16-16 22-5-13 12-9 12Z" fill="#34272a"/><path d="m167 106 17-14 12-4-14 16Z" fill="#671f20"/>
    <path d="m128 62-4-6-10 1-5 4 8 3Z" fill="#362b34"/><path d="m110 58 12-1 2 3-14 1Z" fill="#ff9b56"/>
    <path d="m199 76 27 5 23 11 4 26-7 14-13 2-8-10q0-25-14-30-12-4-18 12l-4 11-4-7q1-16 14-22Z" fill="url(#@body)"/>
    ${wheel(85, 95, 0.76)}${wheel(216, 117, 1.04)}
    <path d="m242 82 52-13 15-4 36-3 18 5-74 22-32 6Z" fill="#ff7737"/>
    <path d="m258 75 34-11 30-2-9 4-37 9Zm24 2 40-13 13 1-34 11Z" fill="#55272a"/>
    <path d="m248 91 122-24 8 7 1 27-9 10-118 29-14-8 5-13Z" fill="url(#@rear)"/>
    <path d="m249 94 120-25 3 5-17 6-85 20-20 1Z" fill="#311821"/>
    <path d="m250 95 18 1 61-14m7-2 30-7" fill="none" stroke="#ff7b4a" stroke-width="4"/>
    <path d="m251 95 17 1 60-14m9-2 29-7" fill="none" stroke="#ffdbc2" stroke-width="1.3"/>
    <path d="m256 108 110-27-8 15-17 8-68 17-15-1Z" fill="#201c25"/><path d="m282 107 55-14-7 9-39 9Z" fill="#322830"/>
    <path d="m257 126 12 5 33-8 6 2 29-7 5-6 27-8-7 10-106 26-16-5Z" fill="#151923"/>
    <path d="m267 132 1 5m13-8 1 5m67-24 2 4m8-8 2 4" stroke="#645051" stroke-width="2"/>
    <path d="m244 126 11-2 6 3-12 4Z" fill="#a99882"/><path d="m246 127 8-2 3 2-8 2Z" fill="#171920"/>
    <path d="m260 79 3-8 6-2 2 7m73-16 1-7 6-2 1 7" fill="#26222a"/>
    <path d="m243 70 104-25 25 3-1 3-112 27-19-4Z" fill="#231c24"/><path d="m244 70 104-24 19 2-108 26Z" fill="#623532"/><path d="m247 70 101-23" fill="none" stroke="#fac492" stroke-width="1"/>
  </g>`
}

function vault(): string {
  return `<defs>
    <radialGradient id="@room" cx="55%" cy="53%" r="74%"><stop stop-color="#11534a"/><stop offset=".55" stop-color="#092d2c"/><stop offset="1" stop-color="#071a20"/></radialGradient>
    <radialGradient id="@pool"><stop stop-color="#3fffc4" stop-opacity=".6"/><stop offset=".42" stop-color="#10c89d" stop-opacity=".25"/><stop offset="1" stop-color="#0da983" stop-opacity="0"/></radialGradient>
    <linearGradient id="@layer" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#206a59"/><stop offset=".5" stop-color="#103e3b"/><stop offset="1" stop-color="#0a262c"/></linearGradient>
    <linearGradient id="@plate" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#479b78"/><stop offset=".35" stop-color="#23634f"/><stop offset="1" stop-color="#0d332f"/></linearGradient>
    <linearGradient id="@rim" x1=".05" y1=".05" x2=".87" y2=".91"><stop stop-color="#eaffd8"/><stop offset=".28" stop-color="#97ffda"/><stop offset=".52" stop-color="#32e9b5"/><stop offset="1" stop-color="#178a77"/></linearGradient>
    <linearGradient id="@front" x1=".04" y1="0" x2=".85" y2="1"><stop stop-color="#73e6b1"/><stop offset=".34" stop-color="#32a581"/><stop offset=".62" stop-color="#166754"/><stop offset="1" stop-color="#0a403a"/></linearGradient>
    <pattern id="@mesh" width="12" height="10" patternUnits="userSpaceOnUse"><path d="m0 0 4 0 3 5-3 5H0m12-10H9m0 10h3" fill="none" stroke="#afffdb" stroke-width=".55" opacity=".21"/></pattern>
    <pattern id="@grid" width="31" height="31" patternUnits="userSpaceOnUse"><path d="M0 3V0h3" fill="none" stroke="#70d4b4" stroke-width=".6" opacity=".2"/></pattern>
  </defs><path d="M0 0h560v212H0z" fill="url(#@room)"/><path d="M0 0h560v212H0z" fill="url(#@grid)"/>
  <ellipse cx="302" cy="138" rx="184" ry="72" fill="url(#@pool)" opacity=".55"/>
  <g fill="none" stroke="#459d84" stroke-width=".85" opacity=".45">
    <path d="m-6 182 75-19 30 7 95-25m-198 22 69-18 37 8 71-18m-118-32 56 13 28-8 39 8m-29-49 28 8 34-9 24 6M2 197l85-22 23 6 77-20"/>
    <path d="m379 111 68 17 34-9 86 22m-181-17 81 21 27-7 76 19m-155 1 33 8 22-5 79 20M386 81l38-10 33 8 57-15m-83-12 35 8 48-12"/>
    <path d="m187 199 62-16 33 8 54-14 80 20m-318-63 31-8 23 6 22-6"/>
  </g>
  <g fill="#69eabe" opacity=".8"><circle cx="195" cy="145" r="1.6"/><circle cx="174" cy="139" r="1.7"/><circle cx="187" cy="161" r="1.6"/><circle cx="514" cy="64" r="1.5"/><circle cx="426" cy="71" r="1.4"/><circle cx="110" cy="120" r="1.4"/><circle cx="415" cy="158" r="1.4"/></g>
  <g transform="translate(300 145)">
    <ellipse cy="28" rx="109" ry="16" fill="#041f21" opacity=".65"/>
    <path d="m-96 7 91-22q5-1 11 1l92 22v7l-91 24q-6 2-12 0l-91-24Z" fill="#0a2929" stroke="#2e7460"/>
    <path d="m-96 7 89-24q5-2 11 0L98 8 5 33q-4 1-10 0Z" fill="url(#@layer)" stroke="#478773"/>
    <path d="m-88-2 88-23 89 23v7L1 29-88 5Z" fill="#103e35" stroke="#397861"/>
    <path d="M-88-2 0-27 89-2 1 22Z" fill="url(#@layer)" stroke="#69ad88"/>
    <path d="m-76-8 75-21L78-8v7L0 19-76 0Z" fill="#0a342e" stroke="#438c71"/>
    <path d="M-76-8 0-29 78-8 1 13Z" fill="url(#@plate)" stroke="#86d5a4"/>
    <path d="m-51-8 52-14 53 14L1 6Z" fill="none" stroke="#a5f4c2" opacity=".55"/>
    <path d="m-75 13 24 6m-15-7 17 4m85-5 18-5" stroke="#5befb6" stroke-width="2"/>
    <ellipse cy="-7" rx="52" ry="12" fill="url(#@pool)"/>
  </g>
  <g class="lab-cover-shield">
    <g fill="none" stroke="#79ebbb" opacity=".38"><path d="m231 55 3 29m147-51-5 60m-20-63-2 16m-100-4 3 26" stroke-dasharray="1 5"/><path d="m234 80 1 14m142-18-1 15"/></g>
    <path d="M310 18q26 21 54 23l-4 42q-3 32-47 55l-9-1q-42-28-47-57l-2-39q29-3 55-23Z" fill="#126b58" stroke="#4acaa0" stroke-width="1.1"/>
    <path d="M302 16q25 20 53 24l-3 39q-3 34-47 58-40-24-48-55l-4-39q27-5 49-27Z" fill="url(#@rim)" stroke="#bbffdb" stroke-width="1.45"/>
    <path d="M302 25q23 17 44 20l-2 32q-2 29-39 51-33-21-39-48l-4-31q24-6 40-24Z" fill="url(#@front)" stroke="#22775e" stroke-width="1.5"/>
    <path d="M302 25q23 17 44 20l-2 32q-2 29-39 51-33-21-39-48l-4-31q24-6 40-24Z" fill="url(#@mesh)"/>
    <path d="M303 30q20 15 37 18l-2 27q-1 27-33 46-28-19-34-43l-3-25q17-5 35-23Z" fill="none" stroke="#b8ffcf" stroke-opacity=".45" stroke-width=".9"/>
    <path d="m278 75 11-9 13 11 22-27 9 8-30 38Z" fill="#155d4c"/>
    <path d="m277 71 10-8 14 12 23-28 9 7-31 38Z" fill="#d4ffe0"/>
    <path d="m278 71 9-7 14 12 23-28" fill="none" stroke="#fff8db" stroke-width="1.4"/>
  </g>
  <g class="lab-cover-signal" fill="none" stroke="#8cffcf" stroke-linecap="round"><path d="m145 158 17-4m254-35 15 4m-207 63 14-4" stroke-width="1.8"/></g>
  <g fill="#a2ffce" opacity=".8"><circle cx="232" cy="77" r="1.45"/><circle cx="372" cy="94" r="1.55"/><path d="m224 42 1 3 3 1-3 1-1 3-1-3-3-1 3-1Zm155-15 .8 2.5 2.6.8-2.6.8-.8 2.5-.8-2.5-2.6-.8 2.6-.8Z"/></g>`
}

function pulse(): string {
  const waves = Array.from({ length: 43 }, (_, i) => {
    const x = 105 + i * 8.4
    const envelope = Math.sin((i / 42) * Math.PI) ** 0.8
    const height = 4 + envelope * (11 + 43 * (0.5 + 0.5 * Math.sin(i * 0.81 + Math.sin(i))))
    return `<path d="M${x.toFixed(1)} ${(106 - height).toFixed(1)}v${(height * 2).toFixed(1)}"/>`
  }).join('')
  return `<defs><radialGradient id="@tone"><stop stop-color="#533f76"/><stop offset="1" stop-color="#1a1a31"/></radialGradient>
    <linearGradient id="@sound" gradientUnits="userSpaceOnUse" x1="100" x2="460"><stop stop-color="#7062ad"/><stop offset=".35" stop-color="#cca5ff"/><stop offset=".62" stop-color="#f4d9ff"/><stop offset="1" stop-color="#8f71c0"/></linearGradient>
    <pattern id="@meter" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 0h20v20" fill="none" stroke="#f0bfff" stroke-opacity=".075"/></pattern></defs>
    <path d="M0 0h560v212H0z" fill="url(#@tone)"/><path d="M0 0h560v212H0z" fill="url(#@meter)"/>
    <g fill="none" stroke="#d7b1ff" opacity=".37"><ellipse cx="280" cy="107" rx="171" ry="43" transform="rotate(-12 280 107)"/><ellipse cx="280" cy="107" rx="166" ry="40" transform="rotate(13 280 107)" stroke-dasharray="1 5"/></g>
    <path d="M67 106h426" stroke="#a38bbf" stroke-opacity=".6"/><g class="lab-cover-pulse" fill="none" stroke="url(#@sound)" stroke-width="4.8" stroke-linecap="round">${waves}</g>
    <circle cx="129" cy="146" r="2.6" fill="#e5c4ff"/><circle cx="425" cy="72" r="2.6" fill="#e5c4ff"/>`
}

function clip(): string {
  return `<defs><radialGradient id="@scene"><stop stop-color="#795563"/><stop offset="1" stop-color="#302635"/></radialGradient>
    <linearGradient id="@paper" x2=".8" y2="1"><stop stop-color="#ffdeb1"/><stop offset=".56" stop-color="#e9a59f"/><stop offset="1" stop-color="#b47aa7"/></linearGradient>
    <linearGradient id="@land" x2=".3" y2="1"><stop stop-color="#d58e8d"/><stop offset="1" stop-color="#7f6d96"/></linearGradient>
    <pattern id="@dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#f2c8c9" opacity=".21"/></pattern></defs>
    <path d="M0 0h560v212H0z" fill="url(#@scene)"/><path d="M0 0h560v212H0z" fill="url(#@dots)"/>
    <g transform="rotate(-12 277 106)"><rect x="197" y="47" width="153" height="117" rx="8" fill="#775b7b" stroke="#dfaec9"/><path d="M206 65h135m-135 89h135" stroke="#a884a2"/></g>
    <g transform="rotate(6 281 106)"><rect x="204" y="44" width="153" height="117" rx="8" fill="#bf8e9a" stroke="#f2c5c3"/></g>
    <g class="lab-cover-paper"><g transform="rotate(-4 277 106)"><rect x="201" y="51" width="154" height="117" rx="7" fill="#f5d2bd" stroke="#ffe2c0"/>
    <rect x="208" y="58" width="140" height="78" rx="3" fill="url(#@paper)"/><circle cx="296" cy="80" r="12" fill="#ffe8b7"/><path d="m208 112 35-28 26 19 13-8 33 20 14-8 19 9v20H208Z" fill="url(#@land)"/><path d="m208 125 41-16 38 12 27-13 34 13v15H208Z" fill="#655972"/>
    <path d="M214 147h91m-91 7h64" fill="none" stroke="#936574" stroke-linecap="round" stroke-width="3"/></g></g>
    <g fill="none" stroke="#ecc9b7" stroke-width="1.5" opacity=".8"><path d="M184 56V44h12m173 105v13h-12m21-98h9m-4.5-4.5v9M173 146h7m-3.5-3.5v7"/></g>`
}

function omikuji(): string {
  return `<defs>
    <radialGradient id="@shrine-sky" cx="56%" cy="38%" r="76%">
      <stop stop-color="#5d333c"/><stop offset=".52" stop-color="#33202d"/><stop offset="1" stop-color="#1c1522"/></radialGradient>
    <radialGradient id="@lantern-glow">
      <stop stop-color="#ffe5a6" stop-opacity=".82"/><stop offset=".45" stop-color="#f0926e" stop-opacity=".28"/><stop offset="1" stop-color="#d25241" stop-opacity="0"/></radialGradient>
    <linearGradient id="@wood-a" x1="0" y1="0" x2=".9" y2="1">
      <stop stop-color="#f0c892"/><stop offset="1" stop-color="#c98e57"/></linearGradient>
    <linearGradient id="@wood-b" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#d49961"/><stop offset="1" stop-color="#9e6639"/></linearGradient>
    <linearGradient id="@stick-gold" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#fff4cc"/><stop offset="1" stop-color="#e3a94f"/></linearGradient>
    <pattern id="@washi-dots" width="14" height="14" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r=".7" fill="#ffd9c4" opacity=".14"/></pattern>
  </defs>
  <path d="M0 0h560v212H0z" fill="url(#@shrine-sky)"/>
  <path d="M0 0h560v212H0z" fill="url(#@washi-dots)"/>
  <ellipse cx="290" cy="96" rx="188" ry="92" fill="url(#@lantern-glow)"/>
  <circle cx="316" cy="76" r="44" fill="#ffe7b5" opacity=".88"/>
  <g fill="#743439" opacity=".62">
    <path d="M0 156q92-36 188-12t194-18 178 16v70H0Z"/>
  </g>
  <g opacity=".72">
    <path d="M126 62q78 10 156 0l6 10q-84 10-168 0Z" fill="#c94f40"/>
    <path d="M142 78h124v8H142Z" fill="#b34235"/>
    <path d="M161 72h11v96h-11Zm75 0h11v96h-11Z" fill="#9c382f"/>
    <rect x="199" y="71" width="11" height="16" rx="2" fill="#e6b05c"/>
  </g>
  <g transform="translate(268 48)">
    <ellipse cx="52" cy="138" rx="68" ry="12" fill="#170f1a" opacity=".45"/>
    <g class="lab-cover-omikuji-stick">
      <rect x="47" y="-8" width="11" height="58" rx="4" transform="rotate(6 52 20)" fill="url(#@stick-gold)" stroke="#8c5a32" stroke-width="1.2"/>
      <rect x="48" y="-7" width="9" height="9" rx="2.5" transform="rotate(6 52 20)" fill="#d65442"/>
    </g>
    <g fill="#efd19b" stroke="#855a36" stroke-width="1.1">
      <rect x="33" y="10" width="8" height="40" rx="3" transform="rotate(-11 33 10)"/>
      <rect x="63" y="13" width="8" height="38" rx="3" transform="rotate(13 63 13)"/>
    </g>
    <polygon points="22,42 38,34 68,34 84,42 69,49 37,49" fill="#5b3922" stroke="#7d5031" stroke-width="1.3"/>
    <polygon points="22,42 37,49 39,134 25,126" fill="url(#@wood-a)" stroke="#6d4327" stroke-width="1.3" stroke-linejoin="round"/>
    <polygon points="37,49 69,49 67,134 39,134" fill="url(#@wood-a)" stroke="#6d4327" stroke-width="1.3" stroke-linejoin="round"/>
    <polygon points="69,49 84,42 81,126 67,134" fill="url(#@wood-b)" stroke="#6d4327" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M23 64l15 7h30l15-7" fill="none" stroke="#d85443" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M23 67l15 7h30l15-7" fill="none" stroke="#fff6e6" stroke-width="1.4" stroke-linecap="round"/>
    <rect x="44" y="79" width="18" height="44" rx="2.5" fill="#fdf6e7" stroke="#8c6240" stroke-width="1.1"/>
    <path d="M53 88v24" stroke="#5b4333" stroke-width="1.6" stroke-dasharray="4 3" stroke-linecap="round"/>
    <circle cx="53" cy="117" r="2.2" fill="#d85443"/>
  </g>
  <g transform="translate(362 96)">
    <path d="M40 62c18 0 28-14 25-32-2 10-9 15-16 14 2-9-3-18-11-22l-5-17-9 12a18 18 0 0 0-12 0L3 5l-4 17c-8 6-11 16-7 25 3 8 11 15 24 15Z" fill="#fff7ea" stroke="#8b654b" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M6 12l2 8 6-5Zm26 0-2 8-6-5Z" fill="#f2b5bf"/>
    <path d="M10 31q3-3 6 0m10 0q3-3 6 0" fill="none" stroke="#594032" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="21" cy="35" r="1.7" fill="#594032"/>
    <path d="M12 43q9 5 18 0l2 9q-11 4-22 0Z" fill="#dc5a47"/>
    <circle cx="21" cy="46" r="3" fill="#efc05a" stroke="#7d5232" stroke-width="1"/>
  </g>
  <g class="lab-cover-petals">
    <ellipse cx="118" cy="48" rx="6" ry="3.2" transform="rotate(-24 118 48)" fill="#f8c3ce" opacity=".82"/>
    <ellipse cx="222" cy="36" rx="5.5" ry="2.8" transform="rotate(18 222 36)" fill="#ffd8df" opacity=".78"/>
    <ellipse cx="436" cy="58" rx="6.2" ry="3.1" transform="rotate(-16 436 58)" fill="#f8c3ce" opacity=".85"/>
    <ellipse cx="468" cy="128" rx="5" ry="2.6" transform="rotate(28 468 128)" fill="#f5b8c5" opacity=".76"/>
    <path d="m256 42 1.2 3.6 3.6 1.2-3.6 1.2-1.2 3.6-1.2-3.6-3.6-1.2 3.6-1.2Zm154 8 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#ffe5a0" opacity=".9"/>
  </g>`
}

function wick(): string {
  return `<defs>
    <radialGradient id="@crypt" cx="38%" cy="46%" r="76%"><stop stop-color="#3a2330"/><stop offset=".48" stop-color="#191322"/><stop offset="1" stop-color="#0b0912"/></radialGradient>
    <radialGradient id="@amber"><stop stop-color="#ffd57a" stop-opacity=".82"/><stop offset=".45" stop-color="#ff8a34" stop-opacity=".30"/><stop offset="1" stop-color="#ff6b26" stop-opacity="0"/></radialGradient>
    <radialGradient id="@dread"><stop stop-color="#c878ff" stop-opacity=".55"/><stop offset="1" stop-color="#8b32d6" stop-opacity="0"/></radialGradient>
    <linearGradient id="@wax" x1="0" x2="1"><stop stop-color="#b8a58e"/><stop offset=".38" stop-color="#f5e6cb"/><stop offset="1" stop-color="#8c7a66"/></linearGradient>
    <linearGradient id="@cardA" x2="0" y2="1"><stop stop-color="#4c1f29"/><stop offset="1" stop-color="#1a0e16"/></linearGradient>
    <linearGradient id="@cardB" x2="0" y2="1"><stop stop-color="#351e48"/><stop offset="1" stop-color="#160e24"/></linearGradient>
    <linearGradient id="@cardC" x2="0" y2="1"><stop stop-color="#1f3149"/><stop offset="1" stop-color="#101726"/></linearGradient>
  </defs>
  <path d="M0 0h560v212H0z" fill="url(#@crypt)"/>
  <g fill="none" stroke="#3c2f48" stroke-width="2" opacity=".6">
    <path d="M40 212V86a90 90 0 0 1 180 0v126M190 212V74a90 90 0 0 1 180 0v138M340 212V86a90 90 0 0 1 180 0v126"/>
  </g>
  <ellipse cx="182" cy="96" rx="168" ry="102" fill="url(#@amber)"/>
  <ellipse cx="428" cy="78" rx="110" ry="74" fill="url(#@dread)"/>
  <path d="M0 162h560v50H0z" fill="#130f1a"/><path d="M0 162h560" stroke="#5b4536" stroke-width="1.5"/>
  <ellipse cx="280" cy="186" rx="190" ry="20" fill="none" stroke="#7b5c42" stroke-opacity=".42"/>
  <g opacity=".72">
    <path d="M412 58q16-10 32 0-16 10-32 0Z" fill="#221032" stroke="#d594ff" stroke-width="1.4"/>
    <circle cx="428" cy="58" r="4.5" fill="#d594ff"/><path d="M428 54v8" stroke="#0c0712" stroke-width="1.8"/>
    <path d="M468 82q12-7 24 0-12 7-24 0Z" fill="#221032" stroke="#ff6e78" stroke-width="1.2"/>
    <circle cx="480" cy="82" r="3.4" fill="#ff6e78"/>
  </g>
  <g transform="translate(152 104)">
    <ellipse cy="66" rx="34" ry="8" fill="#5e4324" stroke="#e2b468" stroke-width="1.5"/>
    <rect x="-14" y="10" width="28" height="54" rx="4" fill="url(#@wax)"/>
    <ellipse cy="10" rx="14" ry="4" fill="#ffe4ad"/>
    <rect x="-11" y="12" width="4.5" height="19" rx="2" fill="#f6e7cc"/><rect x="6" y="13" width="4" height="12" rx="2" fill="#dfd0b2"/>
    <path d="M0 2v8" stroke="#241614" stroke-width="2"/>
    <g class="lab-cover-wick-flame">
      <path d="M0-30c12 14 13 25 0 33-13-8-12-19 0-33Z" fill="#ff8e36"/>
      <path d="M0-19c6 8 7 15 0 21-7-6-6-13 0-21Z" fill="#fff3c2"/>
    </g>
  </g>
  <g class="lab-cover-wick-cards">
    <g transform="translate(274 114) rotate(-13)">
      <rect x="-38" y="-56" width="76" height="112" rx="7" fill="url(#@cardA)" stroke="#ff8266" stroke-width="1.8"/>
      <rect x="-31" y="-36" width="62" height="44" rx="3" fill="#220f16" stroke="#ff9c54" stroke-width="1"/>
      <path d="M0-28c10 11 10 21 0 28-10-7-10-17 0-28Z" fill="#ff9842"/><circle cx="-26" cy="-44" r="7" fill="#5c3618" stroke="#fcde98"/>
      <path d="M-24 22h48m-40 10h32m-36 10h40" stroke="#e4d6c4" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
    </g>
    <g transform="translate(332 104) rotate(0)">
      <rect x="-40" y="-58" width="80" height="116" rx="7" fill="url(#@cardB)" stroke="#fcde98" stroke-width="2"/>
      <rect x="-33" y="-38" width="66" height="46" rx="3" fill="#160d24" stroke="#d48eff" stroke-width="1.2"/>
      <path d="M-20-15q20-16 40 0-20 16-40 0Z" fill="#351854" stroke="#e2a8ff" stroke-width="1.5"/>
      <circle cy="-15" r="8" fill="#c672ff"/><path d="M0-22v14" stroke="#0d0814" stroke-width="2.5"/>
      <circle cx="-28" cy="-46" r="7.5" fill="#6b421c" stroke="#fcde98"/>
      <path d="M-26 22h52m-42 10h34m-38 10h44" stroke="#f2e6d4" stroke-width="2.2" stroke-linecap="round" opacity=".82"/>
    </g>
    <g transform="translate(392 116) rotate(13)">
      <rect x="-38" y="-56" width="76" height="112" rx="7" fill="url(#@cardC)" stroke="#7ad4ff" stroke-width="1.8"/>
      <rect x="-31" y="-36" width="62" height="44" rx="3" fill="#101b2e" stroke="#84daff" stroke-width="1"/>
      <path d="M0-28l18 7-3 17-15 11-15-11-3-17Z" fill="#2c6ea4" stroke="#d6f2ff" stroke-width="1.3"/>
      <circle cx="-26" cy="-44" r="7" fill="#1d5642" stroke="#9effc4"/>
      <path d="M-24 22h48m-40 10h32m-36 10h40" stroke="#d8e6f2" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
    </g>
  </g>
  <g fill="#ffd478" opacity=".85">
    <circle cx="136" cy="54" r="1.8"/><circle cx="174" cy="44" r="2.1"/><circle cx="212" cy="68" r="1.5"/>
    <circle cx="118" cy="96" r="1.4"/><circle cx="308" cy="34" r="1.7"/><circle cx="448" cy="134" r="1.6"/>
  </g>`
}

function letter(): string {
  return `<defs>
    <linearGradient id="@post-sky" x2="0" y2="1">
      <stop stop-color="#22453f"/><stop offset=".42" stop-color="#3c6b5f"/><stop offset=".78" stop-color="#89ac91"/><stop offset="1" stop-color="#dfd9bc"/></linearGradient>
    <radialGradient id="@post-sun">
      <stop stop-color="#fff4ca" stop-opacity=".86"/><stop offset=".48" stop-color="#f2cf7e" stop-opacity=".30"/><stop offset="1" stop-color="#e8b956" stop-opacity="0"/></radialGradient>
    <linearGradient id="@box-gold" x1="0" y1="0" x2=".85" y2="1">
      <stop stop-color="#f4d588"/><stop offset=".55" stop-color="#e2b154"/><stop offset="1" stop-color="#b98336"/></linearGradient>
    <linearGradient id="@env-paper" x1="0" y1="0" x2=".6" y2="1">
      <stop stop-color="#fff9e8"/><stop offset="1" stop-color="#efdcb3"/></linearGradient>
    <pattern id="@post-dots" width="12" height="12" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r=".7" fill="#fff5d8" opacity=".16"/></pattern>
  </defs>
  <path d="M0 0h560v212H0z" fill="url(#@post-sky)"/>
  <path d="M0 0h560v212H0z" fill="url(#@post-dots)"/>
  <ellipse cx="162" cy="74" rx="146" ry="78" fill="url(#@post-sun)"/>
  <circle cx="162" cy="68" r="28" fill="#f7de95" opacity=".9"/>
  <path d="M0 132q94-22 184-6t186-12 190 14v84H0Z" fill="#5b8473" opacity=".78"/>
  <path d="M0 156q120-16 248-4t312 6v54H0Z" fill="#285349"/>
  <path d="M0 176q112-10 240 2t320-4v38H0Z" fill="#1d3f38"/>
  <g fill="none" stroke="#d8e3c4" stroke-linecap="round" opacity=".55">
    <path d="M44 166q14-2 28 0m48 8q16-2 30 0m290-6q18-2 34 0" stroke-width="1.2"/>
    <path d="M74 62q6-5 12 0q4-6 10-7m16-3q4-4 8-1q3-4 7-4" stroke-width="1.5"/>
  </g>
  <g opacity=".36" fill="none" stroke="#fff3d5" stroke-width="1.1">
    <circle cx="468" cy="52" r="21"/><circle cx="468" cy="52" r="15" stroke-dasharray="3 3"/>
    <path d="M494 42q14-4 28 0t28 0M494 52q14-4 28 0t28 0M494 62q14-4 28 0t28 0"/>
  </g>
  <g transform="translate(324 58)">
    <ellipse cx="44" cy="134" rx="58" ry="10" fill="#102420" opacity=".46"/>
    <path d="M36 78h16l3 54H33Z" fill="#7c5a3e" stroke="#2c3e35" stroke-width="1.5"/>
    <path d="M44 82v46" stroke="#a67f58" stroke-width="1.4" opacity=".65"/>
    <g class="lab-cover-letter-flag">
      <path d="M62 46V12h20v12H67v22Z" fill="#c7573f" stroke="#2c3e35" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="64.5" cy="46" r="4.5" fill="#234d44" stroke="#f2d488" stroke-width="1.3"/>
    </g>
    <path d="M12 24h64c15 0 24 12 24 28v26H12Z" fill="url(#@box-gold)" stroke="#2c3e35" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12 24c-14 0-22 12-22 28v26h44V52c0-16-8-28-22-28Z" fill="#f3d893" stroke="#2c3e35" stroke-width="1.6"/>
    <path d="M12 31c-10 0-15 9-15 21v20h30V52c0-12-5-21-15-21Z" fill="#1e4940"/>
    <path d="M-10 78h38l-14 14h-38Z" fill="#dda74c" stroke="#2c3e35" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M24 44h48m-48 11h34" stroke="#9e6d2c" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>
    <g fill="#f5de9e" stroke="#2c3e35" stroke-width="1.1">
      <circle cx="88" cy="116" r="4.5"/><circle cx="72" cy="124" r="3.6"/><circle cx="14" cy="126" r="4"/>
    </g>
  </g>
  <g class="lab-cover-letter-env" transform="translate(206 116) rotate(-7)">
    <rect x="-70" y="-44" width="140" height="88" rx="6" fill="#152b26" opacity=".32" transform="translate(5 8)"/>
    <rect x="-56" y="-62" width="112" height="72" rx="4" fill="#fffdf6" stroke="#394d3d" stroke-width="1.4"/>
    <path d="M-38-45h60m-60 10h76m-76 10h48" stroke="#96a591" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="-70" y="-36" width="140" height="86" rx="6" fill="url(#@env-paper)" stroke="#394d3d" stroke-width="1.7"/>
    <path d="M-69-34 0 12 69-34" fill="#e8cd93" stroke="#394d3d" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M-68 48-16 8m84 40L16 8" stroke="#c3a46b" stroke-width="1.4" stroke-linecap="round"/>
    <circle cy="12" r="13.5" fill="#bd5840" stroke="#7d3626" stroke-width="1.6"/>
    <path d="m-5 12 3.5 3.8L6 8.5" fill="none" stroke="#fff4d8" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g class="lab-cover-letter-spark" fill="#fff2c8" opacity=".88">
    <path d="m118 46 1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6Zm282-12 1.3 3.7 3.7 1.3-3.7 1.3-1.3 3.7-1.3-3.7-3.7-1.3 3.7-1.3Z"/>
    <circle cx="96" cy="96" r="2"/><circle cx="294" cy="48" r="1.8"/><circle cx="456" cy="142" r="2.1"/>
  </g>`
}

function snowline(): string {
  return `<defs>
    <linearGradient id="@winter-sky" x2="0" y2="1">
      <stop stop-color="#070b13"/><stop offset=".48" stop-color="#111d2e"/><stop offset="1" stop-color="#1d3044"/></linearGradient>
    <radialGradient id="@moon-mist">
      <stop stop-color="#d7ecff" stop-opacity=".52"/><stop offset=".48" stop-color="#7eb2dc" stop-opacity=".18"/><stop offset="1" stop-color="#1a2c42" stop-opacity="0"/></radialGradient>
    <radialGradient id="@lamp-glow">
      <stop stop-color="#ffd585" stop-opacity=".82"/><stop offset=".45" stop-color="#f09a42" stop-opacity=".28"/><stop offset="1" stop-color="#c96528" stop-opacity="0"/></radialGradient>
    <linearGradient id="@snow-band" x1="0" x2="1">
      <stop stop-color="#87bde6" stop-opacity="0"/><stop offset=".25" stop-color="#bfe1fa" stop-opacity=".46"/><stop offset=".75" stop-color="#96c7ea" stop-opacity=".35"/><stop offset="1" stop-color="#87bde6" stop-opacity="0"/></linearGradient>
    <linearGradient id="@slope" x2="0" y2="1">
      <stop stop-color="#203144"/><stop offset="1" stop-color="#0d1520"/></linearGradient>
    <linearGradient id="@note-paper" x2=".4" y2="1">
      <stop stop-color="#ede7da"/><stop offset="1" stop-color="#cbc3b4"/></linearGradient>
  </defs>
  <path d="M0 0h560v212H0z" fill="url(#@winter-sky)"/>
  <ellipse cx="176" cy="64" rx="156" ry="76" fill="url(#@moon-mist)"/>
  <circle cx="176" cy="58" r="21" fill="#e6f3ff" opacity=".88"/>
  <path d="M0 124 68 62l46 34 62-56 58 46 66-52 64 56 56-38 72 48 68-36v148H0Z" fill="#182738"/>
  <path d="m176 40 24 19-11 4-13-11-14 14-9-4Zm124-6 26 22-14 3-12-11-15 12-7-4Z" fill="#c7e2f7" opacity=".55"/>
  <path d="M0 132 54 92l52 24 72-32 68 38 74-28 66 30 78-36 96 42v82H0Z" fill="#111c2a"/>
  <rect y="114" width="560" height="7" fill="url(#@snow-band)"/>
  <path d="M0 154q132-24 276-4t284-8v70H0Z" fill="url(#@slope)"/>
  <path d="M0 154q132-24 276-4t284-8" fill="none" stroke="#9ecae8" stroke-width="1.5" opacity=".52"/>
  <g fill="#0c141f">
    <path d="m52 162 12-34 12 34Zm24 4 10-28 10 28Zm222-6 13-38 13 38Zm28 6 10-26 10 26Zm154-2 14-40 14 40Zm30 4 11-30 11 30Z"/>
  </g>
  <ellipse cx="192" cy="156" rx="74" ry="42" fill="url(#@lamp-glow)"/>
  <g transform="translate(142 112)">
    <path d="M68 8V-4h10v18" fill="#1a2431"/>
    <path d="M73-6q2-12 10-18t4-14" fill="none" stroke="#8fb3cf" stroke-width="2" stroke-linecap="round" opacity=".32"/>
    <path d="M8 26 48 2 90 26v38H8Z" fill="#16212f" stroke="#2d4156" stroke-width="1.3"/>
    <path d="M0 28 48-2l50 30-5 7-45-27-43 27Z" fill="#d3e6f6" stroke="#7aa6c8" stroke-width="1"/>
    <g class="lab-cover-snow-lamp">
      <rect x="34" y="30" width="28" height="22" rx="2" fill="#f7be64" stroke="#362418" stroke-width="1.6"/>
      <path d="M48 30v22M34 41h28" stroke="#3c2618" stroke-width="1.5"/>
      <circle cx="55" cy="36" r="2.2" fill="#9c2d34" opacity=".68"/>
    </g>
    <path d="M32 52 14 78h66L64 52Z" fill="#f5b858" opacity=".16"/>
  </g>
  <g fill="#6d93b3" opacity=".55">
    <ellipse cx="122" cy="176" rx="4.5" ry="2.1" transform="rotate(-14 122 176)"/>
    <ellipse cx="139" cy="184" rx="4.5" ry="2.1" transform="rotate(-10 139 184)"/>
    <ellipse cx="160" cy="188" rx="4.5" ry="2.1" transform="rotate(-6 160 188)"/>
    <ellipse cx="182" cy="193" rx="4.5" ry="2.1" transform="rotate(-4 182 193)"/>
    <ellipse cx="206" cy="196" rx="4.2" ry="1.8" opacity=".32"/>
  </g>
  <g class="lab-cover-snow-note" transform="translate(388 106) rotate(5)">
    <rect x="-54" y="-66" width="108" height="132" rx="3" fill="#060910" opacity=".48" transform="translate(6 8)"/>
    <path d="M-54-66h86l22 22v110H-54Z" fill="url(#@note-paper)" stroke="#8e99a6" stroke-width="1.2"/>
    <path d="M32-66v22h22Z" fill="#b7b0a2"/>
    <path d="M-38-40h54" stroke="#2a3542" stroke-width="3" stroke-linecap="round"/>
    <path d="M-38-22h74m-74 13h64m-64 13h70m-70 25h56m-56 13h44" stroke="#465463" stroke-width="2.1" stroke-linecap="round" opacity=".76"/>
    <path d="M-40 17h78" stroke="#c84850" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="-41" cy="-22" r="2.2" fill="#c84850"/><circle cx="-41" cy="4" r="2.2" fill="#c84850"/><circle cx="-41" cy="30" r="2.2" fill="#c84850"/>
  </g>
  <g class="lab-cover-snow-drift" fill="#e5f2ff">
    <circle cx="48" cy="34" r="1.9" opacity=".82"/><circle cx="114" cy="76" r="1.4" opacity=".68"/><circle cx="152" cy="28" r="2.1" opacity=".76"/>
    <circle cx="242" cy="52" r="1.7" opacity=".82"/><circle cx="294" cy="94" r="1.5" opacity=".7"/><circle cx="322" cy="36" r="2" opacity=".78"/>
    <circle cx="468" cy="48" r="1.9" opacity=".82"/><circle cx="512" cy="92" r="1.5" opacity=".72"/><circle cx="88" cy="134" r="1.6" opacity=".66"/>
    <circle cx="272" cy="146" r="1.7" opacity=".74"/><circle cx="486" cy="158" r="1.5" opacity=".68"/><circle cx="28" cy="98" r="1.4" opacity=".6"/>
  </g>`
}

const templates: Readonly<Record<string, () => string>> = { race: racing, vault, omikuji, wick, letter, snowline, pulse, clip }

export function projectCover(template: string, instanceId = template): string {
  const name = Object.prototype.hasOwnProperty.call(templates, template) ? template : 'generic'
  const content = name === 'generic'
    ? '<rect width="560" height="212" fill="#142431"/><g fill="none" stroke="#83b2ba"><path d="m280 48 86 54-86 55-86-55Z"/><path d="m194 114 86 54 86-54" opacity=".6"/><path d="m194 126 86 54 86-54" opacity=".3"/></g>'
    : templates[name]()
  const id = Array.from(instanceId, char => /[a-z0-9-]/i.test(char) ? char : `_${char.codePointAt(0)?.toString(16)}_`).join('')
  return `<svg class="lab-cover lab-cover--${name}" viewBox="0 0 560 212" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${content.replace(/@([a-z][a-z-]*)/g, `cover-${id}-$1`)}</svg>`
}
