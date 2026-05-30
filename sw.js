const CACHE_NAME = 'kai-x-cache-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png'
];

// インストール時に重要なアセットをキャッシュ
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS).catch(err => console.log("初期キャッシュの一部の読み込みをスキップしました (アイコン画像など未配置の場合)"));
    }).then(() => self.skipWaiting())
  );
});

// アクティベート時に古いキャッシュを自動削除
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// オフライン対応のためのネットワークファースト/Stale-While-Revalidateハイブリッド戦略
self.addEventListener('fetch', (e) => {
  // 外部APIやスキーマ(chrome-extensionなど)へのリクエストはキャッシュしない
  if (!e.request.url.startsWith(self.location.origin)) {
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cachedResponse) => {
      if (cachedResponse) {
        // キャッシュがあればまずそれを返しつつ、裏で最新版を取得してキャッシュを更新 (Stale-While-Revalidate)
        fetch(e.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, networkResponse));
          }
        }).catch(() => {/* オフライン時はサイレントフェイル */});
        return cachedResponse;
      }
      
      // キャッシュがなければ通常通りネットワークから取得
      return fetch(e.request);
    })
  );
});