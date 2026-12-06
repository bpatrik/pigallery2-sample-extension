// The popup of the 'Add to album' action (see features/albums.ts): a custom element, plain TypeScript, no framework.
// The app loads this file (built to album-picker.js) the first time the popup opens, and sets the element's `context`.
// Types only: the browser can't resolve npm packages, and type imports are removed from the output.
import type {UIActionElementContext} from '../node_modules/pigallery2-extension-kit';

/** What the popup submits; the handler gets it as `data` (features/albums.ts declares the same type). */
type AddToAlbumData = { album: string };

/** The last album the user added a photo to, in this browser. */
const LAST_ALBUM_KEY = 'pigallery2-sample-extension:last-album';

// The REST routes of the extension are next to this file: this file is served at
// <apiPath>/extension/<extensionId>/ui/files/client/album-picker.js, the route at <apiPath>/extension/<extensionId>/albums.
// It works with any urlBase, api path and extension id; the session cookie is sent along.
const ALBUMS_URL = new URL('../../../albums', import.meta.url);

const STYLE = `
  :host { display: block; }
  /* Bootstrap's CSS variables pass into the Shadow DOM, so the popup follows the app's light or dark theme */
  h3 { font-size: 1rem; margin: 1rem 0 .5rem; }
  h3:first-child { margin-top: 0; }
  .albums { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: .5rem; max-height: 40vh; overflow: auto; }
  .muted { color: var(--bs-secondary-color, #6c757d); }
  .btn {
    font: inherit; cursor: pointer; padding: .375rem .75rem; border-radius: var(--bs-border-radius, .375rem);
    border: 1px solid var(--bs-border-color, #dee2e6); background: transparent; color: var(--bs-body-color, inherit);
    overflow-wrap: anywhere; text-align: start;
  }
  .btn:hover:not(:disabled) { background: var(--bs-secondary-bg, #e9ecef); }
  .btn.primary { background: var(--bs-primary, #0d6efd); border-color: var(--bs-primary, #0d6efd); color: #fff; }
  .btn:disabled { opacity: .65; cursor: default; }
  form { display: flex; gap: .5rem; }
  input {
    flex: 1; min-width: 0; font: inherit; padding: .375rem .75rem; border-radius: var(--bs-border-radius, .375rem);
    border: 1px solid var(--bs-border-color, #dee2e6); background: var(--bs-body-bg, #fff); color: var(--bs-body-color, inherit);
  }
  .error { color: var(--bs-danger, #dc3545); margin: .5rem 0 0; }
  .error:empty { display: none; }
`;

class AlbumPicker extends HTMLElement {
  private ctx: UIActionElementContext<AddToAlbumData> | null = null;
  private readonly root = this.attachShadow({mode: 'open'});

  // the app sets it before the element is connected (and again if it changes)
  set context(ctx: UIActionElementContext<AddToAlbumData>) {
    this.ctx = ctx;
    this.render();
    this.loadAlbums().catch(e => this.showError('Could not load the albums: ' + (e as Error).message));
  }

  connectedCallback(): void {
    // the quickest choice first
    (this.root.querySelector<HTMLElement>('.last-album:not([hidden])') ?? this.root.querySelector('input'))?.focus();
  }

  private render(): void {
    const ctx = this.ctx!;
    this.root.innerHTML = `
      <style>${STYLE}</style>
      <p class="intro"></p>
      <section class="last" hidden>
        <h3>Last used album</h3>
        <button type="button" class="btn primary last-album"></button>
      </section>
      <h3>Albums</h3>
      <ul class="albums"><li class="muted">Loading…</li></ul>
      <h3>New album</h3>
      <form>
        <input name="album" required maxlength="100" aria-label="Name of the new album" placeholder="Name of the new album">
        <button type="submit" class="btn primary">Create and add</button>
      </form>
      <p class="error" role="alert"></p>`;
    // user data always with textContent, never innerHTML
    this.root.querySelector('.intro')!.textContent = 'Adds ' + ctx.items.map(m => m.name).join(', ') +
      ' to an album. The album keeps the photo until the folder is reindexed.';

    const last = localStorage.getItem(LAST_ALBUM_KEY);
    if (last) {
      const button = this.root.querySelector<HTMLButtonElement>('.last-album')!;
      button.textContent = last;
      button.onclick = () => this.add(last);
      this.root.querySelector<HTMLElement>('.last')!.hidden = false;
    }
    const form = this.root.querySelector('form')!;
    form.onsubmit = (e) => {
      e.preventDefault();
      const name = form.querySelector('input')!.value.trim();
      if (name) {
        this.add(name);
      }
    };
  }

  private async loadAlbums(): Promise<void> {
    const res = await fetch(ALBUMS_URL);
    // the app's REST responses are {error, result}
    const body = await res.json() as { error: { message: string } | null, result: string[] };
    if (!res.ok || body.error) {
      throw new Error(body.error?.message ?? res.statusText);
    }
    const list = this.root.querySelector('.albums')!;
    list.replaceChildren(...body.result.map(name => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn';
      button.textContent = name;
      button.onclick = () => this.add(name);
      li.append(button);
      return li;
    }));
    if (body.result.length === 0) {
      const li = document.createElement('li');
      li.className = 'muted';
      li.textContent = 'No albums yet: create one below.';
      list.append(li);
    }
  }

  /** Runs the action with the album. On success the app closes the popup; on an error it shows it and keeps the popup open. */
  private async add(album: string): Promise<void> {
    this.setBusy(true);
    this.showError('');
    try {
      await this.ctx!.submit({album});
      localStorage.setItem(LAST_ALBUM_KEY, album);
    } catch {
      // the app shows the server's message above; only let the user try again
      this.setBusy(false);
    }
  }

  private setBusy(busy: boolean): void {
    this.root.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input').forEach(el => el.disabled = busy);
  }

  private showError(message: string): void {
    this.root.querySelector('.error')!.textContent = message;
  }
}

// prefixed with the extension's name: tag names are global, across all extensions
customElements.define('sample-album-picker', AlbumPicker);
