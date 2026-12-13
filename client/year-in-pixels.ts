// The element of the 'year-in-pixels' page (see features/year-in-pixels.ts): a year as a grid of squares, one per day.
// The year is in the url (?year=2024), so a reload, the back button and a shared link show the same year.
import type {ExtensionClientContext, UIPageData, UIPageElement, UIPageEnvironment} from '../node_modules/pigallery2-extension-kit';
import type {SearchQueryTypes} from '../node_modules/pigallery2-extension-kit/lib/common/entities/SearchQueryDTO';

// The browser can't load the kit, only its types: so the value is written here, and checked against the kit at build time.
const DATE_SEARCH: SearchQueryTypes.date = 10;

/** What the extension's /year-in-pixels route sends. */
export interface YearInPixels {
  year: number;
  /** The number of photos and videos by day, e.g. {'2024-07-15': 12}. Days without any are missing. */
  days: Record<string, number>;
  hasOlder: boolean;
  hasNewer: boolean;
}

export default class YearInPixelsPage implements UIPageElement {
  readonly tag = 'sample-year-in-pixels';
  readonly template = `
    <header>
      <button type="button" class="older" aria-label="Previous year">‹</button>
      <h2></h2>
      <button type="button" class="newer" aria-label="Next year">›</button>
      <button type="button" class="surprise">Surprise me</button>
    </header>
    <p class="summary" aria-live="polite"></p>
    <div class="year"></div>
    <p class="source">From the sample extension. Click on a day to see its photos.</p>`;
  readonly styles = `
    :host { display: block; max-width: 70rem; margin: 0 auto; color: var(--bs-body-color, inherit); }
    *, *::before, *::after { box-sizing: border-box; }
    header { display: flex; align-items: center; gap: .5rem; }
    h2 { margin: 0; min-width: 4.5rem; text-align: center; font-size: 1.5rem; }
    header button {
      font: inherit; padding: .25rem .75rem; cursor: pointer; border-radius: var(--bs-border-radius, .375rem);
      border: 1px solid var(--bs-border-color, #dee2e6); background: var(--bs-body-bg, #fff); color: inherit;
    }
    header button:hover:enabled { background: var(--bs-secondary-bg, #e9ecef); }
    header button:disabled { opacity: .4; cursor: default; }
    .surprise { margin-left: auto; }
    .summary, .source { color: var(--bs-secondary-color, #6c757d); }
    .source { font-size: .8rem; margin-top: 1rem; }
    /* a month is a row, a day of the month is a column; the first row and column have the labels */
    .year { display: grid; gap: 3px; grid-template-columns: 2.5rem repeat(31, minmax(0, 1fr)); }
    .year > * { grid-row: calc(var(--month) + 1); grid-column: calc(var(--day) + 1); }
    .label { font-size: .75rem; align-self: center; overflow: hidden; color: var(--bs-secondary-color, #6c757d); }
    .label.day { text-align: center; }
    .pixel { aspect-ratio: 1; border: 0; padding: 0; border-radius: 3px; background: var(--bs-secondary-bg, #e9ecef); }
    button.pixel { cursor: pointer; background: color-mix(in srgb, var(--bs-primary, #0d6efd) var(--strength), var(--bs-secondary-bg, #e9ecef)); }
    button.pixel:hover, button.pixel:focus-visible { outline: 2px solid var(--bs-body-color, #000); outline-offset: 1px; }
    /* a phone is too narrow for 31 columns: the other way round, the squares are big enough for a finger */
    @media (max-width: 600px) {
      .year { grid-template-columns: 1.5rem repeat(12, minmax(0, 1fr)); }
      .year > * { grid-row: calc(var(--day) + 1); grid-column: calc(var(--month) + 1); }
      .label.month { text-align: center; }
      .pixel { aspect-ratio: auto; height: 1.6rem; }
    }
  `;

  private context!: ExtensionClientContext;
  private path!: string;
  private root!: ShadowRoot;
  private year = 0;

  // once: keep the context and the root, and add the listeners
  onInit(context: ExtensionClientContext, environment: UIPageEnvironment): void {
    this.context = context;
    this.root = environment.root;
    this.path = environment.path;
    // the year is in the url: the app calls onChange with the new one, on this same element
    this.button('.older').onclick = () => context.navigate(`${this.path}?year=${this.year - 1}`);
    this.button('.newer').onclick = () => context.navigate(`${this.path}?year=${this.year + 1}`);
    this.button('.surprise').onclick = () => this.surprise();
  }

  // the params of the url: right after onInit, then again every time they change (also with the back button)
  async onChange({params}: UIPageData): Promise<void> {
    const year = params.get('year');
    // a route of this extension: getJson adds its url
    this.draw(await this.context.api.getJson<YearInPixels>('/year-in-pixels', year ? {year} : {}));
  }

  private draw({year, days, hasOlder, hasNewer}: YearInPixels): void {
    this.year = year;
    this.root.querySelector('h2')!.textContent = String(year);
    this.button('.older').disabled = !hasOlder;
    this.button('.newer').disabled = !hasNewer;

    const counts = Object.values(days);
    const number = new Intl.NumberFormat(this.context.locale);
    const total = counts.reduce((a, b) => a + b, 0);
    this.root.querySelector('.summary')!.textContent = total === 0 ? 'No photos in this year.'
      : `Photos and videos: ${number.format(total)}. Days with photos: ${number.format(counts.length)}.`;

    // in the language of the app; the days are UTC, so the browser's time zone can't move them
    const monthName = new Intl.DateTimeFormat(this.context.locale, {month: 'short', timeZone: 'UTC'});
    const monthLetter = new Intl.DateTimeFormat(this.context.locale, {month: 'narrow', timeZone: 'UTC'});
    const dayName = new Intl.DateTimeFormat(this.context.locale, {dateStyle: 'full', timeZone: 'UTC'});
    const narrow = matchMedia('(max-width: 600px)').matches;
    const max = Math.max(...counts, 1);
    const cells: HTMLElement[] = [];
    for (let day = 1; day <= 31; day++) {
      cells.push(this.label('day', 0, day, String(day)));
    }
    for (let month = 1; month <= 12; month++) {
      cells.push(this.label('month', month, 0, (narrow ? monthLetter : monthName).format(Date.UTC(year, month - 1, 1))));
      const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
      for (let day = 1; day <= length; day++) {
        const date = new Date(Date.UTC(year, month - 1, day));
        const id = date.toISOString().substring(0, 10);
        const count = days[id] ?? 0;
        // only the days with photos are buttons, so the Tab key skips the others
        const pixel = this.at(document.createElement(count > 0 ? 'button' : 'div'), month, day);
        pixel.className = 'pixel';
        pixel.title = `${dayName.format(date)}: ${number.format(count)}`;
        if (count > 0) {
          pixel.setAttribute('aria-label', pixel.title);
          // logarithmic: one day with 2000 photos must not make all the others look empty
          pixel.style.setProperty('--strength', Math.round(25 + 75 * Math.log(count) / Math.log(Math.max(max, 2))) + '%');
          pixel.onclick = () => this.openDay(id);
        }
        cells.push(pixel);
      }
    }
    this.root.querySelector('.year')!.replaceChildren(...cells);
  }

  private async surprise(): Promise<void> {
    const day = await this.context.api.getJson<string | null>('/random-day');
    if (day) {
      await this.openDay(day);
    }
  }

  /** The photos of the day in the app's own gallery: a search. The back button returns to the year. */
  private openDay(day: string): Promise<boolean> {
    const time = Date.parse(day); // midnight UTC; a date search includes the whole last day
    return this.context.navigate('/search/' + encodeURIComponent(JSON.stringify({type: DATE_SEARCH, min: time, max: time})));
  }

  private label(type: 'month' | 'day', month: number, day: number, text: string): HTMLElement {
    const label = this.at(document.createElement('span'), month, day);
    label.className = 'label ' + type;
    label.textContent = text;
    return label;
  }

  /** Puts the element on its place of the grid, see the styles. */
  private at<T extends HTMLElement>(element: T, month: number, day: number): T {
    element.style.setProperty('--month', String(month));
    element.style.setProperty('--day', String(day));
    return element;
  }

  private button(selector: string): HTMLButtonElement {
    return this.root.querySelector(selector)!;
  }
}
