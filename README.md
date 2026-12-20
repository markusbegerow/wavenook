# WaveNook

Your music. One click away.

![Version](https://img.shields.io/badge/version-0.0.1-orange)
![License](https://img.shields.io/badge/license-MIT-green)
![Chrome](https://img.shields.io/badge/Chrome-116%2B-blue)
![Languages](https://img.shields.io/badge/languages-EN%20%7C%20DE%20%7C%20ES-blue)

WaveNook is a free, open-source browser extension that brings SoundCloud playback directly to your browser toolbar.

Keep listening to your favorite tracks, artists and playlists without switching between browser tabs.

Keep listening to your favorite tracks, artists and playlists without switching between browser tabs.

<p align="center">
  <img alt="WaveNook browser extension with SoundCloud music player and playlist management"
       src="https://github.com/user-attachments/assets/07f22239-d329-468f-a98d-e7d9e80aafa0" />
</p>


## Features

- Compact music player in the browser toolbar
- Expanded player view in a dedicated browser tab
- Background audio playback
- Support for profiles, playlists and individual tracks
- Personal music library stored locally
- Playback position persistence
- Shuffle, repeat and volume controls
- JSON library import and export
- German, English and Spanish interface
- No additional account or API key required by WaveNook

## Installation

### Manual installation

1. Download the latest release or clone this repository.
2. Extract the downloaded ZIP archive.
3. Open `chrome://extensions/`.
4. Enable Developer mode.
5. Click **Load unpacked**.
6. Select the `extension` directory.
7. Pin WaveNook to your browser toolbar.

## Getting Started

1. Open WaveNook from your browser toolbar.
2. Enter a SoundCloud profile, playlist or track URL.
3. Optionally enter a custom name.
4. Save the entry to your library.
5. Select the entry and start playback.

Example:

https://soundcloud.com/markusbegerow

## Supported Platforms

WaveNook is designed for Google Chrome 116 or later.

Compatibility with other Chromium-based browsers requires additional testing.

## Languages

- English (EN)
- German (DE)
- Spanish (ES)

The interface automatically follows your preferred browser language, with English as the fallback.

## Privacy

Your saved links, settings and playback positions are stored locally in your browser profile.

WaveNook does not operate its own backend or analytics service. Playback uses the SoundCloud embedded player, which communicates with SoundCloud and its services.

See the [SoundCloud Privacy Policy](https://soundcloud.com/pages/privacy).

## Development and Testing

WaveNook uses HTML, CSS and JavaScript with Chrome Manifest V3.

No additional npm dependencies are required for the automated tests.

Run the test suite from the repository root:

    node --test tests/*.test.cjs

The automated tests use simulated browser and player interfaces. Live playback and browser compatibility require separate testing.

## License

WaveNook is released under the [MIT License](LICENSE).

Copyright (c) 2026 Markus Begerow.

Third-party services, trademarks and content remain subject to their respective terms.

WaveNook is an independent project. It is not affiliated with, sponsored by or endorsed by SoundCloud.

## 🙋‍♂️ Get Involved

- 🐛 [Report bugs](https://github.com/markusbegerow/wavenook/issues)
- 💡 [Request features](https://github.com/markusbegerow/wavenook/issues)
- ⭐ Star the repository if you find it useful!

## ☕ Support the Project

If you like this project, support further development with a repost or coffee:

[![Share on LinkedIn](https://img.shields.io/badge/Share%20on%20LinkedIn-blue)](https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fgithub.com%2Fmarkusbegerow%2Fwavenook)

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-yellow)](https://paypal.me/MarkusBegerow)

## 📬 Contact

- 🌐 [Website](https://www.markus-begerow.de)
- 🧑‍💻 [LinkedIn](https://linkedin.com/in/markusbegerow)
- 💾 [GitHub](https://github.com/markusbegerow)
- ✉️ [X](https://x.com/markusbegerow)
