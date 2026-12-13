// Example: your own page in the app, with a tab in the navbar. It shows a year as a grid of small squares, one per day:
// the more photos of the day, the stronger its colour. A click on a day opens its photos in the gallery.
// The server only sends the number of photos of each day, so the page stays small, also for a big gallery.
import {IExtensionObject} from '../node_modules/pigallery2-extension-kit';
import type {ExtensionSession} from '../node_modules/pigallery2-extension-kit/lib/backend/model/extension/IExtension';
import {UserRoles} from '../node_modules/pigallery2-extension-kit/lib/common/entities/UserDTO';
// A package of the main app needs no ./node_modules prefix
import {Between, FindOptionsWhere, LessThan, MoreThanOrEqual} from 'typeorm';
import {TestConfig} from '../config';

const DAY = 24 * 60 * 60 * 1000;
/** The most media one find() returns. */
const CHUNK = 1000;

/** What the page gets. The same as in client/year-in-pixels.ts: the server and the browser code are built on their own. */
interface YearInPixels {
  year: number;
  /** The number of photos and videos by day, e.g. {'2024-07-15': 12}. Days without any are missing. */
  days: Record<string, number>;
  hasOlder: boolean;
  hasNewer: boolean;
}

export const addYearInPixels = (extension: IExtensionObject<TestConfig>): void => {
  type Repository = ReturnType<typeof extension.gallery.getMediaRepository>;
  type Media = Awaited<ReturnType<Repository['find']>>[number];

  // The browser shows the page at /ext/<folder of this extension>/year-in-pixels. Never change the id: the app would add a second tab.
  extension.ui.addPage({
    id: 'year-in-pixels',
    // client/year-in-pixels.ts, built to .js: the browser loads it when the page opens
    element: extension.ui.addClientElement('client/year-in-pixels.js'),
    // The app adds the tab once. From then on it belongs to the admin, who can rename or remove it in the settings.
    navLink: {
      name: {en: 'Year in pixels', de: 'Jahr in Pixeln'},
      // the icon in the navbar's menu, where the tabs are on a phone: squares, some of them lighter
      svgIcon: {
        viewBox: '0 0 16 16',
        items: '<path d="M1 1h4v4H1zM11 1h4v4h-4zM6 6h4v4H6zM1 11h4v4H1zM6 11h4v4H6z"/>' +
          '<path opacity=".4" d="M6 1h4v4H6zM1 6h4v4H1zM11 6h4v4h-4zM11 11h4v4h-4z"/>'
      }
    }
    // when.minRole defaults to User, so sharing links don't get the page
  });

  const dateIs = (creationDate: unknown): FindOptionsWhere<Media> => ({metadata: {creationDate}} as FindOptionsWhere<Media>);
  const exists = async (repository: Repository, creationDate: unknown): Promise<boolean> =>
    (await repository.find(dateIs(creationDate), {take: 1})).length > 0;

  /** The date where the photo was taken, e.g. '2024-07-15', as the gallery shows it. */
  const localDate = ({metadata}: Media): string => {
    const [, sign, hours, minutes] = /^([+-])(\d+):(\d+)$/.exec(metadata.creationDateOffset ?? '') ?? [];
    const offset = sign ? Number(sign + 1) * (Number(hours) * 60 + Number(minutes)) : 0;
    return new Date(metadata.creationDate + offset * 60 * 1000).toISOString().substring(0, 10);
  };

  /** The newest year with photos, up to the current one: one quick query per year, the date has an index. */
  const newestYear = async (repository: Repository): Promise<number> => {
    const thisYear = new Date().getUTCFullYear();
    let year = thisYear;
    if (!await exists(repository, LessThan(Date.UTC(year + 1, 0, 1)))) {
      return thisYear; // an empty gallery
    }
    while (!await exists(repository, Between(Date.UTC(year, 0, 1), Date.UTC(year + 1, 0, 1) - 1))) {
      year--;
    }
    return year;
  };

  const countDays = async (session: ExtensionSession, year: number): Promise<YearInPixels> => {
    // only finds what the user may see
    const repository = extension.gallery.getMediaRepository(session);
    const from = Date.UTC(year, 0, 1);
    const to = Date.UTC(year + 1, 0, 1);
    const days: Record<string, number> = {};
    // the DB has the dates in UTC: a day more on both ends, then each photo counts for its local day
    const where = dateIs(Between(from - DAY, to + DAY));
    for (let skip = 0, found = CHUNK; found === CHUNK; skip += CHUNK) {
      const media = await repository.find(where, {skip, take: CHUNK});
      found = media.length;
      for (const date of media.map(localDate).filter(d => d.startsWith(year + '-'))) {
        days[date] = (days[date] ?? 0) + 1;
      }
    }
    return {
      year, days,
      hasOlder: await exists(repository, LessThan(from)),
      hasNewer: await exists(repository, MoreThanOrEqual(to))
    };
  };

  // Counting reads every photo of the year, so each year is counted once and remembered until something in the gallery changes.
  // Users may see different photos: the projectionKey is the same only for users who see the same ones.
  const cache = new Map<string, Promise<YearInPixels>>();
  extension.events.gallery.ProjectedCacheManager.invalidateDirectoryCache.after(async ({output}) => {
    cache.clear();
    return output;
  });

  // GET /year-in-pixels?year=2024, without the year the newest one with photos
  extension.RESTApi.get.jsonResponse(['/year-in-pixels'], UserRoles.User, async ({session, query}): Promise<YearInPixels> => {
    // it comes from the browser: check it
    const asked = /^\d{4}$/.test(String(query['year'])) ? Number(query['year']) : null;
    const year = asked ?? await newestYear(extension.gallery.getMediaRepository(session));
    const key = session.projectionKey + '/' + year;
    let result = cache.get(key);
    if (!result) {
      result = countDays(session, year);
      cache.set(key, result);
      // don't remember an error
      result.catch(() => cache.delete(key));
    }
    return result;
  });

  // GET /random-day: the day of a random photo, e.g. '2024-07-15', or null in an empty gallery
  extension.RESTApi.get.jsonResponse(['/random-day'], UserRoles.User, async ({session}): Promise<string | null> => {
    // the start page knows how many photos the user may see
    const root = await extension.gallery.getDirectory(session, '');
    const count = root.cache?.recursiveMediaCount ?? 0;
    const [media] = await extension.gallery.getMediaRepository(session)
      .find(undefined, {skip: Math.floor(Math.random() * count), take: 1});
    return media ? localDate(media) : null;
  });
};
