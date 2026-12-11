// The element of the 'taken' section (see features/taken.ts): one line under the lightbox's caption.
// onChange gets the media: right after onInit, then on the same element on next and previous; the line is computed from its date.
// The caption block fades with the controls and gives its white text and shadow to the element: it stays small.
import type {
  ExtensionClientContext,
  UIMediaSectionData,
  UIMediaSectionElement,
  UIMediaSectionEnvironment
} from '../node_modules/pigallery2-extension-kit';

const DAY = 24 * 60 * 60 * 1000;

export default class Taken implements UIMediaSectionElement {
  readonly tag = 'sample-taken';
  readonly template = '<span class="when"></span> <span class="source">sample extension</span>';
  readonly styles = `
    :host { display: block; font-size: .85em; }
    .source {
      font-size: .7em; padding: 0 .4em; border-radius: 1em; vertical-align: middle; text-shadow: none;
      color: var(--bs-primary-text-emphasis, #052c65); background: var(--bs-primary-bg-subtle, #cfe2ff);
    }`;

  private locale = 'en';
  private root!: ShadowRoot;

  onInit(context: ExtensionClientContext, environment: UIMediaSectionEnvironment): void {
    this.locale = context.locale;
    this.root = environment.root;
  }

  onChange({media}: UIMediaSectionData): void {
    const {creationDate, creationDateOffset} = media.metadata;
    // the clock time where it was taken: the date is UTC, the offset (e.g. '+02:00') says the local time
    const local = new Date(creationDate + Taken.offsetMinutes(creationDateOffset) * 60 * 1000);
    const weekday = local.toLocaleDateString(this.locale, {weekday: 'long', timeZone: 'UTC'});
    const ago = this.ago(Date.now() - creationDate);
    this.root.querySelector('.when')!.textContent = `Taken ${ago}, on a ${weekday} ${Taken.partOfDay(local.getUTCHours())}`;
  }

  // e.g. "11 years ago", "last month", "yesterday", in the language of the app
  private ago(elapsed: number): string {
    const format = new Intl.RelativeTimeFormat(this.locale, {numeric: 'auto'});
    const days = Math.round(elapsed / DAY);
    if (days < 31) {
      return format.format(-days, 'day');
    }
    if (days < 365) {
      return format.format(-Math.round(days / 30.4), 'month');
    }
    return format.format(-Math.floor(days / 365.25), 'year');
  }

  private static partOfDay(hour: number): string {
    return hour < 5 ? 'night' : hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : hour < 22 ? 'evening' : 'night';
  }

  private static offsetMinutes(offset: string | undefined): number {
    const match = /^([+-])(\d{2}):(\d{2})$/.exec(offset ?? '');
    return match ? (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) : 0;
  }
}
