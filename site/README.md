# The reading site

A static site made only from this repository: the specs, scenarios, decisions, registry, schemas, fixtures and the status table. No spec depends on it, and
where the two differ the repository is right.

```bash
npm ci && npm run build && npm run check
```

The result is in `dist/`, which is not committed. It works from any folder, loads nothing from another host, and can be read without scripts.

- **`build.mjs`** reads the sources. It fails when something it relies on is gone: a clause a caption names, a member of a fixture, a table it reads. A new document needs nothing here, and a new scenario only its row in `scenarios/README.md`.
- **`check.mjs`** follows every internal link and anchor in `dist/`.
- **`src/figures.json`** holds one-line descriptions written for the site. The front page, the headings and the short introductions are in `build.mjs`. Everything else is the repository's text. In a spec, `check.mjs` compares it with the source and tests that each § link opens the spec named before it.

`.github/workflows/site.yml` builds and checks it on a pull request that changes this folder, and on `main`. A change to a spec never waits for it. It publishes from `main` only when the repository variable `PAGES` is `on` and GitHub
Pages is set to deploy from Actions.
