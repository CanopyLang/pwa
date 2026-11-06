# canopy/pwa

Progressive Web App support: service worker lifecycle, connectivity tracking, install prompt, manifest and cache access.

Web notifications live in [`canopy/web-apis-notification`](../web-apis-notification) (module `Notification`).

## Installation

```
canopy install canopy/pwa
```

## Core Concept

The package covers the browser's PWA surface in two kinds of modules:

- **Tasks that talk to the browser** — `Pwa.ServiceWorker` registers your service worker,
  asks it to activate a waiting update and checks for a new version.
- **Pure values you keep in your model or render** — `Pwa.State` (connectivity,
  registration, update and install flags), `Pwa.Update.UpdateState`, `Pwa.Install` choices,
  `Pwa.Manifest` (a typed web app manifest, encoded to JSON, plus `<link>`/`<meta>` tags) and
  `Pwa.Cache` (a caching configuration encoded to JSON for your own service worker).

The package does not listen to browser events: it has no subscriptions. You feed
`Pwa.State` from the events you already receive (for example `online`/`offline` through
`Browser.Events`, or a port) with the `set*` functions.

## Quick Start

```canopy
import Pwa
import Pwa.ServiceWorker as ServiceWorker
import Pwa.Cache as Cache
import Json.Encode
import Task


type alias Model =
    { pwa : Pwa.State }


type Msg
    = Registered (Result String ())
    | WentOffline
    | ApplyUpdate
    | Applied


init : ( Model, Cmd Msg )
init =
    ( { pwa = Pwa.setRegistrationState Pwa.Registering Pwa.init }
    , ServiceWorker.register
        { scriptUrl = "/sw.js"
        , scope = Nothing
        , updateViaCache = ServiceWorker.ImportsOnly
        }
        |> Task.attempt Registered
    )


update : Msg -> Model -> ( Model, Cmd Msg )
update msg model =
    case msg of
        Registered (Ok ()) ->
            ( { model | pwa = Pwa.setRegistrationState Pwa.Registered model.pwa }, Cmd.none )

        Registered (Err reason) ->
            ( { model | pwa = Pwa.setRegistrationState (Pwa.RegistrationFailed reason) model.pwa }
            , Cmd.none
            )

        WentOffline ->
            ( { model | pwa = Pwa.setConnectivity Pwa.Offline model.pwa }, Cmd.none )

        ApplyUpdate ->
            -- only after the user confirmed a "new version available" banner
            ( model, Task.perform (\_ -> Applied) ServiceWorker.skipWaiting )

        Applied ->
            ( model, Cmd.none )


{-| Written to /sw-config.json at build time; the service worker reads it. -}
cacheConfig : String
cacheConfig =
    Cache.defaults
        |> (\c -> { c | routes = [ Cache.staticAssets (Cache.CacheFirst (Cache.defaultCacheConfig "static")) ] })
        |> Cache.offlinePage "/offline.html"
        |> Cache.encode
        |> Json.Encode.encode 2
```

## API Summary

### Pwa

| Value / Function | Type | Description |
|---|---|---|
| `init` | `State` | Not registered, online, not installable, no update |
| `setConnectivity` | `Connectivity -> State -> State` | Record an `online`/`offline` change |
| `setRegistrationState` | `RegistrationState -> State -> State` | Record the registration phase |
| `setUpdateAvailable` | `Bool -> State -> State` | Record that a new worker is waiting |
| `setInstallable` | `Bool -> State -> State` | Record that the install prompt is available |
| `isOnline`, `isOffline`, `hasUpdate`, `isInstallable` | `State -> Bool` | Queries |
| `connectivityToString`, `registrationStateToString` | `… -> String` | For logs and debugging |

### Pwa.ServiceWorker

| Function | Signature | Description |
|---|---|---|
| `register` | `{ scriptUrl : String, scope : Maybe String, updateViaCache : UpdateViaCache } -> Task String ()` | Register a service worker; fails with a readable reason (no API, insecure origin, script not found) |
| `skipWaiting` | `Task Never ()` | Post `{ type: "SKIP_WAITING" }` to the waiting worker (no-op without one) |
| `checkForUpdate` | `Task Never ()` | Ask the browser to fetch the worker script again |
| `workerStateToString`, `updateViaCacheToString` | `… -> String` | Wire strings of `WorkerState` and `UpdateViaCache` |

### Pwa.Update

| Function | Signature | Description |
|---|---|---|
| `isUpdateAvailable` | `UpdateState -> Bool` | `True` for `UpdateAvailable` |
| `dismissUpdate` | `UpdateState -> UpdateState` | `UpdateAvailable` → `UpdateDismissed`; others unchanged |
| `updateStateToString` | `UpdateState -> String` | `"no-update"`, `"update-available"`, `"update-dismissed"` |

### Pwa.Install

Types only: `InstallPrompt` (an opaque handle to a deferred `beforeinstallprompt` event),
`InstallChoice` (`Accepted`, `Dismissed`) and `installChoiceToString`. Capturing the event
and showing the prompt is not part of this package yet.

### Pwa.Manifest

| Function | Signature | Description |
|---|---|---|
| `default` | `{ name : String, startUrl : String } -> Manifest` | A standalone manifest with everything else empty |
| `encode` / `toString` | `Manifest -> Value` / `Manifest -> String` | The manifest JSON (empty optional fields are left out) |
| `linkTag` | `String -> Html msg` | `<link rel="manifest" href="…">` |
| `metaTags` | `Manifest -> List (Html msg)` | `theme-color` (when set) and `application-name` |
| `encodeIcon`, `encodeScreenshot`, `encodeShortcut`, `encodeRelatedApp` | `… -> Value` | The parts on their own |

### Pwa.Cache

Cache-strategy configuration for your own service worker script. It does not call the
Cache Storage API; it encodes a `Config` (precache URLs, routes, fallbacks) to JSON that
the service worker reads.

| Function | Signature | Description |
|---|---|---|
| `defaults` | `Config` | No precache URLs, no routes, no fallbacks |
| `staticAssets`, `images`, `fonts` | `Strategy -> Route` | A route for those file extensions |
| `apiCalls` | `String -> Strategy -> Route` | A route for URLs that start with a base path |
| `offlinePage` | `String -> Config -> Config` | The document to serve when a navigation fails |
| `defaultCacheConfig` | `String -> CacheConfig` | A named cache with no limits |
| `encode` | `Config -> Value` | The whole configuration (plus `encodeRoute`, `encodeStrategy`, … for parts) |

Route `pattern`s are JavaScript `RegExp` sources, e.g.
`(fonts (CacheFirst cfg)).pattern == "\\.(woff2?|ttf|eot|otf)$"`, so build them with
`new RegExp(route.pattern)` rather than doing a substring match. `apiCalls` escapes
regex metacharacters in its base path, so the path is matched literally.

## Types

| Type | Variants | Description |
|---|---|---|
| `Pwa.State` | record | `registration`, `connectivity`, `installable`, `updateAvailable` |
| `Pwa.Connectivity` | `Online`, `Offline` | Network connectivity |
| `Pwa.RegistrationState` | `NotRegistered`, `Registering`, `Registered`, `RegistrationFailed String` | Service worker registration phase |
| `Pwa.ServiceWorker.WorkerState` | `Installing`, `Installed`, `Activating`, `Activated`, `Redundant` | A worker's lifecycle state |
| `Pwa.ServiceWorker.UpdateViaCache` | `ImportsOnly`, `All`, `None` | `updateViaCache` registration option |
| `Pwa.Update.UpdateState` | `NoUpdate`, `UpdateAvailable`, `UpdateDismissed` | Update banner state |
| `Pwa.Cache.Strategy` | `CacheFirst`, `NetworkFirst`, `StaleWhileRevalidate` (each with a `CacheConfig`), `NetworkOnly`, `CacheOnly` | How a route is served |

## Gotchas

**Registration only succeeds in secure contexts.** The service worker API is unavailable on plain HTTP origins (other than `localhost`). `register` fails with a reason there; show it or log it.

**Call `skipWaiting` only after user confirmation.** Your worker must handle the `SKIP_WAITING` message by calling `self.skipWaiting()`. The new worker then takes control of every open tab, so reload on `controllerchange` only when the user asked for the update.

**Precache the offline page.** `offlinePage` names the fallback document; the worker can only serve it if it is in `precache.urls` (or cached some other way) before the network goes away.

## Migrating from 3.x

`Pwa.Cache.navigationFallback : String -> Route` was removed in 4.0.0. It dropped its URL
and returned a route whose `pattern` was the literal text `"navigation"`, which matched no
navigation as a `RegExp`. Use `Cache.offlinePage url config`, which puts the URL in the
config's `fallback.document`.

## Migrating from 2.x

`Pwa.Notification` was removed in 3.0.0; it duplicated `canopy/web-apis-notification`.
Add `canopy/web-apis-notification` (>= 2.0.0) and switch imports:

| 2.x (`Pwa.Notification`) | 3.0.0 (`Notification`) |
|---|---|
| `isAvailable : Task Never Available` | `Notification.isAvailable` (same type) |
| `checkPermission` | `Notification.checkPermission` (same `"default"` → `Prompt` mapping) |
| `requestPermission activation` | `Notification.requestPermission activation` |
| `simple title` + display | `Notification.showSimple permission title body` or `Notification.show permission title options` |

`NotificationConfig.actions` (action buttons) has no replacement yet: action
buttons need `ServiceWorkerRegistration.showNotification`, planned as
`Notification.ServiceWorker` in `canopy/web-apis-notification`. `Pwa.Notification`
never displayed notifications, so no runtime behaviour is lost.

## License

BSD-3-Clause
