"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addLowQuality = void 0;
const addLowQuality = (extension) => {
    extension.ui.addSection({
        id: 'low-quality',
        // client/low-quality.ts, built to .js: the browser loads it the first time a tile of such a photo shows
        element: extension.ui.addClientElement('client/low-quality.js'),
        // in the place of the tile's thumbnail, always ('error' would show it only if the app can't make the thumbnail)
        placements: { mediaTileContent: { on: 'always' } },
        // every photo: the element itself gives the better ones back to the app. when.metadata can't do it, as a photo without
        // a rating should count as 0 stars, and a missing field never matches a comparison
        // ({field: 'rating', comparator: '<=', value: 1} would leave out the photos without a rating)
        when: { media: 'photo' }
    });
};
exports.addLowQuality = addLowQuality;
//# sourceMappingURL=low-quality.js.map