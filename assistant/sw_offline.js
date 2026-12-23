
// ───── مدار: العمل بلا إنترنت (يُلحَق بآخر flutter_service_worker.js بعد كل بناء) ─────
// عامل خدمة Flutter لا يخزّن شيئًا حين يكون التطبيق في مسار فرعي (/nexfit-download/assistant/)،
// فهذا المستمع يتولّى: ملفات التطبيق (الشبكة أولًا ثم المحفوظ)، وCanvasKit والخطوط من gstatic
// وصور الدروس من Supabase Storage (المحفوظ أولًا، بمفتاح بلا رمز التوقيع).
const MADAR_OFFLINE = 'madar-offline-v1';

function madarCacheFirst(req, key) {
  return caches.open(MADAR_OFFLINE).then((c) => c.match(key).then((hit) => hit || fetch(req).then((r) => {
    if (r && (r.ok || r.type === 'opaque')) c.put(key, r.clone());
    return r;
  })));
}

function madarNetworkFirst(req, key) {
  return caches.open(MADAR_OFFLINE).then((c) => fetch(req).then((r) => {
    if (r && r.ok) c.put(key, r.clone());
    return r;
  }).catch(() => c.match(key).then((hit) => hit || Response.error())));
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('gstatic.com') || url.hostname === 'fonts.googleapis.com') {
    return event.respondWith(madarCacheFirst(req, req.url));
  }
  if (url.hostname.endsWith('.supabase.co') && url.pathname.indexOf('/storage/v1/object/') !== -1) {
    return event.respondWith(madarCacheFirst(req, url.origin + url.pathname));
  }
  const scope = self.registration.scope;
  if (req.url.indexOf(scope) === 0) {
    const key = req.mode === 'navigate' ? scope : url.origin + url.pathname;
    return event.respondWith(madarNetworkFirst(req, key));
  }
});
