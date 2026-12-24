# 16k_Caden portfolio

Static site, no framework. Vercel serves this folder as it is, so run the build before you commit.

- `content/site.mjs`: all the text, projects, trailers, UI shots, prices.
- `content/games.mjs`: the games list. Closed games have `closed: true`.
- `content/stats.json`: last known Roblox numbers, written by the build.
- `assets/`: styles, script, fonts, pictures, video and music.

## Change something

```
node tools/build.mjs     # writes every page, with fresh Roblox numbers
node tools/serve.mjs     # preview at http://localhost:4600
```

Add `--offline` to the build to use the saved numbers.

A new game needs a line in `content/games.mjs` and a 576x324 picture at `assets/thumbs/<universe id>.webp`.
A new trailer needs `<name>-1080.mp4`, `<name>-720.mp4`, `loop-<name>.mp4` (silent) and `poster-<name>.webp`.

Pushing to `main` puts the site live.

Music: "Luxury Life" by Kulakovka, Pixabay licence. Font: Archivo, OFL. Motion: GSAP and Lenis.
