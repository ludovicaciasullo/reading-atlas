# Reading Atlas

Ludovica’s interactive reading archive. The website runs directly from `docs/` and requires no build step.

## Publish with GitHub Pages

Create an empty GitHub repository called `reading-atlas`. This package includes the full published catalog, reading history, reviews, ownership information and cover images. Choose public visibility only if you want those files to be public.

With GitHub Desktop, choose **File → Add local repository** and select the extracted folder. If it has no Git history, follow the prompt to create a repository in that folder. Commit all files, then publish to your account. If using GitHub Desktop’s **Publish repository** button, let it create the remote repository instead of creating one first.

Alternatively, from the extracted folder, use Git with an empty remote repository. Replace YOUR-USERNAME with your account name.

```sh
git init -b main
git add .
git commit -m "Publish Reading Atlas"
git remote add origin https://github.com/YOUR-USERNAME/reading-atlas.git
git push -u origin main
```

In **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/docs**, and save. The project URL is normally https://YOUR-USERNAME.github.io/reading-atlas/. GitHub will publish later changes pushed to that folder.

## Carry over personal edits

The starting catalog contains 3,548 books from the published version 54. Browser edits are local to the device, browser and website origin. On the previous site, use **Data & edits → Backup JSON** in the browser where you made your edits. On the new site, use **Data & edits → Import CSV / JSON** and select that backup. Do this before making new edits. Back up any existing changes on the destination first. Keep backup files outside the repository.

## Preview locally

From the root, run `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/docs/. The app fetches JSON over HTTP.

## Catalog structure

The initial records come from books.json, atlas-enrichment.js, digital.js and ebooks.js. Other scripts add places, themes, cover references and metadata corrections. Keep script order and stable book IDs when making changes. The map, fonts and bundled cover art use relative paths. A browser edit does not commit to GitHub.
