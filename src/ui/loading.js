// Layar tunggu yang sama dengan isi awal index.html.
import { brand } from '../data/config.js'

const dino = `
  <div class="boot-scene" aria-hidden="true">
    <span class="boot-ground"></span>
    <svg class="boot-dino" viewBox="0 0 34 26" fill="currentColor" shape-rendering="crispEdges">
      <rect x="0" y="8" width="4" height="2" />
      <rect x="3" y="9" width="4" height="3" />
      <rect x="6" y="10" width="14" height="8" />
      <rect x="18" y="6" width="6" height="6" />
      <rect x="18" y="2" width="14" height="7" />
      <rect x="24" y="9" width="8" height="2" />
      <rect x="19" y="13" width="4" height="2" />
      <rect x="28" y="4" width="2" height="2" fill="#fff" />
      <g class="boot-dino-leg">
        <rect x="8" y="18" width="3" height="5" />
        <rect x="6" y="23" width="6" height="2" />
      </g>
      <g class="boot-dino-leg boot-dino-leg-b">
        <rect x="15" y="18" width="3" height="5" />
        <rect x="14" y="23" width="6" height="2" />
      </g>
    </svg>
  </div>`

export const loadingScreen = (label = 'Menyiapkan aplikasi') => `
  <div class="boot-screen" role="status" aria-live="polite">
    <span class="boot-plate">
      <img class="boot-logo" src="${brand.logo}" alt="" width="700" height="304" />
    </span>
    ${dino}
    <p class="boot-label">${label}<span class="boot-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span></p>
  </div>`
