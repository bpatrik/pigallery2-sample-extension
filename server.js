"use strict";
// The entry point of the extension: the app calls init() when it starts (or reloads the extensions) and cleanUp() before it unloads them.
// Each feature lives in its own file in features/, so you can read (or copy) one without the others.
// The configuration of the extension is in config.ts, the browser code (the album popup, the sections) in client/.
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanUp = exports.init = void 0;
const tslib_1 = require("tslib");
// lodash does not have types
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const _ = tslib_1.__importStar(require("./node_modules/lodash"));
const sample_route_1 = require("./features/sample-route");
const caption_prefix_1 = require("./features/caption-prefix");
const delete_button_1 = require("./features/delete-button");
const edit_buttons_1 = require("./features/edit-buttons");
const great_photo_badge_1 = require("./features/great-photo-badge");
const albums_1 = require("./features/albums");
const folder_stats_1 = require("./features/folder-stats");
const color_palette_1 = require("./features/color-palette");
const taken_1 = require("./features/taken");
const video_preview_1 = require("./features/video-preview");
const low_quality_1 = require("./features/low-quality");
const year_in_pixels_1 = require("./features/year-in-pixels");
const color_search_1 = require("./features/color-search");
const sample_messenger_1 = require("./features/sample-messenger");
/** Stops the background work of the colour search, see cleanUp. */
let stopColorSearch;
const init = async (extension) => {
    // PiGallery2 3.x doesn't check "engines" of the package.json, and an error in init() would stop the whole app there
    if (typeof extension.ui.addAction !== 'function') {
        extension.Logger.error('This version needs PiGallery2 4.0 or newer. For 3.x, see https://github.com/bpatrik/pigallery2-sample-extension/tree/3.x');
        return;
    }
    extension.Logger.debug(`My extension is setting up. name: ${extension.extensionName}, id: ${extension.extensionId}`);
    // Using a package of the extension (listed in its package.json)
    extension.Logger.silly('lodash prod package works: ', _.defaults({ 'a': 1 }, { 'a': 3, 'b': 2 }));
    // Every feature is optional: remove the line and its file if you don't need it.
    await (0, sample_route_1.addSampleRoute)(extension); // own DB table + REST endpoint (GET /sample)
    (0, caption_prefix_1.addCaptionPrefix)(extension); // events: changes the caption of the photos during indexing
    // Buttons on the photos and videos, in this order
    (0, delete_button_1.addDeleteButton)(extension); // button with a popup form: deletes the media from the DB
    (0, edit_buttons_1.addEditButtons)(extension); // buttons with the built-in metadata fields: edit photo / video metadata
    (0, great_photo_badge_1.addGreatPhotoBadge)(extension); // not clickable badge on photos with 4+ stars
    (0, albums_1.addAlbums)(extension); // button with its own popup (a custom element): adds the photo to an album
    // Your own elements in fixed places of the app
    (0, folder_stats_1.addFolderStats)(extension); // a section above the photos: a few numbers about the photos of the folder
    (0, color_palette_1.addColorPalette)(extension); // a section in the lightbox's info panel: the main colours of the photo
    (0, taken_1.addTaken)(extension); // a section in the lightbox, under the caption: how long ago the photo was taken
    (0, video_preview_1.addVideoPreview)(extension); // a section on the tiles of the grid: a video plays on its tile while the mouse is over it
    (0, low_quality_1.addLowQuality)(extension); // a section in the place of the thumbnail: photos with 0-1 stars (or none) show in gray with a 'Low quality' banner
    // Your own page in the app
    (0, year_in_pixels_1.addYearInPixels)(extension); // a page with a tab in the navbar: a year as a grid of days, the more photos the stronger the colour
    // Work in the background, and a smarter search
    stopColorSearch = (0, color_search_1.addColorSearch)(extension); // events and a job: searching for a colour, e.g. 'red', also finds the photos that look red
    (0, sample_messenger_1.addSampleMessenger)(extension); // a messenger for the Top Pick job
};
exports.init = init;
const cleanUp = async (extension) => {
    extension.Logger.debug('Cleaning up');
    /*
    * No need to clean up changed through extension.db,  extension.RESTApi, extension.events, extension.ui, extension.jobs or extension.messengers
    * */
    // But what the extension started itself (e.g. a timer or a queue) has to be stopped here
    await stopColorSearch?.();
};
exports.cleanUp = cleanUp;
//# sourceMappingURL=server.js.map