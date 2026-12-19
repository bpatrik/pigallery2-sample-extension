# pigallery2-sample-extension

Pigallery 2 extension example

Fork this project to build your own extension.

**Still on PiGallery2 3.x?** This version needs PiGallery2 4.0 or newer. Use the [`3.x` branch](https://github.com/bpatrik/pigallery2-sample-extension/tree/3.x) instead:
download its [zip](https://github.com/bpatrik/pigallery2-sample-extension/archive/refs/heads/3.x.zip), replace the content of `extensions/pigallery2-sample-extension` with it, and restart the app.
If PiGallery2 3.x doesn't start after you installed a newer version of this extension, delete that folder.


Usage:

```
npm install
npm run build
```

Also see extension documentation at https://github.com/bpatrik/pigallery2/tree/master/extension

------------------------------------------------------------------------

## Where to find what

Start with `server.ts`: it lists every feature in a few lines. Each feature is in its own file, so you can read (or copy) one without the others.

| File | What it shows |
|------|---------------|
| `server.ts` | The entry point: `init` adds the features, `cleanUp` runs before the extension is unloaded |
| `config.ts` | The settings of the extension (they show up on the admin page) |
| `features/sample-route.ts` | Your own DB table and REST endpoint (`GET /sample`) |
| `features/caption-prefix.ts` | Events: changes the caption of every photo while it is indexed |
| `features/delete-button.ts` | A button on every photo with a popup form the app builds: deletes the photo from the DB (only from the DB) |
| `features/edit-buttons.ts` | Buttons that edit the photo / video metadata with the app's built-in fields, on the photos and in the info panel of the full-size view; and an 'Edit keywords' button right below the keywords of the info panel |
| `features/great-photo-badge.ts` | A not clickable badge on photos with 4+ stars, on their tiles and in the top bar of the full-size view (also on a phone) |
| `features/albums.ts` | An 'Add to album' button with its own popup, on the photos and at the top of the full-size view (in its menu on a phone): pick one of the albums, the last used one, or create a new one. Deleting the album on the Albums page removes its keyword from the photos again (an event). Read the note at the top on keeping the albums across reindexing and DB rebuilds |
| `client/album-picker.ts` | That popup: a client element (a plain class, no framework) that runs in the browser (built with its own `client/tsconfig.json`) |
| `features/folder-stats.ts` | A section: your own element right above the photos of the start page, a folder or a search: a card with a few numbers about them (photos, videos, dates, rating, camera, size) and their most common keywords, which search on a click |
| `client/folder-stats.ts` | That section's element: it draws the numbers from the media the page already has, in `onChange`: right after `onInit`, and again when another folder opens |
| `features/color-palette.ts` | A section in the info panel of the full-size view, right after the file details, only for photos |
| `client/color-palette.ts` | That section's element: it reads the main colours of the photo from its thumbnail in a canvas (in the browser), shows them, and copies a colour's code on a click. `onChange` reads them for every photo; the app waits for one to finish before the next |
| `features/taken.ts` | A section in the full-size view, under the caption at the bottom left |
| `client/taken.ts` | That section's element: one line, e.g. "Taken 11 years ago, on a Saturday morning", from the date of the photo or video. `onChange` updates it on next and previous |
| `features/video-preview.ts` | A section on the tiles of the grid: while the mouse is over a video's tile, the video plays on it, muted. Its own media route serves the file (the app checks that the user may see the video). Only formats the browser can play (e.g. mp4); a phone has no hover, so it shows nothing there |
| `client/video-preview.ts` | That section's element: a layer over the whole tile that the app creates when the mouse enters the tile and removes when it leaves. It starts the video after a short delay (a mouse passing by loads nothing) and stops the timer and the download in `onDestroy`. A click goes through it and opens the video |
| `features/low-quality.ts` | A section in the place of the media: on the tiles of the grid, photos with 0 or 1 star (or no rating) show in gray with a 'Low quality' banner, all the time. The app doesn't load its own thumbnail for them |
| `client/low-quality.ts` | That section's element: it fills the tile with the photo's thumbnail in gray and puts the banner over it. For a photo with 2+ stars it gives up right away, and the app shows the tile as usual (`when.metadata` can't count a missing rating as 0). If the thumbnail can't be loaded, it gives up (`environment.giveUp()`) and the app shows the tile as usual |
| `features/year-in-pixels.ts` | Your own page, with a tab in the navbar: a year as a grid of squares, one per day, the more photos the stronger the colour. Its route only sends the number of photos of each day, only those the user may see, and remembers them until something in the gallery changes |
| `client/year-in-pixels.ts` | That page's element: the year is in the url (`?year=2024`), so a reload and the back button work. A click on a day opens its photos in the gallery (a search), 'Surprise me' opens a random day. On a phone the grid turns: a column per month |
| `features/color-search.ts` | Work in the background, and adding photos to a search: searching for a colour (red, orange, yellow, green, blue, purple, pink, black or white) also finds the photos and videos that look like it, the best match first. It reads the colours from the app's thumbnails: of new photos after their folder is indexed (an event), of the older ones with its own job. The colours are in a file in the `data` folder of the extension. An AI search would work the same way |
| `features/sample-messenger.ts` | A messenger for the Top Pick job (it only logs the photos) |

To try the colour search on photos that are already indexed, start the job *Sample: photo colours* once in the settings, under *Jobs*. Then search for e.g. `blue`.

If you update the extension by hand, copy the new files over the old ones, don't replace the folder: the `data` folder has the colours of your photos.

The buttons on the photos:

![Added buttons](buttons.png)
