// Canopy PWA FFI — Service Worker bindings
//
// Imported in Pwa.ServiceWorker.can via:
//   foreign import javascript "external/pwa.js" as PwaFFI


// ============================================================================
// RESULT CONSTRUCTORS
// ============================================================================

function _Pwa_ok(a) { return __canopy_debug ? { $: 'Ok', a: a } : { $: 0, a: a }; }
function _Pwa_err(a) { return __canopy_debug ? { $: 'Err', a: a } : { $: 1, a: a }; }

var _Pwa_unit = __canopy_debug ? { $: 'Tuple0' } : { $: '#0' };


// ============================================================================
// SERVICE WORKER TASKS
// ============================================================================

var _Pwa_registration = null;

/**
 * Register a service worker.
 * @canopy-type String -> String -> String -> Task String ()
 * @name registerServiceWorker
 */
var registerServiceWorker = F3(function(scriptUrl, scope, updateViaCache)
{
	return _Scheduler_binding(function(callback)
	{
		if (typeof navigator === 'undefined' || !navigator.serviceWorker)
		{
			callback(_Scheduler_fail('ServiceWorker API is not available'));
			return;
		}

		var options = {};
		if (scope) options.scope = scope;
		if (updateViaCache) options.updateViaCache = updateViaCache;

		navigator.serviceWorker.register(scriptUrl, options)
			.then(function(reg)
			{
				_Pwa_registration = reg;
				callback(_Scheduler_succeed(_Pwa_unit));
			})
			.catch(function(err)
			{
				callback(_Scheduler_fail(err && err.message ? err.message : String(err)));
			});
	});
});

/**
 * Unregister all service workers.
 * @canopy-type Task Never ()
 * @name unregisterAll
 */
var unregisterAll = _Scheduler_binding(function(callback)
{
	if (typeof navigator === 'undefined' || !navigator.serviceWorker)
	{
		callback(_Scheduler_succeed(_Pwa_unit));
		return;
	}

	navigator.serviceWorker.getRegistrations()
		.then(function(registrations)
		{
			var promises = [];
			for (var i = 0; i < registrations.length; i++)
			{
				promises.push(registrations[i].unregister());
			}
			return Promise.all(promises);
		})
		.then(function()
		{
			_Pwa_registration = null;
			callback(_Scheduler_succeed(_Pwa_unit));
		})
		.catch(function(err)
		{
			callback(_Scheduler_succeed(_Pwa_unit));
		});
});

/**
 * Tell the waiting service worker to skip waiting.
 * @canopy-type Task Never ()
 * @name skipWaiting
 */
var skipWaiting = _Scheduler_binding(function(callback)
{
	if (_Pwa_registration && _Pwa_registration.waiting)
	{
		_Pwa_registration.waiting.postMessage({ type: 'SKIP_WAITING' });
	}
	callback(_Scheduler_succeed(_Pwa_unit));
});

/**
 * Post a message to the active service worker.
 * @canopy-type Json.Encode.Value -> Task Never ()
 * @name postMessageToSW
 */
function postMessageToSW(value)
{
	return _Scheduler_binding(function(callback)
	{
		if (typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.controller)
		{
			navigator.serviceWorker.controller.postMessage(value);
		}
		callback(_Scheduler_succeed(_Pwa_unit));
	});
}

/**
 * Force an update check.
 * @canopy-type Task Never ()
 * @name checkForUpdate
 */
var checkForUpdate = _Scheduler_binding(function(callback)
{
	if (_Pwa_registration)
	{
		_Pwa_registration.update()
			.then(function()
			{
				callback(_Scheduler_succeed(_Pwa_unit));
			})
			.catch(function(err)
			{
				callback(_Scheduler_succeed(_Pwa_unit));
			});
	}
	else
	{
		callback(_Scheduler_succeed(_Pwa_unit));
	}
});
