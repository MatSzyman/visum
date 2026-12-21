[English](README.md) · **Polski**

![Visum — pulpit z symulowanym obrazem z kamery](docs/visum.png)

# Visum

Steruj kamerą iPhone’a z Windows lub macOS przez Wi-Fi. Ustaw kadr, zmień przybliżenie, sprawdź poziom dźwięku i nagraj film. Bez konta, chmury i instalowania aplikacji na telefonie.

## Jak zacząć

1. **Pobierz** instalator z sekcji **Releases**, gdy pojawi się wydanie. Wybierz Windows x64 (.exe), Mac Apple Silicon (.dmg, arm64) lub Mac Intel (.dmg, x64). Na Macu przeciągnij Visum do folderu Aplikacje. [Uruchamianie z kodu](docs/DEVELOPMENT.md).
2. **Zeskanuj** kod QR z okna Visum aparatem iPhone’a. Połącz oba urządzenia z tą samą zaufaną siecią Wi-Fi i otwórz link w Safari.
3. **Połącz telefon** przyciskiem **Uruchom kamerę**. Zezwól na dostęp do kamery i mikrofonu. Pozostaw Safari na pierwszym planie i odblokowany ekran.
4. **Nagraj film** spacją lub czerwonym przyciskiem. Naciśnij ponownie, żeby zakończyć. Kliknij miniaturę i wybierz **Pobierz wszystkie**, żeby skopiować oryginały na komputer.

## Pierwsze połączenie w Safari

Visum tworzy własny certyfikat HTTPS. Jeśli Safari pokaże ostrzeżenie, upewnij się, że kod pochodzi z Twojego komputera, a adres IP i port zgadzają się z tymi w Visum. Kontynuuj wyłącznie w zaufanej sieci. W razie wątpliwości anuluj połączenie.

![Schemat Safari — sprawdź adres, pokaż szczegóły i wybierz odwiedzenie witryny](docs/safari-pl.svg)

Potwierdź, jeśli Safari o to poprosi. Nazwy przycisków zależą od wersji iOS. Aby zmienić telefon, uruchom Visum ponownie i zeskanuj nowy kod.

## Twoje nagrania

Filmy pozostają w pamięci Safari. Na iPhonie otwórz **Ujęcia** i stuknij **Zapisz**, aby dodać film do Zdjęć. **Zrób kopię przed wyczyszczeniem danych Safari lub zmianą adresu IP albo portu.** Wcześniejsze ujęcia są przypisane do pierwotnego adresu i profilu Safari.

Visum szyfruje podgląd, polecenia i przesyłane pliki. Zachowaj QR dla siebie i nie wystawiaj serwera do internetu. [Bezpieczeństwo](SECURITY.md) · [Plany](docs/ROADMAP.md) · [GPLv3](LICENSE)

Do uruchomienia z kodu użyj Node.js 24, a następnie `npm ci` i `npm run desktop`.
