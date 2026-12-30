# Addy Boyz

[boyz.adderall.pro](https://boyz.adderall.pro) · A dedicated multi-input aim group.

## Add a clip

1. [Edit clips.txt](https://github.com/40469420/boyz/edit/main/docs/clips.txt) and paste one public X video post URL per line. Copied share links work.
2. Check the author and video before saving. The site uses the handle in the link to choose the member archive.
3. Commit to main. Refresh the site once GitHub Pages finishes deploying.

Move the single `*` to feature a different clip. Remove a line to take a clip down. The archive sorts newest first and skips unknown handles and duplicate post IDs.

## Update the roster

Edit the members list at the top of [feed.js](docs/feed.js). Use the X handle without @ for id, the tag for name, and the public profile image URL for avatar. Optional links take the form `{ label: "Portfolio", url: "https://example.org/" }`. The roster is public. Keep credentials out of the repository.

## Run locally

Serve the docs folder with any static HTTP server. For example, run `python -m http.server 8773 --bind 127.0.0.1 --directory docs` and open http://127.0.0.1:8773/. No build step or API key is required. X serves the videos and controls playback quality.

GitHub Pages publishes the docs folder on main. Keep the custom domain in [CNAME](docs/CNAME).
