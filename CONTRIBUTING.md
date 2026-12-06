# Contributing

Thanks for helping improve the FreeKiosk Homey App.

## Report a problem or suggest an improvement

Use the repository's [issue tracker](https://github.com/seba-csts/freekiosk-homey-app/issues) and choose the matching issue form. Before opening an issue, check whether a similar one already exists.

Do not post API keys, passwords, or other credentials. Remove private information from logs and screenshots.

## Pull requests

For substantial changes, open an issue first so the proposed approach can be discussed. Keep pull requests focused, describe the user-facing change, and update relevant documentation.

Before submitting a pull request, run:

```sh
npm ci
npm run build
npm run lint
homey app validate --level publish
```

## Code of conduct

Please follow the project's [Code of Conduct](CODE_OF_CONDUCT.md).
