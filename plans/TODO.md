# canopy/pwa — TODO

## Status: Incomplete (~60%) (v1.0.0)

W3C manifest and cache strategy configuration are solid. But browser interaction layer is entirely missing.

---

## Critical: Missing Core Features

- [ ] **Implement Service Worker registration**:
  - [ ] `register : String -> Task Error Registration`
  - [ ] `unregister : Registration -> Task Error ()`
  - [ ] `getRegistration : Task Error (Maybe Registration)`
  - [ ] `onStateChange : (WorkerState -> msg) -> Sub msg`
- [ ] **Implement installation prompt**:
  - [ ] `onBeforeInstallPrompt : (InstallPrompt -> msg) -> Sub msg`
  - [ ] `showPrompt : InstallPrompt -> Task Error InstallChoice`
  - [ ] `isInstalled : Task x Bool`
- [ ] **Implement update checking**:
  - [ ] `checkForUpdate : Registration -> Task Error (Maybe UpdateState)`
  - [ ] `applyUpdate : Registration -> Task Error ()`
  - [ ] `onUpdateFound : (UpdateState -> msg) -> Sub msg`
- [ ] **Implement PWA notifications** (or delegate to canopy/web-apis-notification):
  - [ ] `requestPermission : Task Error Permission`
  - [ ] `showNotification : Registration -> NotificationConfig -> Task Error ()`
- [ ] **Add TEA integration to Pwa module**:
  - [ ] `Msg` type for all PWA events
  - [ ] `update : Msg -> State -> (State, Cmd msg)`
  - [ ] `subscriptions : State -> Sub msg`

---

## Features to Add

- [ ] Background sync API
- [ ] Push API for server-push notifications
- [ ] Periodic background sync
- [ ] App shortcuts (manifest shortcuts + handling)
- [ ] App badging API
- [ ] Share target API (receive shared data)
- [ ] File handling API (register as file handler)

---

## Test Improvements

- [ ] Good coverage for existing types (7 files, 1658 lines) — add tests for operations once implemented
