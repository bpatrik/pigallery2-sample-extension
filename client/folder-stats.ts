// The element of the 'folder-stats' section (see features/folder-stats.ts): a card with a few numbers about the photos of the page.
// onInit only keeps the root and the context; onChange draws the numbers from the media of the page: right after onInit,
// then again on the same element when another folder or search opens.
import type {
  ExtensionClientContext,
  UIGallerySectionData,
  UIGallerySectionElement,
  UIGallerySectionEnvironment
} from '../node_modules/pigallery2-extension-kit';

/** The media of the page, as the browser gets them (only the fields this element reads). */
type Media = UIGallerySectionData['media'][number] & {
  metadata: { duration?: number, cameraData?: { model?: string } }
};

export default class FolderStats implements UIGallerySectionElement {
  readonly tag = 'sample-folder-stats';
  readonly template = `
    <section class="card" aria-labelledby="title">
      <header>
        <h2 id="title"></h2>
        <span class="source">from the sample extension</span>
      </header>
      <dl class="stats"></dl>
      <div class="keywords"></div>
    </section>`;
  readonly styles = `
    :host { display: block; }
    /* Bootstrap's box-sizing doesn't reach into the Shadow DOM: without it a width of 100% plus a border is too wide */
    *, *::before, *::after { box-sizing: border-box; }
    /* Bootstrap's CSS variables pass into the Shadow DOM: it follows the app's light or dark theme */
    .card {
      padding: .75rem 1rem; border-radius: var(--bs-border-radius-lg, .5rem);
      border: 1px solid var(--bs-border-color-translucent, rgba(0, 0, 0, .175));
      background: var(--bs-tertiary-bg, #f8f9fa); color: var(--bs-body-color, inherit);
    }
    header { display: flex; flex-wrap: wrap; align-items: baseline; gap: .25rem .75rem; margin-bottom: .5rem; }
    h2 { font-size: 1rem; font-weight: 600; margin: 0; overflow-wrap: anywhere; }
    .source {
      font-size: .75rem; padding: .05rem .5rem; border-radius: 1rem;
      color: var(--bs-primary-text-emphasis, #052c65); background: var(--bs-primary-bg-subtle, #cfe2ff);
    }
    /* tiles that wrap: as many in a row as fit */
    .stats { display: grid; grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr)); gap: .5rem; margin: 0; }
    .stats div {
      display: flex; flex-direction: column; padding: .4rem .6rem; min-width: 0;
      border-radius: var(--bs-border-radius, .375rem); background: var(--bs-body-bg, #fff);
    }
    dt { font-size: .75rem; color: var(--bs-secondary-color, #6c757d); }
    dd { margin: 0; font-size: 1.05rem; font-weight: 600; overflow-wrap: anywhere; }
    .keywords { display: flex; flex-wrap: wrap; gap: .35rem; margin-top: .6rem; }
    .keywords:empty { display: none; }
    .keywords button {
      font: inherit; font-size: .8rem; cursor: pointer; padding: .15rem .65rem; border-radius: 1rem; max-width: 100%;
      overflow-wrap: anywhere; text-align: start;
      border: 1px solid var(--bs-border-color, #dee2e6); background: var(--bs-body-bg, #fff); color: var(--bs-body-color, inherit);
    }
    .keywords button:hover { background: var(--bs-secondary-bg, #e9ecef); }
  `;

  private context!: ExtensionClientContext;
  private root!: ShadowRoot;

  onInit(context: ExtensionClientContext, environment: UIGallerySectionEnvironment): void {
    this.context = context;
    this.root = environment.root;
  }

  onChange(page: UIGallerySectionData): void {
    const media = page.media as Media[];
    const root = this.root;
    root.querySelector('h2')!.textContent = page.view === 'search' ? 'This search in numbers'
      : page.view === 'root' ? 'Your gallery in numbers' : 'This folder in numbers';
    const stats = root.querySelector('.stats')!;
    const keywords = root.querySelector('.keywords')!;
    stats.replaceChildren();
    keywords.replaceChildren();
    // nothing to count (e.g. a folder with only sub-folders): the whole card hides
    (root.querySelector('.card') as HTMLElement).hidden = media.length === 0;
    if (media.length === 0) {
      return;
    }
    const videos = media.filter(m => m.metadata.duration !== undefined).length;
    const dates = media.map(m => m.metadata.creationDate).filter(d => d > 0);
    const rated: number[] = media.map(m => m.metadata.rating ?? 0).filter(r => r > 0);
    const size = media.reduce((sum, m) => sum + (m.metadata.fileSize ?? 0), 0);

    this.add(stats, 'Photos', String(media.length - videos));
    if (videos > 0) {
      this.add(stats, 'Videos', String(videos));
    }
    if (dates.length > 0) {
      // in the language of the app
      const format = new Intl.DateTimeFormat(this.context.locale, {year: 'numeric', month: 'short', day: 'numeric'});
      const from = format.format(Math.min(...dates));
      const to = format.format(Math.max(...dates));
      this.add(stats, 'Taken', from === to ? from : from + ' – ' + to);
    }
    if (rated.length > 0) {
      this.add(stats, 'Rating', '★ ' + (rated.reduce((a, b) => a + b, 0) / rated.length).toFixed(1));
    }
    const camera = this.top(media.map(m => m.metadata.cameraData?.model), 1)[0];
    if (camera) {
      this.add(stats, 'Top camera', camera);
    }
    this.add(stats, 'Size', this.fileSize(size));

    // the most common keywords: a click searches for them
    for (const keyword of this.top(media.flatMap(m => m.metadata.keywords ?? []), 5)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = '#' + keyword;   // user data with textContent, never innerHTML
      button.onclick = () => this.context.navigate('/search/' + encodeURIComponent(keyword));
      keywords.append(button);
    }
  }

  private add(stats: Element, label: string, value: string): void {
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = label;
    dd.textContent = value;
    row.append(dt, dd);
    stats.append(row);
  }

  /** The `count` most common values, the most common first. */
  private top(values: (string | undefined)[], count: number): string[] {
    const counts = new Map<string, number>();
    for (const v of values) {
      if (v) {
        counts.set(v, (counts.get(v) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, count).map(([v]) => v);
  }

  private fileSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0;
    while (bytes >= 1024 && i < units.length - 1) {
      bytes /= 1024;
      i++;
    }
    return new Intl.NumberFormat(this.context.locale, {maximumFractionDigits: 1}).format(bytes) + ' ' + units[i];
  }
}
