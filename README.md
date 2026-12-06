# FreeKiosk Homey App

Connect Android devices running FreeKiosk to Homey to monitor their status and control common kiosk features from Homey and Flow.

## Features

- Monitor battery, screen, brightness, ambient light, volume, charging, screensaver, current URL, and automatic brightness.
- Control the screen, brightness, volume, web view, audio, screensaver, and other FreeKiosk actions.
- View the FreeKiosk camera stream through Homey's camera interface.
- Pair a device using its IP address, port (8080 by default), optional API key, and status refresh interval.
- Configure an optional camera stream URL, for example when using a reverse proxy.

The camera stream is consumed as a live stream; the app does not periodically download camera images.

## Requirements

- A Homey version compatible with the app manifest (`>=12.7.0`) and the `camera-streaming` feature.
- An Android device running FreeKiosk with its API reachable from Homey.

## Development

Install dependencies and run the project's checks:

```sh
npm ci
npm run build
npm run lint
homey app validate --level publish
```

## Contributing and support

Use the [issue tracker](https://github.com/seba-csts/freekiosk-homey-app/issues) to report a problem or suggest an improvement. Please remove API keys, passwords, and other private information from logs before posting. Pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

The app is distributed under the GNU General Public License v3.0. See [LICENSE](LICENSE). The app icon is derived from the official FreeKiosk logo; its original MIT license and attribution are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
