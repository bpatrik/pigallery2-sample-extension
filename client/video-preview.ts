// The element of the 'video-preview' section (see features/video-preview.ts): the video plays, muted, over its tile.
// The app creates it when the mouse enters the tile and removes it shortly after the mouse leaves; onChange gets the video once.
// It is a layer as big as the tile, below the tile's own buttons and its info bar. A click goes through it and opens the video.
import type {
  ExtensionClientContext,
  UIMediaSectionData,
  UIMediaSectionElement,
  UIMediaSectionEnvironment
} from '../node_modules/pigallery2-extension-kit';

/** A mouse that only passes over the tile (e.g. on its way to another one) doesn't start a download. */
const START_DELAY_MS = 300;

export default class VideoPreview implements UIMediaSectionElement {
  readonly tag = 'sample-video-preview';
  // muted and playsinline: browsers only play a video on their own (without a click) if it is muted
  readonly template = '<video muted loop playsinline preload="none"></video>';
  readonly styles = `
    /* the video fills the tile like its thumbnail; until it plays, the thumbnail (poster) shows */
    video { display: block; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity .3s; }
    video.playing { opacity: 1; }`;

  private context!: ExtensionClientContext;
  private video!: HTMLVideoElement;
  private timer: number | null = null;

  onInit(context: ExtensionClientContext, environment: UIMediaSectionEnvironment): void {
    this.context = context;
    this.video = environment.root.querySelector('video')!;
    // fades in once it really plays; a file the browser can't play stays invisible
    this.video.addEventListener('playing', () => this.video.classList.add('playing'));
  }

  onChange({media, thumbnailUrl}: UIMediaSectionData): void {
    // the tile's own thumbnail: the browser has it already
    this.video.poster = thumbnailUrl;
    this.timer = window.setTimeout(() => {
      this.timer = null;
      // the extension's own route (features/video-preview.ts): the app builds the url, with its base url and the encoded path
      this.video.src = this.context.api.mediaUrl('/preview', media);
      // a browser may still refuse to play on its own (e.g. a power saving mode): then the tile just stays as it was
      this.video.play().catch(() => undefined);
    }, START_DELAY_MS);
  }

  // the mouse left the tile: stop what this element started, the timer and the download
  onDestroy(): void {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
    }
    this.video.pause();
    this.video.removeAttribute('src');
    this.video.load();
  }
}
