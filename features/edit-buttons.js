"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addEditButtons = void 0;
// Example: buttons that edit the metadata, with the app's built-in metadata fields in the popup.
const pigallery2_extension_kit_1 = require("../node_modules/pigallery2-extension-kit");
const editIcon = {
    viewBox: '0 0 512 512',
    items: '<path d="M352.9 21.2L308 66.1 445.9 204 490.8 159.1C504.4 145.6 512 127.2 512 108s-7.6-37.6-21.2-51.1L455.1 21.2C441.6 7.6 423.2 0 404 0s-37.6 7.6-51.1 21.2zM274.1 100L58.9 315.1c-10.7 10.7-18.5 24.1-22.6 38.7L.9 481.6c-2.3 8.3 0 17.3 6.2 23.4s15.1 8.5 23.4 6.2l127.8-35.5c14.6-4.1 27.9-11.8 38.7-22.6L412 237.9 274.1 100z"/>'
};
/**
 * Photos and videos have different metadata, so there are two buttons:
 * `when.media` picks the one that fits, and each popup only shows its own fields.
 * A third one edits only the keywords: in the info panel it sits right below them.
 */
const addEditButtons = (extension) => {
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
        placements: { mediaTile: {}, infoPanel: {} }, // on the tiles, and in the lightbox's info panel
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
        id: 'edit-keywords',
        label: 'Edit keywords',
        svgIcon: editIcon,
        target: 'media',
        // in the lightbox's info panel, right after its keywords row
        // (a media without keywords has no such row: the button then shows after the closest row above it)
        placements: { infoPanel: { after: 'keywords' } },
        action: {
            form: {
                header: 'Editing keywords',
                submitLabel: 'Save',
                fields: ['keywords']
            },
            after: 'reloadContent',
            handler: async ({ media, data, repository }) => {
                const keywords = data.fields?.keywords;
                // it comes from the browser: check it
                if (!Array.isArray(keywords) || !keywords.every(k => typeof k === 'string')) {
                    throw new pigallery2_extension_kit_1.ExtensionError(400, 'The keywords must be a list of texts');
                }
                media.metadata.keywords = [...new Set(keywords.map(k => k.trim()).filter(k => k !== ''))];
                await repository.save(media);
            }
        }
    });
    extension.ui.addAction({
        id: 'edit-video',
        label: 'Edit video metadata',
        svgIcon: editIcon,
        target: 'media',
        placements: { mediaTile: {}, infoPanel: {} }, // on the tiles, and in the lightbox's info panel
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
};
exports.addEditButtons = addEditButtons;
//# sourceMappingURL=edit-buttons.js.map