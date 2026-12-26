[![Studio Vault · Tenant file access · 6 files → 0 after revocation](docs/cover.svg)](https://ethanchen7vm.github.io/tenant-file-access/)

# Recheck document access when membership changes

**Studio Vault**　 /　 AI application repair　 /　 06 of 12　 ·　 Node.js · SQLite

**[Open simulation](https://ethanchen7vm.github.io/tenant-file-access/)** · [Visual walkthrough](https://ethanchen7vm.github.io/ethanchen7vm/tenant-file-access/) · [شرح بالعربية](https://ethanchen7vm.github.io/ethanchen7vm/ar/tenant-file-access/) · [Run tests](#verification)

An organization reviewer may keep a reference to a document after an administrator removes their access. Hiding the list leaves the download decision unresolved. This lab checks the decision again on each read.

The hosted demo is a **browser simulation**. Run the project locally to exercise the **Node.js and SQLite service**. Each mode has a visible label and uses synthetic data.

![North reviewer · 6 files → Revoke · 0 files → Read old ID · 403 locally](docs/sequence.svg)

## Try it

1. Select **North · Reviewer**. A new session contains six North documents. Download the first synthetic text file.
2. Switch to **North · Admin**, choose **Remove reviewer**, then switch back. Check that the list is empty and the access message is visible.
3. Restore the reviewer as the North administrator. Compare the restored list with **South · Admin** and **Guest**. Try the Arabic view. The two organizations have separate samples.

<table>
<tr>
<td width="50%" valign="top"><a href="evidence/before.png"><img src="evidence/before.png" width="100%" alt="The reviewer now sees an access message and no file entries."></a><br><b>Revoked</b><br>The reviewer now sees an access message and no file entries.</td>
<td width="50%" valign="top"><a href="evidence/after.png"><img src="evidence/after.png" width="100%" alt="Granting membership again restores the North collection without granting upload privileges."></a><br><b>Restored</b><br>Granting membership again restores the North collection without granting upload privileges.</td>
</tr>
</table>

[Compare these states in the interactive viewer](https://ethanchen7vm.github.io/ethanchen7vm/tenant-file-access/#frame-before) · [View all 7 screenshots](#screens)

## How it works

[service.mjs](service.mjs) resolves a fixture identity and checks current organization membership for a list, a file read or an upload. The file query also scopes the document to that organization. Only the sample administrator controls reviewer access.

[service.test.mjs](service.test.mjs) remembers a file ID while the reviewer can read it, revokes membership and repeats the same read. It also checks the other organization, anonymous fixture, reviewer writes, restoration and byte-for-byte retrieval of a small sample upload. The listing screenshot alone cannot demonstrate these server decisions.

### The key decision

The folder and the single-file route share a membership check. A remembered file ID still has to match both the current organization and the reviewer’s current access. The role picker supplies sample identities.

```js
// Re-read membership on every list and download, including existing links.
const revoked = get('SELECT revoked FROM reviewers WHERE id=1').revoked
const allowed = !!org && !(user === 'review' && revoked)
if (action === 'file') {
  const row = allowed && get('SELECT title,body FROM files WHERE org=? AND id=?', org, id)
  if (!row) fail('Access denied', 403)
  return { title: row.title, data: Buffer.from(row.body).toString('base64') }
}
```

[Read this block in service.mjs](service.mjs#L54-L61) · [Follow the test](test.mjs)

## What can go wrong

| Condition | Reproduce | Expected result |
| --- | --- | --- |
| Workspace boundary | List North, then open the South workspace | Each list has its own files. |
| Revocation | Revoke the reviewer after reading a file | The list becomes empty. A direct read in the local service is denied. |
| Restore | Reinstate the same reviewer | The local test can read the sample again. |
| Guest view | Select the guest identity | No files are listed. |

## Screens

North starts with six sample files and an administrator who can remove reviewer access. Open any image at full size, or [follow the sequence with captions](https://ethanchen7vm.github.io/ethanchen7vm/tenant-file-access/#viewer).

[![Studio Vault at desktop and mobile widths](docs/preview.png)](https://ethanchen7vm.github.io/ethanchen7vm/tenant-file-access/#viewer)

[Original desktop view](evidence/overview.png)　 ·　 [Original mobile view](evidence/mobile.png)　 ·　 The South administrator view stacks the Arabic file list, role selector and upload control.

<table>
<tr>
<td width="33%" valign="top"><a href="evidence/reviewer.png"><img src="evidence/reviewer.png" width="100%" alt="The reviewer can download from North. Upload controls are unavailable for this role."></a><br><b>Read only</b><br>The reviewer can download from North. Upload controls are unavailable for this role.</td>
<td width="33%" valign="top"><a href="evidence/arabic.png"><img src="evidence/arabic.png" width="100%" alt="The Arabic interface lists South’s six records. A newly added North file stays out of this list."></a><br><b>South in Arabic</b><br>The Arabic interface lists South’s six records. A newly added North file stays out of this list.</td>
<td width="33%" valign="top"><a href="evidence/guest.png"><img src="evidence/guest.png" width="100%" alt="The guest has no organization or file list. The local test checks the same condition."></a><br><b>Guest view</b><br>The guest has no organization or file list. The local test checks the same condition.</td>
</tr>
</table>

## Verification

Use Node.js 24 with npm. The [lockfile](package-lock.json) pins the dependency tree. Tests look for Chrome or Chromium, including an executable specified by `CHROME_PATH`. If needed, run `npx playwright-core install chromium` after installing dependencies.

```sh
git clone https://github.com/ethanchen7vm/tenant-file-access.git
cd tenant-file-access
npm ci
npm run build
npm test
npm start
```

Open [the local demo](http://127.0.0.1:7106/). Stop the server with Ctrl+C. Tests run their own temporary server.

The [browser test](test.mjs) recorded **12 named checks** in [the local run](evidence/checks.json) with Chromium 159.0.8154.113 and Node.js v24.22.3 on Windows. The page-width check covers 320, 360, 390, 430, 768, 1024 and 1440 CSS pixels. The log gives the exact states covered.

- `npm run capture` refreshes the local browser evidence after a build and copies the listed images to the static output.
- `node test.mjs --online` exercises the hosted simulation only in a fresh browser context.

### Check the local service separately

Start with `npm start`. The service listens on loopback and uses `sample.sqlite` by default. Set `DEMO_DB` to a fresh path to isolate a session. Use `?preview=1` to try the browser model locally.

- [Browser model](web/preview.js) and [UI](web/app.js) drive the two modes.
- [Loopback server](serve.mjs) routes JSON requests to [the service](service.mjs).
- Run `node --test service.test.mjs` for the [database test](service.test.mjs). Read a known sample, change membership, repeat the read, restore membership and check the returned bytes. [Recorded TAP output](evidence/service.tap)
- `npm test` also repeats the browser exercise in both modes. The test databases are separate from the interactive session.

## Scope

This exercise uses an explicit synthetic identity selector. It demonstrates authorization decisions inside a trusted fixture. A real deployment needs authenticated sessions and a separate file safety policy. Revocation prevents subsequent reads. It cannot recall bytes already downloaded. Use only small synthetic TXT or PDF samples up to 512 KiB.

This is an independent VerisMetric example with synthetic data. Please use sample inputs.

## Check access after revocation

Remove a reviewer and repeat the download with the same file reference. For a Supabase implementation, the [membership and private storage guide](https://verismetric.com/guides/supabase-rls-multi-tenant-guide/) explains why the next request and a previously issued signed URL can behave differently.

---

**Keep exploring**　[Export Desk · Give each paid order one credit grant](https://ethanchen7vm.github.io/ethanchen7vm/stripe-fulfillment-ledger/)　 ·　 [Field Notes · Guide a reader through two form errors](https://ethanchen7vm.github.io/ethanchen7vm/accessible-form-recovery/)

[All 12 case studies](https://ethanchen7vm.github.io/ethanchen7vm/)　 ·　 [Ethan on GitHub](https://github.com/ethanchen7vm)　 ·　 [Contact VerisMetric](mailto:ethan@verismetric.com)
