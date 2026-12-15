<div align="center">

# EliteStocks OnAir

**Live TV, streamed beautifully.** A fast, installable-feeling web player for phone, tablet and desktop — plus a native Windows app.

[Releases](https://github.com/anuragrajpandey/EliteStocksTV-Player/releases/tag/v2.4.0) · [Report an issue](https://github.com/anuragrajpandey/EliteStocksTV-Player/issues)

</div>

> Formerly **EliteStocks TV**. Installer file names in `downloads/` keep the previous name.

---

## Web player

Open `index.html` (or host the repo with GitHub Pages) and tap **Get Started**.

- 🎬 Launch animation on first visit each session (tap to skip; respects *reduced motion*)
- 📱 Responsive layouts: phone (sticky video, bottom-sheet categories), tablet, and desktop (video + Up Next side panel)
- ▶️ Player: auto-hiding controls, double-tap to skip ±10 s, fullscreen + landscape lock, Picture-in-Picture, lock-screen media controls
- 🔁 Resilient playback: automatic network/media recovery, clear "Try again" state, Android back button closes the player
- ⌨️ Shortcuts: `Space`/`K` play · `←` `→` skip · `↑` `↓` volume · `F` fullscreen · `M` mute · `Esc` close
- 🔍 Search, categories, recently watched, favourites
- 🔒 Safer rendering (escaped channel data), pinned `hls.js`, adult category hidden by default

> EliteStocks OnAir does not host or provide any channels. Streams come from the public [iptv-org](https://github.com/iptv-org/iptv) playlist.

## Windows app

EliteStocks is also available as a Windows desktop app for streaming M3U / Xtream Codes playlists.

| Requirement | Minimum |
|---|---|
| OS | Windows 10 (64-bit) or later |
| Processor | Dual-core 2.0 GHz+ |
| RAM | 4 GB (8 GB recommended for HD/4K) |
| Storage | 500 MB free |
| Internet | Stable broadband |

**Install:** download the installer from the [v2.4.0 release](https://github.com/anuragrajpandey/EliteStocksTV-Player/releases/tag/v2.4.0), run it, then add your playlist under **Settings → Playlist**.
If SmartScreen warns about an unsigned build, choose **More info → Run anyway**.

App data lives in `%APPDATA%\EliteStocksTV\` — delete it to reset.

## Troubleshooting

- **Channels won't load** — check your connection; the public playlist can be blocked on some networks (try a VPN).
- **Buffering** — higher-quality streams need more bandwidth.
- **Stream unavailable** — free streams go offline often; pick another channel.

---

© EliteStocks. All rights reserved.
