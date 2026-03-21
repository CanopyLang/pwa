# canopy/pwa

Progressive Web App support: service worker lifecycle, connectivity tracking, install prompt, and notifications.

## Installation

```
canopy install canopy/pwa
```

## Core Concept

Progressive Web Apps extend a web page with offline capability, installability, and background sync. This package integrates the browser's PWA surface area into the TEA lifecycle: service worker registration and update events become `Cmd` and `Sub` values, connectivity changes flow through subscriptions, and the install prompt is captured and triggered on demand.

State is tracked in a `Pwa.State` value held in your model, initialized with `Pwa.init`.

## Quick Start

```canopy
import Pwa
import Pwa.ServiceWorker as ServiceWorker
import Pwa.Update as Update
import Pwa.Install as Install


type Msg
    = PwaMsg Pwa.Msg
    | UpdateAvailable Bool
    | Installable Bool
    | ApplyUpdate
    | InstallApp


init : ( Model, Cmd Msg )
init =
    ( { pwa = Pwa.init, updateReady = False, installable = False }
    , ServiceWorker.register "/sw.js"
    )


subscriptions : Model -> Sub Msg
subscriptions _ =
    Sub.batch
        [ Update.onUpdate UpdateAvailable
        , Install.onInstallable Installable
        ]


update : Msg -> Model -> ( Model, Cmd Msg )
update msg model =
    case msg of
        UpdateAvailable isReady ->
            ( { model | updateReady = isReady }, Cmd.none )

        ApplyUpdate ->
            -- Shows a "new version available" prompt before calling this
            ( model, Update.skipWaiting )

        Installable canInstall ->
            ( { model | installable = canInstall }, Cmd.none )

        InstallApp ->
            ( model, Install.prompt )

        PwaMsg _ ->
            ( model, Cmd.none )
```

## API Summary

### Pwa

| Value / Function | Type | Description |
|---|---|---|
| `init` | `State` | Initial PWA state |

### Pwa.ServiceWorker

| Function | Signature | Description |
|---|---|---|
| `register` | `String -> Cmd msg` | Register a service worker script by URL |

### Pwa.Update

| Function | Signature | Description |
|---|---|---|
| `onUpdate` | `(Bool -> msg) -> Sub msg` | Fires `True` when a new service worker is waiting to activate |
| `skipWaiting` | `Cmd msg` | Tell the waiting service worker to activate immediately |

### Pwa.Install

| Function | Signature | Description |
|---|---|---|
| `onInstallable` | `(Bool -> msg) -> Sub msg` | Fires `True` when the browser's install prompt is available |
| `prompt` | `Cmd msg` | Show the deferred install prompt to the user |

### Pwa.Manifest

Helpers for reading the parsed web app manifest at runtime.

### Pwa.Cache

Low-level access to the Cache Storage API for manual cache population and invalidation.

### Pwa.Notification

Request notification permission and dispatch local notifications.

## Types

| Type | Variants | Description |
|---|---|---|
| `State` | — | Opaque PWA lifecycle state |
| `Connectivity` | `Online`, `Offline` | Current network connectivity |
| `RegistrationState` | `NotRegistered`, `Registering`, `Registered`, `RegistrationFailed` | Service worker registration phase |

## Gotchas

**Registration only succeeds in secure contexts.** The service worker API is unavailable on plain HTTP origins (other than `localhost`). Deploy over HTTPS or test locally; registration on an insecure origin will silently fail.

**Call `skipWaiting` only after user confirmation.** `Update.skipWaiting` causes the new service worker to take control of all open tabs and triggers a page reload. Calling it silently in the background will interrupt the user mid-session. Display a "New version available — click to update" banner and call it only in response to user interaction.

**The install prompt can only be shown once.** The browser fires the `beforeinstallprompt` event at most once per session. `Install.onInstallable` captures it when it fires. If you ignore the event, the prompt cannot be triggered again until the next page load.

## License

BSD-3-Clause
