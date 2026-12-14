import 'normalize.css'
import 'swiper/css'
import 'swiper/css/pagination'
import '../styles/main.scss'
import Swiper from 'swiper'
import { A11y, Pagination } from 'swiper/modules'

const page = document.querySelector('.page__body')
const sidebar = document.querySelector('.sidebar')
const overlay = document.querySelector('.overlay')
const menuButton = document.querySelector('[data-open-menu]')
const closeMenuButton = sidebar.querySelector('[data-close-menu]')
const sidebarSearch = sidebar.querySelector('.sidebar__search')
const searchButton = sidebar.querySelector('[data-find-service]')
const wide = window.matchMedia('(min-width: 1360px)')
const tablet = window.matchMedia('(min-width: 768px)')
const desktop = window.matchMedia('(min-width: 1120px)')
const notice = document.querySelector('.notice')
let noticeTimer

function setMenu(open, restoreFocus = true) {
  const drawerOpen = open && !wide.matches
  sidebar.classList.toggle('sidebar--open', drawerOpen)
  sidebar.inert = !wide.matches && !drawerOpen
  page.inert = drawerOpen
  overlay.hidden = !drawerOpen
  menuButton.setAttribute('aria-expanded', drawerOpen)

  if (drawerOpen) {
    sidebar.setAttribute('role', 'dialog')
    sidebar.setAttribute('aria-modal', 'true')
    closeMenuButton.focus()
  } else {
    sidebar.removeAttribute('role')
    sidebar.removeAttribute('aria-modal')
    if (restoreFocus && !wide.matches) menuButton.focus()
  }
}

menuButton.addEventListener('click', () => setMenu(true))
closeMenuButton.addEventListener('click', () => setMenu(false))
overlay.addEventListener('click', () => setMenu(false))
wide.addEventListener('change', () => {
  const focusInMenu = sidebar.contains(document.activeElement)
  setMenu(false, focusInMenu)
})
setMenu(false, false)

function focusDestination(destination) {
  destination.setAttribute('tabindex', '-1')
  destination.focus({ preventScroll: true })
  destination.scrollIntoView({ block: 'start' })
}

sidebar.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]')
  if (!link || wide.matches) return
  const destination = document.getElementById(link.hash.slice(1))
  if (!destination) return
  event.preventDefault()
  setMenu(false, false)
  history.replaceState(null, '', link.hash)
  focusDestination(destination)
})

searchButton.setAttribute('aria-controls', 'sidebar-search')
searchButton.setAttribute('aria-expanded', 'false')
searchButton.addEventListener('click', () => {
  sidebarSearch.hidden = !sidebarSearch.hidden
  searchButton.setAttribute('aria-expanded', !sidebarSearch.hidden)
  if (!sidebarSearch.hidden) sidebarSearch.elements.query.focus()
})

const searchField = sidebarSearch.elements.query
searchField.addEventListener('input', () => searchField.setCustomValidity(''))
sidebarSearch.addEventListener('submit', (event) => {
  event.preventDefault()
  const term = searchField.value.trim().toLocaleLowerCase('ru')
  const section =
    term &&
    Array.from(document.querySelectorAll('.catalog')).find((catalog) =>
      catalog.textContent.toLocaleLowerCase('ru').includes(term),
    )

  if (!section) {
    searchField.setCustomValidity(
      'Услуга не найдена. Попробуйте другое название.',
    )
    searchField.reportValidity()
    return
  }

  if (!wide.matches) setMenu(false, false)
  focusDestination(section)
})

document.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]')) return
  if (!sidebar.classList.contains('sidebar--open')) return

  if (event.key === 'Escape') {
    setMenu(false)
  } else if (event.key === 'Tab') {
    const controls = Array.from(
      sidebar.querySelectorAll('button, a[href], input'),
    ).filter((control) => control.getClientRects().length > 0)
    const first = controls[0]
    const last = controls.at(-1)
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }
})

const aboutToggle = document.querySelector('[data-about-toggle]')
const aboutMore = document.getElementById('about-more')
aboutToggle.addEventListener('click', () => {
  const expanded = aboutMore.hidden
  aboutMore.hidden = !expanded
  aboutToggle.closest('.about').classList.toggle('about--expanded', expanded)
  aboutToggle.setAttribute('aria-expanded', expanded)
  aboutToggle.querySelector('span').textContent = expanded
    ? 'Свернуть'
    : 'Читать далее'
})

for (const catalog of document.querySelectorAll('.catalog')) {
  const toggle = catalog.querySelector('.catalog__toggle')
  if (!toggle) continue
  const cards = Array.from(catalog.querySelectorAll('.catalog__item'))
  const isBrands = catalog.id === 'brands'
  let expanded = false

  function updateCards() {
    const columns = desktop.matches ? 4 : 3
    const visible = columns * (isBrands ? 2 : 1)
    toggle.hidden = !tablet.matches || cards.length <= visible
    cards.forEach((card, index) => {
      card.hidden = !toggle.hidden && !expanded && index >= visible
    })
    toggle.setAttribute('aria-expanded', expanded && !toggle.hidden)
    toggle.querySelector('span').textContent = expanded
      ? 'Скрыть'
      : 'Показать все'
  }

  toggle.addEventListener('click', () => {
    expanded = !expanded
    updateCards()
  })
  tablet.addEventListener('change', updateCards)
  desktop.addEventListener('change', updateCards)
  updateCards()
}

if (!tablet.matches) {
  for (const catalog of document.querySelectorAll('.catalog')) {
    new Swiper(catalog.querySelector('.catalog__viewport'), {
      modules: [Pagination, A11y],
      slidesPerView: 'auto',
      spaceBetween: 16,
      breakpoints: { 768: { allowTouchMove: false } },
      pagination: {
        el: catalog.querySelector('.catalog__pagination'),
        clickable: true,
        bulletElement: 'button',
      },
      a11y: {
        slideLabelMessage: '{{index}} из {{slidesLength}}',
        paginationBulletMessage: 'Перейти к карточке {{index}}',
      },
    })
  }
}

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-dialog]')
  if (!trigger) return
  event.preventDefault()
  const dialog = document.getElementById(trigger.dataset.dialog)
  if (dialog.open) return

  const service = dialog.querySelector('.request__service')
  service.textContent = trigger.dataset.service ?? ''
  service.hidden = !service.textContent
  dialog.returnValue = ''
  dialog.showModal()
})

for (const dialog of document.querySelectorAll('.request')) {
  const form = dialog.querySelector('form')
  const phone = form.elements.phone
  let startedOutside = false

  dialog
    .querySelector('[data-close-dialog]')
    .addEventListener('click', () => dialog.close())
  dialog.addEventListener('pointerdown', (event) => {
    const bounds = dialog.getBoundingClientRect()
    startedOutside =
      event.target === dialog &&
      !(
        event.clientX >= bounds.left &&
        event.clientX < bounds.right &&
        event.clientY >= bounds.top &&
        event.clientY < bounds.bottom
      )
  })
  dialog.addEventListener('click', (event) => {
    if (startedOutside && event.target === dialog) dialog.close()
    startedOutside = false
  })

  phone.addEventListener('input', () => phone.setCustomValidity(''))
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const digits = phone.value.replace(/\D/g, '')
    if (
      phone.value &&
      (digits.length < 7 ||
        digits.length > 15 ||
        /[^\d+ ()-]/.test(phone.value))
    ) {
      phone.setCustomValidity('Введите номер телефона.')
      phone.reportValidity()
      return
    }

    form.reset()
    dialog.close()
    notice.textContent =
      'Форма проверена. В учебной версии данные не отправляются.'
    notice.hidden = false
    window.clearTimeout(noticeTimer)
    noticeTimer = window.setTimeout(() => {
      notice.hidden = true
    }, 6500)
  })
}
