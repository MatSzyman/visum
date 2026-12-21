**English** · [Polski](README.pl.md)

![Visum — Download. Scan. Record. Desktop preview with a simulated camera feed.](docs/visum.png)

# Visum

Control your iPhone camera from Windows or macOS over Wi-Fi. Frame the shot, adjust zoom, check audio levels and record. No account, cloud service or iPhone app required.

## Get started

1. **Download** the installer from this repository’s **Releases** section when available. Choose Windows x64 (.exe), Mac Apple Silicon (.dmg, arm64) or Mac Intel (.dmg, x64). On Mac, drag Visum to Applications. [Run from source](docs/DEVELOPMENT.md).
2. **Scan** the QR code in Visum with your iPhone camera. Use the same trusted Wi-Fi network and open the link in Safari.
3. **Connect** by tapping **Uruchom kamerę** (Start camera). Allow camera and microphone access. Keep Safari open and the phone unlocked.
4. **Record** with **Space** or the red button. Press again to stop. Click the thumbnail and choose **Pobierz wszystkie** (Download all) to copy the originals to your computer.

## First connection in Safari

Visum creates its own HTTPS certificate. If Safari warns you, check that you just scanned your own QR code and that the IP address and port match Visum. Only continue on a trusted network. Cancel if unsure.

![Safari guide — check the address, show details, then visit the website](docs/safari-en.svg)

Confirm if prompted. Wording varies by iOS version. To pair a different phone, restart Visum and scan the new code.

## Your recordings

Recordings stay in Safari until you copy them. On iPhone, open **Ujęcia** (Takes) and tap **Zapisz** (Save) to share a clip to Photos. **Back up clips before clearing Safari data or changing the computer’s IP address or port.** Earlier clips are tied to the original address and Safari profile.

Visum encrypts the preview, commands and transfers. Keep the QR private and never expose the server to the internet. [Security](SECURITY.md) · [Roadmap](docs/ROADMAP.md) · [GPLv3](LICENSE)

The interface is in Polish. For development, use Node.js 24 and run `npm ci` followed by `npm run desktop`.
