"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addVideoPreview = void 0;
const UserDTO_1 = require("../node_modules/pigallery2-extension-kit/lib/common/entities/UserDTO");
const addVideoPreview = (extension) => {
    // the video file of the preview: the app checks that the user may see this media (also its folder and the sharing).
    // sendFile answers range requests too, so the browser loads only what it plays.
    extension.RESTApi.get.mediaRawResponse(['/preview/*mediaPath'], UserDTO_1.UserRoles.User, ({ fullPath, res }) => {
        res.sendFile(fullPath);
    });
    extension.ui.addSection({
        id: 'video-preview',
        // client/video-preview.ts, built to .js: the browser loads it the first time a video's tile is hovered
        element: extension.ui.addClientElement('client/video-preview.js'),
        // a layer over the whole tile, only while the mouse is over it ('hover' is the default)
        placements: { mediaTile: { show: 'hover' } },
        // only videos; checked for every tile
        when: { media: 'video' }
    });
};
exports.addVideoPreview = addVideoPreview;
//# sourceMappingURL=video-preview.js.map