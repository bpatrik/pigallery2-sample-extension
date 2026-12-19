// The entry point of the extension: the app calls init() when it starts (or reloads the extensions) and cleanUp() before it unloads them.
// Each feature lives in its own file in features/, so you can read (or copy) one without the others.
// The configuration of the extension is in config.ts, the browser code (the album popup, the sections) in client/.

// Including dev-kit interfaces. It is not necessary, it only helps development with types.
// You need to prefix packages of the extension with ./node_modules
import {IExtensionObject} from './node_modules/pigallery2-extension-kit';
// lodash does not have types
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import * as _ from './node_modules/lodash';
import {TestConfig} from './config';
import {addSampleRoute} from './features/sample-route';
import {addCaptionPrefix} from './features/caption-prefix';
import {addDeleteButton} from './features/delete-button';
import {addEditButtons} from './features/edit-buttons';
import {addGreatPhotoBadge} from './features/great-photo-badge';
import {addAlbums} from './features/albums';
import {addFolderStats} from './features/folder-stats';
import {addColorPalette} from './features/color-palette';
import {addTaken} from './features/taken';
import {addVideoPreview} from './features/video-preview';
import {addLowQuality} from './features/low-quality';
import {addYearInPixels} from './features/year-in-pixels';
import {addColorSearch} from './features/color-search';
import {addSampleMessenger} from './features/sample-messenger';

/** Stops the background work of the colour search, see cleanUp. */
let stopColorSearch: (() => Promise<void>) | undefined;

export const init = async (extension: IExtensionObject<TestConfig>): Promise<void> => {
  // PiGallery2 3.x doesn't check "engines" of the package.json, and an error in init() would stop the whole app there
  if (typeof extension.ui.addAction !== 'function') {
    extension.Logger.error('This version needs PiGallery2 4.0 or newer. For 3.x, see https://github.com/bpatrik/pigallery2-sample-extension/tree/3.x');
    return;
  }

  extension.Logger.debug(`My extension is setting up. name: ${extension.extensionName}, id: ${extension.extensionId}`);
  // Using a package of the extension (listed in its package.json)
  extension.Logger.silly('lodash prod package works: ', _.defaults({'a': 1}, {'a': 3, 'b': 2}));

  // Every feature is optional: remove the line and its file if you don't need it.
  await addSampleRoute(extension);  // own DB table + REST endpoint (GET /sample)
  addCaptionPrefix(extension);      // events: changes the caption of the photos during indexing

  // Buttons on the photos and videos, in this order
  addDeleteButton(extension);       // button with a popup form: deletes the media from the DB
  addEditButtons(extension);        // buttons with the built-in metadata fields: edit photo / video metadata
  addGreatPhotoBadge(extension);    // not clickable badge on photos with 4+ stars
  addAlbums(extension);             // button with its own popup (a custom element): adds the photo to an album

  // Your own elements in fixed places of the app
  addFolderStats(extension);        // a section above the photos: a few numbers about the photos of the folder
  addColorPalette(extension);       // a section in the lightbox's info panel: the main colours of the photo
  addTaken(extension);              // a section in the lightbox, under the caption: how long ago the photo was taken
  addVideoPreview(extension);       // a section on the tiles of the grid: a video plays on its tile while the mouse is over it
  addLowQuality(extension);         // a section in the place of the thumbnail: photos with 0-1 stars (or none) show in gray with a 'Low quality' banner

  // Your own page in the app
  addYearInPixels(extension);       // a page with a tab in the navbar: a year as a grid of days, the more photos the stronger the colour

  // Work in the background, and a smarter search
  stopColorSearch = addColorSearch(extension); // events and a job: searching for a colour, e.g. 'red', also finds the photos that look red

  addSampleMessenger(extension);    // a messenger for the Top Pick job
};

export const cleanUp = async (extension: IExtensionObject<TestConfig>): Promise<void> => {
  extension.Logger.debug('Cleaning up');
  /*
  * No need to clean up changed through extension.db,  extension.RESTApi, extension.events, extension.ui, extension.jobs or extension.messengers
  * */
  // But what the extension started itself (e.g. a timer or a queue) has to be stopped here
  await stopColorSearch?.();
};
