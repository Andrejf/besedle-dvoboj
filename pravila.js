'use strict';
const duelDuration = 120000;
const calendar = new Intl.DateTimeFormat('sl-SI', {
    timeZone: 'Europe/Ljubljana',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

function dailySeed(now = new Date()) {
    const parts = Object.fromEntries(calendar.formatToParts(now).map(({ type, value }) => [type, value]));
    return Number(parts.year + parts.month + parts.day);
}

function dayLabel(seed) {
    return Math.floor(seed % 100) + '. ' + (Math.floor(seed / 100) % 100) + '. ' + Math.floor(seed / 10000);
}

const skipCost = 10000;
function mark(guess, target) {
    const left = [...target];
    const marks = [...guess].map((letter, i) => {
        if (letter !== target[i]) return 0;
        left[i] = null;
        return 2;
    });
    return marks.map((value, i) => {
        if (value) return value;
        const place = left.indexOf(guess[i]);
        if (place < 0) return 0;
        left[place] = null;
        return 1;
    });
}
// Vsi igralci uporabijo isti vrstni red slovarja in isto mešanje za dan začetka igre.
function sequence(seed) {
    const words = wordPick.slice();
    for (let i = words.length - 1; i > 0; i--) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const j = Math.floor(((i + 1) * seed) / 4294967296);
        [words[i], words[j]] = [words[j], words[i]];
    }
    return words;
}
function fresh(seed = crypto.getRandomValues(new Uint32Array(1))[0]) {
    return { seed, draft: '', guesses: [], rounds: [], tries: 0, solved: 0, end: 0, done: false };
}
