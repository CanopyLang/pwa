# Changelog

## 3.0.0

### Breaking

- Removed `Pwa.Notification` (`NotificationConfig`, `NotificationAction`,
  `simple`, `isAvailable`, `checkPermission`, `requestPermission`) and its FFI
  in `external/pwa.js`. It duplicated `canopy/web-apis-notification`, which is
  now the single web notifications package.
- Dropped the `canopy/capability` dependency (it was only used by `Pwa.Notification`).

### Fixed

- `Pwa.Cache.apiCalls` now escapes regular-expression metacharacters in the base
  path. Previously `apiCalls "/api/v1.0"` produced `^/api/v1.0`, whose `.` matched
  any character (e.g. `/api/v1x0`); it now produces the pattern `^/api/v1\.0`.
- Documented that route `pattern`s are JavaScript `RegExp` sources, with the exact
  pattern each helper produces.
- Test suite: the `Pwa` module tests moved from `tests/Test/Pwa.can` to
  `tests/Test/Pwa/State.can`. A test module whose name is a prefix of other test
  modules (`Test.Pwa` vs `Test.Pwa.Cache`) hid them from `canopy test`, so
  `Cache`, `Install`, `Manifest` and `Update` tests never ran. All 164 tests now run.

### Migration

Depend on `canopy/web-apis-notification` `2.0.0 <= v < 3.0.0` and replace
`import Pwa.Notification` with `import Notification`. `isAvailable`,
`checkPermission` and `requestPermission` keep the same types and semantics.
Use `Notification.show` / `Notification.showSimple` to display a notification.
Action buttons are not available yet (planned as `Notification.ServiceWorker`).
See the README "Migrating from 2.x" table.
