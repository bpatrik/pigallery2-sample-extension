// Example: a section on the tiles of the grid. While the mouse is over a video's tile, the video plays on it, muted:
// a preview without opening it. The element exists only while the tile is hovered, so only one video loads at a time.
// The browser plays the file itself: only formats it can play (e.g. mp4) work. A phone has no hover, so it shows nothing there.
import {IExtensionObject} from '../node_modules/pigallery2-extension-kit';
import {UserRoles} from '../node_modules/pigallery2-extension-kit/lib/common/entities/UserDTO';
import {TestConfig} from '../config';

export const addVideoPreview = (extension: IExtensionObject<TestConfig>): void => {
  // the video file of the preview: the app checks that the user may see this media (also its folder and the sharing).
  // sendFile answers range requests too, so the browser loads only what it plays.
  extension.RESTApi.get.mediaRawResponse(['/preview/*mediaPath'], UserRoles.User, ({fullPath, res}) => {
    res.sendFile(fullPath);
  });

  extension.ui.addSection({
    id: 'video-preview',
    // client/video-preview.ts, built to .js: the browser loads it the first time a video's tile is hovered
    element: extension.ui.addClientElement('client/video-preview.js'),
    // a layer over the whole tile, only while the mouse is over it ('hover' is the default)
    placements: {mediaTile: {show: 'hover'}},
    // only videos; checked for every tile
    when: {media: 'video'}
  });
};
