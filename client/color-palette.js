/** How many colours it shows. */
const COLORS = 6;
/** The thumbnail is scaled down to this width and height before counting: enough for the main colours, and fast. */
const SAMPLE_SIZE = 48;
export default class ColorPalette {
    tag = 'sample-color-palette';
    template = `
    <header>
      <h3>Colour palette</h3>
      <span class="source">from the sample extension</span>
    </header>
    <div class="swatches" role="list"></div>`;
    styles = `
    :host { display: block; }
    /* Bootstrap's box-sizing doesn't reach into the Shadow DOM: without it a width of 100% plus a border is too wide */
    *, *::before, *::after { box-sizing: border-box; }
    header { display: flex; flex-wrap: wrap; align-items: baseline; gap: .25rem .5rem; margin-bottom: .4rem; }
    h3 { font-size: .9rem; font-weight: 600; margin: 0; }
    .source {
      font-size: .7rem; padding: 0 .45rem; border-radius: 1rem;
      color: var(--bs-primary-text-emphasis, #052c65); background: var(--bs-primary-bg-subtle, #cfe2ff);
    }
    .swatches { display: grid; grid-template-columns: repeat(${COLORS}, minmax(0, 1fr)); gap: .4rem; min-height: 3.2rem; }
    button {
      all: unset; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: .2rem; min-width: 0;
    }
    button:focus-visible .chip { outline: 2px solid var(--bs-primary, #0d6efd); outline-offset: 2px; }
    .chip {
      width: 100%; aspect-ratio: 1; border-radius: var(--bs-border-radius, .375rem);
      border: 1px solid var(--bs-border-color-translucent, rgba(0, 0, 0, .175)); transition: transform .15s;
    }
    button:hover .chip { transform: scale(1.08); }
    .code { font-size: .65rem; font-family: var(--bs-font-monospace, monospace); color: var(--bs-secondary-color, #6c757d); }
  `;
    context;
    root;
    onInit(context, environment) {
        this.context = context;
        this.root = environment.root;
    }
    async onChange({ thumbnailUrl }) {
        const swatches = this.root.querySelector('.swatches');
        let colors = [];
        try {
            colors = await this.readColors(thumbnailUrl);
        }
        catch (e) {
            // e.g. a thumbnail that can't be read: no colours for this photo, the next one tries again
            console.warn('Sample extension: can\'t read the colours of ' + thumbnailUrl, e);
        }
        swatches.replaceChildren(...colors.map(color => this.swatch(color)));
    }
    swatch(color) {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('role', 'listitem');
        button.title = 'Copy ' + color;
        const chip = document.createElement('span');
        chip.className = 'chip';
        chip.style.background = color;
        const code = document.createElement('span');
        code.className = 'code';
        code.textContent = color;
        button.append(chip, code);
        button.onclick = async () => {
            try {
                await navigator.clipboard.writeText(color);
                this.context.toast.success('Copied ' + color);
            }
            catch {
                // e.g. no clipboard access on a plain http address
                this.context.toast.info(color);
            }
        };
        return button;
    }
    /**
     * The main colours of the image: it scales it down, groups similar colours (4 bits per channel), and returns the
     * average colour of the biggest groups that look different enough from each other.
     */
    async readColors(url) {
        const img = new Image();
        img.src = url;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = SAMPLE_SIZE;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        const data = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;
        const groups = new Map();
        for (let i = 0; i < data.length; i += 4) {
            const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
            const key = (r >> 4) << 8 | (g >> 4) << 4 | (b >> 4);
            const group = groups.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
            group.count++;
            group.r += r;
            group.g += g;
            group.b += b;
            groups.set(key, group);
        }
        const picked = [];
        for (const group of [...groups.values()].sort((a, b) => b.count - a.count)) {
            const color = [group.r / group.count, group.g / group.count, group.b / group.count];
            // skip a colour too close to one already picked
            if (picked.every(p => Math.hypot(p[0] - color[0], p[1] - color[1], p[2] - color[2]) > 48)) {
                picked.push(color);
            }
            if (picked.length === COLORS) {
                break;
            }
        }
        return picked.map(c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''));
    }
}
