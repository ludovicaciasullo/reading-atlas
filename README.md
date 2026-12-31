# Reading Atlas

[Explore Reading Atlas](https://ludovicaciasullo.github.io/reading-atlas/)

My personal library and reading history, with maps of author affiliations and literary settings, filters for themes and moods, and curated spotlights.

## Explore the collection

The site opens on books I’ve read. Choose **All books** under **Collection** to include unread titles, or browse the physical and digital libraries separately. Select a book to see its record.

## Save and move your own edits

Edits stay in the browser where you made them. They do not change this repository. To move edits from another device or the previous website, open **Data & edits → Backup JSON** there. Then choose **Data & edits → Import CSV / JSON** here. Back up any existing changes on the destination first. Keep personal backups outside the public repository.

## Run locally

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/docs/. The browser fetches the catalog over HTTP.

GitHub Pages publishes the docs folder on main. The site uses plain HTML, CSS and JavaScript with no build step. Keep book IDs stable and preserve the script order in index.html when updating the catalog.
