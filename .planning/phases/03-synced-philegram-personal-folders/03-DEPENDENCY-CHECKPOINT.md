# Phase 3 dependency approval

Status: Awaiting user approval. The package checks below are read-only. The phase has not installed these packages.

| Plan | Package | Publisher and repository | Registry integrity |
| --- | --- | --- | --- |
| 03-03 | `openid-client@6.9.1` | GitHub Actions trusted publishing, approved by panva. [Canonical repository](https://github.com/panva/openid-client). | `sha512-wysSRjtNRRpu1S/HCVaQ7LRPSNc42lhS1szB1SihVTcA2kAarpzKyvAd+sjFX41ky7iDblGerORC8ASwpt3zqA==` |
| 03-03 | `wrangler@4.75.0` | GitHub Actions trusted publishing. [Cloudflare workers-sdk](https://github.com/cloudflare/workers-sdk). | `sha512-Efk1tcnm4eduBYpH1sSjMYydXMnIFPns/qABI3+fsbDrUk5GksNYX8nYGVP4sFygvGPO7kJc36YJKB5ooA7JAg==` |
| 03-04 | `libphonenumber-js@1.13.19` | GitLab CI/CD trusted publishing. [Canonical repository](https://gitlab.com/catamphetamine/libphonenumber-js). | `sha512-8M4x3urCocM+QsOy5jX4GQkWFBMCBQEw9GUO8ydnWmeiZhRV9cRLFAnDR/dkwEnlJWNGfe8sBL2/xaAiOf4yNw==` |

The registry reported no deprecation for these releases. The Wrangler version accepts the project's Node 22.12 minimum. The current Wrangler release observed during the check requires Node 22.19 or newer. Wrangler is planned as a development dependency for local D1 tests. See the [platform proxy API](https://developers.cloudflare.com/workers/wrangler/api/#getplatformproxy).

The OpenID client supports Cloudflare Workers. The phone package documents its small metadata export. Verify the approved exact versions and integrity in the resulting lockfile during execution. [OpenID client runtime support](https://github.com/panva/openid-client#supported-runtimes) · [Phone metadata exports](https://github.com/catamphetamine/libphonenumber-js#min-vs-max-vs-mobile-vs-core)
