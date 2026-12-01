import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createDefaultLayout } from '../../../src/shared/applicationState/defaults'

vi.hoisted(() => {
  Object.assign(window, {
    marktext: { env: { windowId: 1 } },
    electron: { ipcRenderer: { send: vi.fn(), on: vi.fn(), invoke: vi.fn() } }
  })
})

vi.mock('@/store/preferences', () => ({
  usePreferencesStore: () => ({
    tocPosition: 'left',
    sourceCode: false,
    focus: false,
    typewriter: false,
    SET_MODE: vi.fn()
  })
}))

beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
  vi.clearAllMocks()
})

describe('opened files height window-layout persistence', () => {
  it('defaults to 112 and updates preferredHeightPx via SET_OPENED_FILES without touching localStorage', async() => {
    const { useLayoutStore } = await import('@/store/layout')
    const layout = useLayoutStore()
    const changed = vi.fn()
    layout.INITIALIZE_WINDOW_LAYOUT(createDefaultLayout(), changed)

    expect(layout.openedFilesHeight).toBe(112)

    layout.SET_OPENED_FILES({ preferredHeightPx: 412 })

    expect(layout.openedFilesHeight).toBe(412)
    expect(layout.CAPTURE_WINDOW_LAYOUT().sidebar.openedFiles.preferredHeightPx).toBe(412)
    expect(changed).toHaveBeenCalledOnce()
    expect(localStorage.getItem('side-bar-opened-files-height')).toBeNull()
  })

  it('clamps negative heights to 0, ignores non-finite values, and preserves large heights across restore', async() => {
    const { useLayoutStore } = await import('@/store/layout')
    const layout = useLayoutStore()
    layout.INITIALIZE_WINDOW_LAYOUT(createDefaultLayout())

    layout.SET_OPENED_FILES({ preferredHeightPx: -50 })
    expect(layout.openedFilesHeight).toBe(0)

    layout.SET_OPENED_FILES({ preferredHeightPx: 5000 })
    expect(layout.openedFilesHeight).toBe(5000)

    layout.SET_OPENED_FILES({ preferredHeightPx: Number.NaN })
    layout.SET_OPENED_FILES({ preferredHeightPx: Number.POSITIVE_INFINITY })
    expect(layout.openedFilesHeight).toBe(5000)

    const snapshot = layout.CAPTURE_WINDOW_LAYOUT()
    layout.SET_OPENED_FILES({ preferredHeightPx: 112 })
    layout.INITIALIZE_WINDOW_LAYOUT(snapshot)
    expect(layout.openedFilesHeight).toBe(5000)
  })
})
