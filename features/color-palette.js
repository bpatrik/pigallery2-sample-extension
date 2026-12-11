"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addColorPalette = void 0;
const addColorPalette = (extension) => {
    extension.ui.addSection({
        id: 'color-palette',
        // client/color-palette.ts, built to .js: the browser loads it the first time the info panel shows it
        element: extension.ui.addClientElement('client/color-palette.js'),
        // after the file row (name, size, resolution) of the info panel
        placements: { infoPanel: { after: 'file' } },
        // only photos; checked again on next and previous
        when: { media: 'photo' }
    });
};
exports.addColorPalette = addColorPalette;
//# sourceMappingURL=color-palette.js.map