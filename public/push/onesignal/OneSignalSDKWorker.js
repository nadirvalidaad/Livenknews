// Separate scope from /sw.js, so the offline service worker is untouched.
// Android shows its own dot for an unread notification; iPhone and desktop apps use this badge.
self.addEventListener("push", (e) => e.waitUntil(Promise.resolve(self.navigator.setAppBadge?.()).catch(() => {})));
importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
