<p align="center">
  <img src="public/favicon.svg" width="96" alt="Visum">
</p>

<h1 align="center">Visum</h1>

<p align="center">
  <b>Steruj kamerą iPhone’a z Windows lub macOS przez Wi-Fi.</b><br>
  Ustaw kadr, zmień przybliżenie, sprawdź poziom dźwięku i nagraj film. Bez konta, chmury i instalowania aplikacji na telefonie.
</p>

<p align="center">
  <a href="https://github.com/MatSzyman/visum/releases/download/v1.0.0/Visum-1.0.0-win-x64.exe"><img src="https://img.shields.io/badge/Windows-x64-382171?style=flat-square" alt="Pobierz Visum na Windows x64"></a>
  <a href="https://github.com/MatSzyman/visum/releases/download/v1.0.0/Visum-1.0.0-mac-arm64.dmg"><img src="https://img.shields.io/badge/macOS-Apple_Silicon-6334CC?style=flat-square" alt="Pobierz Visum na macOS Apple Silicon"></a>
  <a href="https://github.com/MatSzyman/visum/releases/download/v1.0.0/Visum-1.0.0-mac-x64.dmg"><img src="https://img.shields.io/badge/macOS-Intel-6334CC?style=flat-square" alt="Pobierz Visum na macOS Intel"></a>
  <a href="#pierwsze-połączenie-w-safari"><img src="https://img.shields.io/badge/iPhone-Safari-8242D4?style=flat-square" alt="iPhone — pierwsze połączenie w Safari"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Licencja-GPLv3-9852FA?style=flat-square" alt="GPLv3"></a>
</p>

<p align="center">
  <a href="#jak-zacząć">Jak zacząć</a> ·
  <a href="#pierwsze-połączenie-w-safari">Pierwsze połączenie w Safari</a> ·
  <a href="#twoje-nagrania">Twoje nagrania</a> ·
  <a href="README.md" lang="en">English</a>
</p>

![Visum — twórczyni prezentuje produkt w kadrze telefonu](docs/visum.png)

## Jak zacząć

1. **Pobierz** instalator z sekcji [**Releases**](https://github.com/MatSzyman/visum/releases). Wybierz Windows x64 (.exe), Mac Apple Silicon (.dmg, arm64) lub Mac Intel (.dmg, x64). Na Macu przeciągnij Visum do folderu Aplikacje. [Uruchamianie z kodu](docs/DEVELOPMENT.md).
2. **Zeskanuj** kod QR z okna Visum aparatem iPhone’a. Połącz oba urządzenia z tą samą zaufaną siecią Wi-Fi i otwórz link w Safari.
3. **Połącz telefon** przyciskiem **Uruchom kamerę**. Zezwól na dostęp do kamery i mikrofonu. Pozostaw Safari na pierwszym planie i odblokowany ekran.
4. **Nagraj film** spacją lub czerwonym przyciskiem. Naciśnij ponownie, żeby zakończyć. Kliknij miniaturę i wybierz **Pobierz wszystkie**, żeby skopiować oryginały na komputer.

## Pierwsze połączenie w Safari

Visum tworzy własny certyfikat HTTPS. Jeśli Safari pokaże ostrzeżenie, upewnij się, że kod pochodzi z Twojego komputera, a adres IP i port zgadzają się z tymi w Visum. Kontynuuj wyłącznie w zaufanej sieci. W razie wątpliwości anuluj połączenie.

![Safari na iPhonie — trzy kroki potwierdzenia połączenia](docs/safari.svg)

1. Stuknij **Pokaż szczegóły**.
2. Na dole ostrzeżenia wybierz **odwiedź tę witrynę**.
3. Jeśli Safari poprosi o potwierdzenie, stuknij **Odwiedź witrynę**.

Nazwy przycisków zależą od wersji iOS. Aby zmienić telefon, uruchom Visum ponownie i zeskanuj nowy kod.

## Twoje nagrania

Filmy pozostają w pamięci Safari. Na iPhonie otwórz **Ujęcia** i stuknij **Zapisz**, aby dodać film do Zdjęć.

> [!IMPORTANT]
> **Zrób kopię przed wyczyszczeniem danych Safari lub zmianą adresu IP albo portu.** Wcześniejsze ujęcia są przypisane do pierwotnego adresu i profilu Safari.

Visum szyfruje podgląd, polecenia i przesyłane pliki. Zachowaj QR dla siebie i nie wystawiaj serwera do internetu.

---

Do uruchomienia z kodu użyj Node.js 24, a następnie `npm ci` i `npm run desktop`.

[Bezpieczeństwo](SECURITY.md) · [Plany](docs/ROADMAP.md) · [GPLv3](LICENSE)
