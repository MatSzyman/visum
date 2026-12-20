# Aplikacja desktopowa (Electron) — plan na kolejną sesję

Stan na 12.11.2026, commit `52984fd`. Dokument opisuje, co zbudować i dlaczego.

**Zrobione (12.11.2026):** punkty 1–5 z „Kolejności pracy”. Odstępstwa od planu: okno jest bez ramki i przezroczyste
(kształt telefonu, ok. 358×726, nieskalowalne), minimalizacja i zamknięcie to boczne przyciski pod przyciskiem zasilania
(`desktop/preload.js` udostępnia tylko te dwie akcje), certyfikat własny jest pinowany przez `setCertificateVerifyProc`
(zdarzenie `certificate-error` nie obejmuje WebSocketu), położenie okna jest zapamiętywane. Testy: `npm run test:desktop`.

## Po co

Część na komputerze ma być zwykłą aplikacją Windows zamiast strony w przeglądarce uruchamianej przez `npm start`:
instalator `.exe`, ikona w menu Start, dwuklik → okno z interfejsem „iPhone'a”, serwer startuje sam w tle.
Chodzi też o to, żeby aplikację dało się **przekazać komuś innemu** bez instalowania Node.js i bez terminala.

Telefon się nie zmienia: iPhone dalej otwiera stronę w Safari (tylko tam strona dostaje kamerę).

## Decyzje użytkownika

- **Electron** (a nie Tauri, PWA ani „starter” otwierający Edge).
- **Kod QR z adresem dla iPhone'a** na ekranie komputera — zamiast przepisywania IP.
- **Bez ikony w zasobniku systemowym.** Zamknięcie okna = koniec aplikacji i serwera.
- **Bez autostartu z Windows.**

## Cele i to, czego nie robimy

Cele:
- jeden instalator `.exe` dla Windows; po instalacji działa bez Node.js i bez `npm`,
- okno z obecnym pulpitem (`public/desk.html`) bez paska adresu i bez ostrzeżenia o certyfikacie,
- serwer z `server/` uruchamiany wewnątrz aplikacji, zatrzymywany przy zamknięciu okna,
- kod QR z adresem telefonu,
- systemowe okno wyboru folderu Electrona zamiast skryptu PowerShell.

Nie robimy (teraz):
- ikony w zasobniku, autostartu, automatycznych aktualizacji,
- wersji na macOS/Linux (kod serwera częściowo je obsługuje, ale budujemy i testujemy tylko Windows),
- podpisu cyfrowego instalatora (patrz „Znane ograniczenia”).

Porażka mimo „działania”: gdyby po przejściu na aplikację **telefon stracił dostęp do nagranych ujęć**
albo `npm start` przestał działać. Patrz „Pułapki” — port i adres muszą zostać takie same.

## Co zostaje bez zmian

- `public/` — cały interfejs (telefon i pulpit), testy e2e dalej go sprawdzają.
- `server/` — logika bez zmian; dochodzi tylko możliwość uruchomienia z kodu (patrz niżej).
- `npm start` i `npm test`/`npm run test:e2e` działają jak dziś.

## Architektura

```
desktop/
  main.js        proces główny Electrona: blokada jednej instancji, start serwera, okno, certyfikat, zamykanie
  preload.js     (tylko jeśli potrzebny — pulpit rozmawia z serwerem przez HTTP, więc zwykle zbędny)
  icon.ico       ikona aplikacji (z public/favicon.svg, 256×256)
server/
  index.js       eksportuje start({ port, pickFolder, openFolder }) → { server, info, close() }
                 i dalej sam startuje przy `node server/index.js` (require.main === module)
```

Przepływ: `desktop/main.js` → `start()` z `server/index.js` → serwer HTTPS na `0.0.0.0:8443` →
`BrowserWindow` ładuje `https://localhost:8443/desk`. Telefon łączy się jak dziś przez Wi-Fi z tym samym serwerem.

### Zmiany w serwerze

1. **`server/index.js`**: wydzielić `start(options)` z `main()`; zwraca uchwyt z `close()`.
   Zachować start przy `node server/index.js`.
2. **Wybór i otwieranie folderu przez wstrzyknięcie**: `server/folders.js` dziś importuje `pickFolder`/`openFolder`
   z `folder-picker.js`. `start()` przyjmuje opcjonalne `pickFolder`/`openFolder`; domyślnie obecne z `folder-picker.js`.
   W Electronie:
   - `pickFolder(initial)` → `dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'], defaultPath: initial })`,
     `null` przy anulowaniu (ten sam kontrakt co dziś),
   - `openFolder(dir)` → `shell.openPath(dir)`.
3. **Certyfikat poza folderem aplikacji** — patrz „Pułapki”, punkt 1.

### Okno

- Rozmiar startowy dopasowany do „telefonu” (ok. 520×960), minimalny ok. 360×640; tło `#0b0c0e`; tytuł „Kamera zdalna”.
- Bez menu (`Menu.setApplicationMenu(null)`); narzędzia deweloperskie tylko w trybie developerskim.
- `app.requestSingleInstanceLock()`: drugie uruchomienie tylko pokazuje istniejące okno (serwer zajmuje port).
- Zamknięcie okna → `close()` serwera → `app.quit()`.
- Ostrzeżenie o certyfikacie: obsłużyć `app.on('certificate-error')` **tylko** dla `https://localhost:8443`
  i tylko gdy odcisk certyfikatu zgadza się z naszym (`certs/cert.pem`). Nie akceptować wszystkiego.
- Skróty z pulpitu (spacja, G, M, F, L, Esc) działają bez zmian — to ta sama strona. F (pełny ekran kadru) też.

### Kod QR dla iPhone'a

- Serwer zna adres telefonu (`info.phoneUrl`, plus `otherIps`). Dodać endpoint `GET /phone-qr.svg` zwracający
  kod QR z `phoneUrl` jako SVG (np. pakiet `qrcode`, `QRCode.toString(url, { type: 'svg' })`). Działa w Electronie i w przeglądarce.
- Gdzie pokazać:
  - **w kadrze, gdy czekamy na telefon** (`#placeholder` w `public/desk.html`): duży kod QR nad adresem tekstowym,
    z podpisem „Zeskanuj aparatem iPhone'a”. Adres tekstowy zostaje (do przepisania, gdy aparat nie łapie).
  - oraz możliwość pokazania go później (np. w dzienniku albo po kliknięciu Dynamic Island), gdy telefon trzeba podłączyć ponownie.
    Dokładne miejsce — decyzja budującego, byle nic nie nachodziło na siebie (test „brak nakładania” w e2e).
- Po zeskanowaniu Safari otwiera adres; pierwsze wejście nadal wymaga akceptacji certyfikatu na iPhonie (bez zmian).
- Jeśli komputer ma kilka adresów (`otherIps`), QR pokazuje główny; pozostałe zostają jako tekst.

### Budowanie instalatora

- `electron` i `electron-builder` jako devDependencies.
- Skrypty: `npm run desktop` (uruchom Electron z kodu), `npm run dist` (zbuduj instalator NSIS do `dist/`).
- Konfiguracja electron-builder: `appId` np. `pl.kamera-zdalna`, `productName` „Kamera zdalna”, ikona `desktop/icon.ico`,
  do paczki: `desktop/`, `server/`, `public/`, produkcyjne `node_modules` (bez `tests/`, `docs/`, `.superpowers/`).
- `dist/` dopisać do `.gitignore`.

## Pułapki (sprawdzić w pierwszej kolejności)

1. **Folder `certs/` w folderze instalacji nie jest zapisywalny** (Program Files / paczka `app.asar`).
   Dziś `server/config.js` trzyma certyfikat w `ROOT/certs`. Przenieść do folderu ustawień użytkownika
   (`CONFIG_DIR/certs`, czyli `%APPDATA%\Kamera zdalna\certs`) — dla Electrona i dla `npm start` jednakowo.
   Skutek uboczny: certyfikat wygeneruje się na nowo, iPhone raz jeszcze poprosi o akceptację.
2. **Port musi zostać 8443.** IndexedDB na iPhonie jest przypisane do adresu `https://IP:port`.
   Inny port = telefon „nie widzi” wcześniej nagranych ujęć. Gdy port jest zajęty: komunikat w oknie, bez zmiany portu.
3. **To samo z adresem IP** (istniejące ograniczenie, nie nowe): zmiana IP komputera = nowe miejsce na ujęcia w Safari.
4. **`public/` z wnętrza `app.asar`**: `fs.readFile` w Electronie czyta z asar, ale sprawdzić `server/static.js`
   (porównanie ścieżek przez `path.relative`) na spakowanej wersji, nie tylko w `npm run desktop`.
5. **Zapora Windows** zapyta o dostęp dla „Kamera zdalna.exe” przy pierwszym uruchomieniu (zamiast Node.js) —
   dopisać do README.

## Znane ograniczenia (powiedzieć użytkownikowi)

- Instalator bez podpisu cyfrowego: Windows SmartScreen pokaże „System Windows ochronił ten komputer” →
  „Więcej informacji” → „Uruchom mimo to”. Podpis wymaga płatnego certyfikatu code signing.
- Instalator ok. 100 MB (Chromium w środku Electrona).

## Testy

- Obecne `npm test` i `npm run test:e2e` muszą przechodzić bez zmian (sprawdzają ten sam serwer i interfejs).
- Nowe testy jednostkowe: `start()`/`close()` serwera (port zwalniany po zamknięciu), `GET /phone-qr.svg` zwraca SVG z adresem,
  wstrzyknięty `pickFolder` jest używany zamiast PowerShella.
- Test dymny Electrona: uruchomić aplikację, okno ładuje pulpit, `/info` odpowiada, zamknięcie okna zwalnia port 8443.
  (Np. Playwright `_electron` albo uruchomienie z `--remote-debugging-port` i puppeteer — do wyboru.)
- Ręcznie na prawdziwym iPhonie: zeskanować QR, uruchomić kamerę, nagrać, pobrać na komputer.

## Kolejność pracy

1. Certyfikat do folderu ustawień + `start()`/`close()` w `server/index.js` (testy zielone, `npm start` działa).
2. `desktop/main.js` z oknem, certyfikatem i jedną instancją (`npm run desktop`).
3. Wybór/otwieranie folderu przez Electron.
4. Kod QR (`/phone-qr.svg` + miejsce w pulpicie).
5. Instalator (`npm run dist`), sprawdzenie spakowanej wersji (pułapki 1 i 4), README.

## Do decyzji przy budowie (drobne, bez pytania użytkownika)

- czy zapamiętywać rozmiar i położenie okna,
- dokładne drugie miejsce na kod QR (poza ekranem „Czekam na telefon”),
- biblioteka do QR i narzędzie do testu dymnego Electrona.
