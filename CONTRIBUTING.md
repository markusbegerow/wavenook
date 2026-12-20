# Contributing to WaveNook

Thank you for your interest in contributing to WaveNook.

Contributions, bug reports, translations and feature suggestions are welcome.

## Reporting Issues

Please use GitHub Issues:

https://github.com/markusbegerow/wavenook/issues

When reporting a bug, include:

- WaveNook version
- Browser name and version
- Operating system
- Steps to reproduce the issue
- Expected and actual behavior
- Relevant screenshots or error messages

Do not include private sharing links, credentials or personal data.

## Development Setup

1. Fork the repository.
2. Clone your fork.
3. Load the `extension` directory as an unpacked browser extension.
4. Create a branch for your changes.
5. Implement and test your changes.
6. Submit a pull request.

## Development Guidelines

- Keep the extension lightweight and dependency-free where possible.
- Follow Chrome Manifest V3 requirements.
- Request only necessary browser permissions.
- Preserve local data storage and user privacy.
- Do not introduce tracking or telemetry.
- Respect third-party service terms and intellectual property rights.
- Keep documentation and source code in English.

## Localization

WaveNook supports English, German and Spanish.

When adding or changing user-facing text, update all three languages in:

- `extension/i18n.js`
- `extension/_locales/`, where applicable

## Testing

Run the automated test suite before submitting a pull request:

    node --test tests/*.test.cjs

Changes affecting playback or browser behavior should also be tested manually.

## Pull Request Checklist

- [ ] All automated tests pass.
- [ ] Changes have been tested in the browser where applicable.
- [ ] All supported languages have been updated.
- [ ] No unnecessary browser permissions have been introduced.
- [ ] Privacy and security requirements are respected.
- [ ] Documentation has been updated.
- [ ] Third-party notices have been updated where necessary.
- [ ] No credentials, private links or personal data are included.

## License

Contributions to WaveNook are made under the MIT License.

By submitting a contribution, you confirm that you have the necessary rights to provide it under the project's license.

See [LICENSE](LICENSE).

## Contact

For general project questions, use GitHub Issues.

For further information, visit:

https://www.markus-begerow.de/
