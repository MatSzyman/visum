# Sesja 12.11.2026 — aplikacja desktopowa (Electron)

Wdrożenie planu z `docs/desktop-electron.md` (kroki 1–5) wraz z dwiema zmianami zleconymi w trakcie:
okno bez ramki w kształcie telefonu oraz skalowanie okna w procentach. Nic nie zostało zacommitowane.

## Co działa

- **Aplikacja Windows (Electron).** Dwuklik uruchamia serwer w tle i małe okno z pulpitem. `npm run desktop` uruchamia ją z kodu,
  `npm run dist` buduje instalator `dist/Kamera-zdalna-Setup-1.0.0.exe` (ok. 117 MB, niepodpisany).
- **Okno bez ramki, przezroczyste, w kształcie iPhone'a.** Przeciąga się za obudowę oraz pasy przy górze i dole ekranu.
- **Przyciski okna** to trzy kółka wystające z prawego boku, pod przyciskiem zasilania: żółte „_” (minimalizuj),
  zielone (rozmiar), czerwone „X” (zamknij). Po najechaniu rosną i pokazują podpis.
- **Skalowanie w procentach**, 50–150%, domyślnie 80%. Rośnie cały telefon razem z oknem. Sterowanie: zielone kółko
  („− 80% +”, kliknięcie wartości przywraca 80%), `Ctrl` + `+` / `-` / `0`, `Ctrl` + kółko myszy. Okno nie wychodzi poza ekran.
  Rozmiar i położenie zapisują się w `%APPDATA%\Kamera zdalna\window.json`.
- **Kod QR dla iPhone'a**: endpoint `GET /phone-qr.svg`, pokazany na ekranie „Czekam na telefon” (adres tekstowy zostaje)
  i w Dzienniku (klawisz `L`) do ponownego podłączenia.
- **Okno wyboru folderu** to teraz okno Electrona (`dialog.showOpenDialog`), „Otwórz folder” używa `shell.openPath`.
- **Jedna instancja**: drugie uruchomienie pokazuje i przywraca istniejące okno. Zamknięcie okna kończy aplikację i zwalnia port 8443.
- **Port zajęty**: komunikat w oknie dialogowym, port się nie zmienia (iPhone trzyma ujęcia pod adresem z portem).

## Zmiany w kodzie

Serwer:
- `server/index.js`: `start({ port, pickFolder, openFolder })` zwraca `{ server, info, cert, port, close() }` i odrzuca przy błędzie
  nasłuchu (np. `EADDRINUSE`) zamiast kończyć proces. `node server/index.js` / `npm start` działają jak wcześniej.
- `server/signaling.js`: `attachSignaling` zwraca `{ close() }` (zatrzymuje timer pingów, zrywa połączenia, zeruje stan).
  Bez tego port nie zwalniał się, a nieudany start zostawiał działający timer.
- `server/folders.js`: `createFolderHandlers({ pickFolder, openFolder })` — okna systemowe można podmienić. Domyślnie PowerShell jak dotąd.
- `server/app.js`: `createHandler(info, folderTools)` (drugi argument opcjonalny), trasa `/phone-qr.svg`.
- `server/config.js`: certyfikat w `%APPDATA%\Kamera zdalna\certs` (folder instalacji nie jest zapisywalny).
  Skutek: certyfikat wygenerował się na nowo, iPhone poprosi raz o ponowną akceptację.

Aplikacja:
- `desktop/main.js`, `desktop/preload.js`, `desktop/icon.ico` (+ `icon.png`).
- `tools/make-icon.mjs` generuje ikonę z `public/favicon.svg` (Edge/Chrome przez puppeteer-core, ICO z PNG w 7 rozmiarach).

Pulpit (`public/`):
- `desk.html`: kółka okna, pigułka rozmiaru, napis z procentem, pasy do przeciągania, kod QR (czekanie na telefon i Dziennik),
  wczesny skrypt dodający klasę `html.in-app`, gdy istnieje `window.kameraDesktop`.
- `css/desk.css`: styl trybu aplikacji (przezroczyste tło, układ okna, kółka, pigułka, QR).
- `js/desk/viewfinder.js`: w trybie aplikacji skala = procent rozmiaru okna (`APP_W` 474, `APP_H` 920, margines 10).
- `js/desk/window-controls.js` (nowy), podpięty w `js/desk/main.js`.
- W przeglądarce nic się nie zmienia: kółka i pasy są ukryte, układ liczy się jak dotąd.

Konfiguracja: `package.json` (`main` → `desktop/main.js`, skrypty `desktop`, `dist`, `test:desktop`, blok `build` dla electron-builder,
zależności `qrcode`, `electron`, `electron-builder`), `.gitignore` (`dist/`), `README.md`.

## Decyzje i odstępstwa od planu

- **Okno ma stałe proporcje 474×920 punktów** (telefon 428×900 + margines na cień + prawy pas na kółka). 100% = 474×920 px.
  Te same liczby są w `desktop/main.js` i `public/js/desk/viewfinder.js` — trzeba je zmieniać razem.
- **Przezroczystego okna w Windows nie da się rozciągać krawędziami**, więc skala zmienia się przyciskami i skrótami (`setBounds` z procesu głównego).
- **Własny certyfikat jest pinowany przez `session.setCertificateVerifyProc`** (odcisk SHA-256, tylko `localhost`/`127.0.0.1`).
  Plan zakładał zdarzenie `certificate-error`, ale ono nie obejmuje połączenia WebSocket (`wss`) — pulpit nie łączył się z serwerem.
  W tej funkcji `certificate.data` bywa puste, dlatego porównujemy odciski, nie PEM.
- **Preload udostępnia stronie tylko trzy akcje** (minimalizuj, zamknij, zmień rozmiar), a procesy główne sprawdzają, że IPC
  pochodzi z naszej strony. Nawigacja i nowe okna są zablokowane, uprawnienia ograniczone do pełnego ekranu.
- Rozmiar początkowy to 80% (ok. 379×736), nie 520×960 z planu — użytkownik chciał małe okno.

## Testy

- `npm test`: 20 testów jednostkowych. Nowe w `tests/unit/server-start.test.js`: start/close zwalnia port, `EADDRINUSE` odrzuca,
  `/phone-qr.svg` zwraca QR z adresem, wstrzyknięty `pickFolder` zastępuje PowerShell (także anulowanie), certyfikat trafia do profilu.
  `imports.test.js` zna trasę `/phone-qr.svg`.
- `npm run test:e2e`: bez zmian, przechodzi w całości (wersja przeglądarkowa pulpitu nie została naruszona).
- `npm run test:desktop` (nowy, `tests/desktop-smoke.mjs`): uruchamia prawdziwą aplikację na porcie 9444 z czystym profilem i sprawdza
  okno, przezroczystość, wss, QR, kółka (położenie, brak nachodzenia), skalowanie (przycisk, klawisze, kółko, granice 50%/150%,
  proporcje), pełny ekran kadru (F) i powrót, jedną instancję, minimalizację i przywrócenie, zamknięcie przyciskiem i wolny port.
  Zrzuty trafiają do `tests/output/desktop/`.
  `KAMERA_EXE="dist/win-unpacked/Kamera zdalna.exe" npm run test:desktop` sprawdza wersję spakowaną.
- Spakowana wersja przeszła ten test: pliki z `app.asar` działają, a certyfikat powstaje w profilu użytkownika.

## Czego nie sprawdzono

- Skanowania QR, nagrywania i pobierania na **prawdziwym iPhonie** (test dymny nie podłącza telefonu).
- Uruchomienia samego instalatora `.exe` (sprawdzony był `dist/win-unpacked`).
- Okna wyboru folderu Electrona z poziomu aplikacji (logika wstrzykiwania jest pokryta testami jednostkowymi).
- Zachowania przy kilku monitorach i różnym skalowaniu DPI.

## Na co uważać

- `npm install` nie pobrał binarki Electrona (blokada skryptów instalacyjnych). Pobrałem ją ręcznie:
  `node node_modules/electron/install.js`. Kto sklonuje repo, może potrzebować tego samego.
- Instalator jest niepodpisany: SmartScreen pokaże ostrzeżenie („Więcej informacji” → „Uruchom mimo to”).
- Zapora Windows zapyta o dostęp dla „Kamera zdalna.exe” przy pierwszym uruchomieniu (opisane w README).
- Port 8443 i adres IP komputera muszą zostać takie same, inaczej iPhone nie zobaczy zapisanych ujęć.
- Zmiana układu okna (`APP_W` / `APP_H` / margines) wymaga zmiany w obu miejscach naraz.

## Możliwe dalsze kroki

- Test na prawdziwym iPhonie i na czystym koncie Windows z instalatora.
- Podpis cyfrowy instalatora (płatny certyfikat code signing).
- Ciągnięcie za róg jako dodatkowy sposób zmiany rozmiaru, jeśli przyciski okażą się niewygodne.
