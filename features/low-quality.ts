// Example: a section in the place of the media. On the tiles of the grid, photos with 0 or 1 star (or none) show in gray with a 'Low quality' banner,
// all the time: the element shows the photo itself, instead of the app's thumbnail.
// The app doesn't load its own thumbnail for these tiles; if the element can't show the photo, it gives up and the app shows its own.
import {IExtensionObject} from '../node_modules/pigallery2-extension-kit';
import {TestConfig} from '../config';

export const addLowQuality = (extension: IExtensionObject<TestConfig>): void => {
  extension.ui.addSection({
    id: 'low-quality',
    // client/low-quality.ts, built to .js: the browser loads it the first time a tile of such a photo shows
    element: extension.ui.addClientElement('client/low-quality.js'),
    // in the place of the tile's thumbnail, always ('error' would show it only if the app can't make the thumbnail)
    placements: {mediaTileContent: {on: 'always'}},
    // every photo: the element itself gives the better ones back to the app. when.metadata can't do it, as a photo without
    // a rating should count as 0 stars, and a missing field never matches a comparison
    // ({field: 'rating', comparator: '<=', value: 1} would leave out the photos without a rating)
    when: {media: 'photo'}
  });
};
