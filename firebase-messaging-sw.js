importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAmOgSYh651soDAhlho-Wv9JKDaCxYfbdc",
  authDomain: "alrabee.firebaseapp.com",
  projectId: "alrabee",
  storageBucket: "alrabee.firebasestorage.app",
  messagingSenderId: "881041910418",
  appId: "1:881041910418:web:2d8b246c61512b9082944b"
});

// الإشعارات في الخلفية بيعرضها Firebase تلقائياً، والضغط عليها بيفتح رابط الموقع
firebase.messaging();

// ---- تثبيت التطبيق (PWA): كاش بسيط، الشبكة أولاً ----
const CACHE = "alrabee-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r)
      .then((res) => {
        if (res.ok) { const c = res.clone(); caches.open(CACHE).then((x) => x.put(r, c)); }
        return res;
      })
      .catch(() => caches.match(r).then((m) => m || caches.match("index.html")))
  );
});
