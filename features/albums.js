"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addAlbums = void 0;
/**
 * Example: an 'Add to album' button with its own popup, written as a client element (client/album-picker.ts).
 *
 * How it works:
 * - An album of this extension is a keyword on the photos (e.g. `pg-album:summer`) and a saved search for that keyword.
 * - The popup lists these albums (GET /albums), offers the last used one and can create a new one.
 * - Deleting such an album (e.g. on the Albums page) removes its keyword from the photos again.
 *
 * NOTE: this is a half baked solution: the DB is only a cache of the photo folder.
 * Reindexing a folder reads the photos again, so their album keywords are gone (the album stays, but shows fewer photos).
 * A DB rebuild (e.g. after an upgrade that changes the DB) drops everything but the users, so the albums are gone too.
 * Ways to keep them:
 * 1. (medium) Store which photo is in which album in your own table (extension.db.setExtensionTables) and add the keywords back
 *    after indexing (e.g. in MetadataLoader.loadPhotoMetadata.after). Your table survives reindexing,
 *    but a DB rebuild drops it too, like every other table.
 * 2. (medium) Keep that list in a file of your extension instead (e.g. JSON): it survives a DB rebuild as well,
 *    and the albums can be recreated from it.
 * 3. (medium) Save the keyword in a sidecar file next to the photo, so indexing picks it up (but it changes the photo folder).
 *     * (hard) Alternatively store the sidecar in the temp folder and make indexing read sidecars from there too.
 */
const pigallery2_extension_kit_1 = require("../node_modules/pigallery2-extension-kit");
const UserDTO_1 = require("../node_modules/pigallery2-extension-kit/lib/common/entities/UserDTO");
const SearchQueryDTO_1 = require("../node_modules/pigallery2-extension-kit/lib/common/entities/SearchQueryDTO");
const ALBUM_KEYWORD_PREFIX = 'pg-album:';
/** 'Summer 2024' -> 'pg-album:summer-2024'. Keeps letters and digits of any language (e.g. á, ő). */
const albumKeyword = (albumName) => ALBUM_KEYWORD_PREFIX + albumName.toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-') // Replace groups of characters that are not letters or digits with one hyphen
    .replace(/^-+|-+$/g, ''); // Remove hyphens from the start or end
/** True for the saved search of an album of this extension: exactly one album keyword. */
const isAlbumQuery = (query) => {
    const q = query;
    return q?.type === SearchQueryDTO_1.SearchQueryTypes.keyword && q.matchType === SearchQueryDTO_1.TextSearchQueryMatchTypes.exact_match &&
        typeof q.value === 'string' && q.value.startsWith(ALBUM_KEYWORD_PREFIX);
};
const addAlbums = (extension) => {
    // 1. The popup: the browser loads this file the first time the popup opens, and creates a new popup for every click.
    // Only the files the extension declares are served, and only to logged-in users (User and above by default).
    const albumPicker = extension.ui.addClientElement('client/album-picker.js');
    // 2. The albums the popup lists: the saved searches for exactly one album keyword, that the user may see.
    extension.RESTApi.get.jsonResponse(['/albums'], UserDTO_1.UserRoles.User, async ({ session }) => (await extension.gallery.getAlbums(session))
        .filter(a => isAlbumQuery(a.searchQuery))
        .map(a => a.name)
        .sort((a, b) => a.localeCompare(b)));
    // 3. The button. Its popup is the client element instead of a form.
    extension.ui.addAction({
        id: 'add-to-album',
        label: 'Add to album',
        svgIcon: {
            viewBox: '0 0 512 512',
            items: '<rect x="64" y="176" width="384" height="256" rx="28.87" ry="28.87" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="32"/><path stroke="currentColor" stroke-linecap="round" stroke-miterlimit="10" stroke-width="32" d="M144 80h224M112 128h288"/>'
        },
        target: 'media',
        placements: { mediaTile: {}, lightbox: {} }, // on the tiles, and in the lightbox's top bar (in its menu on a phone)
        when: { minRole: UserDTO_1.UserRoles.User }, // the default for clickable actions: guests / sharings should not add photos to albums
        action: {
            element: albumPicker, // what addClientElement returned
            after: 'reloadContent', // render newly added tag on the photos
            // `data` is what the element submits; it comes from the browser, so check it
            handler: async ({ media, data, repository }) => {
                const albumName = typeof data.album === 'string' ? data.album.trim() : '';
                if (!albumName) {
                    // the message shows up in the popup
                    throw new pigallery2_extension_kit_1.ExtensionError(400, 'No album name provided');
                }
                const albumKey = albumKeyword(albumName);
                if (albumKey === ALBUM_KEYWORD_PREFIX) {
                    throw new pigallery2_extension_kit_1.ExtensionError(400, 'The album name needs at least one letter or digit');
                }
                // Save the updated media entity
                media.metadata.keywords = media.metadata.keywords || []; // make sure this media has keywords.
                if (!media.metadata.keywords.includes(albumKey)) {
                    media.metadata.keywords.push(albumKey);
                    await repository.save(media);
                }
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
    // 4. Deleting one of these albums also removes its keyword from the photos (an app event).
    // `before` still finds the album in the DB, so it reads the keyword; `after` only runs if the album was deleted, so it removes it.
    const deletedAlbumKeywords = new Map();
    extension.events.gallery.AlbumManager.deleteAlbum.before(async (input) => {
        const [id] = input;
        // DANGEROUS: no access checks. Fine here: the album is deleted for everyone, by a user who may edit albums
        const conn = await extension.db.getSQLConnection();
        const album = await conn.getRepository('SavedSearchEntity').findOneBy({ id });
        if (album && isAlbumQuery(album.searchQuery)) {
            deletedAlbumKeywords.set(id, album.searchQuery.value);
        }
        return input;
    });
    extension.events.gallery.AlbumManager.deleteAlbum.after(async ({ input, output }) => {
        const keyword = deletedAlbumKeywords.get(input[0]);
        deletedAlbumKeywords.delete(input[0]);
        if (keyword) {
            await removeKeywordFromAllMedia(keyword);
        }
        return output;
    });
    const removeKeywordFromAllMedia = async (keyword) => {
        const conn = await extension.db.getSQLConnection();
        const repo = conn.getRepository('MediaEntity');
        // keywords is a comma separated text column: LIKE finds the candidates, the exact match is checked below
        const candidates = await repo.createQueryBuilder('media')
            .leftJoinAndSelect('media.directory', 'directory')
            .where('media.metadata.keywords LIKE :keyword', { keyword: '%' + keyword + '%' })
            .getMany();
        const changedDirs = new Map();
        for (const media of candidates) {
            const keywords = media.metadata.keywords ?? [];
            if (!keywords.includes(keyword)) {
                continue;
            }
            await repo.update(media.id, { metadata: { keywords: keywords.filter(k => k !== keyword) } });
            changedDirs.set(media.directory.id, media.directory);
        }
        // the app caches the folders: refresh the changed ones, once each
        for (const dir of changedDirs.values()) {
            await extension._app.objectManagers.onDataChange(dir);
        }
        extension.Logger.debug(`Removed ${keyword} from the media of ${changedDirs.size} folder(s)`);
    };
};
exports.addAlbums = addAlbums;
//# sourceMappingURL=albums.js.map