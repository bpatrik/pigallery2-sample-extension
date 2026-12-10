# pigallery2-sample-extension

Pigallery 2 extension example

Fork this project to build your own extension.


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
| `features/edit-buttons.ts` | Buttons that edit the photo / video metadata with the app's built-in fields, on the photos and in the info panel of the full-size view |
| `features/great-photo-badge.ts` | A not clickable badge on photos with 4+ stars, on their tiles and in the top bar of the full-size view (also on a phone) |
| `features/albums.ts` | An 'Add to album' button with its own popup, on the photos and at the top of the full-size view (in its menu on a phone): pick one of the albums, the last used one, or create a new one. Deleting the album on the Albums page removes its keyword from the photos again (an event). Read the note at the top on keeping the albums across reindexing and DB rebuilds |
| `client/album-picker.ts` | That popup: a client element (a plain class, no framework) that runs in the browser (built with its own `client/tsconfig.json`) |
| `features/sample-messenger.ts` | A messenger for the Top Pick job (it only logs the photos) |

The buttons on the photos:

![Added buttons](buttons.png)
