# Running locally and publishing the prototype

The app runs locally and can be deployed as a public educational-prototype demo on GitHub Pages. It uses relative paths and a static host, with no application server, user accounts or secrets.

## Local rehearsal

With Node.js 22.18+ and Chrome, run these commands from the repository root.

```sh
npm ci
npm test
npm run offline
npm run test:browser
```

Open `dist/Lub-Dub.html` for the standalone version. For a rehearsal under the project prefix, serve only the production files on loopback. Keep the following terminal running during the rehearsal.

```sh
preview="$(mktemp -d)"
mkdir "$preview/lub-dub"
cp -R dist/index.html dist/assets dist/heart.glb "$preview/lub-dub/"
python3 -m http.server 4188 --bind 127.0.0.1 --directory "$preview"
```

Open [the local project URL](http://127.0.0.1:4188/lub-dub/). In a second terminal run the following check from the repository root.

```sh
LUB_DUB_URL=http://127.0.0.1:4188/lub-dub/ node tests/controls.mjs
```

Confirm that the model loads in 3D, the heart sounds play after a user gesture and a refresh keeps the correct URL. Test offline use separately by opening the standalone HTML with networking disabled. Stop the local server with Control-C.

## GitHub Pages

Original software is licensed under PolyForm Noncommercial 1.0.0. The current adapted BodyParts3D geometry is distributed under CC BY 4.0. Preserve the licence and attribution of every third-party asset and historically licensed documentation image when preparing a release. See the [asset provenance register](asset-provenance.md). The configured project URL is [rogeryau.github.io/lub-dub](https://rogeryau.github.io/lub-dub/). Clinical review, learner evaluation and physical-device validation remain pending.

The [Publish Lub Dub workflow](../.github/workflows/pages.yml) is manually triggered on the default branch. It installs the pinned dependencies, runs the Node and standalone browser suites, and publishes only the production files, original software licence and third-party notices. The optional standalone HTML is available from a local build. The About page links to the corresponding tagged source.

1. Complete the [verification record](verification.md) for the version being published. Commit and tag the reviewed source.
2. In GitHub **Settings → Pages**, select **GitHub Actions** as the source if it is not already configured.
3. In **Actions**, choose **Publish Lub Dub**, then **Run workflow** on the default branch. Check that the build and deploy jobs succeed. The [GitHub Pages workflow guidance](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) describes these actions.
4. Open the public URL in a fresh browser session. Confirm the model, CSS, JavaScript and credits load, test playback, mobile orientation, practice scoring and a hard refresh. A new origin has its own local progress.
5. If checks fail, use **Settings → Pages → Unpublish site** or restore the last tested revision and run the workflow again.

Publication makes the interactive educational prototype accessible to anyone with the URL. The source-available licence, source-linked release, model and data attribution, and existing educational disclosures will be included.
