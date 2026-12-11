const DAY = 24 * 60 * 60 * 1000;
export default class Taken {
    tag = 'sample-taken';
    template = '<span class="when"></span> <span class="source">sample extension</span>';
    styles = `
    :host { display: block; font-size: .85em; }
    .source {
      font-size: .7em; padding: 0 .4em; border-radius: 1em; vertical-align: middle; text-shadow: none;
      color: var(--bs-primary-text-emphasis, #052c65); background: var(--bs-primary-bg-subtle, #cfe2ff);
    }`;
    locale = 'en';
    root;
    onInit(context, environment) {
        this.locale = context.locale;
        this.root = environment.root;
    }
    onChange({ media }) {
        const { creationDate, creationDateOffset } = media.metadata;
        // the clock time where it was taken: the date is UTC, the offset (e.g. '+02:00') says the local time
        const local = new Date(creationDate + Taken.offsetMinutes(creationDateOffset) * 60 * 1000);
        const weekday = local.toLocaleDateString(this.locale, { weekday: 'long', timeZone: 'UTC' });
        const ago = this.ago(Date.now() - creationDate);
        this.root.querySelector('.when').textContent = `Taken ${ago}, on a ${weekday} ${Taken.partOfDay(local.getUTCHours())}`;
    }
    // e.g. "11 years ago", "last month", "yesterday", in the language of the app
    ago(elapsed) {
        const format = new Intl.RelativeTimeFormat(this.locale, { numeric: 'auto' });
        const days = Math.round(elapsed / DAY);
        if (days < 31) {
            return format.format(-days, 'day');
        }
        if (days < 365) {
            return format.format(-Math.round(days / 30.4), 'month');
        }
        return format.format(-Math.floor(days / 365.25), 'year');
    }
    static partOfDay(hour) {
        return hour < 5 ? 'night' : hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : hour < 22 ? 'evening' : 'night';
    }
    static offsetMinutes(offset) {
        const match = /^([+-])(\d{2}):(\d{2})$/.exec(offset ?? '');
        return match ? (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) : 0;
    }
}
