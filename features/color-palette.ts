// Example: a section in the lightbox's info panel. It shows the main colours of the photo, right after its file details;
// a click on a colour copies its code. The browser reads the colours from a small thumbnail: no work for the server.
import {IExtensionObject} from '../node_modules/pigallery2-extension-kit';
import {TestConfig} from '../config';

export const addColorPalette = (extension: IExtensionObject<TestConfig>): void => {
  extension.ui.addSection({
    id: 'color-palette',
    // client/color-palette.ts, built to .js: the browser loads it the first time the info panel shows it
    element: extension.ui.addClientElement('client/color-palette.js'),
    // after the file row (name, size, resolution) of the info panel
    placements: {infoPanel: {after: 'file'}},
    // only photos; checked again on next and previous
    when: {media: 'photo'}
  });
};
