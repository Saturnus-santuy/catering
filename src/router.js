// Peta halaman dan satu fungsi render. Tidak ada framework, hanya HTML.
import { renderHome } from './pages/home.js'
import { renderNewOrder, renderOrderForm } from './pages/new-order.js'
import { renderOrderDetail } from './pages/order-detail.js'
import { renderLetters } from './pages/letters.js'
import { renderArchive } from './pages/archive.js'
import { renderSettings } from './pages/settings.js'
import { renderLogin } from './pages/login.js'
import { getState } from './store.js'
import { shell, setCurrentPage } from './ui/layout.js'

const routes = {
  home: renderHome,
  new: renderNewOrder,
  edit: () => {
    const order = getState().orders.find((item) => item.id === view.orderId)
    return order ? renderOrderForm(order) : renderOrderDetail()
  },
  detail: renderOrderDetail,
  letters: renderLetters,
  archive: renderArchive,
  settings: renderSettings,
  login: renderLogin,
}

// Keadaan tampilan: halaman, pesanan yang dibuka, filter beranda.
export const view = {
  page: 'home',
  orderId: '',
  filter: 'recent',
  message: '',
}

export const getView = () => view

export const render = ({ moveFocus = false } = {}) => {
  const root = document.querySelector('#root')
  const renderPage = routes[view.page] || renderHome
  const isLogin = view.page === 'login'

  setCurrentPage(['detail', 'edit'].includes(view.page) ? 'home' : view.page)
  root.innerHTML = isLogin ? renderPage() : shell(renderPage())

  if (moveFocus) {
    window.scrollTo(0, 0)
    document.querySelector('h1')?.focus({ preventScroll: true })
  }
}

export const navigate = (page, patch = {}) => {
  const { moveFocus, ...rest } = patch
  Object.assign(view, rest)
  view.page = page
  render({ moveFocus: page !== 'login' && moveFocus !== false })
}
