# Studio Vault · Tenant file access

**AI application repair　/　06**　 ·　 Node.js · SQLite

[Open browser simulation](https://ethanchen7vm.github.io/tenant-file-access/) · [Verification](#verification)

## Recheck document access when membership changes

An organization reviewer may keep a reference to a document after an administrator removes their access. Hiding the list leaves the download decision unresolved. This lab checks the decision again on each read.

The public page simulates the failure and recovery in your browser with sample data. The local build runs a Node service with SQLite. Use the mode label at the top of the page to distinguish them.

## Try it

1. Select **North · Reviewer**. A new session contains six North documents. Download the first synthetic text file.
2. Switch to **North · Admin**, choose **Remove reviewer**, then switch back. Check that the list is empty and the access message is visible.
3. Restore the reviewer as the North administrator. Compare the restored list with **South · Admin** and **Guest**. Try the Arabic view. The two organizations have separate samples.

| The revoked reviewer has no file list | The restored reviewer sees the North collection |
| --- | --- |
| ![The revoked reviewer has no file list](evidence/before.png) | ![The restored reviewer sees the North collection](evidence/after.png) |

[Full preview](evidence/overview.png) · [Mobile capture](evidence/mobile.png)

## How it works

[service.mjs](service.mjs) resolves a fixture identity and checks current organization membership for a list, a file read or an upload. The file query also scopes the document to that organization. Only the sample administrator controls reviewer access.

[service.test.mjs](service.test.mjs) remembers a file ID while the reviewer can read it, revokes membership and repeats the same read. It also checks the other organization, anonymous fixture, reviewer writes, restoration and byte-for-byte retrieval of a small sample upload. The listing screenshot alone cannot demonstrate these server decisions.

## Verification

Use Node.js 24 with npm. The tests use an installed Chrome or Chromium browser, or an executable selected by `CHROME_PATH`. With no suitable system browser, run `npx playwright-core install chromium` after installing dependencies. The lockfile pins the dependency tree.

```sh
git clone https://github.com/ethanchen7vm/tenant-file-access.git
cd tenant-file-access
npm ci
npm run build
npm test
npm start
```

Open [the local demo](http://127.0.0.1:7106/) after starting the server. Stop it with Ctrl+C. The test suite launches a separate temporary server automatically.

The [browser test](test.mjs) records **10 named checks** in [the local run](evidence/checks.json) with Chromium 159.0.8154.113 on Windows and Node.js v24.22.3. The page-width check covers 320, 360, 390, 430, 768, 1024 and 1440 CSS pixels. See the log for the exact states checked at each size.

- `node test.mjs --capture` refreshes the local browser evidence after a build.
- `node test.mjs --online` exercises the hosted simulation only in a fresh browser context.

### Local service

Start from the URL printed by `npm start`. The local server listens on loopback. The default database is `sample.sqlite` in this directory. Set `DEMO_DB` to a fresh file path before starting to get a separate session. For the same browser-only mode as the public demo, append `?preview=1`. Use synthetic data in both modes.

- [Browser model](web/preview.js) and [client](web/app.js) implement the interactive scenario.
- [Loopback server](serve.mjs) routes same-origin JSON requests to [the service](service.mjs). [Recorded service test](evidence/service.tap) includes the result from a fresh run.
- `node --test service.test.mjs` runs [the isolated database test](service.test.mjs). Read a known sample, change membership, repeat the read, restore membership and check the returned bytes.
- `npm test` runs that service test and repeats the interaction against both modes. Temporary databases are separate from the interactive session.

## Scope

This exercise uses an explicit synthetic identity selector. It demonstrates authorization decisions inside a trusted fixture. A real deployment needs authenticated sessions and a separate file safety policy. Revocation prevents subsequent reads. It cannot recall bytes already downloaded. Use only small synthetic TXT or PDF samples up to 512 KiB.

An independent [VerisMetric](https://verismetric.com/) engineering example with synthetic data. [Browse all twelve projects](https://github.com/ethanchen7vm).
