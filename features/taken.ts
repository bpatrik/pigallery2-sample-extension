// Example: a section in the lightbox, under the caption. It tells how long ago the photo or video was taken,
// e.g. "Taken 11 years ago, on a Saturday morning". All from the media's date, in the browser: no work for the server.
import {IExtensionObject} from '../node_modules/pigallery2-extension-kit';
import {TestConfig} from '../config';

export const addTaken = (extension: IExtensionObject<TestConfig>): void => {
  extension.ui.addSection({
    id: 'taken',
    // client/taken.ts, built to .js: the browser loads it the first time the lightbox opens
    element: extension.ui.addClientElement('client/taken.js'),
    // under the text of the caption, at the bottom left of the lightbox
    placements: {lightbox: {position: 'caption'}}
  });
};
