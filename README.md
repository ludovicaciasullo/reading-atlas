# Reading diary

[Explore the reading diary](https://ludovicaciasullo.github.io/reading-atlas/)

My personal library and reading history, with maps of where authors come from and literary settings, filters for themes and moods, and curated spotlights.

## Explore the collection

The site opens on books I’ve read. Choose **All books** under **Collection** to include unread titles, or browse the physical and digital libraries separately. Select a book to see its record.

## Editing

Open the site, choose **Owner sign-in** at the bottom and paste a GitHub fine-grained key that has access to this repository only, with **Contents: Read and write**. Never put a key in these files.

Choose **Add a book** at the top, or open any book, change it and choose **Save changes**. The change is committed to `docs/edits.json`, so it is permanent, public and visible on every device. The public site catches up in a minute or two.

`docs/edits.json` holds only the fields that differ from the catalog, grouped by book ID. The catalog files stay as they are.

## Run locally

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/docs/. The browser fetches the catalog over HTTP.

GitHub Pages publishes the docs folder on main. The site uses plain HTML, CSS and JavaScript with no build step. Keep book IDs stable and preserve the script order in index.html when updating the catalog.
