# Kamera zdalna (iPhone → komputer przez Wi-Fi)

iPhone nagrywa, a na komputerze widzisz podgląd kadru na żywo i sterujesz nagrywaniem oraz ustawieniami kamery.
Nagrania zostają na telefonie.

## Uruchomienie

```
npm install      # tylko za pierwszym razem
npm start
```

Serwer wypisze dwa adresy:

- **iPhone (Safari):** `https://<IP-komputera>:8443/phone`
- **Komputer:** `https://localhost:8443/desk`

Telefon i komputer muszą być w tej samej sieci Wi-Fi.

### Aplikacja na Windows (bez Node.js i terminala)

Zamiast `npm start` możesz używać zwykłej aplikacji: dwuklik → małe okno w kształcie iPhone'a, serwer startuje sam w tle.

- Z kodu: `npm run desktop`.
- Instalator: `npm run dist` buduje `dist/Kamera-zdalna-Setup-<wersja>.exe` (ok. 100 MB, Node.js niepotrzebny).
  Instalator nie jest podpisany cyfrowo, więc SmartScreen pokaże „System Windows ochronił ten komputer”:
  kliknij „Więcej informacji” → „Uruchom mimo to”. Podpis wymaga płatnego certyfikatu code signing.
- Okno nie ma ramki Windows. Przeciągasz je za obudowę telefonu (ramka, pas przy górze i dół ekranu).
  Z prawego boku, pod przyciskiem zasilania, wystają trzy kółka: żółte „_” minimalizuje, zielone zmienia rozmiar,
  czerwone „X” zamyka (zamknięcie okna kończy aplikację i serwer). Drugie uruchomienie tylko pokazuje istniejące okno.
- **Rozmiar okna w procentach** (50–150%, domyślnie 80%; okno nie wyjdzie poza ekran): zielone kółko otwiera „−  80%  +”
  (kliknięcie wartości przywraca 80%), albo `Ctrl` + `+` / `-` / `0` i `Ctrl` + kółko myszy.
  Rośnie cały telefon razem z oknem. Ostatni rozmiar i położenie okna są zapamiętywane.
- Zamiast przepisywać adres, zeskanuj aparatem iPhone'a **kod QR** z ekranu „Czekam na telefon”.
  Gdy telefon trzeba podłączyć ponownie, kod jest też w Dzienniku (klawisz `L` albo kliknięcie Dynamic Island).
- Aplikacja zawsze używa portu **8443**. iPhone trzyma nagrane ujęcia pod adresem `https://<IP>:8443`,
  więc inny port oznaczałby, że telefon „nie widzi” wcześniejszych ujęć. Gdy port jest zajęty, aplikacja to zgłosi.
- Rozmiar i położenie okna zapisują się w `%APPDATA%\Kamera zdalna\window.json`.

### Za pierwszym razem

1. **Zapora Windows** zapyta o dostęp dla „Kamera zdalna.exe” (przy `npm start`: dla Node.js). Zezwól dla **sieci prywatnych**.
2. **Ostrzeżenie o certyfikacie.** Połączenie jest szyfrowane certyfikatem wygenerowanym lokalnie
   (`%APPDATA%\Kamera zdalna\certs`, poza folderem aplikacji, więc działa też po instalacji w Program Files).
   iPhone udostępnia kamerę stronie tylko przez https, więc trzeba go zaakceptować:
   - Safari: „Pokaż szczegóły” → „odwiedź tę witrynę” → „Odwiedź witrynę”.
   - Chrome/Edge na komputerze: „Zaawansowane” → „Przejdź do localhost”. Aplikacja desktopowa ufa własnemu certyfikatowi sama.
3. Na iPhonie stuknij **Uruchom kamerę** i zezwól na kamerę i mikrofon.

## Praca

- Ustaw iPhone'a, zostaw Safari otwarte na wierzchu. Strona sama pilnuje, żeby ekran nie zgasł.
- Na komputerze: **Nagrywaj / Stop** (albo spacja). REC zapala się dopiero wtedy, gdy telefon potwierdzi, że naprawdę nagrywa.
- Skróty: `Spacja` nagrywanie, `G` siatka, `M` lustro, `F` pełny ekran.
- Ustawienia: obiektyw, **mikrofon**, rozdzielczość, klatki, jakość nagrania (zmieniasz, gdy nie nagrywasz).
  Wybrany mikrofon (np. zewnętrzny) telefon zapamiętuje i włącza sam przy następnym uruchomieniu. Pozycja „Domyślny” pokazuje, którego mikrofonu iPhone używa w tej chwili. Zoom, ostrość, ekspozycja i latarka pojawiają się tylko wtedy, gdy Safari na danym iPhonie je udostępnia. Te działają też w trakcie nagrywania.
- Gdy telefon przestanie odpowiadać, Safari zejdzie w tło albo kamera się zatrzyma, na pulpicie wyskoczy czerwone ostrzeżenie.

## Zapisywanie do Zdjęć

Każde ujęcie zapisuje się w pamięci strony na telefonie w trakcie nagrywania, kawałek co sekundę.
Po sesji na iPhonie stuknij **Zapisz wszystkie** → **Zapisz wideo**. Filmy trafią do Zdjęć.
Strona nie może tego zrobić sama: Apple wymaga stuknięcia na telefonie.

Po zapisaniu możesz zwolnić miejsce przyciskiem „Usuń zapisane ujęcia z tej strony”. Kopie w Zdjęciach zostają.

## Pobieranie na komputer

Na komputerze kliknij miniaturę (lista ujęć) i strzałkę przy ujęciu albo „Pobierz wszystkie”.
Telefon wyśle plik przez Wi-Fi, a serwer zapisze go bez zmian na dysku.

Przy **pierwszym** pobraniu aplikacja poprosi o wskazanie folderu (okno Windows otwiera się w „Pobranych”).
Wybór zapisuje się w profilu użytkownika (`%APPDATA%\Kamera zdalna\config.json`), nie w folderze aplikacji,
więc każdy, komu przekażesz aplikację, wybierze własny folder. Zmienisz go linkiem „Zmień” pod listą ujęć.
Zmienna `DOWNLOAD_DIR` ustawia folder na sztywno (bez pytania).

„Otwórz folder” otwiera ten folder w Eksploratorze. W trakcie wysyłania Safari na iPhonie musi być na wierzchu.

Jeśli Safari się zamknie w trakcie nagrywania, po ponownym uruchomieniu kamery ujęcie pojawi się na liście jako „odzyskane”.

## Problemy

- **iPhone nie otwiera strony:** sprawdź, czy to ta sama sieć Wi-Fi, czy zapora wpuszcza Node.js, i spróbuj innego adresu z listy „Inne adresy”.
- **Błędy z telefonu** pojawiają się w oknie terminala z serwerem (`[telefon error] …`) i w dzienniku na pulpicie (klawisz `L` albo kliknięcie Dynamic Island).
- Port zmienisz zmienną `PORT`, np. `set PORT=9443 && npm start`.

## Dla programisty

Bez kroku budowania: przeglądarka ładuje moduły ES wprost z `public/js`, serwer to czysty Node.js.

```
desktop/                aplikacja Electron (okno bez ramki, serwer w tle)
  main.js               start serwera, okno, zaufanie do własnego certyfikatu, jedna instancja, zamykanie
  preload.js            udostępnia stronie tylko minimalizację, zamknięcie i zmianę rozmiaru (window.kameraDesktop)
  icon.ico, icon.png    ikona (generuje ją tools/make-icon.mjs z public/favicon.svg)
server/                 serwer (Node.js, CommonJS)
  index.js              start({ port, pickFolder, openFolder }) → { close() }; sam startuje przy `node server/index.js`
  app.js                routing żądań HTTP (API, kod QR /phone-qr.svg, pliki strony)
  config.js             port, ścieżki, folder ustawień użytkownika
  settings.js           ustawienia użytkownika (folder na pobrane ujęcia)
  uploads.js            odbiór ujęć z telefonu i zapis na dysk
  folders.js            wybór / otwarcie folderu (tylko z tego komputera); okna można podmienić (Electron)
  folder-picker.js      domyślne okno „wybierz folder” (PowerShell / macOS / Linux)
  signaling.js          przekazywanie wiadomości telefon ⇄ pulpit (WebSocket)
  static.js, certs.js, network.js, http-utils.js, log.js

public/
  index.html, phone.html, desk.html
  css/base.css          wspólne: kolory, przyciski, okna dialogowe (ładowany pierwszy)
  css/chooser.css, css/phone.css, css/desk.css
  js/shared/            wspólne moduły: signal, dom, format, dialog, api
  js/phone/             telefon: main (start), state, media (kamera/mikrofon), recorder,
                        store (IndexedDB), takes, uploads, peer (WebRTC), status, commands…
  js/desk/              pulpit: main (start), state, messages, peer, recording, top-bar,
                        lenses, tiles, sheets, takes, downloads, status, viewfinder, keyboard,
                        window-controls (kółka okna i rozmiar w aplikacji)…

tests/
  unit/                 node --test: zapis plików, bezpieczeństwo serwera, baza ujęć, importy
  e2e.mjs, run-e2e.mjs  prawdziwy serwer + pulpit + strona telefonu z symulowaną kamerą
```

Zasady:
- kod wykonywany przy starcie jest tylko w `main.js`; pozostałe moduły eksportują funkcje,
- wspólny stan strony jest w `state.js` (`S`), bo moduły nie mogą przypisywać sobie nawzajem zmiennych,
- akcje zapisujące na dysk wymagają nagłówka `X-Kamera-Zdalna: 1` (`js/shared/api.js`),
- `js/phone/early-log.js` to zwykły skrypt ładowany przed modułami — tylko tak na iPhonie widać błędy ładowania modułów.

Testy:

```
npm test                 testy jednostkowe (kilka sekund), w tym start()/close() serwera i kod QR
npm run test:e2e         pełny test w Edge/Chrome bez okna (~2 min); zrzuty w tests/output/
npm run test:desktop     test dymny aplikacji Electron: okno, QR, przyciski okna, skalowanie, pełny ekran,
                         zamknięcie zwalnia port (port 9444, czysty profil; zrzuty w tests/output/desktop/)
npm run test:e2e -- --real-folder-dialog
                         + pierwsze pobranie z prawdziwym oknem Windows „wybierz folder”
                           (używa Twoich „Pobranych”, sprząta po sobie)
```
