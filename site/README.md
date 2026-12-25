# The reading site

A static site made only from this repository: the specs, scenarios, decisions, registry, schemas, fixtures and the status table. No spec depends on it, and
where the two differ the repository is right.

```bash
npm ci && npm run build && npm run check
```

The result is in `dist/`, which is not committed. It works from any folder, loads nothing from another host, and can be read without scripts.

- **`build.mjs`** reads the sources. It fails when something it relies on is gone: a clause a caption names, a member of a fixture, a table it reads.
- **`check.mjs`** follows every internal link and anchor in `dist/`.
- **`src/figures.json`** holds the only text that is written for the site and not taken from the repository.

`.github/workflows/site.yml` builds and checks it on every pull request. It publishes from `main` only when the repository variable `PAGES` is `on` and GitHub
Pages is set to deploy from Actions.
