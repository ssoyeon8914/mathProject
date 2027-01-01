/*
 * 수학탐험 서비스 워커 (PWA)
 *
 * - 파일 이름에 내용 해시가 붙은 빌드 파일(/_next/static/*)은 한 번 받으면 바뀌지 않으므로 캐시 우선.
 * - 그 밖의 같은 출처 요청(페이지, 화면 이동용 데이터, 아이콘 등)은 네트워크 우선, 안 되면 캐시.
 *   그래서 인터넷이 되면 늘 새로 배포한 화면을 보고, 안 되면 마지막으로 받은 화면으로 연다.
 * - 설치할 때 모든 페이지와 그 페이지가 쓰는 빌드 파일을 미리 받아 둬서, 안 가 본 화면도 오프라인에서 열린다.
 * - 로그인(/_auth/*)·계정 API(/_api/*)는 저장하지 않고 늘 서버에 묻는다. 로그인이 필요한 응답(401 로그인 화면)도
 *   정상 응답이 아니라 저장하지 않으므로, 로그인 화면이 앱 화면 자리에 저장되는 일은 없다.
 * - 동작을 바꾸면 CACHE_VERSION을 올린다(옛 캐시는 지워진다).
 */
const CACHE_VERSION = "v2";
const CACHE = `math-kids-${CACHE_VERSION}`;
const PAGES = ["/", "/quiz", "/result", "/notes", "/history", "/dashboard", "/profile", "/closet"];

/** 페이지 HTML에서 빌드 파일 주소(/_next/static/...)를 찾는다 */
function assetUrls(html) {
  return [...new Set(html.match(/\/_next\/static\/[^"'\s)]+/g) ?? [])];
}

/** 빠진 페이지만 미리 받는다. 로그인 전이면(401) 건너뛰고, 로그인한 뒤 앱이 다시 부탁하면 그때 받는다 */
async function precache() {
  const cache = await caches.open(CACHE);
  await Promise.all(
    PAGES.map(async (page) => {
      if (await cache.match(page)) return;
      try {
        const response = await fetch(page, { cache: "no-store" });
        if (!response.ok) return;
        const html = await response.clone().text();
        await cache.put(page, response);
        await Promise.all(
          assetUrls(html).map((url) => cache.add(url).catch(() => undefined)),
        );
      } catch {
        // 미리 받기에 실패해도 설치는 계속한다 (그 화면은 방문할 때 저장된다)
      }
    }),
  );
  await cache.addAll(["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"]).catch(() => undefined);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("math-kids-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** 페이지가 처음 열릴 때(서비스 워커가 맡기 전) 받은 파일들을 저장해 달라고 보낸다 */
self.addEventListener("message", (event) => {
  if (event.data?.type === "PRECACHE") {
    event.waitUntil(precache());
    return;
  }
  if (event.data?.type !== "CACHE_URLS" || !Array.isArray(event.data.urls)) return;
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(
        event.data.urls
          .filter((url) => {
            const u = new URL(url, self.location.origin);
            return u.origin === self.location.origin && !u.pathname.startsWith("/_auth/") && !u.pathname.startsWith("/_api/");
          })
          .map((url) => cache.add(url).catch(() => undefined)),
      ),
    ),
  );
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
    return response;
  } catch (error) {
    const cached =
      (await caches.match(request)) ??
      (await caches.match(request, { ignoreSearch: true })) ??
      // 화면 주소로 바로 연 경우(/quiz?… 등)는 그 페이지, 그것도 없으면 홈
      (request.mode === "navigate" ? await caches.match(new URL(request.url).pathname) : undefined) ??
      (request.mode === "navigate" ? await caches.match("/") : undefined);
    if (cached) return cached;
    throw error;
  }
}

/**
 * Next는 다른 화면을 미리 받기 전에 HEAD 요청으로 있는지 확인한다.
 * 오프라인이면 저장된 페이지의 헤더만 돌려줘서 화면 이동이 막히지 않게 한다.
 */
async function headRequest(request) {
  try {
    return await fetch(request);
  } catch (error) {
    const cached = await caches.match(new URL(request.url).pathname);
    if (cached) return new Response(null, { status: cached.status, headers: cached.headers });
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;
  if (url.pathname.startsWith("/_auth/") || url.pathname.startsWith("/_api/")) return;
  if (request.method === "HEAD") {
    event.respondWith(headRequest(request));
    return;
  }
  if (request.method !== "GET") return;
  event.respondWith(url.pathname.startsWith("/_next/static/") ? cacheFirst(request) : networkFirst(request));
});
