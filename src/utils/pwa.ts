import { registerSW } from "virtual:pwa-register"

export type PwaUpdateState = "idle" | "ready" | "applying" | "successful"

type ApplyUpdate = () => Promise<void>
type UpdateStateListener = (state: PwaUpdateState) => void

const PENDING_KEY = "newsnow:pwa-update-pending"
const SUCCESS_KEY = "newsnow:pwa-update-successful"

// 🐛 Clean up the flags left behind by the old version (the useRegisterSW era)
localStorage.removeItem("updated")

// 📌 The browser only checks for service worker updates while the page loads, the periodic check also gets the updates into a long-lived tab
const UPDATE_CHECK_INTERVAL = 60 * 60 * 1000

const pendingAtStartup = localStorage.getItem(PENDING_KEY) === "true"
const successfulAtStartup = sessionStorage.getItem(SUCCESS_KEY) === "true"

if (successfulAtStartup) {
  sessionStorage.removeItem(SUCCESS_KEY)
  localStorage.removeItem(PENDING_KEY)
}

let updateState: PwaUpdateState = successfulAtStartup ? "successful" : "idle"
let applyUpdateImpl: ApplyUpdate | undefined
const listeners = new Set<UpdateStateListener>()

function setUpdateState(state: PwaUpdateState) {
  if (updateState === state) return
  updateState = state
  listeners.forEach(listener => listener(state))
}

function markPwaUpdateReady(apply: ApplyUpdate) {
  applyUpdateImpl = apply
  localStorage.setItem(PENDING_KEY, "true")
  setUpdateState("ready")
}

function markPwaUpdateSuccessful() {
  localStorage.removeItem(PENDING_KEY)
  setUpdateState("successful")
}

export async function applyPwaUpdate() {
  if (!applyUpdateImpl || updateState === "applying") return

  setUpdateState("applying")
  sessionStorage.setItem(SUCCESS_KEY, "true")
  localStorage.removeItem(PENDING_KEY)

  try {
    await applyUpdateImpl()
  } catch (error) {
    sessionStorage.removeItem(SUCCESS_KEY)
    localStorage.setItem(PENDING_KEY, "true")
    setUpdateState("ready")
    throw error
  }
}

export function subscribePwaUpdateState(listener: UpdateStateListener) {
  listener(updateState)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

let updateDetected = false

function applyUpdate() {
  applyPwaUpdate().catch((error) => {
    console.warn("service worker update failed", error)
  })
}

const updateServiceWorker = registerSW({
  immediate: true,
  onNeedRefresh() {
    updateDetected = true
    markPwaUpdateReady(() => updateServiceWorker(true))
    // 📌 The update was already detected on the last start but could not be applied, so apply it now
    if (pendingAtStartup) applyUpdate()
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return

    setInterval(() => {
      registration.update().catch(() => {
        // ⚠️ The registration may already be gone, just ignore it
      })
    }, UPDATE_CHECK_INTERVAL)

    if (!pendingAtStartup) return

    queueMicrotask(() => {
      // 📌 The pending update is done (the service worker is current and no new one is waiting)
      if (!updateDetected && !registration.waiting && !registration.installing) {
        markPwaUpdateSuccessful()
      }
    })
  },
  onRegisterError(error) {
    console.warn("service worker registration failed", error)
  },
})
