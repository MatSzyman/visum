// Diagnostyka: błędy telefonu lądują w konsoli serwera (na iPhonie nie ma Web Inspectora).
// Klasyczny skrypt ładowany PRZED modułami, żeby złapać także nieudane ładowanie samych modułów.
window.__phoneLog = function (level, msg) {
  try {
    fetch('/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: level, msg: String(msg).slice(0, 2000) }),
    });
  } catch (e) {}
};

function showError(msg) {
  var s = document.getElementById('lastError'); if (s) s.textContent = msg;
}

// Faza capture: błąd ładowania pliku (np. modułu) trafia do elementu <script>/<link> i nie dochodzi
// do window w zwykłej fazie — bez capture aplikacja po cichu by nie wystartowała.
window.addEventListener('error', function (e) {
  var t = e.target;
  if (t && t !== window && (t.tagName === 'SCRIPT' || t.tagName === 'LINK')) {
    var src = t.src || t.href || '?';
    window.__phoneLog('error', 'nie udało się załadować pliku: ' + src);
    var start = document.getElementById('startError');
    if (start) start.textContent = 'Nie udało się załadować aplikacji. Odśwież stronę; jeśli to nie pomoże, zrestartuj serwer.';
    return;
  }
  window.__phoneLog('error', (e.message || 'error') + ' @ ' + (e.filename || '') + ':' + (e.lineno || ''));
  showError(e.message);
}, true);

window.addEventListener('unhandledrejection', function (e) {
  var r = e.reason; var m = (r && (r.name + ': ' + r.message)) || String(r);
  window.__phoneLog('error', 'unhandledrejection ' + m);
  showError(m);
});

window.__phoneLog('info', 'strona telefonu załadowana: ' + navigator.userAgent);
