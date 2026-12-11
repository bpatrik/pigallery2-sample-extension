"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addFolderStats = void 0;
const addFolderStats = (extension) => {
    // The element: client/folder-stats.ts, built to .js. The browser loads it with the first page that shows the section.
    const folderStats = extension.ui.addClientElement('client/folder-stats.js');
    extension.ui.addSection({
        id: 'folder-stats',
        element: folderStats,
        // right above the photos, on every gallery page: the start page, folders and search results
        // (`views: ['folder', 'search']` would leave out the start page)
        placements: { gallery: { position: 'abovePhotos' } }
        // when.minRole defaults to User, so sharing links don't see it
    });
};
exports.addFolderStats = addFolderStats;
//# sourceMappingURL=folder-stats.js.map