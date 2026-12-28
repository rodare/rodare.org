# rodare.cf

## Search index

The `gh-pages` GitHub Actions workflow regenerates and commits `search.json` whenever an HTML page changes, so new or updated blog posts are searchable after that workflow completes.

To update the index locally after changing site pages or publicly published Google Docs, run this from the repository root:

```sh
python3 generate_search_index.py
```

The index includes site page text and readable Google Docs published and embedded on the site. Private or restricted documents cannot be indexed by the static website.

For the workflow to commit its generated index, allow GitHub Actions to write to repository contents in the repository's Actions settings.

## Group course availability

The hourly `Update group course availability` workflow reads the calendar source IDs directly from the Google Calendar embed in `calendar.html`, fetches their public feeds, and updates `confirmed-courses.json`. New calendars added to that embed are included automatically. The generated data drives the confirmed/pending lists and the group-course tables on the Offer page, including each class schedule, dates, capacity, calendar, and signup link. Event descriptions need `Min participants` and `Max participants` lines, a signup count such as `✅ Zapisani (4/8)`, and an HTTPS signup link after the ticket/signup label. The generated file contains seat counts and signup links, not student names. You can also refresh it locally with:

```sh
python3 generate_confirmed_courses.py
```
