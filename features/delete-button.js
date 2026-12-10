"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addDeleteButton = void 0;
const addDeleteButton = (extension) => {
    // The app generates the route of the button. The handler runs on the server once per media, after the user confirmed the popup.
    // A clickable action needs the User role by default, so sharing links can't run it.
    extension.ui.addAction({
        id: 'delete',
        label: 'Delete from DB',
        svgIcon: {
            viewBox: '0 0 448 512',
            items: '<path d="M136.7 5.9L128 32 32 32C14.3 32 0 46.3 0 64S14.3 96 32 96l384 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-96 0-8.7-26.1C306.9-7.2 294.7-16 280.9-16L167.1-16c-13.8 0-26 8.8-30.4 21.9zM416 144L32 144 53.1 467.1C54.7 492.4 75.7 512 101 512L347 512c25.3 0 46.3-19.6 47.9-44.9L416 144z"/>'
        },
        target: 'media',
        placements: { mediaTile: {} },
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
};
exports.addDeleteButton = addDeleteButton;
//# sourceMappingURL=delete-button.js.map