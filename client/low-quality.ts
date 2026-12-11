// The element of the 'low-quality' section (see features/low-quality.ts): it shows a photo's tile in gray, with a banner.
// It takes the place of the tile's thumbnail and fills the tile. Every tile on and near the screen has its own element,
// so it stays light: it shows the thumbnail the app would show (no request of its own), only with another look.
// A click on it opens the photo, and the tile's own buttons stay above it.
import type {
  ExtensionClientContext,
  UIMediaContentElement,
  UIMediaContentEnvironment,
  UIMediaSectionData
} from '../node_modules/pigallery2-extension-kit';

/** Photos with fewer stars look low quality; no rating counts as 0. */
const MIN_RATING = 2;

export default class LowQuality implements UIMediaContentElement {
  readonly tag = 'sample-low-quality';
  readonly template = '<img alt=""><span class="banner">Low quality<span class="source">sample extension</span></span>';
  readonly styles = `
    :host { display: block; position: relative; width: 100%; height: 100%; overflow: hidden; }
    /* fills the tile like the app's thumbnail; for inverted colours: filter: invert(1) */
    img { display: block; width: 100%; height: 100%; object-fit: cover; filter: grayscale(1) contrast(.8); }
    .banner {
      /* a ribbon across the top left corner; the host cuts its ends */
      position: absolute; top: 2.2em; left: -3.8em; width: 15em; padding: .2em 0; transform: rotate(-45deg);
      text-align: center; font-size: .75em; font-weight: bold; text-transform: uppercase; letter-spacing: .05em;
      color: #fff; background: rgba(220, 53, 69, .85); box-shadow: 0 1px 3px rgba(0, 0, 0, .4);
    }
    /* where it comes from, smaller, on a second line */
    .source { display: block; font-size: .8em; font-weight: normal; text-transform: none; letter-spacing: 0; opacity: .9; }`;

  private environment!: UIMediaContentEnvironment;

  onInit(_context: ExtensionClientContext, environment: UIMediaContentEnvironment): void {
    this.environment = environment;
  }

  // once per tile: a tile shows one photo
  onChange({media, thumbnailUrl}: UIMediaSectionData): void {
    // a good photo: the app shows its tile as usual (its own thumbnail)
    if ((media.metadata.rating ?? 0) >= MIN_RATING) {
      this.environment.giveUp();
      return;
    }
    const img = this.environment.root.querySelector('img')!;
    img.alt = media.name;
    // the thumbnail can't be loaded: the app shows the tile as usual (and its error, if it can't either)
    img.onerror = (): void => this.environment.giveUp();
    img.src = thumbnailUrl;
  }
  // no onDestroy: it starts nothing that outlives it
}
