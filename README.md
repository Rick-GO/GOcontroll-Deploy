# GOcontroll Deploy

Publishing controller applications at **https://deploy.gocontroll.tools**: Moduline **S1**
firmware (an STM32 application binary in a GOCO container, signed when the application has a
public key, in the browser, with the private key the colleague gives) and, for **M1, L4 and HMI1**, Linux **go-deploy packages** (`update.tar.gz` + version
manifest), into GOcontroll's own distribution bucket (R2 `gocontroll-deploy`), with the manifest
pointing at them so controllers on update-to-latest install them. A binary can also be signed without publishing it (the signed container comes back
as a download). The **Key generator** makes signing key pairs in the browser; Deploy keeps only the
**public key, per application** (to copy or download when a controller is provisioned), never a
private key. And the **status** of every
deployment: customers → their applications (App ID folders) → controller type, releases, file
and header checks, the controllers on that App ID and the download counts. New applications (S1
and Linux) are made here; an application folder can be deleted, strongly protected and always archived
first. Next to that, **module firmware** (the `.srec` files go-modules flashes into the plug-in
modules of an L4, M1 or HMI1) is published to **firmware.gocontroll.tech** (R2
`gocontroll-firmware`), and **Linux images** of the controllers for customers go to R2 `gocontroll-images`,
which the second Worker of this repo serves on **images.gocontroll.tech** to anyone who signs in
there with their e-mail address and a link by mail ([`images/README.md`](images/README.md)); the
Images tab shows how often each release is downloaded. For the members of the Entra group
**`CF_Deploy`** only.

> **Status: live on `deploy.gocontroll.tools` since 2026-10-21, for the members of `CF_Deploy`.**
> The Worker, the API and the pages are deployed (0.15.0 on 2026-11-17, version `2372efdb`: every release of an S1
> application that is not withdrawn can be installed, *Earlier versions* and `min_version` are gone
> ([Which versions can be installed](#which-versions-can-be-installed)); 0.14.0 on 2026-11-15, version `29b78b37`: the
> manifest of an S1 application decides which versions can be installed, *Withdraw / Restore* on its page; 0.11.0 on 2026-10-29, version `2c77e8e1`, `gocontroll-images` version `5dfee268`:
> every release has a folder of its own, fixed when it is made (`images/<product>/<id>`, its key); type and version are labels
> that *Edit…* changes, of a published release too, without moving or uploading a file (`manifest.json` format 5,
> [Images for customers](#images-for-customers-imagesgocontrolltech)); 0.10.0 on 2026-10-29, version `9bdee976`, `gocontroll-images` version `74d51437`:
> a release can have a **type** (e.g. `1.07 - AV123`), a variant of the controller that is a system of its own with its own latest
> release; customers see it next to the version (`manifest.json` format 4, [Images for customers](#images-for-customers-imagesgocontrolltech));
> 0.9.1 on 2026-10-29, version `b903561d`: an S1 application moves to another
> distribution host with **Change…** next to *Distribution host* on its page, every URL of its manifest in one go
> ([Moving to another distribution host](#moving-to-another-distribution-host)), and Applications shows only whether an application
> has a public key (the key itself is on its page);
> 0.9.0 on 2026-10-29, version `5f6aa698`, `gocontroll-images` version `8d01606e`: a release on the Images tab is one **controller** (L4, M1 or HMI1)
> and a version, with its date and notes; no product and no title to fill in: both follow from the controller (folder `moduline-l4`,
> name *Moduline L4*), and images.gocontroll.tech no longer repeats the controller per release (`manifest.json` format 3);
> 0.8.0 on 2026-10-29, version `fbebca17`, `gocontroll-images` version `dc1efb7b`: images.gocontroll.tech has controller images only; the release kind
> *tool* is gone (no `kind`, nothing under `tools/`, `manifest.json` format 2) and a file can be a **Complete image** (role `package`: one
> zip with everything UUU needs, the complete image and a script that installs only the kernel), [Images for customers](#images-for-customers-imagesgocontrolltech);
> 0.7.0 on 2026-10-29, version `d9953f95`: the tabs are **Applications**, **Firmware**, **Images** and
> **Key generator** (were Status and Keys; old links still work); key pairs are made in the browser and Deploy keeps only the public key
> per application; a signed S1 release is signed in the browser with the private key the colleague gives, and the Worker checks the
> signature against the public key ([Signing keys](#signing-keys)); 0.6.1 on 2026-10-29, version `ebd51294`: choosing a module's repository folder on the Firmware tab
> asks GitHub whether HEAD is the newest commit of its branch and warns when GitHub has newer commits, when HEAD is not pushed, or
> both ([Module firmware](#module-firmware-firmwaregocontrolltech)); 0.6.0 on 2026-10-28, version `86d281d3`, `gocontroll-images` version `5cb45e29`: images.gocontroll.tech signs customers in with
> their e-mail address and a link by mail instead of Access with a one-time PIN; this Worker sends that mail through its RPC
> entrypoint `ImagesMail` (Graph, `MS365_CLIENT_SECRET`); the Images tab counts downloads per release and per month and copies
> a customer link per file; the site is open since 2026-10-28 (`gocontroll-images` version `ebae60ed`, the owner's Turnstile
> widget, [`images/README.md`](images/README.md) → *One-time setup*); 0.5.1 on 2026-10-28: the page says per repository whether Deploy can
> tag and release there; the token is set, valid until 2027-10-29; 0.5.0 on 2026-10-28, version `6370d878`: after a module firmware
> publish Deploy sets the tag and makes the GitHub release itself ([GitHub releases](#github-releases)); 0.4.1 on 2026-10-28, version `acbf96ba`: the Firmware tab follows the
> rules of the retired firmware agent 08: the file as git holds it, review with a dry run, never a changed `.srec`,
> `latest_firmware` never down, the tag for the safety net; 0.4.0 on 2026-10-28, version `4876a23e`: the tabs **Firmware** and
> **Images**, and the Worker `gocontroll-images` on `images.gocontroll.tech` (version `9a2c1639`); 0.3.1 on 2026-10-23: plain HTTP redirected to HTTPS and the
> security headers on `/pub/` too; 0.3.0 on 2026-10-21: Linux releases for M1, L4 and HMI1 next to
> S1; 0.2.0: Status and Keys tabs, new applications, releases from the folder page, protected
> folder delete); the Access application
> (with its `/pub` bypass) exists and its AUD is in `POLICY_AUD`; `DEPLOY_GROUPS` and the hub tile
> hold the object ID of `CF_Deploy`. Download counts wait for the Cloudflare API token
> ([Download counts](#download-counts)).

## Pages

The tab bar holds **Applications**, **Firmware**, **Images** and **Key generator**, in that order (`public/js/routes.js`); an
application (folder) has a page of its own. Plain ES modules in `public/js/` (`app.js` routes, one module per page), no framework,
no build step. Older links keep working (bookmarks), replaced without a new history entry: `#/` and `#/status` (with their
`?q=&show=`) go to `#/applications`, `#/folders/<APP_ID>` to `#/applications/<APP_ID>`, `#/keys` (the Keys tab until 0.6.1) to
`#/key-generator`, and `#/publish` and `#/sign` (milestone 1) to the application of their `?app=`, else to Applications.

The header is that of every intranet app: the GOcontroll logo leads to the hub (gocontroll.tools); the arrow before *Deploy*
goes one step back within Deploy (a tab, an application page) and never out of it, greyed out when there is nothing to go back to
(`public/pub/back.js`, the same file in every app; style guide → *Header navigation*). *Deploy* itself
goes to Applications.

| Page | What you do there |
|---|---|
| **Applications** (`#/applications`) | Totals, then every customer with its applications and the folders without a customer. Columns: App ID, Controller (S1, M1, L4, HMI1 or a derived type), latest, releases, public key ("Yes"; "No" for an S1 application without one, "n/a" for a Linux application without one; the key itself is on the application's page, to copy or download), last upload. Search and a filter (all / S1 / S1 without public key / M1 / L4 / HMI1 / controller unknown) stay in the address. At the bottom, **New application…**: controller S1, M1, L4 or HMI1, then the App ID (S1: up to 32 characters, no spaces or "/"; Linux: lower case `^[a-z0-9][a-z0-9._-]*$`, up to 64), customer, and for S1 the distribution host. Creating it opens its folder page. |
| **Application, S1** (`#/applications/<APP_ID>`) | Customer and controller (**Change…** each), and the distribution host (**Change…** when there is another host to go to: [Moving to another distribution host](#moving-to-another-distribution-host); an error notice when it is a host that no longer serves the bucket, such as deploy.gocontroll.com since 2026-12-04). **New release** in three steps: **1 File** (`.bin` / S-record / GOCO container, version from the filename) → **2 Sign** (the public key with Copy, and the **private key**: pasted, or from a file (`.pem`, the base64 value, a `.cred` file); checked in the browser against the public key, "belongs" or "does not belong", as soon as it is given; it stays in the browser. A container signed already needs none. Without a public key: *Generate key pair…* or *Attach a public key…* right there, or tick *publish unsigned*) → **3 Publish** (description, Replace… / below-latest confirmations: an older version leaves latest where it is and can be picked; binary URL with Copy), or **Download signed file instead**. Then the **Releases**: *Installable* with the versions (every release that is not withdrawn), and per release the header checks, whether it is *Installable* or *Withdrawn* (greyed, struck through), with **Withdraw…** / **Restore** ([Which versions can be installed](#which-versions-can-be-installed)); a warning when the manifest's own `latest` is not its newest release that is not withdrawn. Then the **Public key** card (Copy, *Download .pub*, where it came from, *Replace…*; a warning when the signed releases carry another key, with that key to attach), controllers per version, downloads per day, other files, and the **Danger zone**. |
| **Application, Linux (M1, L4, HMI1)** | Customer and controller. **Package** card: the files in `files/` (name, destination, mode, owner, group) with Add / Edit / Remove; default owner and group; after install: Nothing, *Restart services* (comma list, nodered and go-simulink suggested, preview of the rendered `post-install.sh.tmpl`) or *A script of its own*. **Save package**; **Import r2-deploy.config.json…** (paste or file); **From the latest release** (files from its version manifest, `files/post-install.sh` from its tarball). **New release** in three steps: **1 Files**: one file per package file (choose per row, or drop several, matched by name), or *Upload a built package* (`update.tar.gz` + `manifest.json` from a CI `dist/`, sent as they are after a SHA-256 check here), plus the version (next patch of latest) and what changed. **2 Review**: not signed, and why (go-deploy checks SHA-256 only); size and SHA-256 of the tarball; the version manifest's files with destination, mode, owner and short SHA-256; the post-install script; `manifest.json` as it will be written; what happens to `latest_version`. **3 Publish**: Publish / Replace…, progress, result (keys written, SHA-256 with Copy, size, `latest_version`). Then the Versions table (with a Tarball download per version), the **Public key** card (a public key can be kept for provisioning; Linux packages are not signed), controllers per version, downloads, other files, Danger zone. |
| **Firmware** (`#/firmware`) | Module firmware on firmware.gocontroll.tech, the way the Moduline Module Firmware Deployer (agent 08) published it. **Publish firmware**: *Choose the source folder…* (the module's repository, e.g. `Module-Input`; `showDirectoryPicker`, or a folder field in browsers without it, or drop the folder) or *Choose .srec files…*. From a folder Deploy takes every `<…>-BOOT/<name>.srec`, as the CI did, and reads the repository's `.git` in the browser: the line above the files names the repository, branch, HEAD and the number of version tags; the next notice says whether HEAD is the newest commit of its branch, asked of GitHub every time a folder is chosen: green when it is, a warning when GitHub has newer commits (with how many and the newest; pull first and choose the folder again), when HEAD is not on GitHub yet (push first), when both moved on, or when the branch is not on GitHub; without GitHub (no token, a repository Deploy may not read) the same from `origin/<branch>` as of the last fetch, saying so. A notice after that says that the repository has no publish workflow of its own (the safety net, removed from every module repository on 2026-10-29), or, should one be back, what it would do differently. Per file: module (name, hardware ID, hardware version, from the file name), version, file date and status: **New**, **Published** (the same bytes), **Published, other bytes** (cannot be published: a correction gets a new version number) or why it **cannot be used** (not committed, differs from the commit, not an S-record). Per version: the **release date** (the tag's `RELEASE_DATE` when tag `v<version>` exists, else the file's date), the **changelog** (the tag's text, else typed: one line in English, with the commits since the previous version tag beside it), the name of a module that is new on firmware.gocontroll.tech, and for a published version *Publish again* (its manifest entry, same file). **Review N files…** sends each file as a dry run and shows what will be written (new file or identical, entry added or written again, `latest_firmware` before → after, the module manifest); **Publish** writes them, lowest version first. Per version the review has *Then set tag v<version> … and make the GitHub release*, ticked when Deploy can (token set, repository folder chosen, HEAD pushed, not an older version under a safety net; else the reason): after publishing Deploy sets the tag and makes the release with the `.srec` attached, and links both (a tag that says something else: *Replace v<version>…*). Without that, or when GitHub refuses: **Set tag v<version>** with the annotation (Copy, Download), the commands and the link to make the release by hand. Below: every module (name, hardware version and ID, latest, date, number of releases), unfolding into its releases: version (link to the file, *flashed* on the first), date, changelog, SHA-256 with Copy, and who published it from Deploy and from which repository and commit, or *CI of the module repository* (published before 2026-10-29). |
| **Images** (`#/images`) | Linux images of the L4, M1 and HMI1 for customers on images.gocontroll.tech. **New release…**, in this order: the controller (L4, M1 or HMI1, one per release), the release date (today by default), the **type** (optional, e.g. `1.07 - AV123`: a variant that is a system of its own, with its own latest release; the types already used are suggested; empty: the controller is one system), the version (e.g. `6.12.87`) and notes; nothing else: the name customers see (*Moduline HMI1 · 1.07 - AV123*) follows from controller and type, and the release gets a folder of its own (`images/moduline-hmi1/<12 hex>/`) that never moves. A release is a **draft** until **Publish**; per draft *Add files…* (role guessed from the name: complete image (a `.zip`: everything UUU needs, the complete image and a script that installs only the kernel), root file system, kernel, bootloader, device tree, flash script, documentation, other; and the computer it runs on), upload with progress per file (32 MiB parts, three at a time, retried), the SHA-256 of each file as stored; *Remove* a file, *Edit…*, *Delete draft…*. *Edit…* changes the date, the notes, the **type** and the **version**, of a published release too (customers see the new labels at once; the folder, the files and their links stay; controller + type + version stays unique; the controller never changes); a published release can also be **Withdrawn** (back to a draft; the files stay). Unfinished uploads with *Abort*. Per file of a published release **Copy link**: the customer link `images.gocontroll.tech/download/<path>` (sign in, then that file starts). **Downloads**: per release in all, this month and last month, and per month the downloads, different addresses and countries; the release cards show their count. **Latest downloads**: who downloaded which file when, this month and last month, as images.gocontroll.tech logs it. |
| **Key generator** (`#/key-generator`, `?app=<APP_ID>` picks the application) | **Generate key pair**: an ECDSA P-256 pair made in the browser (`public/js/signing.js`), optionally for an application without a public key. A window shows the public key, the private key as base64 (`FW_PRIVATE_KEY_B64`) and as PEM, each with Copy, and **Download private key** (`<APP_ID>-signing-key.pem`) and **Download public key** (`<APP_ID>-signing-key.pub`): the files of `s1_ble.py keygen --out`. *Attach to <APP_ID>* sends the public key once *I have stored the private key* is ticked. The window closes with Close, the x and Escape; while the private key is neither downloaded nor marked as stored, closing first asks (*Close without it* / *Back to the key pair*), because the private key is gone after it. Closed without attaching (and stored), the page keeps the public key to copy, download or attach to an application. Replacing an application's key is done on its page. |

## How it works

```
browser ──► Cloudflare Access (Entra ID, group CF_Deploy) ──► Worker gocontroll-deploy-intranet
   │ reads .bin/.srec, compresses (zlib)                         │  verifies Cf-Access-Jwt-Assertion
   │ and sends payload + raw size,                               │  and an object ID in DEPLOY_GROUPS
   │ or a ready-made GOCO container;                             │
   │ signs the scope the Worker gives with the                   │  checks the signature against the
   │ colleague's private key (never sent)                        │  application's public key
   │                                                             ├─► R2 gocontroll-deploy        (the distribution bucket: read + publish)
                                                                 ├─► R2 gocontroll-deploy-state  (public keys, folder settings, log, download days, image releases)
                                                                 ├─► R2 gocontroll-firmware      (module firmware: .srec + manifests)
                                                                 ├─► R2 gocontroll-images        (controller images, manifest.json; reads downloads/)
                                                                 ├─► D1 gocontroll-business      (customers, projects: read only)
                                                                 ├─► D1 gocontroll-db            (controllers, project_provisioning: read only)
                                                                 ├─► Secrets Store               (DEPLOY_GITHUB_TOKEN, MS365_CLIENT_SECRET, DEPLOY_SIGNING_KEYS_KEY of the keys sealed before 0.7.0; DEPLOY_CF_API_TOKEN later)
                                                                 ├─► Microsoft Graph             (ImagesMail: the sign-in links of images.gocontroll.tech)
                                                                 └─► Cloudflare GraphQL Analytics (download counts, once the token exists)
cron 17 2 * * * ─────────────────────────────────────────────► the download counts of finished days, and the image counts of finished months, into STATE

controllers ──► https://deploy.gocontroll.tech (Worker gocontroll-deploy) ──► gocontroll-deploy (the only host since 2026-12-04:
                                                                             the R2 custom domain deploy.gocontroll.com was removed)

go-modules  ──► https://firmware.gocontroll.tech (Worker gocontroll-firmware) ┐
            ──► https://firmware.gocontroll.com  (R2 custom domain)           ┴─► gocontroll-firmware

customers   ──► e-mail address + Turnstile, link by mail ──► Worker gocontroll-images (images/, images.gocontroll.tech)
                                                                 ├─► R2 gocontroll-images (only what manifest.json names; writes downloads/ and access-mails/)
                                                                 └─► service binding MAIL ──► this Worker's entrypoint ImagesMail ──► Graph, from noreply@
```

- **One Worker with static assets** (`public/`), like Logistic, Finance, the CRM and Hours:
  `run_worker_first = true` sends every request through the token check in `src/index.ts`; only
  `/pub/*` (brand assets) skips it, via an Access bypass app. Before all of that, **plain HTTP
  is redirected** to the same path and query on `https://` on every path (301 for GET/HEAD, 308
  otherwise; `src/lib/https.ts`, the copy of GOcontroll-Configurator's): Access does so for the
  paths it protects, not for the `/pub/` bypass (F4 of the external security assessment of
  2026-10-23, `GOcontroll-Team/docs/security/external-security-assessment-configurator-2026-10-23.md`);
  `http://localhost` (`wrangler dev`) is never redirected. Its name is
  `gocontroll-deploy-intranet`, not `gocontroll-deploy`: that is the public Worker of the
  Deployment Tool on `deploy.gocontroll.tech` that serves the same bucket to controllers.
- **Identity and access**: the verified Access token (`src/access.ts`, the copy of Logistic,
  Finance and the CRM), name and groups from `get-identity`. On top of the Access policy the
  Worker requires one of `DEPLOY_GROUPS` (`src/auth.ts`), matched on the group's **object ID
  only**: any employee can create a Microsoft 365 group with any name. An empty `DEPLOY_GROUPS`
  or a failed group lookup lets nobody in. Every write records the colleague as actor.
- **Server**: TypeScript + Hono + zod (`src/`). **Browser**: plain ES modules with
  `// @ts-check` (`public/js/`), no framework, no build step. The CSP forbids inline scripts
  and style attributes:
  `default-src 'none'; style-src 'self'; img-src 'self' data:; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`.
  Every page, asset, `/pub/*` file, API answer (refusals and errors included) and HTTP redirect
  carries it together with `X-Content-Type-Options: nosniff`, `Referrer-Policy:
  strict-origin-when-cross-origin`, `X-Frame-Options: DENY` and `Strict-Transport-Security:
  max-age=31536000` (this hostname only, no `includeSubDomains`): `SECURITY_HEADERS` in
  `src/lib/headers.ts`; on `/pub/*` and the API, and HSTS and `X-Frame-Options` at all, since
  2026-10-23 (0.3.1, F4). The 403 of the token check (page or JSON) has none of them (the page
  has inline styles).
- **Small uploads, little Worker CPU**: the browser parses the S-record and compresses the
  image (`CompressionStream('deflate')`, a zlib stream); the Worker never inflates. It
  hashes and checks signatures with `crypto.subtle`, computes the CRC over the header only, writes header
  and payload as one body, reads a stored binary's header with a range read of its first
  211 bytes, and lists the bucket once for the overview.
- **Uploads** (`/api/sign`, `/api/releases`) are `multipart/form-data`, which a cross-site form
  can send without a preflight, so they must carry this origin's `Origin` (and
  `Sec-Fetch-Site: same-origin` when sent); every other write is same-origin JSON.

### The container and the manifest

`src/goco.ts` is the only producer and reader of the GOCO container in this repo, a port of
`GOcontroll-Deployment-Tool/tools/goco.py`; `src/keys.ts` ports the key formats of `keys.py`;
`src/bucket.ts` and `src/release.ts` follow `r2.py` (`publish`). The formats are normative in
the **S1 knowledge base** (`%USERPROFILE%\GOcontroll\10-GOcontroll Algemeen - Documenten\18-Agents\10 - Moduline S1 Controller Guru\docs\`):
`cloud-r2-distribution.md` §2 (bucket layout), §2.1 (two hosts, never a redirect, never two
hosts in one manifest), §3 (manifest, the `?v=` digest), §4 (container) and
`code-signing-local.md` (key formats). This repo does not copy those tables; when the spec
changes, `src/goco.ts` follows, and so do its cross-check fixtures.

`test/fixtures/goco/fixtures.json` is made by `npm run fixtures:goco` (`scripts/goco-fixtures.mjs`,
which runs `python -I scripts/goco-fixtures.py` against the Deployment Tool's own `goco.py` and
`keys.py`): per App ID (4, 8, 9 and 32 characters, so all four header versions) an unsigned
container from a known zlib payload, which `src/goco.ts` must rebuild byte for byte; a
Python-signed one, which must verify here; and one signed the way Deploy signs since 0.7.0 (the
scope from `src/goco.ts` `signedScope`, signed by `public/js/signing.js` as the browser does, put
together by `headerWithSignature`), which Python's `verify_signature` verified when the fixtures
were made. Python also reads a key pair made by `public/js/signing.js` `generateKeyPair` (what the
Key generator downloads): its PEM gives the same scalar as its base64 value, and the public key
`keys.py` derives is its `.pub` (`browser_key_pair_read_by_python`). The Deployment Tool sits next
to `GOcontroll-Team` (`DEPLOYMENT_TOOL=<its tools dir>` otherwise); its Python needs `cryptography`.

### Publishing a release

`POST /api/releases` does what `r2.py publish()` does; the private key is the colleague's, the
signature is made in the browser ([Signing keys](#signing-keys)):

- a description is mandatory (the manifest carries it as the release note);
- a folder holding a Linux manifest (go-deploy packages: `versions[]`) is refused here (Linux
  releases go through `POST /api/linux-releases`), and so is a manifest that cannot be read or
  has no `binaries`: an S1 release never goes into another format;
- a version already in the manifest is refused (409) unless *replace* is ticked: that binary
  may be on controllers already;
- an application with a public key only gets releases signed with its private key: the upload
  carries the `signature` the browser made (over the scope `POST /api/sign/scope` gave, followed by
  the payload); the Worker builds the scope again from what was uploaded, puts the header together
  and refuses it unless the signature verifies against the public key (422, `signature`), before
  anything is written. An unsigned container is re-wrapped the same way (its payload taken over); a
  container already signed with this key goes out as it is, one signed with another key is
  refused; without a signature (and not signed already) it is refused (422, `signature`). A
  signature for an application without a public key is refused, and so is any request that carries
  a private key (400, `privateKey`: not read, not kept, not logged);
- a container's App ID and version must be the folder's and the release's;
- the distribution URL of an existing folder is the host its manifest's URLs name; a folder
  made with *New application* takes the host chosen then (its settings); any other new folder
  the one sent, from `DISTRIBUTION_URLS` (the first is the default). Since 2026-12-04 that is only
  `https://deploy.gocontroll.tech`: a folder whose manifest or settings name another host, such as
  the retired `deploy.gocontroll.com`, gets no release (422, nothing written) until it is moved with
  Change… ([Moving to another distribution host](#moving-to-another-distribution-host));
- a folder whose controller is set to a Linux type gets no S1 release (422: it takes Linux
  releases), and a folder that is being deleted gets nothing new (409);
- the binary goes to `<APP_ID>/<APP_ID>-<version>.bin` **first**
  (`application/octet-stream`), then the manifest: `application_id`,
  `binaries[version] = { url: "<dist>/<key>?v=<first 16 hex of the payload SHA-256>",
  release_date, description }` (a new entry: a version that was withdrawn and is published again
  is not withdrawn any more), `latest` = the newest release that is not withdrawn (this version,
  unless a newer one is there), the other entries' `withdrawn` as they are, `min_version` left out
  ([Which versions can be installed](#which-versions-can-be-installed)), every other field kept,
  JSON with indent 2 and a newline,
  `application/json`, written only over the version that was read (R2 etag; `If-None-Match: *`
  for a new folder), so a publish racing another is a 409, not a lost release;
- a binary that is overwritten (a replaced version) is first copied to `STATE` `replaced/…`,
  and the publish's log entry keeps the manifest as it stood before. Publishing never deletes:
  only the protected [folder delete](#deleting-a-folder) removes objects, and it archives every
  one to `STATE` first.

Publishing an older version than `latest` is allowed (a fix on an older line), but since 0.14.0 it
**leaves `latest` on the newest release** (`cloud-r2-distribution.md` §3: writers keep `latest` the
newest release that is not withdrawn; until 0.13.0 it moved `latest` back, to undo a bad release).
The older version can be picked like every release that is not withdrawn. The answer gives
`latest`, `installable` and `withdrawnCleared`; `latestMovedBack` is only true when the manifest's
`latest` named a withdrawn or a not-newest release before. A bad release is taken back by
**withdrawing** it.

### Moving to another distribution host

Every host of the bucket serves the same objects (`cloud-r2-distribution.md` §2.1), so an S1
application moves by changing URLs, never by a redirect. **Since 2026-12-04 the bucket has one host,
`https://deploy.gocontroll.tech`** (the Worker `gocontroll-deploy`, `GOcontroll-Deployment-Tool/worker`):
the owner removed its R2 custom domain `deploy.gocontroll.com` that day. `DISTRIBUTION_URLS` holds the
hosts an application can be on (only .tech); `RETIRED_DISTRIBUTION_URLS` the hosts that served the
bucket once (`https://deploy.gocontroll.com`). An application whose manifest or settings still name a
retired host is read as ever (a URL there names the same object, so its page reads the header), but
its page says that no controller can download its releases there, and it gets no release until it is
moved; nothing is created on a retired host, published there or moved to it. Checked before the
removal: no application's settings or manifest and no controller in `gocontroll-db` named
deploy.gocontroll.com any more. **Change…** next to
*Distribution host* on its page (`PUT /api/folders/:appId/distribution`, `src/distribution.ts`) does
step 2 of §2.1:

- every `url` in the manifest gets the new host, in one write over the version that was read
  (R2 etag: a race is a 409); the path, `?v=`, the binaries, their signatures, every `withdrawn`
  and every other field stay, `min_version` is left out and `latest` is the newest release that is
  not withdrawn (as after every write of Deploy); a manifest that names two hosts ends up on one;
- the new host is one of `DISTRIBUTION_URLS` (never a retired one); a URL outside the bucket's
  hosts (`DISTRIBUTION_URLS` and `RETIRED_DISTRIBUTION_URLS`), a manifest that cannot be read and a
  Linux folder are refused (422), and so is the host it is on already;
- a folder without releases gets only the host its first release takes (its settings);
- the log entry (`distribution`: `from`, `to`, `moved`) keeps the manifest as it stood
  (`previous_manifest`); moving back is the same Change…, to a host of `DISTRIBUTION_URLS` only.

Steps 1 and 3 stay with the Deployment Tool: CONFIG `0x35` of the App ID's controllers, and
`distribution_url` in its `.cred` file. The Deployment Tool installs a release only under the
controller's own distribution URL, so a controller on the old host needs the new one before it
installs from Deploy's manifest that way; the dialog shows the hosts the controllers report.

### Which versions can be installed

The manifest decides which versions of an S1 application may be installed
(`cloud-r2-distribution.md` §3 v0.22.0, "Which versions can be installed"): **every release that is
not withdrawn**. The publisher withdraws or restores a release here, or in the station Release of
the GOcontroll Suite (the entrypoint `SuiteRelease`, `withdraw(appId, version, withdrawn, actor)`,
which runs the same code with the same rules and logs `via: "suite"`), for every controller of the
App ID at once, without touching a controller. The app, the Service Tool, the Deployment Tool and
the dispatch side (cloud updates) all follow it: a version picker shows the installable releases,
update-to-latest installs the newest. The controller's own `latest_only` (`0x37`) is no longer used
for it; a `latest_only` key in a manifest is ignored (and kept).

- **`withdrawn: true`** (per release): never offered and never installed. The binary stays in the
  bucket for traceability; publishing that version again clears it.
- **`latest`** is the newest release that is not withdrawn; every write of Deploy (publish, host
  move, Withdraw / Restore) keeps it so, and keeps every `withdrawn` it does not change. Deploy
  shows as *Latest* the newest installable release, also where a manifest's own `latest` says
  something else.
- **`min_version`** (0.14.x, §3 0.21.x: without it only the newest was installable) is gone. Deploy
  ignores it when it reads a manifest and leaves it out when it writes one; `PUT …/min-version`
  answers 410.

On the application's page the **Releases** card has:

- **Installable** with the versions: every release that is not withdrawn.
- an **Install** column: *Installable* or *Withdrawn* (the row greyed and struck through), and per
  release **Withdraw…** (a confirmation that says what *Latest* and the installable releases
  become) or **Restore** (asked first only when it makes the release latest again)
  (`PUT /api/folders/:appId/releases/:version/withdrawn`, `{ withdrawn: true | false }`; restoring
  removes the flag). The only release that is not withdrawn cannot be withdrawn (422): there would
  be nothing left to install.

Each change is **one write of the manifest** over the version that was read (R2 etag: a race is a
409), everything else in it as it was; the log entry (`withdraw`, `restore`) keeps the manifest as
it stood (`previous_manifest`), and doing the opposite on the page (or in the Suite) undoes it. Withdrawing never
takes a controller back to a lower version: controllers that run a withdrawn release keep it until
they install another one, and update-to-latest only installs a newer one.

A manifest written before this policy (by Deploy up to 0.13.0, the CI pipeline or the Deployment
Tool) can have `latest` on an older release, moved back to undo a bad one. Clients that follow §3
install the newest release that is not withdrawn anyway, so the page warns (*The manifest says latest
is …*) and the admin tool `attention` names it: withdraw that newer release if it must not be
installed; otherwise the next write of Deploy sets `latest` to it. A writer that does not know
`withdrawn` can also leave `latest` on a withdrawn release: the page and `attention` say so too, and the
next write of Deploy sets `latest` to the newest release that is not withdrawn.

### Linux applications (M1, L4, HMI1)

The contract is Knowledge Base document `distribution-linux-application-releases` (§1 bucket, §2 root
manifest, §3 version manifest, §4 tarball and go-deploy install); the producer Deploy mirrors is
the CI pipeline of the skill `GOcontroll-Claude-Skills/r2-application-deploy-setup`
(`build-package.py`, `upload-r2.py`). Deploy is a second producer next to it, in the same layout:

```
<APP_ID>/v<version>/update.tar.gz   application/gzip: files/<name> per package file (+ files/post-install.sh)
<APP_ID>/v<version>/manifest.json   the version manifest, stored as sent
<APP_ID>/manifest.json              root manifest { app_id, latest_version, versions[] }
```

- **Package definition** (`PUT /api/folders/:appId/package`, in `folders/<APP_ID>.json`): owner
  and group (default `root`), the files (`name` in `files/`, absolute `destination`, octal
  `mode`, optional owner/group; names and destinations unique, no `post-install.sh`), and the
  post-install: none, restart services (the skill's `post-install.sh.tmpl` with the service
  names), or a script. The browser builds the tarball (ustar, gzip) and the version manifest
  (build-package.py's shape) from it; a CI-built `dist/` can be sent as it is.
- **Publishing** (`POST /api/linux-releases`): the folder must be a Linux application (a
  go-deploy root manifest, or settings with M1, L4 or HMI1) and never S1 (422 either way round);
  version `major.minor.patch[-suffix]`; the version manifest must name this App ID, version and
  description, have a `released` date, `files[]` with source `files/<name>`, absolute
  destination, octal mode and lower-case SHA-256, and a `post_install` (if any) with source
  `files/post-install.sh`; the package must be gzip, at most 100 MB. The Worker computes the
  package's SHA-256 (streamed) and size; it does **not** unpack it, so the per-file SHA-256
  values are the browser's or CI's (go-deploy checks them when it installs).
- A version already in the root manifest is refused (409, `version`) unless *replace*; then the
  old `v<version>/update.tar.gz` and `manifest.json` are first copied to `STATE`
  `replaced/<APP_ID>/v<version>/<timestamp>/`.
- Order: package, version manifest, then the root manifest, written over the version that was
  read (etag; `If-None-Match: *` for the first), so a race is a 409. The root manifest is built
  exactly as `upload-r2.py` does: the entry of this version replaced, versions sorted newest
  first by its `semver_key` (numbers, a release above its pre-releases), **`latest_version` =
  the highest** version (publishing a lower one does not make it latest; the answer says
  `latestVersion`), every other field kept, `json.dumps(indent=2)` + newline with its ASCII
  escaping. `test/linux-release.test.ts` holds the Worker to `upload-r2.py`'s own output
  (`test/fixtures/linux/root-manifests.json`, made by `npm run fixtures:linux` with the real
  `upload()` against an in-memory bucket).
- **No signature**: the go-deploy contract has none; integrity is the SHA-256 in the root
  manifest, which the Moduline dashboard sends with the update. Signing stays S1-only; a public key
  can still be attached to a Linux application, kept for provisioning (`POST /api/sign/scope` refuses
  it).
- Controllers download through the Moduline signed route (`updates.gocontroll.tech`), not from a
  Deploy host: root-manifest paths are relative, and a Linux application has no distribution URL.
- `GET /api/folders/:appId/versions/:version/tarball` gives a stored package (Access-protected),
  so the browser can take a post-install script over from the latest release.
- Uploads are multipart; a whole request is at most about 100 MB at Cloudflare's edge, and the
  Worker holds the package in memory once (128 MB per isolate), so stay well below that.

### Module firmware (firmware.gocontroll.tech)

Contract: Knowledge Base document `distribution-module-and-wireless-firmware`. Deploy took over from the
**Moduline Module Firmware Deployer** (agent 08, `18-Agents/08 - Moduline Module Firmware Deployer`,
retired 2026-10-28), which published locally with wrangler and `publish_firmware_r2.py`; its rules are
Deploy's. Deploy is the **only producer** since 2026-10-29. Until then the CI of the module
repositories published too (`Module-*/.github/scripts/publish_firmware.py`, run on a `v*` tag whose
annotation holds `RELEASE_DATE:`, `DEPLOY_FILES:` and the changelog; skill
`module-firmware-deployment`); that workflow, its script and the skill are removed. Deploy writes what
that script wrote, in its order (`src/firmware.ts`):

1. `modules/<hw_id>/<file>.srec` (`application/octet-stream`);
2. `modules/<hw_id>/manifest.json`: `{ id, name, hardware_version, releases: [ { sw_version, file,
   date (DD/MM/YY), sha256, changelog } ] }`;
3. `modules/manifest.json`: `{ updated (YYYY-MM-DD, UTC), modules: [ { id, name, hardware_version,
   latest_firmware, manifest } ] }`.

Both manifests as `json.dumps(indent=2, ensure_ascii=False)`, without a trailing newline. The file
name carries module and version: `20-10-1-6-2-0-3.srec` = hardware ID `20100106` (each of the first
four parts zero-padded to two digits), hardware version `1.06`, firmware `2.0.3`. A new hardware ID
takes the name its manifest will have from another hardware version of the same type in
`modules/manifest.json`, else from the list in `src/firmware.ts` (the manifests' names, agent 08's
table; for `202001` and `204001` they differ from `GOcontroll-Architecture/modules/naming.md`), else
the colleague types it. The name of an existing module is never changed. `test/firmware.test.ts`
checks that Deploy writes the same objects in the same order as the real `publish_firmware.py`, byte
for byte (`modules/manifest.json` apart from `updated`, the script's clock), against what the script
wrote (`test/fixtures/firmware/ci-manifests.json`, made by `npm run fixtures:firmware`: boto3 stubbed,
`python -I`). The script is no longer in the module repositories, so that command only runs with the
script put back at its path from the history
(`git -C ../../Module-4-20mA show 61fa466:.github/scripts/publish_firmware.py`).

Where Deploy differs from the script, on purpose:

- **Releases highest version first**. go-modules flashes `releases[0]`; the script puts the newest
  *upload* first, so an older version published after a newer one would roll every controller back
  (the skill avoided it by pushing tags in order). **`latest_firmware` never goes down**: the higher of
  what it was and the highest release.
- **A published firmware never changes**: other bytes under an existing file name are always refused
  (409, `conflict: "file"`); a correction gets a new version number. A version that is in the
  manifest is refused (409, `conflict: "release"`) unless *Publish again* (`replace`) is ticked, which
  writes its entry again with the same file (a corrected changelog or date). The script replaces the
  entry silently and skips the upload of an existing file while writing the SHA-256 of its own copy.
- **Review first**: `dry_run=true` checks everything and answers what would be written (the module
  manifest as it would be, `latest_firmware` before and after) without writing; the page always shows
  that before it publishes.
- **Conditional writes** (R2 etag) on both manifests, retried on the newer version: a publish at the
  same time (two colleagues) is not lost.
- **The file as git holds it**: from a repository the page sends the blob at HEAD (`git.js`
  `fileAt`), never the work tree's copy, and refuses a file that is not committed or differs from the
  commit; the Worker refuses a CR. A Windows checkout (`core.autocrlf=true`) has CRLF; git
  has LF (`20-20-2-7-2-3-1.srec`: 95,756 bytes in the work tree, 93,758 in git, only the second
  matches the live SHA-256 `27e555f0…`). Loose files are converted from CRLF to LF.
- **The changelog as the CI read it from a tag**: every line without trailing white space, no blank lines,
  trimmed (`normaliseChangelog`); a line may not start with `RELEASE_DATE:` or `DEPLOY_FILES:`.

The browser checks every record of the `.srec` (`parseSrec`, `public/js/source.js`); the Worker only
checks that every line is an S-record and computes the SHA-256. **Git in the browser**
(`public/js/git.js`): from the chosen folder it reads `.git` (loose objects and packs, refs and
`packed-refs`, annotated tags, the files of a commit, origin's URL and tracking branch) without
writing anything. It suggests the release date and changelog of an existing tag `v<version>` (the
annotation without its `RELEASE_DATE:`/`DEPLOY_FILES:` lines and blank lines, as the CI read it), and
lists the commits since the previous version tag (at most 50) to write a new one from. **Is HEAD the
newest commit?** Every time a folder is chosen the page asks GitHub (`GET /api/firmware/github` with
the branch and HEAD; the Worker reads the branch and compares, `src/github.ts` `checkGitHub`, read only)
and says it above the files: GitHub has newer commits (pull first: the files, the suggested changelog
and the tag all follow HEAD), HEAD is not on GitHub yet (push first), both moved on, or the branch is
not on GitHub. When GitHub does not know HEAD at all, the page's own history decides whether GitHub is
also ahead (does HEAD reach GitHub's newest commit?). A detached HEAD is compared with the default
branch. Without GitHub the same comes from `origin/<branch>` as of the last fetch, and the notice says
so. It is a warning, not a block; the review repeats it. A worktree or
submodule (`.git` is a file) cannot be read: choose the main repository. The log entry and
`firmware-log/<hw_id>/<version>.json` keep the repository, branch, HEAD commit, path, tag and whether
HEAD was pushed.

**The tag.** Pushing a tag `v<version>` publishes nothing any more. Until 2026-10-29 every module
repository had `publish-firmware.yml` (the safety net, agent 08's choice of 2026-07-21), which rebuilt
the manifest entry from the tag's annotation; on 2026-10-29 it was removed from all of them. The tag
still records what was published, and Deploy suggests a version's date and changelog from it. After a
publish the page gives, per version, the annotation (`RELEASE_DATE: DD/MM/YY`, `DEPLOY_FILES: <files>`,
blank line, the changelog as stored), to copy or download, and the commands:
`git tag -a v<version> --cleanup=whitespace -F "$HOME/Downloads/tag-v<version>.txt" <commit>`
(the commit the files were read from) and `git push origin v<version>`; when the tag exists with other
text, first `git tag -d` and `git push origin --delete`, as the agent did; nothing when it matches. Then
the GitHub release (link to `…/releases/new?tag=`). With a GitHub token Deploy does all of this itself
([GitHub releases](#github-releases)).
Before publishing the page still looks for the workflow (`safetyNetFindings`). Without it, which is now
every module repository, the notice only says there is no safety net. Should a repository get it back,
the notice lists its `MODULE_NAME` against the manifests' name, the secrets
`FIRM_R2_ACCESS_KEY_ID`/`FIRM_R2_SECRET_ACCESS_KEY`/`CF_ACCOUNT_ID`, and whether its script is there
and has the version check on `latest_firmware`.

### GitHub releases

After a publish Deploy sets the tag and makes the release in the module's repository itself
(`src/github.ts`, `POST /api/firmware/releases`), ticked per version in the review:

1. **What the tag says comes from the published manifests**, not from the browser: per file the entry
   of that version in `modules/<hw_id>/manifest.json`; all files of one version must have the same date
   and changelog (one tag cannot say two things).
2. **The files at that commit on GitHub are the published ones**: every `<…>-BOOT/<file>.srec` at the
   commit (the HEAD the page read) is fetched from GitHub and must have the published SHA-256. So the
   commit is pushed and holds exactly what controllers get; else 409 and nothing is written.
3. **No tag for an older version under a safety net**: when the repository has
   `.github/workflows/publish-firmware.yml` and the version is below the highest of one of its modules,
   pushing the tag would start the workflow, which puts its version first in that module's manifest
   (go-modules would flash the older firmware). 409, no tag. No module repository has the workflow
   since 2026-10-29, so this no longer happens.
4. **The annotated tag**: `POST git/tags` (message `RELEASE_DATE: DD/MM/YY`, `DEPLOY_FILES: <files>`,
   blank line, the changelog; tagger = the colleague) and `POST git/refs`. Never the release API's own
   tag: that is a lightweight tag, with no annotation to read the date and changelog from. A tag that
   says the same on the same commit is kept; one that says
   something else is replaced only when the colleague confirms (*Replace…*: `DELETE git/refs/tags/…`,
   then set again), as agent 08 did.
5. **The release** `v<version>`: the changelog as its notes, the `.srec` files from the bucket as assets;
   an existing release keeps its assets and gets the missing ones.

Every call is in the audit log (`github-release`). Repositories: `GITHUB_REPOS` (`GOcontroll/Module-*`),
and the token's own repository list.

**The token** (once, by the owner): github.com → *Settings → Developer settings → Personal access
tokens → Fine-grained tokens → Generate new token*. Resource owner **GOcontroll** (the organisation may
have to allow or approve fine-grained tokens: *Organization settings → Personal access tokens*).
Repository access: *Only select repositories*, the `Module-*` repositories. Repository permissions:
**Contents: Read and write** (Metadata: Read comes with it), nothing else. Expiry as long as allowed;
note the date. Then Cloudflare → *Secrets Store → default_secrets_store → `DEPLOY_GITHUB_TOKEN` →
Edit*, paste, save; no deploy needed. The secret was made on 2026-10-28 with the placeholder `not-set`
(off): the review then says GitHub is not set up and the page gives the commands. **Set on 2026-10-28**: a
fine-grained token, **valid until 2027-10-29** (renew before then: same steps, same secret), checked the same
day with a read on GitHub: all eleven `Module-*` repositories readable, nothing outside them (GOcontroll-Team:
404). Write access shows at the first tag. When you choose a repository folder, the page says whether Deploy
can tag and release there and whether HEAD is the newest commit of its branch on GitHub (`GET /api/firmware/github`). A tag made with this
token starts workflows (unlike one made with a workflow's own `GITHUB_TOKEN`). Way back: set the value
to `not-set` again and revoke the token on GitHub; tags and releases already made stay.

### Images for customers (images.gocontroll.tech)

The bucket **`gocontroll-images`** holds controller images, laid out and described in
`src/images-format.ts` (contract Knowledge Base document `distribution-customer-linux-images`, 5.0.0): a release
is the image of **one controller**, optionally of **one type** of it, in one version. A type is free text
(`normaliseType`: at most 40 printable ASCII characters with a letter or digit, spaces collapsed), e.g.
`1.07 - AV123` (hardware version and adapter board of an HMI1): a variant that is a system of its own,
with its own latest release; '' = none, the controller is one system. Controller, type and version are
**labels**: unique together per controller (409), type and version changeable. A release's identity is
its **key** `<product>/<id>`, fixed when it is made: its files are in its **folder** `images/<key>/<file>`,
its record in `STATE` `images/releases/<key>.json`, and the API (`/api/images/releases/<key>`), the audit
log (`image-<product>`, version `<id>`), the download log (`product`, `version` = the two parts of the
key) and the counts name it by that key. A new release gets `<the controller's product>/<12 hex>`
(`moduline-hmi1/3f9c2a7b1e04`): nothing in the folder hangs on a label. Releases made before 0.11.0 keep
the folder they have (`moduline-hmi1/AV101_6.12.87`). A type written differently from one the
controller has (`1.07-AV123` next to `1.07 - AV123`, the same letters and digits, `typeSlug`) is refused
(409, field `type`). Plus **`manifest.json`** (format 5, each release with its `folder`), the catalogue
customers see. Deploy (`src/images.ts`) is its only writer.
A file of a release is one of the roles of `FILE_ROLES`: **Complete image** (`package`: one zip with
everything UUU needs, the complete image and a script that installs only the kernel), root file system,
kernel, bootloader, device tree, flash script, documentation or other. Releases have no kind (only
controller images, since 0.8.0), no title and no product of their own (since 0.9.0): customers see
*Moduline L4* on the card (`controllerTitle`) and *1.07 - AV123* next to the version (`releaseName`:
*Moduline HMI1 · 1.07 - AV123* on the page of one file).

- **Draft → published**: a release's record is in `STATE` `images/releases/<key>.json` (controller,
  type, version, date, notes, files with size and SHA-256, who and when); the key of a record of 0.10.0
  and older is the folder it had (`<product>/<version>`). A record without a type (0.9.x and older) has none. A record of 0.8.0
  (`product`, `title`, `controllers`) reads as the controller of its product and is written in the new
  shape at its next change; one whose product is no controller's is not shown. Its files go into the bucket as they are
  uploaded, but images.gocontroll.tech serves nothing that `manifest.json` does not name. **Publish**
  writes the release into `manifest.json` (etag-conditional, retried); **Withdraw** takes it out (files
  stay). `manifest.json` holds no e-mail address and no draft. Only a draft can lose files or be deleted
  (then its files are deleted from the bucket, no archive: images are rebuilt from their source).
  A `manifest.json` of a newer format than Deploy knows is never rewritten (409: deploy the newer
  version); an older one is read (a release of format 4 and older has the folder `legacyFolder`, a
  format-3 release no type, a format-2 release the controller of its `product`) and written as format 5
  at the next publish, edit of a published release or withdrawal.
- **Upload in parts**: one request carries at most ~100 MB, images are GBs. The browser starts an R2
  multipart upload (`POST …/files`, size, role, platform), sends parts of exactly `PART_SIZE` (32 MiB;
  the last one the rest) as raw bytes (`PUT /api/images/uploads/<id>/parts/<n>`, streamed into R2,
  three at a time, each retried), then completes. On completion the Worker checks the size and reads
  the stored object once through `crypto.DigestStream`: the SHA-256 customers see is that of what they
  download. An unfinished upload is in `STATE` `images/uploads/<id>.json` until it is aborted (R2 drops
  its parts after 7 days).
- **Downloads**: images.gocontroll.tech writes an empty object per download under `downloads/<yyyy>/<mm>/`
  with who (the e-mail address that opened the sign-in link), what and the country in its custom
  metadata; the Images tab lists this month's and last month's (one listing per month, no reads), at
  most 200. They are kept 13 months: an R2 lifecycle rule on `downloads/` ([`images/README.md`](images/README.md)).
- **Counts** (`src/images-stats.ts`): per release in all, this month and last month; per month the
  downloads, the number of different addresses and the countries. Every finished month is summed once
  from the log into `STATE` `images/stats/<yyyy-mm>.json`, **without addresses**, and kept, so the counts
  outlive the 13-month log; the month under way is counted live. Stored by the daily cron and when
  someone looks (at most 6 months per run), an hour after the month ended. A download counts when a file
  starts (not a resume or a later chunk).
- **Customer link**: *Copy link* next to a file of a published release gives
  `https://images.gocontroll.tech/download/<path>`: it asks a customer to sign in first, then shows that
  file and starts it.
- **The sign-in mail** (`src/images-mail.ts`): the download site binds this Worker's RPC entrypoint
  **`ImagesMail`** (`export { ImagesMail }` in `src/index.ts`). `sendAccessLink({ email, link, file? })`
  mails one fixed message in the house style (logo inline from `public/pub/logo.png`) through Microsoft
  Graph from `MAIL_FROM` (noreply@gocontroll.com), Reply-To `IMAGES_MAIL_REPLY_TO` (info@gocontroll.com),
  only to that one address (`normaliseEmail`), only with a link `<IMAGES_URL>/access?t=<LINK_TOKEN_RE>`
  and a file name; anything else is refused before Microsoft is asked. Answers `{ ok }` or
  `{ ok: false, error }`, never throws; the log names the address's domain only. Graph as in Hours and
  the Configurator (`src/mail/graph.ts`, a copy of the Configurator's): `MS365_TENANT_ID`,
  `MS365_CLIENT_ID`, `MS365_CLIENT_SECRET` (Secrets Store, shared with Hours, the Configurator and
  Finance). The abuse checks (Turnstile, a rate limit per IP, 5 links per address per hour) are the
  download site's, before it calls.

The download site is the Worker **`gocontroll-images`** in [`images/`](images/README.md): no Cloudflare
Access; customers type their e-mail address (Turnstile), get a link by mail, and opening it sets a
signed session cookie for 7 days (`TURNSTILE_SITE_KEY` empty = 503 for everything). It reads
`manifest.json` and the files it names, and binds this bucket, `MAIL` (`ImagesMail` only), a rate limit
and two secrets of its own (`IMAGES_SESSION_KEY`, `IMAGES_TURNSTILE_SECRET`); no Microsoft 365 secret.

### Applications, settings and the controller type

An application is a folder: what the bucket holds under `<APP_ID>/`, a public key, or settings
in `STATE` (`folders/<APP_ID>.json`). Any of the three makes it show on Applications and gives it a
page.

- **New application** (`POST /api/folders`): only settings (customer, controller, who and
  when; for S1 also the distribution URL its first release gets); nothing in the bucket until its
  first release. 409 when the App ID has objects, a public key or settings already. S1 App IDs follow
  the publishing rules; Linux ones (M1, L4, HMI1) `^[a-z0-9][a-z0-9._-]*$`, at most 64
  characters (the CI config's pattern), without a distribution URL.
- **Settings** (`PUT /api/folders/:appId/settings`): customer and controller by hand; a field
  left out stays, `null` goes back to the derived value.
- **Controller type**, first that applies: set by hand (`S1`, `M1`, `L4`, `HMI1`); an S1 manifest
  (`binaries`) means `S1`; the most common `controller_series.controller_type` of the controllers
  on that App ID in gocontroll-db, without its `Moduline ` prefix (so it can also be, say, `M2`),
  where a Linux manifest leaves the S1 controllers out (one App ID can have both); else none.
  The API gives `controller` and `controllerSource` (`manual`, `manifest`, `controllers` or
  `null`) next to `kind` (`s1`, `linux`, `unknown`: what the manifest is). Without a manifest a
  folder counts as `s1` when its settings say S1 (or when it has a public key and no controller
  set: signing is for S1), and as `linux` when they say M1, L4 or HMI1 (a Linux application can
  hold a public key too, for provisioning).

### Deleting a folder

`DELETE /api/folders/:appId` with `{ confirm: "<APP_ID exactly>", reason: "<at least 10
characters>", acknowledgeControllers }` is the **only** path that removes objects from the
bucket (`src/delete.ts`). Refused without the exact App ID (400, `confirm`), without a reason
(400, `reason`), and while gocontroll-db has controllers on that App ID unless
`acknowledgeControllers` is true (409 with `controllers`): their cloud updates stop once the
folder is gone.

- Every object under `<APP_ID>/` (S1 containers, Linux tarballs and version manifests alike) is
  first **copied** to `STATE` `deleted/<APP_ID>/<ISO timestamp of the first call>/<original key>`
  (body, content type and custom metadata, plus `archived-etag` and `archived-uploaded`), its size
  checked, and only then deleted.
- **The manifest goes first**, alone: no client ever reads a manifest that points at deleted
  binaries.
- At most 200 objects per call; the answer `{ done, deleted, remaining, archive }` says whether to
  call again. An unfinished delete is kept in `deleting/<APP_ID>.json` (archive timestamp, who,
  why, progress), so a repeat, or a retry after a failure, continues in the same archive; the
  folder page shows it (`deleting`), and publishing into it is refused meanwhile.
- When the bucket holds nothing more, the folder settings move to the archive
  (`folder-settings.json`), the record goes and the log gets `delete-folder` (who, why, objects,
  bytes, controllers, archive).
- **The public key stays** (`keys/<APP_ID>.json`): controllers in the field carry it, and a
  folder made again under that App ID is signed with the same key pair.

**Restoring a deleted folder** (by hand, with an account that may write both buckets): the
`delete-folder` entry in `log/…` names the archive and how many objects it holds; list them in
the dashboard (R2 → `gocontroll-deploy-state` → `deleted/<APP_ID>/<timestamp>/`). Put back every
object **except the manifest** first, then the manifest last, so no client reads a manifest
before its binaries are there:

```sh
A=deleted/<APP_ID>/<timestamp>
npx wrangler r2 object get "gocontroll-deploy-state/$A/<APP_ID>/<file>" --remote --file=<file>
npx wrangler r2 object put "gocontroll-deploy/<APP_ID>/<file>" --remote --file=<file> --content-type=application/octet-stream
# … every binary / tarball, then last:
npx wrangler r2 object get "gocontroll-deploy-state/$A/<APP_ID>/manifest.json" --remote --file=manifest.json
npx wrangler r2 object put "gocontroll-deploy/<APP_ID>/manifest.json" --remote --file=manifest.json --content-type=application/json
# the settings (customer, controller), if there were any:
npx wrangler r2 object get "gocontroll-deploy-state/$A/folder-settings.json" --remote --file=folder-settings.json
npx wrangler r2 object put "gocontroll-deploy-state/folders/<APP_ID>.json" --remote --file=folder-settings.json --content-type=application/json
```

Settings put back by hand carry no index metadata; Deploy then reads the object itself, so
they show as before. The archive stays where it is.

## Data

### No D1 of its own: the STATE bucket

Deploy's own state is JSON in the private R2 bucket **`gocontroll-deploy-state`** (binding
`STATE`; no public access, no custom domain), written only by this Worker (`src/state.ts`). When
Deploy was made (2026-10-21) the account was at the Free-plan D1 limit; JSON objects in R2 are
enough for this data, so it stays there.

| Key | What |
|---|---|
| `keys/<APP_ID>.json` | The public key of an application: `app_id`, `public_key` (130 hex, upper case), `source`, `created_at`, `created_by`. Since 0.7.0 `source` is `attached` and there is nothing else. A key made in the Worker before 0.7.0 (`source` generated / imported) also holds `sealed_private_key` (`v1.<iv>.<ciphertext+tag>`), kept as it is and opened by nothing ([Signing keys](#signing-keys)). Kept when the folder is deleted. |
| `keys-retired/<APP_ID>/<timestamp>.json` | A key that was replaced, with who replaced it when. Never deleted. |
| `folders/<APP_ID>.json` | Folder settings: `customer_id` and `controller` set by hand, `distribution_url` (an S1 application made here, for its first release), `package` (a Linux application's package definition), `created_at` / `created_by`, `updated_at` / `updated_by`. Customer, controller and URL are also in the object's custom metadata (marked `index`), so the overview needs one listing. |
| `log/<yyyy>/<mm>/<timestamp>-<APP_ID>-<version or action>.json` | One entry per publish, sign, key action (`key-attach`, `key-replace` with the previous public key; `key-generate` and `key-import` until 0.6.1), `publish-linux`, `create-folder`, `settings`, `package`, `distribution`, `min-version` (0.14.x only) and `withdraw` / `restore` (with `latest`, `previous_latest` and the manifest as it was: `previous_manifest`), `delete-folder`, `publish-firmware` (App ID `module-<hw_id>`: the file, date, changelog, source, and both manifests as they were before) and `images-*` (App ID `image-<product>`: create, update, upload, abort, remove-file, publish, withdraw, delete): action, App ID, version, actor, time, signed, replaced, payload SHA-256, size, description; a publish also its URL, the previous `latest`, the previous manifest and where a replaced binary went; a delete its reason, objects, bytes, controllers and archive. |
| `replaced/<APP_ID>/<APP_ID>-<version>/<timestamp>.bin` | A binary a publish overwrote. |
| `replaced/<APP_ID>/v<version>/<timestamp>/update.tar.gz`, `…/manifest.json` | A Linux release a publish replaced. |
| `deleted/<APP_ID>/<timestamp>/<original key>` | Every object of a deleted folder, plus its `folder-settings.json` ([Deleting a folder](#deleting-a-folder)). |
| `deleting/<APP_ID>.json` | A delete under way: archive timestamp, actor, reason, progress. Gone when it is done. |
| `downloads/<yyyy-mm-dd>.json` | Download counts of a finished UTC day ([Download counts](#download-counts)). |
| `firmware-log/<hw_id>/<version>.json` | Who published that module firmware from Deploy, when, its SHA-256, and the repository, branch, commit and tag it came from (also in the custom metadata, for the overview's one listing). None for a version the CI published (until 2026-10-29). |
| `images/releases/<key>.json` | A release for images.gocontroll.tech; `<key>` = `<product>/<id>`, its folder `images/<key>/` (new: `moduline-hmi1/<12 hex>`; before 0.11.0 the folder it had, `moduline-hmi1/AV101_6.12.87`): controller, type, version (labels), release date, notes, files (name, path, size, SHA-256, role, platform, who uploaded it when), `draft`/`published`, who made, changed and published it when. |
| `images/uploads/<id>.json` | An upload to `gocontroll-images` under way: R2 upload ID, object key, size, part size and count, who started it. Gone once completed or aborted. |
| `images/stats/<yyyy-mm>.json` | The downloads of a finished month on images.gocontroll.tech: in all, different addresses (a number), per release, per file, per country. No e-mail address. Kept after the download log expires. |
| `cache/firmware-repos.json` | The last answer of the admin tool `firmware_repos`, used for 5 minutes; `attention` reads it too, to name the module repositories with commits after their last publish without asking GitHub ([Admin API](#admin-api)). Not in the backup. |

Read it with `npx wrangler r2 object get gocontroll-deploy-state/<key> --remote --file=-`.

### gocontroll-business and gocontroll-db (read only)

- **`gocontroll-business`** (schema owner GOcontroll-Hours): `customers` (id, name) for the
  picker and the names, `projects` (id, customer_id) for the customer of a project.
- **`gocontroll-db`** (schema owner GOcontroll-Database, `schema.sql`): of `controllers` only
  `client_id`, `project_id`, `app_id`, `app_version`, `app_uptodate`, `distribution_url`,
  `online`, `last_online`, `controller_series_id` (and `COUNT(*)`), joined to
  `controller_series(id, controller_type)` for the controller type, and
  `project_provisioning(project_id, app_id)`. Never a secret column or table
  (`controller_tunnels`, `app_settings`).

`test/readonly-db.test.ts` runs every flow with recording bindings and fails on any statement
that is not such a SELECT or names a table or column outside these, and scans `src/` for
anything but SELECT literals on the two bindings. Both bindings have `migrations_dir = "no-migrations-here"`, a folder that does not
exist, so no migration can be applied to them from this repo. `test/fixtures/business` (Hours
`0001_init.sql`) and `test/fixtures/moduline` (excerpts of `schema.sql`: controllers,
project_provisioning, controller_series, and the tunnel table to prove it is never read) are
pinned copies for the test and local databases only.

**Customer of a folder**, first that applies: assigned by hand in Deploy; else the most common
`client_id` of the controllers that report the App ID; else the customer of a project whose
provisioning names the App ID. **Up to date**: controllers on the folder's `latest` (or, without
a latest, those with `app_uptodate = 1`).

## Signing keys

- One ECDSA P-256 key pair per S1 App ID. The private key is the 32-byte scalar, the public key the
  65-byte point `04 || X || Y` as 130 hex characters (`code-signing-local.md`, the formats of
  `GOcontroll-Deployment-Tool/tools/keys.py`).
- **Deploy keeps no private key** (since 0.7.0). The **Key generator** makes the pair in the
  browser (`public/js/signing.js` `generateKeyPair`, WebCrypto) and shows it once: the public key,
  the private key as base64 (the CI pipeline's `FW_PRIVATE_KEY_B64`) and as PKCS#8 PEM, and two
  downloads, `<APP_ID>-signing-key.pem` and `<APP_ID>-signing-key.pub` (the hex and a newline): the
  files `s1_ble.py keygen --out <APP_ID>-signing-key.pem` writes. The colleague stores the private
  key in 1Password (the `.pem` as a document, or the base64 value), or as `private_key` in the
  application's `.cred` file for the Deployment Tool.
- **The public key is kept with the application** (`STATE` `keys/<APP_ID>.json`, `PUT
  /api/folders/:appId/key`): on its page to copy or download as `.pub`, and on Applications next
  to the App ID, for provisioning a controller (Deployment Tool → Configuration). It is attached
  from the key pair window (only once *I have stored the private key* is ticked), from the Key
  generator page afterwards, or on the application's page: a new pair, or a public key there is
  already (pasted, a `.pub` file, `public_key` of `deploy/metadata.json`, or the key the signed
  releases of that application carry). The Worker checks that it is a point on P-256. A Linux
  application can hold one too (for provisioning; nothing Linux is signed).
- **Signing** (`src/release.ts`, `public/js/release.js`): for an application with a public key,
  New release asks for the private key (pasted, or a `.pem`, base64 or `.cred` file, read with
  `readPrivateKey` as `keys.py load_private_key()` reads it). The page checks at once that it belongs
  to the public key (`signerFor`: a signature over random bytes must verify against the public key;
  a key that does not belong is refused with "does not belong to the public key of …" before
  anything is sent). On Publish or *Download signed file instead*, the page asks the Worker for the
  scope (`POST /api/sign/scope`: the signed header's common body + the public key, built by
  `src/goco.ts` `signedScope` from the payload's size, raw size and SHA-256, or from the header of
  an unsigned container), signs scope + payload (`signScope`, raw R || S) and sends the 64-byte
  `signature` with the upload. The Worker builds the scope again from what was uploaded, puts the
  header together (`headerWithSignature`) and refuses it unless the signature verifies against the
  application's public key (422, `signature`), before anything is written. `src/goco.ts` stays the
  only producer of the container; the private key never leaves the browser, and a request that
  carries one is refused unread (400, `privateKey`).
- **Replacing a public key** asks for the App ID as confirmation: controllers that carry the old
  public key refuse firmware signed with the new one. The old key moves to `keys-retired/`, never
  deleted.
- **Deleting a folder keeps its public key**: controllers in the field carry it, and a folder made
  again under that App ID is signed with the same pair.
- **Keys made before 0.7.0.** Until 0.6.1 a key generated or imported here was kept with its private
  key sealed: AES-256-GCM under the key-encryption key **`DEPLOY_SIGNING_KEYS_KEY`** (Secrets Store,
  binding `SIGNING_KEYS_KEY`), AAD `deploy-key:<APP_ID>` (format in `src/keys.ts`). Those objects stay
  as they are, the binding stays, `/api/health` still says whether the KEK is readable
  (`signingKeys`); nothing opens them any more. Their public key is the application's public key,
  and signing for them, too, asks for the private key (the backup shown when the key was made). The
  API says only that a sealed copy exists (`sealedPrivateKey`), never more. Whether to export them
  once (to 1Password) or keep them as a fallback is the owner's decision; until then: do not delete
  them and do not change `DEPLOY_SIGNING_KEYS_KEY` (rotating it needs a re-seal path that does not
  exist). Stand 2026-10-29: one such key, `gocontroll-application` (generated 2026-10-29 06:51 UTC).

## Download counts

Counts come from Cloudflare's GraphQL Analytics API (`httpRequestsAdaptiveGroups`) for the
hosts in `DOWNLOAD_HOSTS`, per zone (`gocontroll.com`, `gocontroll.tech`), per UTC day (`DOWNLOAD_HOSTS`
keeps `deploy.gocontroll.com` after its removal on 2026-12-04, for the counts of the days before; it
serves nothing since): a
**download** is a GET of a `.bin` answered 200, a **header read** a 206 on a `.bin` (a client
reading the header with a range), a **manifest read** a GET of `manifest.json` answered 200 or
304. They are Cloudflare's sample-based estimates: approximate. Cloudflare keeps these data only
briefly, so a finished day is stored in `STATE` (`downloads/<day>.json`) by a daily cron
(`17 2 * * *`, 02:17 UTC, `scheduled()` in `src/index.ts`) and the first time someone looks,
whichever comes first: at most 7 missing days per run or request, newest first. Without the
token the cron does nothing. A day the API refuses as too old is stored as unavailable; today
is always live. A day without counts comes back with `null`s and `unavailable: true` or
`pending: true` (not fetched yet). A release's count is the sum over the days of the window.

**Turning it on** (not done yet):

1. Cloudflare dashboard → My Profile → API Tokens → *Create Custom Token*: permissions
   **Zone → Analytics → Read** and **Zone → Zone → Read**; zone resources: the specific zones
   **`gocontroll.com`** and **`gocontroll.tech`**. Nothing else.
2. Secrets Store → `default_secrets_store` → *Create secret*: name **`DEPLOY_CF_API_TOKEN`**,
   scope *Workers*, the token as value.
3. In `wrangler.toml`, uncomment the binding (deploying with it before the secret exists fails):

   ```toml
   [[secrets_store_secrets]]
   binding = "CF_API_TOKEN"
   store_id = "33801ac6937549ae8f6f92169586a707"
   secret_name = "DEPLOY_CF_API_TOKEN"
   ```

4. `npm run deploy`; `/api/health` then says `"downloads": true`, and the overview shows counts.

Without the binding every answer says `configured: false` and no call is made.

## Admin API

`src/admin-api.ts` is the Deploy side of the admin contract (Knowledge Base document `intranet-admin-api-export-and-connector`,
domains `deploy` and `deploy-releases`, scopes of the same names): the RPC entrypoint `AdminApi` (`export { AdminApi }` in `src/index.ts`) gives the
hub's admin Worker `gocontroll-admin` the tools of the MCP connector (on the Hub connector for who may open Deploy, CF_Deploy, and for CF_Admin) and the backup (the hub's *Export*, CF_Admin only).
There is no route: only a Worker in the account with a service binding reaches it. `src/lib/admin-contract.ts` is a
copy of the canonical helper; a fix belongs there first.

| Tool | Kind | What it returns |
|---|---|---|
| `applications` | read | every S1 and Linux application: customer, controller type, latest version, releases, last upload, controllers (total, online, up to date), `manifest_error` when `manifest.json` cannot be read; totals with `s1_without_key`; whether there is a public key, never the key (filter `has_public_key`) |
| `application` | read | one application: releases with date, description (cut to 300 characters, since 0.21.0), size, signature, `withdrawn` and `installable` (not withdrawn); for S1 `manifest_latest` when the manifest's own `latest` is another; controllers per version and per host they report (`controllers.hosts: [{ host, count }]`, the host name only, since 0.21.0); downloads of the last 30 days where counted. `latest` (here and in `applications` and `rollout`) is the newest installable release |
| `rollout` | read | per application how many controllers are behind the latest release, on which versions, from which distribution hosts (`hosts: [{ host, count }]`: of `controllers.distribution_url` only the host name, `unknown` when it is no URL; until 0.21.0 the field was `url` and held the whole URL) and its `customer { relation_id, name }`; totals per host (`host`, `controllers`, `behind`, `applications`) and `controllers_without_host`. `host` (a host name or URL) keeps only the controllers on that host; `all` adds the applications that are up to date. Up to date = exactly the latest release; Moduline's `updates_pending` counts a newer version as up to date, the description says so |
| `module_firmware` | read | every module: hardware version, `latest_firmware`, newest release, who published it (an address, or `CI`) |
| `module_firmware_releases` | read | the history of one module, newest version first: date, changelog cut to 300 characters, who, repository and commit; `limit` (default 50), `total`, `truncated` |
| `firmware_repos` | read | commits on GitHub after the last firmware published from Deploy, per module repository (`configured: false` without a token). It asks GitHub at most every 5 minutes (`cache/firmware-repos.json` in STATE, `checked_at` says when): two or three calls per repository on the token that tags and releases need too, so a loop must not use up the hourly quota. Only versions published from Deploy name a commit, so this is empty until the first one |
| `images` | read | per controller or type the latest published image: date, files, size, complete image or not, downloads; drafts |
| `image_downloads` | read | downloads per month, per country and per release, the number of different addresses; numbers only |
| `application_downloads` | read | S1 downloads per application and file over at most 30 days, Cloudflare's estimate (`configured: false` without `DEPLOY_CF_API_TOKEN`) |
| `recent_publications` | read | the audit log, newest first: what was published, moved, withdrawn or restored (and, in the log of 0.14.x, Earlier versions changed: `min-version`, with `min_version`) or deleted, and by whom (`all`: every action); `via: "suite"` on what was done from the Suite (RPC `SuiteRelease`), since 0.21.0; at most the newest 300 entries of a period are read |
| `attention` | read | an unfinished delete; an application whose `manifest.json` cannot be read, so its controllers cannot update (`high`, with `app_id`; the sentence is `readManifest`'s, never text from the file); an S1 application on a host that is not (any more) one of `DISTRIBUTION_URLS` (`high`, with `app_id`: what its page shows as an error, nothing can be published into it and its controllers cannot download; since 0.21.0) and the controllers that still report a host of `RETIRED_DISTRIBUTION_URLS` (`medium`, per host a count and the App IDs; since 0.21.0); an S1 manifest whose `latest` is not its newest release that is not withdrawn (`medium`, with `app_id`: left by a writer of before the policy); firmware or image manifests that cannot be read or do not agree, a published image outside the catalogue, unfinished uploads, old drafts, controllers behind, module repositories with commits after their last publish (`low`, only from `cache/firmware-repos.json`, with when it was checked), sealed keys of before 0.7.0, missing tokens; no external call |
| `customer` | read | the applications of a relation (`relation_id`: `relations.id`, `crm_search_relations` finds it), or `{ none: true }` |
| `activity` | read | what happened in a period (default today), newest first, from the audit log: S1 and Linux releases, S1 releases withdrawn or restored (`s1_release_withdrawn`, `s1_release_restored`; `version_policy_changed` for Earlier versions in the log of 0.14.x), module firmware and GitHub releases, signing, images published or withdrawn, host moves, applications created, changed (customer, controller, package, public key) or deleted, each with who (and *from the Suite* when the log line says `via: "suite"`, since 0.21.0); the same event twice in a row is one item with `count`. Image drafts and uploads are left out, and so are release descriptions and the reason of a delete. The connector does not show it as a tool of its own: only `hub_activity` asks for it |

- **No action**: publishing, signing and deleting stay with a colleague on the page.
- **Never in a tool result**: a private key, a sealed key, a public key's hex, a token, a customer's e-mail address, the
  local path of a repository, and (since 0.21.0) the distribution URL a controller reports: it can carry a user, a path or
  a key, so only its host name leaves (`hostTotals`), as Moduline's own tools do. The `distribution_url` of an application
  is the base a colleague chose in Deploy and stays. The tools build every result field by field; `image_downloads` reads
  `src/images-stats.ts`, which keeps numbers only, and no tool calls `imagesOverview`, which holds addresses
  (`imageReleases` is that function without them). `test/admin-api.test.ts` puts a recognisable value in each of these
  and runs every tool.
- **Customer of an application**: as on the Applications page, so through `customerNames`, which reads the view
  `customers` (the read model of a customer in `gocontroll-business`; it stays, read only since CRM 0.18.0).
- **Backup**, two scopes, each a domain of the hub's *Export* (since 0.20.0, wish of the user 2026-12-20: every bucket of
  Deploy is in a backup). Neither has a database (`exportRows` is an `AdminError`).
- **Scope `deploy`** (domain *Deploy*): store `gocontroll-deploy-state`, whole:
  keys, retired keys, folder settings, audit log, download counts, firmware log, image release records, monthly image
  stats, and the archives `replaced/` and `deleted/`, the only copy of a replaced or deleted release. Each file comes
  with its R2 metadata (`meta`, since 0.19.1 for the hub's backup 2.1.0): the firmware log and the settings index of
  `folders/` live in custom metadata. The sealed keys of
  before 0.7.0 go along as ciphertext: useless without `DEPLOY_SIGNING_KEYS_KEY` in the Secrets Store. **Left out**:
  `images/uploads/` (uploads under way, which R2 drops after 7 days and which cannot go on after a restore) and `cache/`
  (the last answer of GitHub). And the download log of images.gocontroll.tech, `downloads/` of `gocontroll-images` (store
  `gocontroll-images`, only that prefix: `downloadLog` in `src/admin-api.ts`): an empty object per download whose custom
  metadata is the download, with the customer's e-mail address. It is kept 13 months in R2 (lifecycle rule); a backup keeps
  it as long as the zip is kept. Its monthly counts without addresses (`images/stats/`) are in the state bucket.
- **Scope `deploy-releases`** (domain *Deploy releases*, since 0.20.0): what is published, whole, with the metadata of every
  file: `gocontroll-deploy` (S1 binaries and their manifests, the go-deploy packages, the apt repositories of the Suite's
  Linux projects under `<APP_ID>/apt/`), `gocontroll-firmware` (module firmware and its manifests) and `gocontroll-images`
  (the images for customers and their `manifest.json`; several GB, an image is 0.5 to 0.7 GB). **Left out**: `downloads/`
  (in the scope `deploy`) and `access-mails/` (the counter of links per address per hour, gone within a day). A scope of its
  own so that an export can take the state without the gigabytes. Restoring the buckets: README.txt of the zip
  (`wrangler r2 object put`, and the metadata with `aws s3api put-object --metadata`).

**A new database, bucket or KV namespace** in `wrangler.toml` fails `test/admin-api.test.ts` until it is in the scope, named in `skipped` with a reason, or, for a database of another domain that this Worker only reads, listed in the test with the scope that backs it up (`vitest.config.ts` hands the names to the test).

## Development

```sh
npm install
cp .dev.vars.example .dev.vars   # DEV_USER_* stands in for the Access token, on localhost only
npm run db:setup:local           # local D1s from the pinned schemas in test/fixtures
npm run dev                      # http://localhost:8787 (local R2 buckets: nothing reaches the real bucket)
curl localhost:8787/api/health   # {"ok":true,"version":…,"signingKeys":false,"downloads":false} (signingKeys: the KEK of the keys sealed before 0.7.0 is readable)
npm test                         # vitest in the Workers runtime; Cloudflare's API mocked
npm run typecheck                # strict TS for the Worker, JSDoc-checked JS for public/js
npm run fixtures:goco            # only when the container format changes (needs Python + cryptography)
npm run fixtures:linux           # only when upload-r2.py changes (the skill next to GOcontroll-Team)
npm run fixtures:tar             # only when build-package.py or public/js/package.js changes
npm run fixtures:firmware        # publish_firmware.py is retired: only with the script back from Module-4-20mA's history (Module firmware)
npm run fixtures:git             # only when public/js/git.js needs other repository shapes (needs git)
npm run test:images              # the tests of images.gocontroll.tech (part of npm test)
```

`.dev.vars` needs `DEPLOY_GROUPS` and `DEV_USER_GROUPS` with the same value (or every request
gets 403). Locally `SIGNING_KEYS_KEY` reads wrangler's local Secrets Store (see
`.dev.vars.example` to give it a throwaway value). `vitest.config.ts` pins the test bindings, so a
developer's `.dev.vars` never changes what the tests see; `test/setup.ts` puts a fixed test KEK in
Miniflare's local store, so the tests go through the real binding. GitHub Actions
(`.github/workflows/ci.yml`) runs the typecheck and the tests on every push to `main` and on
every pull request.

### API

All `/api/*` need the Access token and `DEPLOY_GROUPS`. Errors are `{ "error": "…", "field"?: "…" }`
(`field`: `appId`, `version`, `description`, `file`, `tarball`, `manifest`, `files.<n>.<name>`,
`publicKey`, `signature`, `privateKey` (a private key sent: refused unread), `distributionUrl`, `minVersion`, `withdrawn`, `confirm`,
`customerId`, `controller`, `reason`, `acknowledgeControllers`, `days`) with
400/403/404/409/410/413/415/422/500/503.

| Method | Path | |
|---|---|---|
| GET | `/api/me` | Signed-in colleague: email, name, groups (object IDs and names, to look an ID up) |
| GET | `/api/health` | `{ ok, version, signingKeys, downloads }`: whether the KEK and the API token are readable |
| GET | `/api/overview` | Every folder (kind s1/linux/unknown, `controller` + `controllerSource`, latest (S1: the newest installable release, the newest that is not withdrawn), `manifestLatest` (S1: the manifest's own `latest` when that is another, else null), releases, bytes, last upload, distribution URL, `hasKey` and `publicKey`, `inBucket`, customer, controllers, `manifestError`: why `manifest.json` cannot be read, or null), the customers with their folders, totals, `distributionUrls`, download totals of 7 and 30 days |
| GET | `/api/folders/:appId` | One folder: kind, controller, customer, `key` (as `GET …/key`); `latest` and `manifestLatest` as in the overview, `minVersion` (null: only the newest is installable); releases with `withdrawn` and `installable`, their stored header (range read), `keyMatches`, `digestMatches`, size, upload time and downloads; Linux versions; objects the manifest does not name; `objects: { count, bytes }`; `deleting` (an unfinished delete, or null); for a Linux application `package`, `packageSource`, and `latestVersionManifest` (the parsed version manifest of the latest release) or `latestVersionManifestError`; controllers per version and per distribution URL; `distributionUrls` (the bucket's hosts); downloads per day. 404 when nothing exists for it |
| POST | `/api/folders` | `{ appId, customerId, controller: "S1" \| "M1" \| "L4" \| "HMI1", distributionUrl }` (no `distributionUrl` for Linux) → 201 `{ appId }`: a new application (settings only). 422 (`distributionUrl`) for a host outside `DISTRIBUTION_URLS` (since 2026-12-04 only `https://deploy.gocontroll.tech`); 409 when it exists |
| PUT | `/api/folders/:appId/distribution` | `{ distributionUrl }` (one of `DISTRIBUTION_URLS`) → `{ appId, distributionUrl, previous, moved }`: every URL of an S1 manifest on that host ([Moving to another distribution host](#moving-to-another-distribution-host)); a folder without releases: its settings. A URL on a retired host (`RETIRED_DISTRIBUTION_URLS`) moves like any other. 422 for the host it is on, a retired host as the new one, a host or URL outside the bucket's, a Linux folder; 409 when the manifest changed meanwhile |
| PUT | `/api/folders/:appId/min-version` | 410 since 0.15.0, the body unread and the manifest untouched: *Earlier versions* is gone ([Which versions can be installed](#which-versions-can-be-installed)) |
| PUT | `/api/folders/:appId/releases/:version/withdrawn` | `{ withdrawn: true \| false }` → `{ appId, latest, previousLatest, withdrawn, installable }` (newest first): withdraw a release of an S1 application (never offered or installed) or restore it (the flag removed), one write of its manifest; `latest` follows. 422 for the only release that is not withdrawn, a release withdrawn already (or not withdrawn, to restore), a Linux folder or a manifest that cannot be read; 404 for a version that is not a release or without a manifest; 409 when the manifest changed meanwhile or the folder is being deleted |
| PUT | `/api/folders/:appId/package` | A Linux application's package definition `{ owner?, group?, files: [ { name, destination, mode, owner?, group? } ], post_install?: { mode: "none" } \| { mode: "services", services } \| { mode: "script", script } }` → `{ package, packageSource: "manual" }` |
| POST | `/api/linux-releases` | multipart `appId`, `version`, `description`, `replace`, `tarball` (gzip, ≤ 100 MB), `manifest` (the version manifest, text or file) → `{ tarballKey, manifestKey, rootManifestKey, version, released, sha256, sizeBytes, previousLatest, latestVersion, replaced }` |
| GET | `/api/folders/:appId/versions/:version/tarball` | The stored package of a Linux release (`application/gzip`, `private, no-store`) |
| PUT | `/api/folders/:appId/settings` | `{ customerId?: number \| null, controller?: "S1" \| "M1" \| "L4" \| "HMI1" \| null }` (absent: unchanged, null: derived) → `{ customer, controller, controllerSource }` |
| PUT | `/api/folders/:appId/customer` | `{ customerId: number \| null }` → `{ customer }` (the milestone-1 call; same as settings with the customer only) |
| DELETE | `/api/folders/:appId` | `{ confirm, reason, acknowledgeControllers }` → `{ done, deleted, remaining, archive }`; repeat until `done` ([Deleting a folder](#deleting-a-folder)) |
| GET | `/api/customers` | `[ { id, name } ]` from gocontroll-business, for the picker |
| GET | `/api/folders/:appId/key` | `{ publicKey, source: "attached" \| "generated" \| "imported", createdAt, createdBy, sealedPrivateKey }` (`sealedPrivateKey`: a key of before 0.7.0 whose private key Deploy holds sealed; never the sealed value), or 404 |
| PUT | `/api/folders/:appId/key` | `{ publicKey }` (130 hex, a point on P-256), with `{ replace: true, confirm: "<APP_ID>" }` when there is one (else 409; the same key: 422) → the key as `GET`. An existing folder (S1 or Linux), or a new S1 App ID. A body with `privateKey`: 400, nothing stored |
| POST | `/api/folders/:appId/key` | 410: generating and importing in the Worker ended with 0.7.0 (the body is not read) |
| POST | `/api/sign/scope` | `{ appId, version, payload: { size, rawSize, sha256 } }` or `{ appId, version, containerHeader }` (base64 of the first ≤ 211 bytes of an unsigned container) → `{ appId, version, publicKey, scope, payloadOffset }`: the bytes to sign (base64), followed by the payload from `payloadOffset`. 422 without a public key, for a Linux application, for a container of another App ID or version, or one signed already |
| POST | `/api/sign` | multipart `appId`, `version`, `signature` (base64, 64 bytes), and `payload` (zlib) + `rawSize`, or `container` → the signed container as a download `<APP_ID>-<version>.bin`; nothing goes into the bucket. A container signed with the application's key already needs no signature (it comes back as it is) |
| POST | `/api/releases` | multipart `appId`, `version`, `description`, `replace`, `distributionUrl` (new folder only), `signature` (an application with a public key), and `payload` + `rawSize` or `container` → `{ binaryKey, binaryUrl, manifestKey, version, releaseDate, latest, previousLatest, replaced, latestMovedBack, withdrawnCleared, installable, minVersion, signed }` (`latest`: the newest release that is not withdrawn, not always this version) |
| GET | `/api/firmware` | `{ github: { configured, repos }, updated, modules: [ { id, name, hardwareVersion, latest, releases: [ { version, file, date, sha256, changelog, publishedBy: { email, at, source } \| null } ], error? } ], manifestError?, firmwareUrl, moduleTypeNames }` |
| GET | `/api/firmware/github?repo=owner/name[&commit=<sha>&branch=<name>]` | `{ configured, allowed, readable, canPush, error, sync, syncError }`: whether Deploy can tag and release there (one read on GitHub; the page shows it next to the repository). With `commit` (HEAD of the chosen clone; `branch` omitted = the default branch) also `sync` = `{ branch, head: { sha, date, subject } \| null, state: "up-to-date" \| "github-newer" \| "local-newer" \| "diverged" \| "not-on-github" \| "no-branch", githubNewer, localNewer }` (two more reads at most: the branch, then the comparison), or `syncError` with the reason; 400 for a commit that is not a full id |
| POST | `/api/firmware/releases` | `{ repo: "GOcontroll/Module-…", commit, version, files: [ { file, path } ], replaceTag? }` → `{ repo, tag, tagState: "created" \| "kept" \| "replaced", tagUrl, releaseUrl, releaseState, assets, safetyNet }`; 409 `field: "files" \| "commit" \| "version"`, or `conflict: "tag"` with `existingMessage`/`existingCommit`; 403 repository not in `GITHUB_REPOS`; 503 without a token ([GitHub releases](#github-releases)) |
| POST | `/api/firmware` | multipart `file` (`<a>-<b>-<c>-<d>-<x>-<y>-<z>.srec`, LF, ≤ 4 MB), `released` (YYYY-MM-DD), `changelog` (≤ 2000), `module_name` (a new hardware ID), `replace` (`true`: write the entry of a published version again, same file), `dry_run` (`true`: write nothing), `source` (JSON `{ repo, branch, commit, tag, path, pushed }`) → `{ dryRun, hwId, version, file, url, sha256, date, changelog, moduleName, latest, latestBefore, objectWritten, replacedRelease, newModule, moduleManifest }`; 409 with `conflict: "release"` (published; *replace*) or `"file"` (other bytes: never) |
| GET | `/api/images` | `{ releases: [ … + key, folder, inCatalogue ], uploads (+ release: its key), downloads: [ { at, email, path, product, version, country } ], stats: { month, months: [ { month, downloads, addresses, releases, files, countries, final } ], releases: [ { release, total, thisMonth, lastMonth } ], total, error? }, catalogueError?, publicUrl, limits: { partSize, maxFileSize } }` |
| POST | `/api/images/releases` | `{ controller: "L4" \| "M1" \| "HMI1", type?, version, released, notes }` → 201, the draft with its `key` and `folder`; 409 (`field: "version"`) when the controller has a release with that type and version, or (`field: "type"`) when it has this type written differently; 400 `type` for a type that is none |
| PATCH | `/api/images/releases/:product/:id` | `{ released, notes, type?, version? }` (left out: as they are; never the controller) → the release; a published one is updated in `manifest.json` too (same folder and files); 409 as for POST. `:product/:id` is the release's key |
| DELETE | `/api/images/releases/:product/:id` | A draft, with its files and unfinished uploads |
| POST | `/api/images/releases/:product/:id/publish` · `/withdraw` | Into / out of `manifest.json`; 409 when it has a newer format than Deploy knows |
| POST | `/api/images/releases/:product/:id/files` | `{ name, size, role: "package" \| "rootfs" \| "kernel" \| "bootloader" \| "devicetree" \| "script" \| "docs" \| "other", platform }` → 201 `{ id, partSize, parts }` (a draft only) |
| DELETE | `/api/images/releases/:product/:id/files/:name` | A file of a draft, from the bucket too |
| PUT | `/api/images/uploads/:id/parts/:n` | `application/octet-stream`, exactly the part's size, same origin → `{ partNumber, etag }` |
| POST | `/api/images/uploads/:id/complete` | `{ parts: [ { partNumber, etag } ] }` → the file `{ name, path, size, sha256, role, platform, uploaded_at, uploaded_by }` |
| DELETE | `/api/images/uploads/:id` | Abort an upload |
| GET | `/api/downloads?appId=&days=30` | `{ configured, days: [ { day, downloads, headerReads, manifestReads } ] }`, every day of the window (1–90; a day without counts has `null`s and `unavailable` or `pending`); without `appId` every folder |

## Deployment

### Hostnames, bindings and secrets

| What | Name |
|---|---|
| Worker | `gocontroll-deploy-intranet` |
| Hostname | `deploy.gocontroll.tools` (custom domain, the only route; `workers_dev` and preview URLs off) |
| R2 (read + write) | `DEPLOY_BUCKET` → `gocontroll-deploy`, public only as `deploy.gocontroll.tech` (Worker `gocontroll-deploy`, `GOcontroll-Deployment-Tool/worker`); its R2 custom domain `deploy.gocontroll.com` was removed on 2026-12-04 (the owner) |
| R2 (private) | `STATE` → `gocontroll-deploy-state` (created 2026-10-21) |
| R2 (read + write) | `FIRMWARE_BUCKET` → `gocontroll-firmware` (module firmware; `brcm/` is never touched), public as `firmware.gocontroll.tech` and `firmware.gocontroll.com` |
| R2 (read + write) | `IMAGES_BUCKET` → `gocontroll-images` (created 2026-10-28; no public access, no custom domain: only the Worker `gocontroll-images` serves it) |
| D1 (read only) | `BUSINESS_DB` → `gocontroll-business`, `MODULINE_DB` → `gocontroll-db` |
| Secrets Store | `SIGNING_KEYS_KEY` → `DEPLOY_SIGNING_KEYS_KEY` (exists; the KEK of the private keys sealed before 0.7.0, which stay; nothing opens them now); `GITHUB_TOKEN` → `DEPLOY_GITHUB_TOKEN` (exists since 2026-10-28; the owner set the token, [GitHub releases](#github-releases)); `MS365_CLIENT_SECRET` → `MS365_CLIENT_SECRET` (since 0.6.0; shared with Hours, the Configurator and Finance); `CF_API_TOKEN` → `DEPLOY_CF_API_TOKEN` (to be made, [Download counts](#download-counts)) |
| Vars | `TEAM_DOMAIN`, `POLICY_AUD`, `DEPLOY_GROUPS`, `DISTRIBUTION_URLS` (`https://deploy.gocontroll.tech`), `RETIRED_DISTRIBUTION_URLS` (`https://deploy.gocontroll.com`, since 0.19.0), `DOWNLOAD_HOSTS`, `FIRMWARE_URLS`, `IMAGES_URL`, `GITHUB_REPOS`, `MAIL_FROM`, `MS365_TENANT_ID`, `MS365_CLIENT_ID`, `IMAGES_MAIL_REPLY_TO` |
| RPC entrypoint | `ImagesMail` (`src/images-mail.ts`), bound by `gocontroll-images` as `MAIL`: deploy this Worker before the download site |
| RPC entrypoint | `AdminApi` (`src/admin-api.ts`), bound by the hub's `gocontroll-admin` ([Admin API](#admin-api)): deploy this Worker before it |
| RPC entrypoint | `SuiteRelease` (`src/suite-release.ts`), bound as `DEPLOY` by the GOcontroll Suite (`gocontroll-suite-intranet` and `gocontroll-suite-portal`) for its station Release: `application`, `create`, `attachKey`, `replaceKey`, `publish`, `withdraw` ([Rolling back](#rolling-back), 0.16.0, 0.17.0 and 0.18.0): deploy this Worker before the Suite when the entrypoint changes |
| Second Worker | `gocontroll-images` on `images.gocontroll.tech` ([`images/`](images/README.md), `npm run deploy:images`) |
| Cron | `17 2 * * *`: stores the download counts of finished days ([Download counts](#download-counts)) and the image download counts of finished months |

### One-time setup

1. **Entra ID**: the security group **`CF_Deploy`**, object ID
   `b5877d29-e509-40b2-9784-17e649996f1f` (made 2026-10-21), in `DEPLOY_GROUPS` (`wrangler.toml`)
   with the name in a comment; a name never matches. An empty `DEPLOY_GROUPS` lets **nobody** in
   (fail closed). Add the colleagues who publish S1 firmware to the group.
2. **Cloudflare Access** (before the first deploy, so the custom domain is never reachable
   without it): Zero Trust → Access → Applications → Add → Self-hosted, domain
   `deploy.gocontroll.tools`, identity provider Entra ID, policy **Allow**, include the group
   **`CF_Deploy`**. Copy its **Audience (AUD) tag** into `POLICY_AUD` (empty: every request
   403). Add a second self-hosted application, domain `deploy.gocontroll.tools`, path `pub`,
   one policy: **Bypass**, include **Everyone** (brand assets only). Access redirects plain HTTP
   only on the paths it protects: for `/pub/` the Worker does it (every path, 301/308), and it
   gives the `/pub/` files the same security headers as everything else (since 2026-10-23).
   Signing out ends on the hub's `https://gocontroll.tools/pub/signed-out`. Done 2026-10-21: AUD `d26a80ee…cab10`,
   bypass on `/pub` in place.
3. **Tile on the hub** (`GOcontroll-Team/src/cards.js`), link `https://deploy.gocontroll.tools`,
   shown to the object ID of `CF_Deploy` (since 2026-10-21). Hiding a tile is not access
   control: the Access application and `DEPLOY_GROUPS` are.
4. Optionally the API token for [download counts](#download-counts).
5. **images.gocontroll.tech** (2026-10-28): the bucket `gocontroll-images`, its lifecycle rules and the
   store secrets `IMAGES_SESSION_KEY` and `IMAGES_TURNSTILE_SECRET` (made by the session), then the
   owner's Turnstile widget, in the order of [`images/README.md`](images/README.md) → *One-time setup*.
   No Access application and no one-time PIN (the plan until 0.6.0).

### Worker

`npm run deploy`. It first runs `predeploy`: the typecheck and the tests. There is no
migration check: Deploy has no D1 of its own. Its cron (`17 2 * * *`) stores the download
counts of finished days. First deploy 2026-10-21: version
`211d969d-5468-45eb-b102-57746d737af5` (without the cron). Verify:

```sh
curl -sI https://deploy.gocontroll.tools/              # 302 to gocontroll.cloudflareaccess.com
curl -sI http://deploy.gocontroll.tools/pub/logo.svg   # 301, location: https://deploy.gocontroll.tools/pub/logo.svg
curl -sI https://deploy.gocontroll.tools/pub/logo.svg  # 200 with content-security-policy, strict-transport-security,
                                                       # x-frame-options, x-content-type-options, referrer-policy
```

### Rolling back

- 0.21.0 (2026-12-24, version `8745211c-f0e9-4dbd-bc14-c46ce5d0752f`, no data or bindings; only the admin tools, [Admin API](#admin-api)): `application` and `rollout` give of the
  distribution URL a controller reports only the host name (`hosts: [{ host, count }]`, was `url`), `application` cuts a
  release description to 300 characters, `recent_publications` and `activity` say what was done from the Suite, `attention`
  names an S1 application on a host that is not the bucket's and the controllers that still report a retired host. The hub
  needs nothing: it passes results on as they are. Back: `npx wrangler rollback 349a5ccc-3027-4f4d-be08-f61e7cd4af42`
  (0.20.0), which gives the whole URL again.
- 0.20.0 (2026-12-20, version `349a5ccc-3027-4f4d-be08-f61e7cd4af42`, no data or bindings) puts every bucket of Deploy in the hub's backup: a second scope
  `deploy-releases` (`gocontroll-deploy`, `gocontroll-firmware`, `gocontroll-images` without `downloads/` and
  `access-mails/`) and the download log in the scope `deploy`. Deploy this Worker before the hub's admin 2.2.0, which
  offers the domain *Deploy releases*; an older hub ignores the scope. Back: `npx wrangler rollback
  c7a5fbb7-3536-4493-9d99-a7bd0f3159f4` (0.19.1); the hub's export of *Deploy releases* then fails with *Unknown scope*
  (preflight, nothing written), so roll the hub back first or leave that domain unticked.
- 0.19.1 (2026-12-20, version `c7a5fbb7-3536-4493-9d99-a7bd0f3159f4`, no data or bindings) changes only the copy of the admin
  contract helper (`src/lib/admin-contract.ts`, now equal to the canonical one of the hub's admin 2.1.0): `exportFiles` gives
  each file its R2 metadata (`meta`: `http` the headers, `custom` the custom metadata) for the hub's backup 2.1.0, so the
  backup keeps what `gocontroll-deploy-state` holds only there (the firmware log, the settings index of `folders/`). No
  tool, scope, route, binding or storage changed; an older hub ignores `meta`. Back:
  `npx wrangler rollback 0567626b-990c-45ba-a1e5-ab5e62d3e4da` (0.19.0): a backup then has the files without their metadata.
- 0.19.0 (2026-12-04, version `0567626b-990c-45ba-a1e5-ab5e62d3e4da`, no data or bindings, one new var) makes `https://deploy.gocontroll.tech` the only
  distribution host: the owner removed the R2 custom domain `deploy.gocontroll.com` of the bucket on 2026-12-04, so
  `DISTRIBUTION_URLS` is only .tech and the page's fallback (`DEFAULT_DISTRIBUTION_URLS`) too. Nobody can start an
  application on .com (`POST /api/folders` 422; the Suite's `create` takes the first, .tech) or publish there. The new var
  `RETIRED_DISTRIBUTION_URLS` (`https://deploy.gocontroll.com`) keeps what still names it readable: its page reads the
  headers as ever and says the application must move, a release into it is 422 (nothing written), and Change… moves it
  to .tech; nothing moves to .com. `DOWNLOAD_HOSTS` keeps .com for the counts of the days before. `src/version.ts`
  says 0.19.0 again (0.18.0 went out with 0.17.0 there; a test now holds it to `package.json`). Back:
  `npx wrangler rollback 69e1d298-dcae-42df-af25-1122d213bd5b` (0.18.0): that version offers deploy.gocontroll.com
  again for a new application and for Change…, a host that serves nothing any more, so roll back only for a fault of
  0.19.0 and choose .tech meanwhile.
- 0.18.0 (2026-12-03, version `69e1d298-dcae-42df-af25-1122d213bd5b`, no data or bindings) adds `replaceKey(appId, publicKey, previous, actor)` to
  the entrypoint `SuiteRelease`: a project of the GOcontroll Suite makes its key pair in its properties, and a new pair
  only after an explicit warning there (the owner, 2026-12-03). The key is replaced only when `previous` is the key the
  application has now (409 otherwise, and 409 without a key or with the same key; 422 for a key that is no P-256 point;
  404 for an App ID nobody made); the old key is retired as the page retires it (`keys-retired/`), the log says
  `key-replace` with `via: "suite"`. Back: `npx wrangler rollback efb98bc4-e93b-483e-813f-3cff47dd488e`, only when the
  Suite no longer calls `replaceKey` (Suite 0.63.0 does: roll the Suite back first).
- 0.17.0 (2026-12-02, version `efb98bc4-e93b-483e-813f-3cff47dd488e`, no data or bindings) adds `withdraw(appId, version, withdrawn, actor)` to the entrypoint
  `SuiteRelease`: the station Release of the Suite withdraws (`true`) or restores (`false`) a release of an S1 application
  by running `setWithdrawn()` of `src/policy.ts`, the code of *Withdraw… / Restore* on the application's page
  ([Which versions can be installed](#which-versions-can-be-installed)): never the only release that is not withdrawn
  (422), `latest` = the newest release that is not withdrawn, one write of the manifest over the one that was read (409
  when someone wrote it meanwhile), every field Deploy does not know kept, `previous_manifest` and `via: "suite"` in the log
  entry (`withdraw`, `restore`). An App ID nobody made is 404 and a Linux application 422, as for the other methods; the
  answer is the application as `application(appId)` gives it. `setWithdrawn` takes what the log entry says besides
  (`logged`), as `publish()` does. Back: `npx wrangler rollback 59aa791d-6c14-4d8f-aa69-6eb93dc1e18e` (0.16.0), **after** the
  Suite no longer calls `withdraw`; a release withdrawn from the Suite stays withdrawn (restore it on the page).
- 0.16.0 (2026-11-23, version `59aa791d-6c14-4d8f-aa69-6eb93dc1e18e`, no data or bindings) adds the entrypoint `SuiteRelease`
  (`src/suite-release.ts`), for the station Release of the GOcontroll Suite: `application(appId)`, `create(appId,
  customerId, actor)` (a new S1 App ID for a customer), `attachKey(appId, publicKey, actor)` (the first public key only)
  and `publish(actor, { appId, version, description }, container)`, which runs the same `publish()` as the page on a GOCO
  container the Suite's browser made (and signed, when the application has a public key). It trusts the binding and the
  colleague the Suite names: every colleague of the Suite may publish from it (the owner, 2026-11-23), so `DEPLOY_GROUPS`
  is not asked there. The audit entries carry `via: "suite"`. Never a private key; only S1; nothing is withdrawn (until
  0.17.0), deleted or moved from there. Back: `npx wrangler rollback 2372efdb-4271-4772-8a32-c6f691823456`, **after** the Suite no longer
  binds the entrypoint.
- 0.15.0 (no bindings; S1 manifests lose `min_version` at their next write by Deploy): every release that is not withdrawn
  is installable (`cloud-r2-distribution.md` §3 v0.22.0), *Earlier versions* and `PUT …/min-version` are gone (410).
  Back: `npx wrangler rollback 29b78b37-5a88-464f-a45a-479eafdadc6d` (0.14.0). 0.14.0 reads a manifest without
  `min_version` as "only the newest installable" and shows it so, but changes nothing by itself; the clients that follow
  §3 v0.22.0 ignore the key either way.
- 0.14.0 (no bindings; S1 manifests can get `min_version` and `withdrawn`): which versions can be installed
  ([Which versions can be installed](#which-versions-can-be-installed)), and publishing an older version leaves `latest`
  on the newest. Back: `npx wrangler rollback ae7d5f85-b478-438e-b252-f5ed61e3ab8a` (the 0.13.0 version that was live before). 0.13.0
  keeps both fields when it publishes (every other field stays; republishing a version gives it a new entry, so that
  clears its `withdrawn` too), but it does not show them, cannot change them, and sets `latest` to whatever it publishes,
  also an older version or one above a withdrawn release: set *Earlier versions* and restore what should be installable
  before rolling back, or put the manifest of a `min-version` / `withdraw` / `restore` log entry back
  (`previous_manifest`, `npx wrangler r2 object put … --content-type application/json`).
- 0.13.0 (2026-11-06, no data or bindings): the admin tools grow (`rollout` per host, `applications` by public key,
  `module_firmware_releases` with a limit, two more `attention` items, the new `activity`; [Admin API](#admin-api)), and
  `/api/overview` gives `manifestError` per folder. Back: `npx wrangler rollback b7376711-926d-4519-8a5d-ba887a2b211a` (0.12.1);
  the hub's `gocontroll-admin` needs nothing first (a domain without `activity` is named in `without_activity`).
- 0.12.1 (2026-11-04, only assets, no data or bindings): the logo leads to the hub and an arrow steps back within the
  app instead of "← Team". Back: `npx wrangler rollback 2e5bc796-a6e8-4df4-9af0-029e92ea77a6` (0.12.0).
- 0.12.0 (2026-10-30, no data or bindings) adds the entrypoint `AdminApi` ([Admin API](#admin-api)). Back: the version
  before it, **after** the hub's `gocontroll-admin` no longer binds the entrypoint.
- 0.11.1 (2026-10-30, no data or bindings) adds the entrypoint `RelationUse` (`src/relation-use.ts`): the CRM asks how many
  folders are assigned to a relation before it deletes one, and only a count crosses. Back:
  `npx wrangler rollback 2c77e8e1-cff3-44eb-b5b8-b7e7ea7d3887`, **after** the CRM is back on `f3203c24` (its 0.14.0 binds
  the entrypoint).

- **Code**: `npx wrangler deployments list`, then `npx wrangler rollback <version-id>`.
  0.3.1 (HTTPS redirect and security headers on `/pub/`, 2026-10-23; no data or binding
  changed): back to 0.3.0 with `npx wrangler rollback 961ad1da-be9c-47f0-b196-f26f035a16bf`, which
  serves `/pub/` over plain HTTP and without the headers again. Browsers that saw the HSTS header
  keep using `https://` for this hostname for a year either way; that needs no rollback.
- **A release**: publish the version before it again (*replace*) or a newer one; a replaced
  binary is in `STATE` `replaced/…` and the manifest before every publish is in its log entry
  (`log/…`, `previous_manifest`); put either back with
  `npx wrangler r2 object put gocontroll-deploy/<key> --remote --file=<file>` (content type
  `application/json` for a manifest, `application/octet-stream` for a binary).
- **A Linux release**: publish the version before it again (*replace*) or a newer one; a
  replaced one is in `STATE` `replaced/<APP_ID>/v<version>/<timestamp>/` (package and version
  manifest) and the root manifest before every publish is in its `publish-linux` log entry
  (`previous_manifest`); put them back with `npx wrangler r2 object put`, the root manifest last
  (`application/gzip` for the package, `application/json` for the manifests).
- **0.11.0** (version `2c77e8e1-cff3-44eb-b5b8-b7e7ea7d3887`, `gocontroll-images` version `5dfee268-5f81-4185-ace3-d8b1dbddc36d`;
  2026-10-29; a folder per release, type and version labels, `manifest.json` format 5, routes `/api/images/releases/:product/:id`;
  no binding changed; no object moved: the releases of before keep their folders and keys; deployed with the manifest still in
  format 3, four releases without a type). Back: **images.gocontroll.tech first**
  (`npx wrangler rollback 74d51437-8b5e-45b7-a184-e9626ab475e3 -c images/wrangler.toml`), then this Worker to 0.10.0 with
  `npx wrangler rollback 9bdee976-0e87-48cd-9ffb-7096c8d3096d`. What that means once 0.11.0 has written something: 0.10.0 reads
  format 4 at most, so its download site shows nothing of a format-5 catalogue (safe) and its Images tab refuses to write over it
  (409). 0.10.0 finds a release only where its labels say (`images/releases/<productOf(controller, type)>/<version>.json`): a
  release made in 0.11.0 (key `<product>/<12 hex>`) or a release of before whose type or version was edited is then listed with
  folder and links that do not exist, and cannot be published, withdrawn or deleted. So first, in 0.11.0: withdraw and delete the
  releases made with it; edit the labels of the older ones back to what their folder says (type empty, version = the folder's last
  part, e.g. `AV101_6.12.87`); delete `manifest.json` (`npx wrangler r2 object delete gocontroll-images/manifest.json --remote`);
  roll back both; publish the older releases again in 0.10.0. Or roll forward again.
- **0.10.0** (version `9bdee976-0e87-48cd-9ffb-7096c8d3096d`, `gocontroll-images` version `74d51437-8b5e-45b7-a184-e9626ab475e3`;
  2026-10-29; a type per release, `manifest.json` format 4, routes `/api/images/releases/:product/:version`; no binding changed;
  releases without a type keep their folders and keys; deployed with the manifest still in format 3, four releases without a
  type). Back: **images.gocontroll.tech first**
  (`npx wrangler rollback 8d01606e-e198-4153-a180-e51a070f9e05 -c images/wrangler.toml`), then this Worker to 0.9.1 with
  `npx wrangler rollback b903561d-cc62-4181-8225-069824314a63`. 0.9.x reads format 3 at most: the old download site shows nothing
  of a format-4 catalogue (safe), the old Images tab refuses to write over it (409) and cannot open a release with a type (its
  URLs name the controller, the folder is another). So first, in 0.10.0, withdraw and delete every release with a type, then
  delete `manifest.json` (`npx wrangler r2 object delete gocontroll-images/manifest.json --remote`), roll back, and publish the
  releases without a type again in 0.9.x; or roll forward again.
- **0.9.1** (an S1 application moves to another distribution host; Applications without the public key itself; 2026-10-29;
  no binding changed): `npx wrangler rollback 5f6aa698-1fce-4102-96f5-b0026dcbaa78` (0.9.0). A manifest that was moved stays
  on its new host, which 0.9.0 keeps when it publishes; to undo a move, Change… back before the rollback, or put the manifest of
  its `distribution` log entry (`previous_manifest`) back with `npx wrangler r2 object put` (`application/json`).
- **0.9.0** (version `5f6aa698-1fce-4102-96f5-b0026dcbaa78`, `gocontroll-images` version `8d01606e-e198-4153-a180-e51a070f9e05`;
  a release is one controller and a version: no product, title or controllers in a release; `manifest.json`
  format 3; routes `/api/images/releases/:controller/:version`; 2026-10-29; no binding changed; the STATE keys and the bucket
  paths stay, a record of 0.8.0 is rewritten in the new shape at its next change): roll **images.gocontroll.tech back first**
  (`npx wrangler rollback dc1efb7b-089c-4d09-98db-514aa0609766 -c images/wrangler.toml`), then this Worker to 0.8.0 with
  `npx wrangler rollback fbebca17-acaf-4803-bc48-5f68a395d1bc`. 0.8.0 reads format 2 only: the old download site shows nothing
  of a format-3 catalogue (safe), the old Images tab refuses to write over it (409) and cannot read a record written by 0.9.0
  (its overview fails). So first, in 0.9.0, withdraw and delete every release made or changed with it, then delete
  `manifest.json` (`npx wrangler r2 object delete gocontroll-images/manifest.json --remote`; 0.8.0 starts a new one), and roll
  back; or roll forward again.
- **0.8.0** (version `fbebca17-acaf-4803-bc48-5f68a395d1bc`, `gocontroll-images` version `dc1efb7b-089c-4d09-98db-514aa0609766`;
  controller images only: no release kind *tool*, no `kind`, nothing under `tools/`, `manifest.json` format 2, file
  role `package` *Complete image* instead of `tool`; STATE `images/releases/<product>/<version>.json`; 2026-10-29; no binding
  changed, no existing object changed: the bucket held no release, draft, upload or `manifest.json` that day): roll
  **images.gocontroll.tech back first** (`npx wrangler rollback 340e55ee-9f89-4059-9d7c-da0925762cf8 -c images/wrangler.toml`),
  then this Worker to 0.7.0 with `npx wrangler rollback d9953f95-a736-40d8-9f1b-51c0526ddc8a`. Both read only format 1 (with
  `kind`): a release made or published with 0.8.0 is then not shown (the old download site shows nothing of a format-2
  catalogue, which is safe) and the old Images tab does not show it; withdraw and delete such releases in 0.8.0 before
  rolling back, or roll forward again.
- **0.7.0** (version `d9953f95-a736-40d8-9f1b-51c0526ddc8a`; tabs Applications, Firmware, Images, Key generator; key pairs in
  the browser, only the public key in Deploy; signing in the browser, the signature checked here; 2026-10-29; no binding
  changed, no existing object changed):
  back to 0.6.1 with `npx wrangler rollback ebd51294-6086-4a8e-8587-a702b9a945b6`. Public keys attached with 0.7.0
  (`keys/<APP_ID>.json` with `source: "attached"`, no `sealed_private_key`) then show in 0.6.1, but 0.6.1 cannot sign with them
  (it answers 503 for that folder: the sealed key is missing); remove such a key (copy it to `keys-retired/` first) or roll
  forward again. Releases signed with 0.7.0 stay valid: the container format did not change. The keys of before 0.7.0 were not
  touched, so 0.6.1 signs with them again.
- **0.6.1** (the Firmware tab compares HEAD with its branch on GitHub, 2026-10-29; no data or binding changed):
  back to 0.6.0 with `npx wrangler rollback 86d281d3-446d-4fd5-a2e0-ac7199b6a11e` (the page then says again
  only whether HEAD is on `origin/<branch>` as of the last fetch). images.gocontroll.tech is not touched.
- **0.6.0** (the sign-in mail `ImagesMail`, binding `MS365_CLIENT_SECRET`, download counts per month in
  `STATE` `images/stats/`, *Copy link*; 2026-10-28): roll **images.gocontroll.tech back first**
  (`npx wrangler rollback 9a2c1639-79b6-4057-9c8e-b5b98b4483cd -c images/wrangler.toml`, the Access
  version: 503 without an Access application; its download site binds `ImagesMail`, which 0.5.1 does not
  have), then this Worker with `npx wrangler rollback e582f30e-2524-4ea3-9859-92736792a705` (0.5.1).
  `images/stats/` stays and is ignored by 0.5.1.
- **0.5.0** (tags and GitHub releases from the Firmware tab, binding `GITHUB_TOKEN`, 2026-10-28): back to
  0.4.1 with `npx wrangler rollback acbf96ba-4f0f-4689-b06d-74f4f4059b20`; without a deploy: `DEPLOY_GITHUB_TOKEN`
  back to `not-set`. Tags and releases already made stay on GitHub (delete them there if needed).
- **0.4.1** (the Firmware tab by agent 08's rules, 2026-10-28; no data or binding changed): back to 0.4.0 with
  `npx wrangler rollback 4876a23e-944b-4f73-b497-d978d321036b` (which allows replacing an `.srec` again and publishes
  the work tree's copy: avoid).
- **0.4.0** (Firmware and Images tabs, bindings `FIRMWARE_BUCKET` and `IMAGES_BUCKET`, 2026-10-28; no
  data changed): back to 0.3.1 with `npx wrangler rollback 8ccd2c42-fe88-459b-8b10-d2b37238797d`.
  The buckets and their contents stay; images.gocontroll.tech keeps serving what is published.
- **A module firmware publish**: its `publish-firmware` log entry holds `previous_module_manifest` and
  `previous_master_manifest`; write them back (module manifest first, then `modules/manifest.json`)
  with `npx wrangler r2 object put gocontroll-firmware/<key> --remote --file=<file> --content-type application/json`
  (`null` = there was none: delete the object instead). Leave a new `.srec` in place: without a
  manifest entry nobody downloads it. A pushed tag starts nothing (no module repository has the
  publish workflow since 2026-10-29); delete the tag and the release on GitHub too if the version
  should not stay there (`git push origin --delete v<version>`).
- **An image release**: *Withdraw* takes it off images.gocontroll.tech at once; the files stay until the
  draft is deleted.
- **A public key**: the replaced one is in `keys-retired/<APP_ID>/`; copying it back to
  `keys/<APP_ID>.json` makes it active again (a key of before 0.7.0 keeps its sealed part, for that App ID).
- **A deleted folder**: put it back from `deleted/…`, the manifest last
  ([Restoring a deleted folder](#deleting-a-folder)).
- **Removing the app**: delete the Worker (`npx wrangler delete gocontroll-deploy-intranet`)
  and the hub tile. The distribution bucket is not this app's and stays as it is; keep the
  state bucket (the public keys, the sealed keys of before 0.7.0, the log).

## Relation to the Deployment Tool, the CI pipeline and the specs

Module firmware follows Knowledge Base document `distribution-module-and-wireless-firmware`; Deploy is its only
producer since the CI of the module repositories (`publish_firmware.py`, skill
`module-firmware-deployment`) was removed on 2026-10-29, its consumers go-modules (`check`/`update`), the Modules page of go-web-ui and the iOS app. Images
follow Knowledge Base document `distribution-customer-linux-images` (5.0.0); Deploy is their only producer, the Worker
`gocontroll-images` (this repo, `images/`) their only reader.

Linux applications follow Knowledge Base document `distribution-linux-application-releases`; their
other producer is the CI pipeline of the skill `r2-application-deploy-setup` (Deploy writes what
its `upload-r2.py` writes), their consumers the Moduline dashboard (which sends the update with
the root manifest's SHA-256 and the version manifest's `files[]`) and go-deploy on the
controller.

The **Deployment Tool** (`GOcontroll-Deployment-Tool`) programs and provisions S1 controllers
over Bluetooth and publishes from a laptop with a `.cred` file; Deploy publishes to the same
bucket in the same format from the browser, signed there with the same private key (the
colleague's: from the `.cred` file, a `.pem` or 1Password; Deploy keeps only the public key). The
Key generator's downloads are the files of `s1_ble.py keygen`. Both
follow the S1 knowledge base (`cloud-r2-distribution.md`, `code-signing-local.md`,
`deployment-tool.md`); when a format changes there, both follow. Provisioning a controller's
App ID, distribution URL and public key stays the Deployment Tool's job; moving an App ID from
`deploy.gocontroll.com` to `deploy.gocontroll.tech` (the only host since 2026-12-04, when .com was
removed: an App ID still on .com must move) follows `cloud-r2-distribution.md` §2.1: the
controllers' `0x35` and the `.cred` file with the Deployment Tool, the manifest with Change… on the
application's page (Deploy shows `mixedHosts` and the controllers' distribution URLs per folder,
and never mixes hosts when it writes). Which versions may be installed (`withdrawn`, §3) is a
deliberate step of the publisher: in Deploy on the application's page, or (as §3 names it) with the
Deployment Tool's `policy` command. Every writer keeps `withdrawn` when it publishes, keeps `latest`
on the newest release that is not withdrawn, and drops `min_version` (gone since §3 v0.22.0).
