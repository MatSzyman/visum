# Architektura i funkcjonalności

[Drzewo plików](DRZEWO.md) · [Obsługa i polecenia](../README.md) · [Zasady zmian](../AGENTS.md)

## Mapa funkcji

Ścieżki `desk/`, `phone/` i `shared/` w tabeli zaczynają się w [public/js/](../public/js/).
Kolumna środkowa wskazuje pierwsze miejsce do otwarcia. Po nazwie funkcji można przejść do jej wywołań przez `rg -n 'nazwaFunkcji' public/js`.

| Co zmieniasz lub diagnozujesz | Zacznij tutaj | Sprawdź również |
| --- | --- | --- |
| Start serwera, port zajęty, zamykanie | `server/index.js` → `start`, `close` | `server/config.js`, `server/signaling.js`, `desktop/main.js` |
| Adres telefonu, QR i certyfikat | `server/network.js`, `server/app.js` → `handlePhoneQr` | `server/certs.js`, `public/desk.html`, `desk/main.js` |
| Wybór roli i adresy stron | `server/static.js` → `ALIASES` | `public/index.html`, `public/js/index.js`, `public/css/chooser.css` |
| Start Safari, uprawnienia, czarny obraz | `phone/main.js` → `start` | `phone/early-log.js`, `phone/preview.js`, `phone/wake-lock.js` |
| Połączenie lub zastąpienie karty | `shared/signal.js` → `Signal` | `server/signaling.js`, `desk/messages.js`, `phone/commands.js` |
| Brak podglądu mimo połączenia | `desk/peer.js` → `requestOffer` | `phone/peer.js` → `startPeer`, `tunePreview` |
| Wybór obiektywu, przód/tył, zoom | `desk/lenses.js`, `desk/constants.js` | `phone/media.js` → `openCamera`, `applyLive` |
| Rozdzielczość, FPS i przepływność | `desk/top-bar.js`, `desk/constants.js` | `phone/state.js` → `want`, `phone/recorder.js` |
| Ostrość, balans bieli, ekspozycja, latarka | `desk/tiles.js`, `desk/top-bar.js` | `phone/state.js` → `LIVE_KEYS`, `phone/media.js` |
| Mikrofon, filtry i poziom dźwięku | `phone/media.js` → `getAudio`, `switchMic` | `desk/tiles.js`, `phone/meter.js`, `desk/status.js` |
| REC, licznik, podwójny start, szybki stop | `desk/recording.js`, `phone/recorder.js` | `phone/status.js` → `snapshot`, `desk/messages.js` |
| Ujęcia przerwane, brak zapisu | `phone/store.js` → `addChunk`, `recoverInterrupted` | `phone/recorder.js`, `phone/main.js` |
| Lista, miniatury, Zdjęcia, usuwanie | `phone/takes.js`, `desk/takes.js` | `phone/store.js`, `shared/dialog.js` |
| Pobieranie i postęp transferu | `desk/downloads.js` → `startDownload` | `phone/uploads.js` → `pump`, `server/uploads.js` |
| Folder docelowy i okno wyboru | `server/folders.js` → `createFolderHandlers` | `server/settings.js`, `server/folder-picker.js`, `desktop/main.js` |
| Kadr, siatka, lustro, pełny ekran | `desk/viewfinder.js`, `desk/keyboard.js` | `desk/state.js`, `public/css/desk.css` |
| Panele, przyciski i ikony | `public/desk.html`, `desk/sheets.js` | `desk/icons.js`, `public/css/desk.css`, `public/css/base.css` |
| Ekran telefonu, podgląd i panel ujęć | `phone/main.js` → `initScreen` | `phone/status.js` → `updateSummary` pokazuje kolejno REC, ostrzeżenia, postęp z `phone/uploads.js` lub stan połączenia. Podczas REC ostrzeżenia pozostają pod licznikiem. Test E2E czeka na zakończenie animacji przed zamknięciem diagnostyki. Próg wolnego miejsca w limicie strony wynosi 512 MiB. |
| Stan urządzeń i ostrzeżenia | `phone/status.js`, `desk/messages.js` | `phone/log.js`, `desk/log.js`, `desk/status.js` |
| Skala, minimalizacja i zamknięcie okna | `desk/window-controls.js` → `desktop/preload.js` | `desktop/main.js`, `desk/viewfinder.js` |
| Znak Visum | public/favicon.svg | Sygnał w kolorze Ametyst. tools/make-icon.mjs generuje ICO i ICNS. |
| Ikona Windows i instalator | `package.json` → `build`, `tools/make-icon.mjs` | `public/favicon.svg`, `desktop/icon.ico` |

## Uruchamianie i połączenia

```text
npm start ──────────────┐
npm run desktop         │
  └─ desktop/main.js ───┴─ server/index.js → HTTPS na 0.0.0.0:8443
                             ├─ /desk  → public/desk.html  → js/desk/main.js
                             └─ /phone → public/phone.html → js/phone/main.js

Pulpit  ←── WSS /ws ──→  serwer  ←── WSS /ws ──→  telefon    polecenia i stan
Pulpit  ←───────────────── WebRTC ────────────────  telefon    obraz na żywo
Folder  ←── plik .part ── serwer  ←── POST /upload ─ telefon    kopia ujęcia
```

- `server/index.js` udostępnia `start({ port, pickFolder, openFolder })`. Wynik zawiera `pairUrl` (adres z jednorazowym kodem tylko w pamięci serwera), `server`, `info`, `cert`, `port` i `close()`. Błąd nasłuchu odrzuca obietnicę. Zamknięcie zatrzymuje ping, rozłącza klientów i zwalnia port.
- W Electronie `boot()` przekazuje własne funkcje wyboru i otwarcia folderu. Okno ładuje ten sam `/desk` co przeglądarka, przez `localhost`. Druga instancja przywraca istniejące okno.
- Strony używają osobnych obiektów `S` w `state.js`. Na telefonie `want` opisuje żądany format i urządzenia, `advanced` ustawienia stosowane na żywo. Na pulpicie `S.phone` to ostatni stan z telefonu. Rzeczywiste parametry odczytuj z `settings`, dostępne opcje z `caps`.
- Na telefonie klasyczny skrypt `early-log.js` poprzedza moduły ES i zgłasza też błędy ich ładowania. Po zgodzie na kamerę i mikrofon telefon uruchamia podgląd, sprawdza przerwane nagrania i dopiero wtedy łączy się z `/ws`.

## Komunikacja i nagrywanie

1. **Połączenie.** Klient wysyła `hello` z rolą `desk` lub `phone`. Serwer odpowiada `welcome` i informuje drugą stronę przez `peer`. Starszy klient tej roli dostaje `replaced` i przestaje ponawiać połączenie. Przy zwykłym zerwaniu `Signal` ponawia próby po 0,5–5 s.
2. **Obraz.** Pulpit wysyła `request-offer`, telefon tworzy `offer`, pulpit zwraca `answer`. Obie strony wymieniają `ice` przez WebSocket. WebRTC działa bez zewnętrznych serwerów ICE. Telefon próbuje ograniczyć podgląd do 720 px na krótszym boku, 30 kl./s i 3 Mb/s. Do pulpitu trafia wyłącznie ścieżka wideo. Miernik odbiera osobne komunikaty `level`.
3. **Sterowanie.** Pulpit wysyła `type: "cmd"` z polem `action`. Dostępne akcje to `record`, `camera`, `mic`, `bitrate`, `live`, `state`, `upload`, `delete` i `delete-all`. Nową akcję dodaj u nadawcy i w `phone/commands.js`. Dane zwrotne dodaj do `snapshot()` oraz ich obsługę w `desk/messages.js`.
4. **Potwierdzenie.** `toggleRecord()` wysyła `record` z polem `on`. Po ok. 4 s bez potwierdzenia pulpit zgłasza problem. Telefon wysyła `state` po zmianach oraz co 2 s. Po 5 s bez stanu `stale()` blokuje przycisk. REC zależy od `recording` z telefonu.
5. **Zapis.** `MediaRecorder` korzysta z lokalnej kamery i dostępnego mikrofonu. Preferuje MP4, obsługuje też WebM. `S.starting` blokuje drugi start, `S.stopAfterStart` pamięta przedwczesny stop. Fragmenty z `start(1000)` trafiają kolejno do IndexedDB. Po zatrzymaniu rejestrator czeka na kolejkę zapisów, aktualizuje metadane i odświeża listę.
6. **Kopie.** `refreshTakes()` przygotowuje obiekty `File` do udostępnienia na telefonie. `saved` oznacza powodzenie `navigator.share()`. Przy pobieraniu pulpit wybiera folder i zleca `upload` dla listy identyfikatorów. Telefon przesyła pliki kolejno przez HTTPS, zgłasza postęp przez WSS i ustawia `downloaded` po odpowiedzi serwera.

## HTTP i dostęp do danych

| Adres | Obsługa |
| --- | --- |
| `GET /`, `/phone`, `/desk`, `/favicon.ico` | Aliasy w `server/static.js`. Pliki strony muszą leżeć w `public/`. |
| `GET /info` | Adresy telefonu i pulpitu, inne IP, wybrany i proponowany folder. |
| `GET /phone-qr.svg` | Adres telefonu z jednorazowym kodem we fragmencie URL. Trasę uwzględnia test importów. |
| POST /pair | Wymiana kodu z QR na sesję w server/pairing.js. |
| `POST /log` | Diagnostyka telefonu w konsoli serwera. |
| `POST /choose-folder`, `POST /open-folder` | Wymagają nagłówka aplikacji i połączenia z pętli zwrotnej komputera. |
| `POST /upload?name=…` | Wymaga nagłówka aplikacji i folderu. Serwer przyjmuje MP4, MOV, WebM i M4V, zapisuje strumień do `.part` i zmienia nazwę po zakończeniu. |

Nagłówek X-Kamera-Zdalna chroni akcje przed żądaniami z obcych stron. Pulpit, QR, informacje o folderach i wybór katalogu wymagają pętli zwrotnej. Lokalny klient może również symulować telefon. Serwer odrzuca obce pochodzenie WebSocket i zmianę roli w trakcie połączenia.

Serwer tworzy losowy kod przy każdym uruchomieniu. Telefon usuwa fragment z adresu i wymienia kod na ciasteczko sesyjne Secure, HttpOnly, SameSite=Strict. Tylko ta sesja ma z sieci dostęp do WSS, przesyłania nagrań i diagnostyki. Kolejne skanowanie działa z tym samym ciasteczkiem. Zmiana telefonu lub utrata ciasteczka wymaga ponownego uruchomienia Visum. Zamknięcie WSS z kodem 1008 zatrzymuje próby wznowienia i wyświetla na telefonie informację o nowym QR. Nie pokazuj QR osobom postronnym.

## Dane i ustawienia

| Miejsce | Zawartość i zasady zmian |
| --- | --- |
| Safari, IndexedDB `camera-remote` v1 | `takes` przechowuje metadane pod `id`, `chunks` fragmenty pod `[takeId, seq]`. Przy zmianie schematu uwzględnij istniejące nagrania. Zmiana protokołu, adresu IP lub portu daje osobny magazyn. |
| Safari, `localStorage.mic` | Identyfikator i nazwa mikrofonu. Telefon próbuje wyłączyć redukcję szumu, echa i automatyczną regulację wzmocnienia. Wartości zwrócone przez urządzenie zapisuje w logu. |
| Pulpit, `localStorage` | `deskView` przechowuje preferencje widoku, `deskThumbs` miniatury pobrane z podglądu. |
| Profil komputera, `CONFIG_DIR` | Na Windows `%APPDATA%\Kamera zdalna`. Wewnątrz są `config.json` z folderem pobrań, `window.json` ze skalą i pozycją, `certs/` z kluczem i certyfikatem oraz `electron/` z profilem Chromium. Pozostałe ścieżki określa `server/config.js`. |
| Folder pobrań | `DOWNLOAD_DIR` ma pierwszeństwo przed `config.json`. Plik na komputerze jest niezależną kopią ujęcia. |

## Okno Windows

- Zachowaj zgodność `LOGICAL_W/H` w `desktop/main.js` i `APP_W/H` w `public/js/desk/viewfinder.js` (474 × 920 przy 100%). Skala rośnie co 5 punktów procentowych od 50% do 150%, z ograniczeniem do powierzchni ekranu. Domyślne 80% sprawdź też w `desktop/preload.js`.
- `window.kameraDesktop` udostępnia `minimize()`, `close()`, `setScale()` i `defaultScale`. Proces główny sprawdza adres nadawcy IPC. Zachowaj `contextIsolation`, piaskownicę i wyłączoną integrację Node w oknie.
- `trustOwnCertificate()` porównuje odcisk certyfikatu własnego serwera tylko dla `localhost` i `127.0.0.1`. Obejmuje HTTPS i WSS. `KAMERA_DEVTOOLS=1` otwiera narzędzia deweloperskie.

Obie wersje README korzystają z ikony aplikacji (`public/favicon.svg`), odznak Shields.io i wspólnego banera (`docs/visum.png`) z twórczynią UGC w kadrze telefonu. Odznaki Windows x64, macOS Apple Silicon i macOS Intel pobierają odpowiednio EXE, DMG arm64 i DMG x64 z wydania `v1.0.0`. Przy zmianie wersji zaktualizuj tag i nazwy plików w obu README. Odznaka iPhone Safari prowadzi do instrukcji pierwszego połączenia w języku dokumentu. Wspólna ilustracja `docs/safari.svg` osadza zrzuty z plików `public/step1.png`, `public/step2.jpg` i `public/step3.jpg`. Ramki wskazują kolejno szczegóły ostrzeżenia, link i potwierdzenie. Nie publikuj zrzutów zawierających kod parowania.

## Visum na komputerze

Spacja przełącza nagrywanie. Esc zamyka panel, dwuklik w kadr przełącza pełny ekran, a kliknięcie wskaźnika połączenia otwiera dziennik. U góry prawej krawędzi okna są przyciski minimalizacji, zmiany rozmiaru i zamknięcia. Panel skali otwiera się na wysokości zielonego przycisku. Rozmiar zmieniają przyciski i Ctrl z kółkiem myszy.
Zachowujemy appId, ścieżki profilu, port oraz bazę IndexedDB poprzednich wersji. Archiwum źródeł do wydania obejmuje pliki z indeksu docs/DRZEWO.md, bez danych lokalnych i wyników budowania. Paczki zawierają licencję GPL-3.0-only w zasobach aplikacji. Nowe certyfikaty mają nazwę Visum, a istniejące zachowują ważność. Instalator NSIS powstaje na Windows x64, obrazy DMG dla arm64 i x64 na macOS. Polecenia opisuje [instrukcja budowania](DEVELOPMENT.md).

## Weryfikacja zmian

| Zakres | Jak sprawdzić |
| --- | --- |
| Dokumentacja i struktura | Po każdej zmianie popraw ten dokument. `node tools/check-tree.mjs` porównuje ścieżki w [drzewie](DRZEWO.md) z istniejącymi plikami śledzonymi i nowymi spoza reguł ignorowania. Sprawdź też opisy i linki. |
| Serwer, importy, baza i nazwy plików | `npm test`. Szczegóły w `tests/unit/`. |
| Pulpit i telefon | `npm run test:e2e` testuje m.in. podgląd, ustawienia, wyścigi start/stop, identyczność pobranego pliku i usuwanie. |
| Electron | `npm run test:desktop` sprawdza okno, połączenie, QR, skalę, jedną instancję i zwolnienie portu. Na Windows PowerShell sprawdza stan minimalizacji przez `IsIconic`. |
| Zmiany mediów lub wydanie | Sprawdź na iPhonie połączenie przez QR, dźwięk, nagranie, powrót do Safari, zapis do Zdjęć i odtworzenie pobranej kopii. Osobno sprawdź instalator i wybór folderu w Electronie. |
