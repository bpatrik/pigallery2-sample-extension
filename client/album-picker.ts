// The popup of the 'Add to album' action (see features/albums.ts): a client element, plain TypeScript, no framework.
// The default export is an ExtensionElement: the app loads this file (built to album-picker.js) the first time the popup opens,
// adds a <sample-album-picker> to the page with the template and the styles in its Shadow DOM, then calls onInit with
// the extension's context (user, t(), api, toast, ...) and the popup's environment (root, items, submit, close).
// Types only: the browser can't resolve npm packages, and type imports are removed from the output.
import type {
  ExtensionClientContext,
  ExtensionElement,
  UIActionElementEnvironment
} from '../node_modules/pigallery2-extension-kit';

/** What the popup submits; the handler gets it as `data` (features/albums.ts declares the same type). */
type AddToAlbumData = { album: string };

/** The last album the user added a photo to, in this browser. */
const LAST_ALBUM_KEY = 'pigallery2-sample-extension:last-album';

export default class AlbumPicker implements ExtensionElement<UIActionElementEnvironment<AddToAlbumData>> {
  // prefixed with the extension's name: tag names are global, across all extensions
  readonly tag = 'sample-album-picker';
  readonly template = `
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
  // It could also be a file: new URL('./album-picker.css', import.meta.url), declared with extension.ui.addClientAssets()
  readonly styles = `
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

  private ui!: UIActionElementEnvironment<AddToAlbumData>;

  onInit(context: ExtensionClientContext, ui: UIActionElementEnvironment<AddToAlbumData>): void {
    this.ui = ui;
    // user data always with textContent, never in the template
    this.find('.intro').textContent = 'Adds ' + ui.items.map(m => m.name).join(', ') +
      ' to an album. The album keeps the photo until the folder is reindexed.';

    const last = localStorage.getItem(LAST_ALBUM_KEY);
    if (last) {
      const button = this.find<HTMLButtonElement>('.last-album');
      button.textContent = last;
      button.onclick = () => this.add(last);
      this.find('.last').hidden = false;
    }
    const form = this.find<HTMLFormElement>('form');
    const input = this.find<HTMLInputElement>('input');
    form.onsubmit = (e) => {
      e.preventDefault();
      const name = input.value.trim();
      if (name) {
        this.add(name);
      }
    };
    // the quickest choice first
    (last ? this.find('.last-album') : input).focus();

    // the extension's own route (features/albums.ts): GET <apiPath>/extension/<extensionId>/albums
    context.api.getJson<string[]>('/albums')
      .then(albums => this.showAlbums(albums))
      .catch((e: Error) => this.showError('Could not load the albums: ' + e.message));
  }

  private find<E extends HTMLElement = HTMLElement>(selector: string): E {
    return this.ui.root.querySelector<E>(selector)!;
  }

  private showAlbums(albums: string[]): void {
    const list = this.find('.albums');
    list.replaceChildren(...albums.map(name => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn';
      button.textContent = name;
      button.onclick = () => this.add(name);
      li.append(button);
      return li;
    }));
    if (albums.length === 0) {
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
      await this.ui.submit({album});
      localStorage.setItem(LAST_ALBUM_KEY, album);
    } catch {
      // the app shows the server's message above; only let the user try again
      this.setBusy(false);
    }
  }

  private setBusy(busy: boolean): void {
    this.ui.root.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input').forEach(el => el.disabled = busy);
  }

  private showError(message: string): void {
    this.find('.error').textContent = message;
  }
}
