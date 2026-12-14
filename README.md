# rodare.cf

## Search index

After updating site pages or publicly published Google Docs, regenerate `search.json` from the repository root:

```sh
python3 generate_search_index.py
```

The index includes site page text and readable Google Docs published and embedded on the site. Private or restricted documents cannot be indexed by the static website.
