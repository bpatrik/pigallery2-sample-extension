"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanUp = exports.init = void 0;
const tslib_1 = require("tslib");
// Including dev-kit interfaces. It is not necessary, it only helps development with types.
// You need to prefix them with ./node_modules
const pigallery2_extension_kit_1 = require("./node_modules/pigallery2-extension-kit");
const UserDTO_1 = require("./node_modules/pigallery2-extension-kit/lib/common/entities/UserDTO");
const SearchQueryDTO_1 = require("./node_modules/pigallery2-extension-kit/lib/common/entities/SearchQueryDTO");
// Including prod extension packages. You need to prefix them with ./node_modules
// lodash does not have types
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const _ = tslib_1.__importStar(require("./node_modules/lodash"));
// Importing packages that are available in the main app (listed in the packages.json in pigallery2)
const typeorm_1 = require("typeorm");
// Using typeorm for ORM
let TestLoggerEntity = class TestLoggerEntity {
};
tslib_1.__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.PrimaryGeneratedColumn)({ unsigned: true }),
    tslib_1.__metadata("design:type", Number)
], TestLoggerEntity.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], TestLoggerEntity.prototype, "text", void 0);
TestLoggerEntity = tslib_1.__decorate([
    (0, typeorm_1.Entity)()
], TestLoggerEntity);
const init = async (extension) => {
    extension.Logger.debug(`My extension is setting up. name: ${extension.extensionName}, id: ${extension.extensionId}`);
    /**
     * (Optional) Adding custom SQL table
     */
    await extension.db.setExtensionTables([TestLoggerEntity]);
    /**
     * (Optional) Using prod package
     */
    extension.Logger.silly('lodash prod package works: ', _.defaults({ 'a': 1 }, { 'a': 3, 'b': 2 }));
    /**
     * (Optional) Implementing lifecycles events with MetadataLoader example
     * */
    extension.events.gallery.MetadataLoader
        .loadPhotoMetadata.before(async (input, event) => {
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
    extension.events.gallery.MetadataLoader
        .loadPhotoMetadata.after(async (data) => {
        // Overrides the caption on all photos
        // NOTE: this needs db reset as MetadataLoader only runs during indexing time
        data.output.caption = extension.config.getConfig().myFavouriteNumber + '|PG2 sample extension:' + data.output.caption;
        // The return value of this function will be piped to the next after handler
        // or if no other handler then returned to the app
        return data.output;
    });
    /**
     * (Optional) Adding a REST api endpoint for logged-in users
     */
    extension.RESTApi.get.jsonResponse(['/sample'], UserDTO_1.UserRoles.User, async () => {
        // Inserting into our extension table and returning with the result
        const conn = await extension.db.getSQLConnection();
        await conn.getRepository(TestLoggerEntity).save({ text: 'called /sample at: ' + Date.now() });
        return await conn.getRepository(TestLoggerEntity).find();
    });
    /**
     * (Optional) Adding a button to all media elements to be able to delete them.
     * The app generates the route of the button. The handler runs on the server once per media, after the user confirmed the popup.
     * A clickable action needs the User role by default, so sharing links can't run it.
     */
    extension.ui.addAction({
        id: 'delete',
        label: 'Delete from DB',
        svgIcon: {
            viewBox: '0 0 448 512',
            items: '<path d="M136.7 5.9L128 32 32 32C14.3 32 0 46.3 0 64S14.3 96 32 96l384 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-96 0-8.7-26.1C306.9-7.2 294.7-16 280.9-16L167.1-16c-13.8 0-26 8.8-30.4 21.9zM416 144L32 144 53.1 467.1C54.7 492.4 75.7 512 101 512L347 512c25.3 0 46.3-19.6 47.9-44.9L416 144z"/>'
        },
        target: 'media',
        placements: ['mediaTile'],
        action: {
            form: {
                header: 'Deleting from DB',
                body: 'Are you sure? This will delete the photo from the DB only. Next indexing will readd this photo.',
                submitLabel: 'Delete',
                customFields: [
                    {
                        id: 'confirm',
                        label: 'confirm deletion',
                        type: 'boolean',
                        defaultValue: false,
                        required: true
                    }
                ]
            },
            after: 'reloadContent',
            // the repository only deletes media that the user may see
            handler: async ({ media, repository }) => {
                await repository.delete(media);
            }
        }
    });
    /**
     * (Optional) Adding buttons to edit the metadata. Photos and videos have different metadata,
     * so there are two actions: `when.media` picks the one that fits, and each popup only shows its own fields.
     */
    const editIcon = {
        viewBox: '0 0 512 512',
        items: '<path d="M352.9 21.2L308 66.1 445.9 204 490.8 159.1C504.4 145.6 512 127.2 512 108s-7.6-37.6-21.2-51.1L455.1 21.2C441.6 7.6 423.2 0 404 0s-37.6 7.6-51.1 21.2zM274.1 100L58.9 315.1c-10.7 10.7-18.5 24.1-22.6 38.7L.9 481.6c-2.3 8.3 0 17.3 6.2 23.4s15.1 8.5 23.4 6.2l127.8-35.5c14.6-4.1 27.9-11.8 38.7-22.6L412 237.9 274.1 100z"/>'
    };
    // Saves the fields of the form (the ones the popup showed). They keep their types (objects, lists, numbers),
    // but they come from the browser: a real extension should check them before saving.
    const saveMetadata = async ({ media, data, repository }) => {
        const fields = data.fields;
        if (!fields) {
            return;
        }
        // fps is only in the metadata of videos
        const metadata = media.metadata;
        if (fields.title !== undefined) {
            metadata.title = fields.title;
        }
        if (fields.caption !== undefined) {
            metadata.caption = fields.caption;
        }
        if (fields.cameraData !== undefined) {
            metadata.cameraData = fields.cameraData;
        }
        if (fields.positionData !== undefined) {
            metadata.positionData = fields.positionData;
        }
        if (fields.faces !== undefined) {
            metadata.faces = fields.faces;
        }
        if (fields.keywords !== undefined) {
            metadata.keywords = fields.keywords;
        }
        if (fields.size !== undefined) {
            metadata.size = fields.size;
        }
        if (fields.creationDate !== undefined) {
            metadata.creationDate = fields.creationDate;
        }
        if (fields.creationDateOffset !== undefined) {
            metadata.creationDateOffset = fields.creationDateOffset;
        }
        if (fields.fileSize !== undefined) {
            metadata.fileSize = fields.fileSize;
        }
        if (fields.bitRate !== undefined) {
            metadata.bitRate = fields.bitRate;
        }
        if (fields.duration !== undefined) {
            metadata.duration = fields.duration;
        }
        if (fields.fps !== undefined) {
            metadata.fps = fields.fps;
        }
        // Save the updated media entity (it only saves media that the user may see)
        await repository.save(media);
        extension.Logger.debug('Media entity updated successfully');
    };
    extension.ui.addAction({
        id: 'edit-photo',
        label: 'Edit photo metadata',
        svgIcon: editIcon,
        target: 'media',
        placements: ['mediaTile'],
        when: { media: 'photo' },
        action: {
            form: {
                header: 'Editing photo',
                body: 'Are you sure?',
                submitLabel: 'Save',
                fields: ['title', 'caption', 'cameraData', 'positionData', 'faces', 'keywords', 'size', 'creationDate', 'creationDateOffset', 'fileSize']
            },
            after: 'reloadContent',
            handler: saveMetadata
        }
    });
    extension.ui.addAction({
        id: 'edit-video',
        label: 'Edit video metadata',
        svgIcon: editIcon,
        target: 'media',
        placements: ['mediaTile'],
        when: { media: 'video' },
        action: {
            form: {
                header: 'Editing video',
                body: 'Are you sure?',
                submitLabel: 'Save',
                fields: ['title', 'caption', 'keywords', 'size', 'creationDate', 'creationDateOffset', 'fileSize', 'bitRate', 'duration', 'fps']
            },
            after: 'reloadContent',
            handler: saveMetadata
        }
    });
    /**
     * (Optional) Adding an indicator (a not clickable button: it has no action) to all photos with 4+ stars.
     * Note: button order matters, but always visible buttons will be shown first
     */
    extension.ui.addAction({
        id: 'great-photo',
        label: 'Great Photo',
        svgIcon: {
            viewBox: '0 0 640 640',
            items: '<path d="M341.5 45.1C337.4 37.1 329.1 32 320.1 32C311.1 32 302.8 37.1 298.7 45.1L225.1 189.3L65.2 214.7C56.3 216.1 48.9 222.4 46.1 231C43.3 239.6 45.6 249 51.9 255.4L166.3 369.9L141.1 529.8C139.7 538.7 143.4 547.7 150.7 553C158 558.3 167.6 559.1 175.7 555L320.1 481.6L464.4 555C472.4 559.1 482.1 558.3 489.4 553C496.7 547.7 500.4 538.8 499 529.8L473.7 369.9L588.1 255.4C594.5 249 596.7 239.6 593.9 231C591.1 222.4 583.8 216.1 574.8 214.7L415 189.3L341.5 45.1z"/>'
        },
        target: 'media',
        placements: ['mediaTile'],
        when: { metadata: [{ field: 'rating', comparator: '>=', value: 4 }] },
        alwaysVisible: true
    });
    /**
     * (Optional) Adding a button to create a logical album and add photos to it.
     * TODO: this is half baked solution. On reindex or DB reset (like after a version upgrade) the album will be lost or photos of the reindexed gallery will be missing.
     * Possible workarounds:
     * 1. (medium) store the keyword in a separate table and readd it after indexing (override that function in the extension)
     * 2. (easy) Read the current DB after indexing and make sure that the indexing output contains all album tags.
     * 3. (medium) Save the tag as a sidecar file next to the photo, so indexing will pick it up automatically.
     *     * (hard) Alternative of this solution is to store the sidecar in the tmp folder and override the indexing to also read sidecars from the tmp folder.
     */
    extension.ui.addAction({
        id: 'add-to-album',
        label: 'Add to album',
        svgIcon: {
            viewBox: '0 0 512 512',
            items: '<rect x="64" y="176" width="384" height="256" rx="28.87" ry="28.87" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="32"/><path stroke="currentColor" stroke-linecap="round" stroke-miterlimit="10" stroke-width="32" d="M144 80h224M112 128h288"/>'
        },
        target: 'media',
        placements: ['mediaTile'],
        when: { minRole: UserDTO_1.UserRoles.User }, // the default for clickable actions: guests / sharings should not add photos to albums
        action: {
            form: {
                header: 'Add to Album',
                body: 'Adding photo to the album. This will add a <album name> keyword to the given photo and create an album to show those keywords. On database reset or folder reindexing this info will be lost. Consider saving this keyword next to the photo as a sidecar file or using a second table to store this information.',
                submitLabel: 'Add',
                customFields: [
                    {
                        id: 'album',
                        label: 'Album name',
                        type: 'string',
                        keepValue: true, // make it easier to add multiple photos to the same album by remembering the album name
                        defaultValue: 'Album name',
                        required: true
                    }
                ]
            },
            after: 'reloadContent', // render newly added tag on the photos
            handler: async ({ media, data, repository }) => {
                const albumName = data.customFields?.album;
                if (typeof albumName !== 'string' || !albumName.trim()) {
                    // the message shows up in the popup
                    throw new pigallery2_extension_kit_1.ExtensionError(400, 'No album name provided');
                }
                // Create the album keyword
                const albumKey = 'pg-album:' + albumName.toLowerCase()
                    .trim()
                    .replace(/[^a-z0-9]+/g, '-') // Replace groups of non-alphanumeric characters with one hyphen
                    .replace(/^-+|-+$/g, ''); // Remove hyphens from the start or end
                // Save the updated media entity
                media.metadata.keywords = media.metadata.keywords || []; // make sure this media has keywords.
                media.metadata.keywords.push(albumKey);
                await repository.save(media);
                // create the album if not exists
                await extension._app.objectManagers.AlbumManager.addIfNotExistSavedSearch(albumName, {
                    type: SearchQueryDTO_1.SearchQueryTypes.keyword,
                    value: albumKey,
                    matchType: SearchQueryDTO_1.TextSearchQueryMatchTypes.exact_match
                }, false);
                extension.Logger.debug('Media added to album: ' + albumName);
            }
        }
    });
    /**
     * (Optional) Creating a messenger. You can use it with TopPickJob to send photos
     */
    extension.messengers.addMessenger('SampleMessenger', 
    /**
     * (Optional) Creating messenger config (these values will be requested in the TopPickJob)
     * Note: Jobs cant use typeconfig yet, so it uses a different way for configuration
     */
    [{
            id: 'text', // same as the keys in the function template above
            type: 'string',
            name: 'just a text',
            description: 'nothing to mention here',
            defaultValue: 'I hand picked these photos just for you:',
        }], {
        sendMedia: async (c, m) => {
            console.log('config got:', c.text);
            // we are not sending the photos anywhere, just logging them on the console.
            console.log(m);
        }
    });
};
exports.init = init;
const cleanUp = async (extension) => {
    extension.Logger.debug('Cleaning up');
    /*
    * No need to clean up changed through extension.db,  extension.RESTApi, extension.events or extension.ui
    * */
};
exports.cleanUp = cleanUp;
//# sourceMappingURL=server.js.map