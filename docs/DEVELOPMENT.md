# Visum dla programistów

Do pełnego środowiska użyj Node.js 24 z npm. Wersje Electrona i Puppeteera w `package-lock.json` wymagają co najmniej Node.js 22.12. W katalogu repozytorium zainstaluj zależności poleceniem `npm ci`, a następnie wybierz jeden tryb.

| Tryb | Polecenie | Gdzie otworzyć pulpit |
| --- | --- | --- |
| Aplikacja desktopowa | `npm run desktop` | Okno otworzy się automatycznie |
| Przeglądarka | `npm start` | https://localhost:8443/desk |

## Telefon i pliki

Na telefonie dotknij ikony kamery, aby pokazać lub schować podgląd. Przytrzymaj ją albo wybierz „•••”, aby sprawdzić diagnostykę. Przycisk „Ujęcia” otwiera listę nagrań. Po 20 sekundach bezczynności w trybie gotowości przygasa sam interfejs. Czerwony licznik oznacza nagrywanie, również po utracie łączności z komputerem.

**Zrób kopię przed usunięciem ujęć lub wyczyszczeniem danych Safari.** Ujęcia należą do adresu strony na telefonie. Po zmianie IP lub portu lista może być pusta. Aby wrócić do wcześniejszych nagrań, otwórz w tym samym profilu Safari poprzedni adres HTTPS z tym samym portem.

- **Na komputerze** kliknij miniaturę, potem strzałkę przy ujęciu lub **Pobierz wszystkie**. Przy pierwszym pobraniu wybierz folder. Pod listą znajdziesz **Zmień** i **Otwórz folder**. Telefon wysyła oryginalny plik. Ponowne pobranie dodaje numer do zajętej nazwy.
- **Na iPhonie** stuknij **Zapisz** lub **Zapisz wszystkie**, potem **Zapisz wideo** w menu udostępniania. Jeśli nie da się udostępnić kilku filmów razem, zapisz je pojedynczo. Awaryjne pobieranie trafia do aplikacji Pliki.
- **Zwalnianie miejsca** usuwa ujęcia z pamięci strony, również gdy usuwasz je z pulpitu. Najpierw otwórz kopię w Zdjęciach lub na dysku. Oznaczenie „zapisane” informuje o udanym udostępnieniu, a aplikacja nie sprawdza zawartości biblioteki Zdjęć.

Na Windows ustawienia, położenie okna i certyfikaty trafiają do `%APPDATA%\Kamera zdalna`. Zmienne środowiskowe `PORT` i `DOWNLOAD_DIR` nadpisują domyślny port i wybór folderu. Aby zapisywać ujęcia w `D:\Ujecia`, uruchom w PowerShellu poniższe polecenia.

```powershell
$env:DOWNLOAD_DIR = 'D:\Ujecia'
npm start
```

## Praca z kodem

Strony ładują moduły ES bez budowania. Zacznij od [mapy funkcji](ARCHITEKTURA.md#mapa-funkcji) lub [pełnego drzewa plików](DRZEWO.md). Po każdej zmianie uaktualnij [opis architektury i funkcjonalności](ARCHITEKTURA.md).

| Polecenie | Cel i wymagania |
| --- | --- |
| `node tools/check-tree.mjs` | Porównanie mapy plików z repozytorium, wymaga Gita |
| `npm test` | Testy jednostkowe serwera, importów i IndexedDB |
| `npm run test:e2e` | Serwer na porcie 9443, Edge lub Chrome i symulowana kamera. Ścieżkę przeglądarki można ustawić w `E2E_BROWSER`. |
| `npm run test:e2e -- --real-folder-dialog` | Dodatkowy test okna wyboru folderu w Windows z użyciem rzeczywistego folderu Pobrane |
| `npm run test:desktop` | Test okna Electrona na widocznym pulpicie Windows, porty 9444 i 9333 |
| `node tools/make-icon.mjs` | Regeneracja ikon Windows i macOS po zmianie `public/favicon.svg`, wymaga Edge lub Chrome |
| `npm run dist` | Budowa instalatora Windows x64 w `dist/Visum-<wersja>-win-x64.exe` |

Uruchamiaj testy po kolei. Test E2E czyści `tests/output/`, test Electrona zapisuje zrzuty w `tests/output/desktop/`. Aby sprawdzić rozpakowaną wersję po budowie, ustaw `$env:KAMERA_EXE = 'dist\win-unpacked\Visum.exe'` przed `npm run test:desktop`. Usuń zmienną poleceniem `Remove-Item Env:KAMERA_EXE` przed powrotem do testów ze źródeł.

Na Macu uruchom `npm run dist:mac`. W dist powstaną dwa niepodpisane obrazy DMG (arm64 i x64). Nie dodawaj wyników do Gita. Do wydania dołącz kod źródłowy odpowiadający binariom, wraz z plikami budowania i licencją.
