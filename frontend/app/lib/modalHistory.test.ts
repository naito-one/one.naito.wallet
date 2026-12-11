import { describe, expect, it } from 'vitest'
import { effectScope, ref } from 'vue'
import {
  createMemoryHistory,
  createRouter,
  type NavigationGuard,
} from 'vue-router'
import { createModalHistory } from './modalHistory'

/**
 * A memory history that keeps the fields of `state` on `replace`, like the browser's history does
 */
function browserLikeHistory() {
  const history = createMemoryHistory()
  const replace = history.replace
  history.replace = (to, data) => replace(to, { ...history.state, ...data })
  return history
}

/**
 * @param history Where the tab already is, such as after a reload. The first navigation goes to `/page`
 * @param guard Runs before the modal history's own guard, like the app's route middleware
 */
async function setup(history = browserLikeHistory(), guard?: NavigationGuard) {
  const fresh = history.location === ''
  const router = createRouter({
    history,
    routes: ['/start', '/page', '/other'].map((path) => ({
      path,
      component: {},
    })),
  })
  if (guard) {
    router.beforeEach(guard)
  }
  const modalHistory = createModalHistory(router)
  if (fresh) {
    await router.push('/start')
  }
  await router.push('/page')

  /**
   * Mount a modal. `stop` unmounts it
   */
  function modal(dismissible?: () => boolean) {
    const open = ref(false)
    const scope = effectScope()
    scope.run(() => modalHistory.track(open, dismissible))
    return { open, stop: () => scope.stop() }
  }

  async function go(delta: number) {
    const arrived = new Promise<void>((resolve) => {
      const remove = router.afterEach(() => {
        remove()
        resolve()
      })
    })
    router.go(delta)
    await arrived
    await modalHistory.idle()
  }
  const back = () => go(-1)

  const path = () => router.currentRoute.value.path

  return { router, modalHistory, modal, go, back, path }
}

describe('modal history', () => {
  it('Back closes the open modal and stays on the page', async () => {
    const { modalHistory, modal, back, path } = await setup()
    const form = modal()

    form.open.value = true
    await modalHistory.idle()
    await back()

    expect(form.open.value).toBe(false)
    expect(path()).toBe('/page')
    await back()
    expect(path()).toBe('/start')
  })

  it('a modal closed by the app leaves no entry for Back to stop on', async () => {
    const { modalHistory, modal, back, path } = await setup()
    const form = modal()

    form.open.value = true
    await modalHistory.idle()
    form.open.value = false
    await modalHistory.idle()
    await back()

    expect(path()).toBe('/start')
  })

  it('Back closes nested modals one at a time, the top one first', async () => {
    const { modalHistory, modal, back, path } = await setup()
    const form = modal()
    const picker = modal()

    form.open.value = true
    await modalHistory.idle()
    picker.open.value = true
    await modalHistory.idle()

    await back()
    expect(picker.open.value).toBe(false)
    expect(form.open.value).toBe(true)

    await back()
    expect(form.open.value).toBe(false)
    expect(path()).toBe('/page')
  })

  it('closing a modal while a modal inside it is open removes both entries', async () => {
    const { modalHistory, modal, back, path } = await setup()
    const form = modal()
    const picker = modal()

    form.open.value = true
    await modalHistory.idle()
    picker.open.value = true
    await modalHistory.idle()
    form.open.value = false
    picker.stop()
    await modalHistory.idle()
    await back()

    expect(path()).toBe('/start')
  })

  it('a modal opened in the same tick another one closes takes over its entry', async () => {
    const { modalHistory, modal, back, path } = await setup()
    const form = modal()
    const confirm = modal()

    form.open.value = true
    await modalHistory.idle()
    form.open.value = false
    confirm.open.value = true
    await modalHistory.idle()

    await back()
    expect(confirm.open.value).toBe(false)
    expect(path()).toBe('/page')
    await back()
    expect(path()).toBe('/start')
  })

  it('following a link out of a modal closes it, and Back returns to the page in one press', async () => {
    const { router, modalHistory, modal, back, path } = await setup()
    const form = modal()

    form.open.value = true
    await modalHistory.idle()
    await router.push('/other')
    await modalHistory.idle()
    expect(form.open.value).toBe(false)

    await back()
    expect(path()).toBe('/page')
    expect(form.open.value).toBe(false)
    await back()
    expect(path()).toBe('/start')
  })

  it('following a link out of a modal that a guard redirects still lets Back return to the page in one press', async () => {
    const { router, modalHistory, modal, back, path } = await setup(
      undefined,
      (to) => {
        if (to.path === '/other' && !to.query.q) {
          return { path: '/other', query: { q: 'kept' }, replace: true }
        }
      },
    )
    const form = modal()

    form.open.value = true
    await modalHistory.idle()
    await router.push('/other')
    await modalHistory.idle()
    expect(router.currentRoute.value.fullPath).toBe('/other?q=kept')

    await back()
    expect(path()).toBe('/page')
    await back()
    expect(path()).toBe('/start')
  })

  it('a modal closed right before the app navigates away does not undo the navigation', async () => {
    const { router, modalHistory, modal, back, path } = await setup()
    const form = modal()

    form.open.value = true
    await modalHistory.idle()
    form.open.value = false
    await router.push('/other')
    await modalHistory.idle()
    expect(path()).toBe('/other')

    await back()
    expect(path()).toBe('/page')
  })

  it('Back leaves open a modal that the user cannot dismiss, and closes it once they can', async () => {
    const { modalHistory, modal, back, path } = await setup()
    const busy = ref(true)
    const form = modal(() => !busy.value)

    form.open.value = true
    await modalHistory.idle()
    await back()
    expect(form.open.value).toBe(true)

    busy.value = false
    await back()
    expect(form.open.value).toBe(false)
    expect(path()).toBe('/page')
  })

  it('Forward onto the entry of a closed modal opens nothing', async () => {
    const { router, modalHistory, modal, go, back, path } = await setup()
    const form = modal()

    form.open.value = true
    await modalHistory.idle()
    await back()
    await go(1)

    expect(form.open.value).toBe(false)
    expect(path()).toBe('/page')
    expect(router.options.history.state.modal).toBe(0)
  })

  it('a page replacing its query keeps the entry of the open modal', async () => {
    const { router, modalHistory, modal, back, path } = await setup()
    const form = modal()

    form.open.value = true
    await modalHistory.idle()
    await router.replace({ query: { q: 'cafe' } })
    await modalHistory.idle()

    await back()
    expect(form.open.value).toBe(false)
    expect(path()).toBe('/page')
    await back()
    expect(path()).toBe('/start')
  })

  it('a modal the app closes keeps the query the page replaced while it was open', async () => {
    const { router, modalHistory, modal, back, path } = await setup()
    const select = modal()
    const queries: unknown[] = []
    router.afterEach((to) => queries.push(to.query.span))

    select.open.value = true
    await modalHistory.idle()
    await router.replace({ query: { span: 'year' } })
    select.open.value = false
    await modalHistory.idle()

    expect(queries).toEqual([undefined, 'year', 'year'])
    await back()
    expect(path()).toBe('/start')
  })

  it('a modal already open when it mounts gets its entry', async () => {
    const { modalHistory, back, path } = await setup()
    await modalHistory.idle()
    const open = ref(true)

    effectScope().run(() => modalHistory.track(open))
    await modalHistory.idle()
    await back()

    expect(open.value).toBe(false)
    expect(path()).toBe('/page')
  })

  it('a modal mounting open while the page replaces its query stays open', async () => {
    const { router, modalHistory, back, path } = await setup()
    await modalHistory.idle()
    const open = ref(true)

    const replaced = router.replace({ query: { q: 'cafe' } })
    effectScope().run(() => modalHistory.track(open))
    await replaced
    await modalHistory.idle()
    expect(open.value).toBe(true)

    await back()
    expect(open.value).toBe(false)
    expect(path()).toBe('/page')
  })

  it('a navigation a guard refuses leaves the open modal and its entry alone', async () => {
    const { router, modalHistory, modal, back, path } = await setup()
    router.beforeEach((to) => to.path !== '/other')
    const form = modal()

    form.open.value = true
    await modalHistory.idle()
    await router.push('/other')
    await modalHistory.idle()
    expect(form.open.value).toBe(true)

    await back()
    expect(form.open.value).toBe(false)
    expect(path()).toBe('/page')
  })

  it('reloading on the entry of a modal stays on the page', async () => {
    const history = browserLikeHistory()
    history.push('/start')
    history.push('/page', { modal: 1 })
    const { back, path, modalHistory } = await setup(history)
    await modalHistory.idle()

    expect(path()).toBe('/page')
    await back()
    expect(path()).toBe('/start')
  })
})
