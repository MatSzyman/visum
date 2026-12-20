# Kamera zdalna

Ustaw iPhone’a w kadrze, a z komputera wybierz obiektyw, sprawdź poziom dźwięku i steruj nagrywaniem przez Wi-Fi. Telefon zapisuje film w pamięci Safari. Po nagraniu możesz skopiować go na komputer lub zapisać w Zdjęciach.

[Mapa funkcji i architektura](docs/ARCHITEKTURA.md) · [Drzewo plików](docs/DRZEWO.md) · [Zasady pracy w repozytorium](AGENTS.md)

## Uruchomienie

Połącz komputer i iPhone’a z tą samą **zaufaną siecią lokalną**. Aplikacja obsługuje jeden telefon i jeden pulpit. Nie wymaga hasła, a kolejna karta tej samej roli zastępuje poprzednią. Nie wystawiaj serwera do internetu.

### Z instalatora Windows x64

Uruchom `Kamera-zdalna-Setup-<wersja>.exe` z zaufanego źródła, następnie otwórz **Kamera zdalna**. Aplikacja zawiera Node.js i uruchamia serwer razem z oknem. Instalator może być niepodpisany. Instrukcję jego budowy znajdziesz [poniżej](#praca-z-kodem).

### Z kodu

Do pełnego środowiska użyj Node.js 24 z npm. Wersje Electrona i Puppeteera w `package-lock.json` wymagają co najmniej Node.js 22.12. W katalogu repozytorium zainstaluj zależności poleceniem `npm ci`, a następnie wybierz jeden tryb.

| Tryb | Polecenie | Gdzie otworzyć pulpit |
| --- | --- | --- |
| Aplikacja Windows | `npm run desktop` | Okno otworzy się automatycznie |
| Przeglądarka | `npm start` | [https://localhost:8443/desk](https://localhost:8443/desk) w Edge lub Chrome |

Oba tryby domyślnie zajmują port `8443`. Zamknięcie okna aplikacji zatrzymuje jej serwer. Serwer uruchomiony w terminalu zatrzymasz przez `Ctrl+C`.

### Podłączenie iPhone’a

1. Jeśli zapora Windows poprosi o dostęp dla aplikacji lub Node.js, zezwól na połączenia w sieci prywatnej.
2. Zeskanuj aparatem iPhone’a kod QR z pulpitu i otwórz link w Safari. Możesz też wpisać wyświetlony adres `https://<IP-komputera>:8443/phone`. Kod znajdziesz ponownie w dzienniku pod klawiszem `L`.
3. Serwer tworzy własny certyfikat HTTPS. Przy pierwszym połączeniu sprawdź, czy adres zgadza się z tym na komputerze. W Safari rozwiń szczegóły ostrzeżenia i wybierz odwiedzenie witryny. Przy `npm start` przeglądarka komputera może też zapytać o certyfikat dla `localhost`. Electron rozpoznaje certyfikat swojego serwera automatycznie.
4. Stuknij **Uruchom kamerę** i zezwól na kamerę i mikrofon. Pozostaw Safari na pierwszym planie, z odblokowanym ekranem, także podczas przesyłania plików.

## Nagrywanie

Na pulpicie kliknij **Nagrywaj** lub naciśnij `Spację`. Poczekaj na potwierdzenie REC z telefonu. Ten sam przycisk kończy nagranie.

- **Przed nagraniem** wybierz kamerę, mikrofon, rozdzielczość, liczbę klatek i jakość. Telefon zapamiętuje wybrany mikrofon. Domyślne ustawienia obrazu to 1080p, 30 kl./s i 12 Mb/s. Faktyczne parametry zależą od urządzenia.
- **Podczas nagrywania** możesz regulować m.in. zoom, ostrość, ekspozycję i latarkę, jeśli Safari je udostępnia. Siatka, środek i lustro zmieniają tylko podgląd.
- **Dźwięk** nagrywa się na telefonie, gdy mikrofon jest dostępny. Komputer odbiera obraz i wskazanie poziomu dźwięku. Przed sesją nagraj i odsłuchaj krótką próbkę.

| Klawisz | Działanie |
| --- | --- |
| `Spacja` | Rozpocznij lub zatrzymaj nagrywanie |
| `G` / `M` / `F` | Siatka / lustro / pełny ekran |
| `L` / `Esc` | Dziennik / powrót z ustawienia lub zamknięcie panelu |
| `Ctrl` i `+`, `-`, `0` lub kółko myszy | Zmiana skali okna Electrona, `0` przywraca 80% |

Okno aplikacji przeciągniesz za obudowę telefonu. Żółty przycisk minimalizuje okno, zielony zmienia skalę (50–150% w granicach ekranu), czerwony zamyka aplikację. Kolejne uruchomienie przywraca istniejące okno.

## Gdzie są nagrania

**Zrób kopię przed usunięciem ujęć lub wyczyszczeniem danych Safari.** Ujęcia należą do adresu strony na telefonie. Po zmianie IP lub portu lista może być pusta. Aby wrócić do wcześniejszych nagrań, otwórz w tym samym profilu Safari poprzedni adres HTTPS z tym samym portem.

- **Na komputerze** kliknij miniaturę, potem strzałkę przy ujęciu lub **Pobierz wszystkie**. Przy pierwszym pobraniu wybierz folder. Pod listą znajdziesz **Zmień** i **Otwórz folder**. Telefon wysyła oryginalny plik. Ponowne pobranie dodaje numer do zajętej nazwy.
- **Na iPhonie** stuknij **Zapisz** lub **Zapisz wszystkie**, potem **Zapisz wideo** w menu udostępniania. Jeśli nie da się udostępnić kilku filmów razem, zapisz je pojedynczo. Awaryjne pobieranie trafia do aplikacji Pliki.
- **Zwalnianie miejsca** usuwa ujęcia z pamięci strony, również gdy usuwasz je z pulpitu. Najpierw otwórz kopię w Zdjęciach lub na dysku. Oznaczenie „zapisane” informuje o udanym udostępnieniu, a aplikacja nie sprawdza zawartości biblioteki Zdjęć.

## Rozwiązywanie problemów

| Objaw | Co sprawdzić |
| --- | --- |
| Telefon nie otwiera strony | Sprawdź Wi-Fi, zaporę i adres IP. Przy kilku kartach sieciowych sprawdź „Inne adresy” w terminalu po `npm start`. |
| Brak obrazu lub potwierdzenia REC | Wróć do Safari, sprawdź uprawnienia i komunikat na telefonie. Na pulpicie otwórz dziennik klawiszem `L`. |
| Safari zamknęło się podczas nagrania | Uruchom kamerę pod tym samym adresem. Sprawdź ujęcia oznaczone jako „odzyskane”. Ostatni fragment może być niepełny. |
| Port jest zajęty | Zamknij poprzedni serwer lub aplikację. Zmiana portu zmienia dostęp do ujęć w Safari. |
| Nie można wybrać folderu | Użyj pulpitu na komputerze z serwerem przez `localhost`. Sprawdź uprawnienia do zapisu i zmienną `DOWNLOAD_DIR`. |

Na Windows ustawienia, położenie okna i certyfikaty trafiają do `%APPDATA%\Kamera zdalna`. Zmienne środowiskowe `PORT` i `DOWNLOAD_DIR` nadpisują domyślny port i wybór folderu. Aby zapisywać ujęcia w `D:\Ujecia`, uruchom w PowerShellu poniższe polecenia.

```powershell
$env:DOWNLOAD_DIR = 'D:\Ujecia'
npm start
```

## Praca z kodem

Strony ładują moduły ES bez budowania. Zacznij od [mapy funkcji](docs/ARCHITEKTURA.md#mapa-funkcji) lub [pełnego drzewa plików](docs/DRZEWO.md). Po każdej zmianie uaktualnij [opis architektury i funkcjonalności](docs/ARCHITEKTURA.md).

| Polecenie | Cel i wymagania |
| --- | --- |
| `node tools/check-tree.mjs` | Porównanie mapy plików z repozytorium, wymaga Gita |
| `npm test` | Testy jednostkowe serwera, importów i IndexedDB |
| `npm run test:e2e` | Serwer na porcie 9443, Edge lub Chrome i symulowana kamera. Ścieżkę przeglądarki można ustawić w `E2E_BROWSER`. |
| `npm run test:e2e -- --real-folder-dialog` | Dodatkowy test okna wyboru folderu w Windows z użyciem rzeczywistego folderu Pobrane |
| `npm run test:desktop` | Test okna Electrona na widocznym pulpicie Windows, porty 9444 i 9333 |
| `node tools/make-icon.mjs` | Regeneracja ikony Windows po zmianie `public/favicon.svg`, wymaga Edge lub Chrome |
| `npm run dist` | Budowa instalatora Windows x64 w `dist/Kamera-zdalna-Setup-<wersja>.exe` |

Uruchamiaj testy po kolei. Test E2E czyści `tests/output/`, test Electrona zapisuje zrzuty w `tests/output/desktop/`. Aby sprawdzić rozpakowaną wersję po budowie, ustaw `$env:KAMERA_EXE = 'dist\win-unpacked\Kamera zdalna.exe'` przed `npm run test:desktop`. Usuń zmienną poleceniem `Remove-Item Env:KAMERA_EXE` przed powrotem do testów ze źródeł.
