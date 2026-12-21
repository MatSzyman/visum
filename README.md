<p align="center">
  <img src="public/favicon.svg" width="96" alt="Visum">
</p>

<h1 align="center">Visum</h1>

<p align="center">
  <b>Control your iPhone camera from Windows or macOS over Wi-Fi.</b><br>
  Frame the shot, adjust zoom, check audio levels and record. No account, cloud service or iPhone app required.
</p>

<p align="center">
  <a href="https://github.com/MatSzyman/visum/releases/download/v1.0.0/Visum-1.0.0-win-x64.exe"><img src="https://img.shields.io/badge/Windows-x64-382171?style=flat-square" alt="Download Visum for Windows x64"></a>
  <a href="https://github.com/MatSzyman/visum/releases/download/v1.0.0/Visum-1.0.0-mac-arm64.dmg"><img src="https://img.shields.io/badge/macOS-Apple_Silicon-6334CC?style=flat-square" alt="Download Visum for macOS Apple Silicon"></a>
  <a href="https://github.com/MatSzyman/visum/releases/download/v1.0.0/Visum-1.0.0-mac-x64.dmg"><img src="https://img.shields.io/badge/macOS-Intel-6334CC?style=flat-square" alt="Download Visum for macOS Intel"></a>
  <a href="#first-connection-in-safari"><img src="https://img.shields.io/badge/iPhone-Safari-8242D4?style=flat-square" alt="iPhone — first connection in Safari"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-9852FA?style=flat-square" alt="GPLv3"></a>
</p>

<p align="center">
  <a href="#get-started">Get started</a> ·
  <a href="#first-connection-in-safari">First connection in Safari</a> ·
  <a href="#your-recordings">Your recordings</a> ·
  <a href="README.pl.md" lang="pl">Polski</a>
</p>

![Visum — Download. Scan. Record. A creator presenting a product in the camera preview.](docs/visum.png)

## Get started

1. **Download** the installer from this repository’s [**Releases**](https://github.com/MatSzyman/visum/releases) section. Choose Windows x64 (.exe), Mac Apple Silicon (.dmg, arm64) or Mac Intel (.dmg, x64). On Mac, drag Visum to Applications. [Run from source](docs/DEVELOPMENT.md).
2. **Scan** the QR code in Visum with your iPhone camera. Use the same trusted Wi-Fi network and open the link in Safari.
3. **Connect** by tapping **Uruchom kamerę** (Start camera). Allow camera and microphone access. Keep Safari open and the phone unlocked.
4. **Record** with **Space** or the red button. Press again to stop. Click the thumbnail and choose **Pobierz wszystkie** (Download all) to copy the originals to your computer.

## First connection in Safari

Visum creates its own HTTPS certificate. If Safari warns you, check that you just scanned your own QR code and that the IP address and port match Visum. Only continue on a trusted network. Cancel if unsure.

![Safari on iPhone — Show Details, visit this website, then Visit Website](docs/safari.svg)

Tap **Show Details**, then **visit this website** at the bottom of the warning. If prompted, confirm with **Visit Website**. Wording varies by iOS version. To pair a different phone, restart Visum and scan the new code.

## Your recordings

Recordings stay in Safari until you copy them. On iPhone, open **Ujęcia** (Takes) and tap **Zapisz** (Save) to share a clip to Photos.

> [!IMPORTANT]
> **Back up clips before clearing Safari data or changing the computer’s IP address or port.** Earlier clips are tied to the original address and Safari profile.

Visum encrypts the preview, commands and transfers. Keep the QR private and never expose the server to the internet.

---

The interface is in Polish. For development, use Node.js 24 and run `npm ci` followed by `npm run desktop`.

[Security](SECURITY.md) · [Roadmap](docs/ROADMAP.md) · [GPLv3](LICENSE)
