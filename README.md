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
A new trailer needs a folder `assets/stream/<name>/` (2 second pieces in 1080 and 720, see below), `<name>-720.mp4` (backup for old browsers), `loop-<name>.mp4` (silent) and `poster-<name>.webp`.

Cut a trailer into pieces, once with 1080 and once with 720:

```
ffmpeg -i <name>-1080.mp4 -c copy -f hls -hls_time 2 -hls_playlist_type vod -hls_segment_type fmp4 -hls_fmp4_init_filename init.mp4 -hls_segment_filename "1080/%03d.m4s" 1080/list.m3u8
```

Cut 1080 first. The 720 version needs a keyframe at every 1080 cut, or the picture jumps when the quality changes. Then copy `index.m3u8` from another trailer and change its two bandwidth lines.

Pushing to `main` puts the site live.

Music: "Luxury Life" by Kulakovka, Pixabay licence. Font: Archivo, OFL. Motion: GSAP and Lenis. Trailer streaming: hls.js (Apache 2.0).
