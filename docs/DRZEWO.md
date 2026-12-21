# Drzewo repozytorium

Każdy wiersz opisuje jeden plik lub katalog. Ścieżki liczymy od katalogu głównego.
Szukasz funkcji obejmującej kilka modułów? Zobacz [mapę funkcji](ARCHITEKTURA.md#mapa-funkcji).
Do szybkiego wyszukiwania użyj np. `rg -n -i 'kamera|zoom' docs/DRZEWO.md`.

```text
.gitattributes               LF dla tekstu i obsługa plików binarnych
.gitignore                   Lokalne dane i wyniki narzędzi
AGENTS.md                    Zasady pracy i aktualizacji dokumentacji
CLAUDE.md                    Wspólne instrukcje dla Claude Code
LICENSE                      GNU GPL v3
README.md                    Przewodnik angielski
README.pl.md                 Przewodnik polski
SECURITY.md                  Bezpieczeństwo i zgłoszenia
package.json                 Skrypty npm, zależności i instalatory NSIS i DMG
package-lock.json            Wersje zależności dla npm ci
docs/
  ARCHITEKTURA.md            Funkcje, przepływ danych, interfejsy i testy
  DRZEWO.md                  Ten indeks plików
  DEVELOPMENT.md             Budowanie i diagnostyka
  visum.png                  Baner Visum z twórczynią UGC
  safari.svg                 Trzy kadry z Safari z zaznaczonymi przyciskami w obu README
  ROADMAP.md                 Plan kolejnych wydań
desktop/
  icon.icns                  Ikona macOS
  main.js                    Proces główny Electrona, serwer, okno, TLS i IPC
  preload.js                 Most window.kameraDesktop do sterowania oknem
  icon.ico                   Ikona Windows dla okna i instalatora
server/
  pairing.js                 Jednorazowy kod QR i sesja telefonu
  index.js                   start(), close(), nasłuch HTTPS i adresy w konsoli
  config.js                  Port, katalogi, dozwolone rozszerzenia wideo
  network.js                 Adresy IPv4 i wybór IP do kodu QR
  certs.js                   Generowanie i odnawianie lokalnego certyfikatu
  app.js                     Routing HTTP, /info, QR, logi i kontrola nagłówka
  static.js                  Aliasy stron, typy MIME i granica katalogu public/
  http-utils.js              isLocal(), odpowiedzi JSON i tekstowe
  signaling.js               /ws, role phone i desk, przekazywanie wiadomości, ping
  settings.js                config.json i pierwszeństwo DOWNLOAD_DIR
  folders.js                 Obsługa wyboru i otwarcia folderu na tym komputerze
  folder-picker.js           Systemowe okna folderów bez Electrona
  uploads.js                 Nazwy plików, strumień do .part i finalizacja zapisu
  log.js                     Wpisy konsoli serwera z czasem
public/
  index.html                 Wybór roli pod adresem /
  phone.html                 Ekran startowy, podgląd telefonu i ujęcia pod /phone
  desk.html                  Pulpit, symbole SVG, kod QR i przyciski pod /desk
  favicon.svg                Ikona strony i źródło ikony aplikacji
  step1.png                  Zrzut ostrzeżenia Safari
  step2.jpg                  Zrzut rozwiniętych szczegółów
  step3.jpg                  Zrzut potwierdzenia otwarcia witryny
  css/
    base.css                 Wspólne kolory, przyciski i okna dialogowe
    chooser.css              Wybór urządzenia
    phone.css                Animowany ekran stanu kamery i wysuwany panel
    desk.css                 Kadr, obudowa, panele i tryb html.in-app
  js/
    index.js                 Podświetlenie roli pasującej do urządzenia
    shared/
      api.js                 APP_HEADERS i postAction() dla operacji na dysku
      dialog.js              Potwierdzenia i komunikaty na obu stronach
      dom.js                 Selektory, tworzenie elementów, odczyt JSON
      format.js              Czas nagrania, zegar i rozmiary plików
      signal.js              Klient Signal, hello i ponowne łączenie WebSocket
    phone/
      main.js                Start po zgodzie, widoczność strony i zmiany urządzeń
      early-log.js           Klasyczny skrypt wyłapujący błędy przed startem modułów
      log.js                 Komunikaty telefonu dla konsoli, serwera i pulpitu
      state.js               S, want, advanced, LIVE_KEYS i CAP_KEYS
      commands.js            onSignal() i wykonanie akcji cmd w onCommand()
      media.js               Kamera, mikrofon, RAW_AUDIO i applyLive()
      meter.js               Pomiar poziomu dźwięku i wysyłka level
      preview.js             Lokalny podgląd i jego wznawianie
      peer.js                Oferta WebRTC, ścieżka wideo, ICE i jakość podglądu
      recorder.js            MediaRecorder, wybór MIME, kolejka zapisu i stop
      store.js               IndexedDB, fragmenty, metadane i odzyskiwanie ujęć
      takes.js               Lista, składanie plików, udostępnianie i usuwanie
      uploads.js             Kolejka wysyłki HTTPS i raportowanie postępu
      status.js              snapshot(), wysyłka state i stan telefonu na ekranie
      wake-lock.js           Próba utrzymania włączonego ekranu
    desk/
      main.js                Inicjalizacja pulpitu, /info i połączenie z serwerem
      state.js               S, preferencje widoku, isBusy() i stale()
      messages.js            onSignal(), stan telefonu i aktualizacja widoków
      commands.js            sendCmd() i ograniczanie częstotliwości sendLive()
      peer.js                Żądanie oferty, odpowiedź WebRTC, ICE i odbiór obrazu
      recording.js           Przycisk REC, potwierdzenie, licznik i blokady
      status.js              Stan łącza, parametry obrazu i miernik dźwięku
      log.js                 Dziennik i ostrzeżenia nad kadrem
      viewfinder.js          Skala kadru, nakładki, lustro i pełny ekran
      window-controls.js     Przyciski okna, skala i kółko myszy w Electronie
      keyboard.js            Spacja i obsługa Esc
      constants.js           Formaty, etykiety, kafelki i rozpoznawanie obiektywów
      icons.js               Odwołania do SVG i ikona zestawu kamer
      lenses.js              Wybór obiektywu, przód/tył i pasek zoomu
      top-bar.js             Latarka, rozdzielczość, klatki i jakość
      tiles.js               Kafelki, suwaki, ustawienia obrazu i mikrofonu
      sheets.js              Otwieranie, zamykanie i odświeżanie paneli
      takes.js               Miniatury, lista ujęć i potwierdzanie usuwania
      downloads.js           Wybór folderu, żądanie pobrania i postęp transferu
tests/
  unit/
    imports.test.js          Importy, eksporty i odwołania do zasobów HTML
    server-security.test.js  Granice public/ i nagłówek akcji na dysku
    server-start.test.js     Cykl życia serwera, certyfikat, QR i wybór folderu
    store.test.js            Transakcje, usuwanie i odzyskiwanie w fake-indexeddb
    uploads.test.js          Walidacja nazw i unikanie kolizji na dysku
  run-e2e.mjs                Uruchomienie serwera, przeglądarki i środowiska E2E
  e2e.mjs                    Scenariusze telefonu i pulpitu z symulowaną kamerą
  desktop-smoke.mjs          Test okna Electrona z kodu lub z gotowej paczki
  helpers/
    press-folder-dialog.ps1  Obsługa okna Windows w wariancie --real-folder-dialog
tools/
  check-tree.mjs             Porównanie tego indeksu z listą plików Gita
  make-icon.mjs              Renderowanie favicon.svg do ICO i ICNS
```

## Poza indeksem

Git pomija zależności (`node_modules/`), instalatory i rozpakowane wersje (`dist/`),
zrzuty testowe (`tests/output/`), stare certyfikaty lokalne (`certs/`), materiały
robocze (`.superpowers/`, `docs/ikony/`) i generowany podgląd ikony (`desktop/icon.png`).
Bieżące ustawienia i klucze znajdują się w [profilu użytkownika](ARCHITEKTURA.md#dane-i-ustawienia).

Po zmianie listy plików uruchom `node tools/check-tree.mjs` w katalogu repozytorium.
Skrypt sprawdza ścieżki. Opisy odpowiedzialności aktualizuj ręcznie.
