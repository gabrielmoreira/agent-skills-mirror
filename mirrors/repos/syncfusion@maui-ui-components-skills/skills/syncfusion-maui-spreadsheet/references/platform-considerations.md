# Platform Considerations

## Table of Contents
- [Supported Platforms](#supported-platforms)
- [Network and CDN](#network-and-cdn)
- [Android](#android)
- [iOS and Mac Catalyst](#ios-and-mac-catalyst)
- [Windows](#windows)
- [Behavior by Platform](#behavior-by-platform)
- [Not Verified](#not-verified)

## Supported Platforms

| Platform | Target frameworks | Minimum OS (package) |
|---|---|---|
| Android | `net10.0-android`, `net11.0-android` | API 24 |
| iOS | `net10.0-ios`, `net11.0-ios` | 15.0 |
| Mac Catalyst | `net10.0-maccatalyst`, `net11.0-maccatalyst` | 17.0 |
| Windows | `net10.0-windows10.0.19041.0`, `net11.0-windows10.0.19041.0` | 10.0.18362 |

The package also builds for plain `net10.0` and `net11.0`, which have no UI host and are only for headless use such as tests.

## Network and CDN

The EJ2 engine script and theme stylesheet load from `https://cdn.syncfusion.com/ej2/35.1.40/`. The device must reach it when the control initializes. There is no offline mode and no way to change the version. When loading fails, `ResourceLoadFailed` and `InitializationFailed` (`CdnScriptFailed`) are raised. See [lifecycle-and-initialization.md](lifecycle-and-initialization.md).

## Android

Add to `Platforms/Android/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<uses-permission android:name="android.permission.INTERNET" />
```

- Read packaged assets with `FileSystem.OpenAppPackageFileAsync`; they are not regular files.
- Save As opens the system document-creation dialog.
- Print, the system clipboard bridge, and the insert-image picker (PNG, JPEG, GIF) are available.

## iOS and Mac Catalyst

- Network access works with the default App Transport Security settings for the HTTPS CDN.
- Print and the insert-image picker are available.
- Clipboard text exchange with the system clipboard is enabled for Android and iOS only.
- Mac Catalyst supports the Alt-key tab chords; Option plus a mapped letter selects a tab without typing a special character.

## Windows

- The ribbon uses Alt-key tab chords (see [ribbon-and-theming.md](ribbon-and-theming.md)).
- Save As uses the Windows file-save picker, starting in the Documents library, and offers XLSX and CSV.
- Print from the File tab opens the EJ2 browser-based print preview panel inside the control. Windows does not use the native print UI (the bridge's native print capture is not enabled there).
- The WebView2 runtime must be present.

## Behavior by Platform

| Feature | Android | iOS | Mac Catalyst | Windows |
|---|---|---|---|---|
| Open XLSX and CSV | Yes | Yes | Yes | Yes |
| Save XLSX through `SaveAsAsync` | Yes | Yes | Yes | Yes |
| Ribbon Save As (XLSX, CSV) | System picker | Native exporter | See Not Verified | File-save picker |
| Print from the File tab | Native print | Native print | Native print | EJ2 print preview panel |
| System clipboard menu | Yes | Yes | No | No |
| Alt-key tab chords | No | No | Yes | Yes |

The API methods (`OpenAsync`, `SaveAsAsync`, and so on) behave the same on every platform.

## Not Verified

- The ribbon Save As dialog on Mac Catalyst was not traced in the source; test it on a device.
- Behavior on a real device with a restricted network (proxy, captive portal) depends on the WebView.
