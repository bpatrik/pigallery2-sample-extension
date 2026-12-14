// Example: finding photos by their main colour. Searching for a colour, e.g. 'red', also finds the photos that look red, the best match first.
// It shows how the parts of a bigger feature (e.g. an AI search) fit together:
// 1. an event after a folder is indexed, and a job for the photos from before, to look at every photo once, in the background
// 2. the app's thumbnails, to read the colours without opening the full photos
// 3. a file in the folder of the extension, to remember the colours (a DB rebuild doesn't delete it)
// 4. an event after a search, to add the photos and to rank them with `relevance`
import * as fs from 'node:fs';
import * as path from 'node:path';
// A package of the main app needs no ./node_modules prefix
import sharp from 'sharp';
import {FindOptionsWhere, In} from 'typeorm';
import {IExtensionObject} from '../node_modules/pigallery2-extension-kit';
import {SearchQueryDTO, SearchQueryTypes, TextSearch} from '../node_modules/pigallery2-extension-kit/lib/common/entities/SearchQueryDTO';
import {TestConfig} from '../config';

const COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'black', 'white'] as const;
type Color = typeof COLORS[number];

/** What is remembered of a photo or video. The size and the date tell if the file changed since then. */
interface MediaColors {
  size: number;
  date: number;
  /** How much of the picture has the colour, from 0 to 1. Colours below MIN_SHARE are missing. */
  shares: Partial<Record<Color, number>>;
}

/** The colours by folder, then by file name. Not by the id of the media: the ids change when the app rebuilds its DB. */
type ColorIndex = Record<string, Record<string, MediaColors>>;

/** The parts of a media that are the same in the event, in the job and in the DB. */
interface MediaFile {
  name: string;
  metadata: { fileSize: number, creationDate: number };
}

interface Folder {
  path: string;
  name: string;
}

/** A picture with less of a colour is not a match, one with GREAT_SHARE or more is a 100% match. */
const MIN_SHARE = 0.2;
const GREAT_SHARE = 0.6;
/** The most photos a search gets from here, and how many of them one DB query loads. */
const MAX_FOUND = 500;
const CHUNK = 100;
const SAVE_DELAY = 5000;

/** The data folder of this extension: an update keeps it, deleting the extension deletes it. This file is in features/, so one level up. */
const DATA_FILE = path.join(__dirname, '..', 'data', 'colors.json');

/** The colour of a pixel, or null for e.g. gray and brown ones. */
const colorOf = (r: number, g: number, b: number): Color | null => {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max < 45) {
    return 'black';
  }
  if (min > 215) {
    return 'white';
  }
  const range = max - min;
  if (range / max < 0.3 || max < 80) {
    return null; // too gray or too dark to have a colour
  }
  // the place on the colour wheel, in degrees: red is 0, green 120, blue 240
  const hue = 60 * (max === r ? (g - b) / range + 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4) % 360;
  if (hue < 15 || hue >= 345) {
    return 'red';
  }
  if (hue < 42) {
    return max > 170 ? 'orange' : null; // a dark orange is brown
  }
  return hue < 68 ? 'yellow' : hue < 170 ? 'green' : hue < 260 ? 'blue' : hue < 295 ? 'purple' : 'pink';
};

/** Reads how much of the picture has which colour. */
const readShares = async (file: string): Promise<MediaColors['shares']> => {
  // a tiny picture is enough for its colours
  const {data, info} = await sharp(file).resize(40, 40, {fit: 'fill'}).removeAlpha().toColourspace('srgb').raw()
    .toBuffer({resolveWithObject: true});
  const pixels = info.width * info.height;
  const counts = new Map<Color, number>();
  for (let i = 0; i < data.length; i += info.channels) {
    const color = colorOf(data[i], data[i + 1], data[i + 2]);
    if (color) {
      counts.set(color, (counts.get(color) ?? 0) + 1);
    }
  }
  return Object.fromEntries([...counts]
    .map(([color, count]) => [color, Math.round(count / pixels * 100) / 100] as const)
    .filter(([, share]) => share >= MIN_SHARE));
};

/** The searched colour, if the search is nothing but the name of a colour. */
const searchedColor = (query: SearchQueryDTO): Color | null => {
  const {type, negate, value} = query as TextSearch;
  if (type !== SearchQueryTypes.any_text || negate) {
    return null;
  }
  return COLORS.find(c => c === value.trim().toLowerCase()) ?? null;
};

/** The colours of the photos, kept in memory and in DATA_FILE. */
class ColorStore {
  private index: ColorIndex = {};
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly onError: (error: unknown) => void) {
    try {
      this.index = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    } catch (e) {
      // no file yet: the first start. An unreadable one starts empty too: the job fills it again
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') {
        onError(e);
      }
    }
  }

  /** The path of a folder in the app's DB ends with a slash (a backslash on Windows), e.g. './' and '2024/' */
  private static key(folder: Folder): string {
    return folder.path + folder.name;
  }

  private static folder(key: string): Folder {
    const nameAt = key.lastIndexOf(path.sep) + 1;
    return {path: key.substring(0, nameAt), name: key.substring(nameAt)};
  }

  /** True if the colours of this version of the file are known. */
  has(folder: Folder, {name, metadata}: MediaFile): boolean {
    const known = this.index[ColorStore.key(folder)]?.[name];
    return known?.size === metadata.fileSize && known.date === metadata.creationDate;
  }

  set(folder: Folder, {name, metadata}: MediaFile, shares: MediaColors['shares']): void {
    const media = this.index[ColorStore.key(folder)] ??= {};
    media[name] = {size: metadata.fileSize, date: metadata.creationDate, shares};
    this.saveLater();
  }

  /** Forgets the files that are not in the folder any more. */
  keepOnly(folder: Folder, names: Set<string>): void {
    const media = this.index[ColorStore.key(folder)] ?? {};
    const deleted = Object.keys(media).filter(name => !names.has(name));
    if (deleted.length > 0) {
      deleted.forEach(name => delete media[name]);
      this.saveLater();
    }
  }

  /** The files with the most of the colour. */
  find(color: Color): { folder: Folder, name: string, share: number }[] {
    return Object.entries(this.index)
      .flatMap(([key, media]) => Object.entries(media)
        .filter(([, {shares}]) => shares[color] !== undefined)
        .map(([name, {shares}]) => ({folder: ColorStore.folder(key), name, share: shares[color]!})))
      .sort((a, b) => b.share - a.share)
      .slice(0, MAX_FOUND);
  }

  /** Writes the file if something changed. */
  save(): void {
    if (!this.timer) {
      return;
    }
    clearTimeout(this.timer);
    this.timer = null;
    try {
      fs.mkdirSync(path.dirname(DATA_FILE), {recursive: true});
      // first next to it: a crash while writing doesn't break the file
      fs.writeFileSync(DATA_FILE + '.tmp', JSON.stringify(this.index));
      fs.renameSync(DATA_FILE + '.tmp', DATA_FILE);
    } catch (e) {
      this.onError(e);
    }
  }

  /** Many photos come after each other: one write for all of them. */
  private saveLater(): void {
    this.timer ??= setTimeout(() => this.save(), SAVE_DELAY);
  }
}

/** @returns stops the background work: the app can't do that on its own, so cleanUp has to call it */
export const addColorSearch = (extension: IExtensionObject<TestConfig>): () => Promise<void> => {
  const store = new ColorStore(e => extension.Logger.warn('Could not read or write the colours of the photos', e));

  const readColors = async (folder: Folder, media: MediaFile): Promise<void> => {
    // The app generates the thumbnail if it is missing.
    // DANGEROUS: the system session sees the photos of all users. Fine here: the search below only returns what the user may see
    const thumbnail = await extension.gallery.getThumbnail(extension.gallery.systemSession(),
      path.posix.join(folder.path, folder.name, media.name));
    store.set(folder, media, await readShares(thumbnail));
  };

  // 1. The new photos: the app tells about every folder it read again. The next folder waits for this handler,
  // so it only puts the photos into a queue. The queue works on them in the background, one after the other.
  const queue: { folder: Folder, media: MediaFile }[] = [];
  let work: Promise<void> = Promise.resolve();

  const workOnQueue = async (): Promise<void> => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      try {
        if (!store.has(next.folder, next.media)) {
          await readColors(next.folder, next.media);
        }
      } catch (e) {
        // e.g. a broken photo, or one that was deleted in the meantime
        extension.Logger.debug(`No colours for ${next.media.name}:`, e);
      }
    }
  };

  extension.events.gallery.IndexingManager.directoryIndexed.after(async ({input, output}) => {
    const [dir] = input;
    const folder: Folder = {path: dir.path, name: dir.name};
    store.keepOnly(folder, new Set(dir.media.map(m => m.name)));
    // these are all photos of the folder, not only the new ones
    for (const {name, metadata} of dir.media.filter(m => !store.has(folder, m))) {
      // only what is needed later: the first indexing of a big gallery makes a long queue
      queue.push({folder, media: {name, metadata: {fileSize: metadata.fileSize, creationDate: metadata.creationDate}}});
    }
    work = work.then(workOnQueue); // no await: the indexing goes on
    return output;
  });

  // 2. The photos that were there before the extension: the app doesn't index folders again that didn't change.
  // The admin starts this job in the settings (Jobs), or gives it a schedule. Never change its name: the schedules are saved with it.
  extension.jobs.addMediaJob({
    name: 'Sample: photo colours',
    description: 'Reads the main colours of the photos and videos that have none yet, so a search for e.g. "red" finds them.',
    // gets many media at once and returns the ones that need work
    filter: batch => batch.filter(m => !store.has(m.directory, m)),
    process: media => readColors(media.directory, media)
  });

  // 3. The search: adds the photos with the searched colour to what the app found.
  extension.events.gallery.SearchManager.search.after(async ({input, output}) => {
    const [context, query] = input;
    const color = searchedColor(query);
    if (!color) {
      return output;
    }
    try {
      // the app doesn't check the added photos again: this only finds the ones that the user of the search may see
      const repository = extension.gallery.getMediaRepository(extension.gallery.getSession(context));
      type Media = Awaited<ReturnType<typeof repository.find>>[number];
      const known = new Set(output.media.map(m => m.id));
      const added: Media[] = [];
      const matches = store.find(color);
      for (let i = 0; i < matches.length; i += CHUNK) {
        const chunk = new Map(matches.slice(i, i + CHUNK).map(m => [path.posix.join(m.folder.path, m.folder.name, m.name), m]));
        // one condition per folder: its path, its name and the names of its photos
        const folders = new Map<string, { folder: Folder, names: string[] }>();
        for (const {folder, name} of chunk.values()) {
          const key = folder.path + folder.name;
          folders.set(key, {folder, names: [...folders.get(key)?.names ?? [], name]});
        }
        const where = [...folders.values()].map(({folder, names}) =>
          ({directory: {path: folder.path, name: folder.name}, name: In(names)}) as FindOptionsWhere<Media>);
        for (const media of await repository.find(where)) {
          const match = chunk.get(path.posix.join(media.directory.path, media.directory.name, media.name));
          if (match && !known.has(media.id)) {
            // from 0 to 1, the user sees it as a percentage: a photo is hardly ever all red, so GREAT_SHARE is already 100%
            media.relevance = Math.min(1, match.share / GREAT_SHARE);
            added.push(media);
          }
        }
      }
      if (added.length > 0) {
        // the word itself is in the app's own matches (e.g. in the caption): they come first. Without a relevance they would count as 0
        output.media.forEach(m => m.relevance = 1);
        output.media.push(...added);
      }
    } catch (e) {
      // an error here would fail the whole search: the user still gets what the app found
      extension.Logger.error('Searching by colour failed', e);
    }
    return output;
  });

  return async (): Promise<void> => {
    queue.length = 0;
    await work; // the photo it is working on
    store.save();
  };
};
