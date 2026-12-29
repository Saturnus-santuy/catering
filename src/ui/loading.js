// Layar tunggu yang sama dengan isi awal index.html.
import { brand } from '../data/config.js'

export const loadingScreen = (label = 'Menyiapkan aplikasi') => `
  <div class="boot-screen" role="status" aria-live="polite">
    <span class="boot-plate">
      <img class="boot-logo" src="${brand.logo}" alt="" width="700" height="304" />
    </span>
    <span class="boot-bars" aria-hidden="true">
      <span class="boot-bar"></span><span class="boot-bar"></span><span class="boot-bar"></span><span class="boot-bar"></span>
    </span>
    <p class="boot-label">${label}<span class="boot-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span></p>
  </div>`
