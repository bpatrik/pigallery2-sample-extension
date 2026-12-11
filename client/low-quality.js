/** Photos with fewer stars look low quality; no rating counts as 0. */
const MIN_RATING = 2;
export default class LowQuality {
    tag = 'sample-low-quality';
    template = '<img alt=""><span class="banner">Low quality<span class="source">sample extension</span></span>';
    styles = `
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
    environment;
    onInit(_context, environment) {
        this.environment = environment;
    }
    // once per tile: a tile shows one photo
    onChange({ media, thumbnailUrl }) {
        // a good photo: the app shows its tile as usual (its own thumbnail)
        if ((media.metadata.rating ?? 0) >= MIN_RATING) {
            this.environment.giveUp();
            return;
        }
        const img = this.environment.root.querySelector('img');
        img.alt = media.name;
        // the thumbnail can't be loaded: the app shows the tile as usual (and its error, if it can't either)
        img.onerror = () => this.environment.giveUp();
        img.src = thumbnailUrl;
    }
}
