'use strict';
const minute = 60000;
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
// BD1 in BD2 uporabljata Fisher-Yatesovo mešanje z istim 32-bitnim generatorjem LCG.
function sequence(seed) {
    const words = wordPick.slice();
    for (let i = words.length - 1; i > 0; i--) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const j = Math.floor(((i + 1) * seed) / 4294967296);
        [words[i], words[j]] = [words[j], words[i]];
    }
    return words;
}
function fresh(seed = crypto.getRandomValues(new Uint32Array(1))[0], opponent = null) {
    return { seed, opponent, draft: '', guesses: [], rounds: [], tries: 0, solved: 0, end: 0, done: false };
}
function code(seed, minutes, a, b) {
    const numbers = [seed, a.solved, a.tries];
    if (b) numbers.push(b.solved, b.tries);
    return 'BD2-' + minutes + '-' + numbers.map((n) => n.toString(36)).join('-');
}
function decode(raw) {
    const part = raw.trim().split('#').pop();
    if (!/^(?:BD1|BD2-[1-5])-[0-9a-z]{1,7}(?:-[0-9a-z]{1,3}){2}(?:(?:-[0-9a-z]{1,3}){2})?$/i.test(part))
        return;
    const nums = part
        .split('-')
        .slice(1)
        .map((n) => parseInt(n, 36));
    const minutes = /^BD1-/i.test(part) ? 2 : nums.shift();
    if (nums[0] > 4294967295) return;
    const score = (i) => ({ solved: nums[i], tries: nums[i + 1] });
    for (let i = 1; i < nums.length; i += 2) {
        if (nums[i] > nums[i + 1] || nums[i] > wordPick.length || nums[i + 1] > 9999) return;
    }
    return { minutes, seed: nums[0], a: score(1), b: nums.length === 5 ? score(3) : null };
}
function outcome(a, b) {
    return a.solved - b.solved || b.tries - a.tries;
}
