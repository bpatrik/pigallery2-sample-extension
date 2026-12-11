"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addTaken = void 0;
const addTaken = (extension) => {
    extension.ui.addSection({
        id: 'taken',
        // client/taken.ts, built to .js: the browser loads it the first time the lightbox opens
        element: extension.ui.addClientElement('client/taken.js'),
        // under the text of the caption, at the bottom left of the lightbox
        placements: { lightbox: { position: 'caption' } }
    });
};
exports.addTaken = addTaken;
//# sourceMappingURL=taken.js.map