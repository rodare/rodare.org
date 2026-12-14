# rodare.cf

## Search index

The `gh-pages` GitHub Actions workflow regenerates and commits `search.json` whenever an HTML page changes, so new or updated blog posts are searchable after that workflow completes.

To update the index locally after changing site pages or publicly published Google Docs, run this from the repository root:

```sh
python3 generate_search_index.py
```

The index includes site page text and readable Google Docs published and embedded on the site. Private or restricted documents cannot be indexed by the static website.

For the workflow to commit its generated index, allow GitHub Actions to write to repository contents in the repository's Actions settings.
