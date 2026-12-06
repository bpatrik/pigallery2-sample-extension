// Example: hooking into the app with events. Changes the caption of every photo while it is indexed.
import {IExtensionObject} from '../node_modules/pigallery2-extension-kit';
import {PhotoMetadata} from '../node_modules/pigallery2-extension-kit/lib/common/entities/PhotoDTO';
import {TestConfig} from '../config';

export const addCaptionPrefix = (extension: IExtensionObject<TestConfig>): void => {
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
  extension.events.gallery.MetadataLoader.loadPhotoMetadata.after(async (data: { input: [string], output: PhotoMetadata }) => {
    // Overrides the caption on all photos
    // NOTE: this needs db reset as MetadataLoader only runs during indexing time
    data.output.caption = extension.config.getConfig().myFavouriteNumber + '|PG2 sample extension:' + data.output.caption;
    // The return value of this function will be piped to the next after handler
    // or if no other handler then returned to the app
    return data.output;
  });
};
