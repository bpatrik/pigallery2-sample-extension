// Example: a section, your own element in a fixed place of the app. This one shows a few numbers about the photos
// of the open folder or search, right above them. It only needs the media the page already has: no request to the server.
import {IExtensionObject} from '../node_modules/pigallery2-extension-kit';
import {TestConfig} from '../config';

export const addFolderStats = (extension: IExtensionObject<TestConfig>): void => {
  // The element: client/folder-stats.ts, built to .js. The browser loads it with the first page that shows the section.
  const folderStats = extension.ui.addClientElement('client/folder-stats.js');

  extension.ui.addSection({
    id: 'folder-stats',
    element: folderStats,
    // right above the photos, on every gallery page: the start page, folders and search results
    // (`views: ['folder', 'search']` would leave out the start page)
    placements: {gallery: {position: 'abovePhotos'}}
    // when.minRole defaults to User, so sharing links don't see it
  });
};
