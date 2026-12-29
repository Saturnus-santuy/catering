// Halaman masuk. Satu-satunya halaman tanpa kerangka aplikasi.
import { brand } from '../data/config.js'
import { escapeHtml } from '../lib/format.js'
import { icon } from '../lib/icons.js'
import { getView } from '../router.js'

const credentialRow = ({ glyph, label, input, hint = '' }) => `
  <div class="flex items-start gap-3">
    <span class="hidden size-12 shrink-0 place-items-center border-2 border-foreground bg-secondary text-foreground sm:grid">${icon(glyph, 22)}</span>
    <label class="min-w-0 flex-1 space-y-1.5 text-sm font-bold">
      <span>${label}</span>
      <span class="flex items-center border-2 border-foreground bg-card focus-within:ring-2 focus-within:ring-foreground focus-within:ring-offset-2">
        ${input}${hint}
      </span>
    </label>
  </div>`

export const renderLogin = () => {
  const { message } = getView()
  const inputClass =
    'h-12 min-w-0 flex-1 border-0 bg-transparent px-4 text-sm font-medium outline-none placeholder:text-muted-foreground focus-visible:outline-none'

  return `
    <main class="relative grid min-h-screen place-items-center bg-background p-4 sm:p-6">
      <div class="relative z-10 grid w-full max-w-[980px] gap-[3px] border-[3px] border-foreground bg-foreground shadow-[10px_10px_0_0_#111] md:grid-cols-[0.95fr_1.15fr]">
        <section class="flex flex-col items-center justify-center gap-5 bg-primary px-6 py-8 text-center text-primary-foreground md:px-9 md:py-12">
          <img src="${brand.logo}" alt="${escapeHtml(brand.name)}" width="700" height="304" class="w-full max-w-[210px] md:max-w-[260px]">
          <div class="flex w-full max-w-[240px] items-center gap-3 text-secondary">
            <span class="h-0.5 flex-1 bg-secondary"></span>
            ${icon('crown', 20)}
            <span class="h-0.5 flex-1 bg-secondary"></span>
          </div>
          <p class="max-w-[260px] text-base font-semibold leading-snug">Solusi catering terbaik untuk setiap acara Anda.</p>
        </section>

        <form id="login-form" class="space-y-4 bg-card px-6 py-8 md:px-10 md:py-12">
          <div>
            <h1 class="font-display text-3xl font-extrabold tracking-tight text-foreground">${escapeHtml(brand.name)}</h1>
            <p class="mt-2 text-sm text-muted-foreground">Masuk untuk membuka data usaha.</p>
          </div>

          ${credentialRow({
            glyph: 'mail',
            label: 'Email',
            input: `<input name="email" type="email" required autocomplete="username" placeholder="Masukkan email Anda" class="${inputClass}">`,
          })}
          ${credentialRow({
            glyph: 'lock',
            label: 'Kata sandi',
            input: `<input name="password" type="password" required autocomplete="current-password" placeholder="Masukkan kata sandi" class="${inputClass}">`,
            hint: `<button type="button" data-action="eye" aria-label="Tampilkan kata sandi" aria-pressed="false"
              class="grid size-12 shrink-0 place-items-center text-muted-foreground hover:bg-secondary hover:text-foreground">${icon('eye', 21)}</button>`,
          })}

          <p id="login-message" role="alert" class="min-h-5 text-sm font-medium text-destructive">${escapeHtml(message)}</p>
          <button type="submit" class="flex h-12 w-full items-center justify-center gap-2 border-2 border-foreground bg-primary text-sm font-extrabold uppercase tracking-wide text-primary-foreground shadow-[3px_3px_0_0_#111] transition-transform hover:-translate-y-0.5 disabled:opacity-60">
            ${icon('logout', 20)} Masuk
          </button>
        </form>
      </div>
    </main>`
}
