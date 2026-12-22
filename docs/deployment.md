# Running locally and publishing later

The app is local. This repository has no active deployment workflow. The app uses relative paths and needs a static host. It has no application server, user accounts or secrets.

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

## Optional GitHub Pages deployment

[GitHub Pages supports public repositories on GitHub Free](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). For the existing repository the expected project path is `/lub-dub/`. The [Vite deployment guide](https://vite.dev/guide/static-deploy.html) covers project paths. The current relative base works at that path. Publishing makes the interactive app publicly accessible.

1. Review the [release checklist](verification.md), outstanding clinical and device checks, licence decision and attribution requirements with the project owner. Keep the educational prototype disclosure in the app.
2. Once publication is authorised, push the reviewed source to the default branch. In the repository settings, open **Pages** and select **GitHub Actions** as the source.
3. Copy the following example to `.github/workflows/pages.yml` and commit it on the default branch. This example uses a manual trigger. Review the [GitHub Pages workflow guidance](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) when enabling it.

```yaml
name: Publish Lub Dub
on:
  workflow_dispatch:
permissions:
  contents: read
concurrency:
  group: pages
  cancel-in-progress: false
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run offline
      - run: npm run test:browser
      - run: rm dist/Lub-Dub.html
      - uses: actions/upload-pages-artifact@v4
        with:
          path: dist
  deploy:
    needs: build
    permissions:
      pages: write
      id-token: write
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.publish.outputs.page_url }}
    steps:
      - id: publish
        uses: actions/deploy-pages@v4
```

4. In **Actions**, choose **Publish Lub Dub**, then **Run workflow** on the reviewed default branch. Check the URL printed by the deploy job. Never upload the repository root as the site.
5. Before sharing, repeat the local checks against that URL in a fresh browser profile. Check CSS, JavaScript and `heart.glb` in the network panel. Check the Guide credits, mobile orientation, practice scoring and a hard refresh. A new origin has its own local progress.
6. If checks fail, use **Settings → Pages → Unpublish site** or restore the last tested revision and run the workflow again. Keep the public link unannounced until checks pass.

This workflow is documentation only. The local rehearsal does not test GitHub permissions, Actions runners or live hosting.
