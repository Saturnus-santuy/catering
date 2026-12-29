// Komponen UI bergaya neo-brutalism: garis hitam tebal, bayangan keras, warna rata.
// Semua gaya memakai kelas Tailwind; tidak ada framework di proyek ini.
import { icon } from '../lib/icons.js'
import { escapeHtml } from '../lib/format.js'

export const cn = (...classes) => classes.filter(Boolean).join(' ')

const buttonBase =
  'inline-flex cursor-pointer items-center justify-center gap-2 border-2 border-foreground text-sm font-extrabold uppercase tracking-wide transition-[transform,box-shadow,background-color] duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none'

const offsetShadow =
  'shadow-[3px_3px_0_0_#111] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_#111] active:translate-x-0 active:translate-y-0 active:shadow-none'

const buttonVariants = {
  default: `bg-primary text-primary-foreground ${offsetShadow}`,
  secondary: `bg-card text-foreground hover:bg-secondary ${offsetShadow}`,
  gold: `bg-secondary text-secondary-foreground ${offsetShadow}`,
  ghost: 'border-transparent bg-transparent shadow-none hover:border-foreground hover:bg-secondary',
  link: 'border-0 bg-transparent px-0 normal-case text-foreground shadow-none decoration-2 underline-offset-4 hover:bg-transparent hover:underline',
  destructive: `bg-destructive text-destructive-foreground ${offsetShadow}`,
}

const buttonSizes = {
  default: 'h-11 px-5',
  sm: 'h-10 px-3.5 text-xs',
  lg: 'h-12 px-6 text-base',
}

// Tombol dengan data-action, ditangkap oleh satu penangan klik di app.js.
export const Button = ({
  label = '',
  action = '',
  id = '',
  variant = 'default',
  size = 'default',
  glyph = '',
  type = 'button',
  disabled = false,
  className = '',
  attributes = '',
}) => {
  const actionAttr = action ? ` data-action="${escapeHtml(action)}"` : ''
  const idAttr = id ? ` data-id="${escapeHtml(id)}"` : ''
  return `<button type="${type}"${actionAttr}${idAttr}${disabled ? ' disabled' : ''}${attributes ? ` ${attributes}` : ''} class="${cn(
    buttonBase,
    buttonVariants[variant] || buttonVariants.default,
    buttonSizes[size] || buttonSizes.default,
    className,
  )}">${glyph ? icon(glyph, size === 'sm' ? 16 : 19) : ''}${label}</button>`
}

export const Card = ({ title = '', description = '', actions = '', className = '', id = '', children = '' }) => `
  <section ${id ? `id="${id}"` : ''} class="${cn('lift min-w-0 border-2 border-foreground bg-card p-5 text-card-foreground shadow-[6px_6px_0_0_#111] hover:shadow-[8px_8px_0_0_#111]', className)}">
    ${
      title || actions
        ? `<div class="mb-4 flex flex-wrap items-start justify-between gap-3">
             <div>
               <h2 class="font-display text-xl font-extrabold text-primary">${escapeHtml(title)}</h2>
               ${description ? `<p class="mt-1 max-w-prose text-pretty text-sm text-muted-foreground">${escapeHtml(description)}</p>` : ''}
             </div>
             ${actions}
           </div>`
        : ''
    }
    ${children}
  </section>`

const badgeTones = {
  0: 'bg-secondary text-foreground',
  1: 'bg-[#dcc9f5] text-foreground',
  2: 'bg-[#bfe3f7] text-foreground',
  3: 'bg-[#c2ecc9] text-foreground',
}

export const Badge = (label, tone = 0) => `
  <span class="${cn(
    'inline-flex items-center border-2 border-foreground px-2 py-0.5 text-xs font-bold uppercase tracking-wide',
    badgeTones[tone] || badgeTones[0],
  )}">${escapeHtml(label)}</span>`

export const inputClass =
  'h-11 w-full border-2 border-foreground bg-card px-3 text-sm font-medium text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2'

export const textareaClass = `${inputClass} h-auto min-h-24 py-2.5 leading-relaxed`

export const Label = (text, control = '') => `
  <label class="block space-y-1.5 text-sm font-bold text-foreground">
    <span>${escapeHtml(text)}</span>${control}
  </label>`

export const Field = (label, control, hint = '') => `
  <div class="space-y-1.5">
    ${Label(label, control)}
    ${hint ? `<p class="text-xs text-muted-foreground">${escapeHtml(hint)}</p>` : ''}
  </div>`

export const IconTile = (glyph, tone = 'gold') => {
  const tones = {
    gold: 'bg-secondary text-foreground',
    rose: 'bg-[#ffd0d0] text-foreground',
    green: 'bg-[#c2ecc9] text-foreground',
  }
  return `<span class="grid size-11 shrink-0 place-items-center border-2 border-foreground ${
    tones[tone] || tones.gold
  }">${icon(glyph, 21)}</span>`
}

export const EmptyState = ({ title, copy, glyph = 'archive' }) => `
  <div class="flex flex-col items-center gap-3 border-2 border-dashed border-foreground bg-card px-6 py-10 text-center">
    <span class="grid size-12 place-items-center border-2 border-foreground bg-secondary text-foreground">${icon(glyph, 24)}</span>
    <strong class="font-display text-lg font-extrabold text-foreground">${escapeHtml(title)}</strong>
    <p class="max-w-sm text-pretty text-sm text-muted-foreground">${escapeHtml(copy)}</p>
  </div>`

export const StatusMessage = (id, text = '') =>
  `<p id="${id}" role="status" class="max-w-prose text-pretty text-sm text-muted-foreground">${escapeHtml(text)}</p>`

export const PageTitle = ({ title, copy, backLabel = '', backAction = '' }) => `
  <div class="mb-6 flex flex-col gap-3">
    ${
      backAction
        ? `<div><button type="button" data-action="${escapeHtml(backAction)}" class="${cn(
            buttonBase,
            buttonVariants.secondary,
            buttonSizes.sm,
            'w-fit',
          )}">${icon('arrow', 16, '-scale-x-100')}${escapeHtml(backLabel)}</button></div>`
        : ''
    }
    <h1 tabindex="-1" class="text-balance font-display text-3xl font-extrabold tracking-tight text-foreground outline-none sm:text-4xl">${escapeHtml(title)}</h1>
    <p class="max-w-2xl text-pretty text-sm text-muted-foreground">${escapeHtml(copy)}</p>
  </div>`
