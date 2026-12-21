# Praca w repozytorium Visum

## Zacznij od właściwego pliku

- Przeczytaj `git status --short`. Zachowaj istniejące zmiany użytkownika.
- Szukaj po funkcji w [docs/ARCHITEKTURA.md](docs/ARCHITEKTURA.md) albo po nazwie w [docs/DRZEWO.md](docs/DRZEWO.md). Otwórz tylko odpowiedni fragment i wskazane moduły.
- Przykład wyszukiwania w PowerShellu — `rg -n -i 'mikrofon|\bmic\b' docs`, potem `rg -n 'switchMic|getAudio' public/js/phone`.
- Pomijaj `node_modules/`, `dist/`, `tests/output/`, `certs/` i `.superpowers/`. Czytaj `package-lock.json` tylko przy pracy z zależnościami.

## Obowiązkowa aktualizacja dokumentacji

**Po każdej zmianie zaktualizuj [docs/ARCHITEKTURA.md](docs/ARCHITEKTURA.md), wspólny opis architektury i funkcjonalności.** Zrób to w tym samym zestawie zmian, przed commitem lub oddaniem pracy. Dotyczy też poprawek, refaktoryzacji, testów, narzędzi, konfiguracji i dokumentacji.

- Popraw właściwą sekcję, opisując aktualne działanie, odpowiedzialność modułu lub sposób weryfikacji. Jeśli zachowanie użytkowe się nie zmieniło, doprecyzuj opis techniczny. Unikaj dziennika sesji i pustych wpisów.
- Przy dodaniu, usunięciu, przeniesieniu pliku lub zmianie jego roli popraw również [docs/DRZEWO.md](docs/DRZEWO.md). Zachowaj wcięcia po dwie spacje.
- Zmiany uruchamiania, obsługi, wymagań i poleceń uwzględnij w [README.md](README.md). Pisz po polsku, UTF-8, LF.

## Zasady pracy z kodem

- Serwer i Electron używają CommonJS. Strony ładują moduły ES bez budowania. Zachowaj rozszerzenia `.js` w importach i uruchamiaj interfejsy w odpowiednich `main.js`. Klasyczny `phone/early-log.js` musi wykonać się przed modułami.
- Stan każdej strony jest w jej `state.js`. Przy zmianie komunikatu sprawdź nadawcę i odbiorcę. O nagrywaniu decyduje stan z telefonu.
- Chroń dostęp do istniejących ujęć. Sprawdź wpływ zmian adresu, portu i schematu IndexedDB. Zachowaj ograniczenia operacji na dysku i izolację okna Electrona.
- Nie dodawaj do Gita kluczy, certyfikatów, nagrań, lokalnych profili ani wyników testów i kompilacji.

## Przed oddaniem

1. Uruchom `node tools/check-tree.mjs` i `npm test`. Po zmianach interfejsu lub komunikacji dodaj `npm run test:e2e`, po zmianach okna lub startu Electrona także `npm run test:desktop`. Uruchamiaj je kolejno, E2E czyści katalog zrzutów.
2. Sprawdź `git diff --check`, `git diff --cached --check` i zakres zmian. Podaj wyniki oraz czego nie udało się sprawdzić. Test z symulowaną kamerą nie weryfikuje zachowania Safari na iPhonie.

## Jak samodzielnie wygenerować nowe EXE?

Po każdej zmianie kodu wystarczy uruchomić w terminalu projektu:

npm run dist

Jeżeli chcesz również zwiększyć numer wersji z 1.0.0 na 1.0.1:

npm version patch --no-git-tag-version
npm run dist
