"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addCaptionPrefix = void 0;
const addCaptionPrefix = (extension) => {
    // `before` runs before the app reads the metadata of a photo, and can change its input
    extension.events.gallery.MetadataLoader.loadPhotoMetadata.before(async (input, event) => {
        extension.Logger.silly('onBefore: processing: ', JSON.stringify(input));
        // The return value of this function will be piped to the next before handler
        // or if no other handler then returned to the app
        return input;
        /*
        * (Optional) It is possible to prevent default run and return with the expected out output of the MetadataLoader.loadPhotoMetadata
        NOTE: if event.stopPropagation = true, MetadataLoader.loadPhotoMetadata.after won't be called.
        event.stopPropagation = true;
        return {
          size: {width: 1, height: 1},
          fileSize: 1,
          creationDate: 0
        } as PhotoMetadata;
        */
    });
    // `after` runs after the app read the metadata, and can change its output
    extension.events.gallery.MetadataLoader.loadPhotoMetadata.after(async (data) => {
        // Overrides the caption on all photos
        // NOTE: this needs db reset as MetadataLoader only runs during indexing time
        data.output.caption = extension.config.getConfig().myFavouriteNumber + '|PG2 sample extension:' + data.output.caption;
        // The return value of this function will be piped to the next after handler
        // or if no other handler then returned to the app
        return data.output;
    });
};
exports.addCaptionPrefix = addCaptionPrefix;
//# sourceMappingURL=caption-prefix.js.map