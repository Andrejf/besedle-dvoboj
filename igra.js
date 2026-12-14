'use strict';
const $ = (id) => document.getElementById(id);
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const alphabet = ['ertzuiopšž', 'asdfghjklč', 'cvbnm'];
const keys = new Map();
const colors = ['wrong', 'near', 'hit'];
const meanings = ['ni v besedi', 'drugje v besedi', 'na pravem mestu'];
const modal = $('modal');
const storage = {
    get(key, fallback) {
        try {
            return JSON.parse(localStorage.getItem('besedle-dvoboj.' + key)) ?? fallback;
        } catch {
            return fallback;
        }
    },
    set(key, data) {
        try {
            localStorage.setItem('besedle-dvoboj.' + key, JSON.stringify(data));
        } catch {
            /* Igra deluje tudi brez lokalnega shranjevanja. */
        }
    },
};
const solo = storage.get('solo', fresh());
let duel = storage.get('daily', null);
let game, words, timed, messageTimer, finishedTimer;
let sound = storage.get('sound', false),
    audio;
function updateSound() {
    $('audio').innerHTML = icon(sound ? 'sound' : 'silent');
    $('audio').title = sound ? 'Izklopi zvok' : 'Vklopi zvok';
    $('audio').setAttribute('aria-label', $('audio').title);
}
function play(freq) {
    if (!sound || !window.AudioContext) return;
    audio ??= new AudioContext();
    const tone = audio.createOscillator(),
        gain = audio.createGain();
    tone.frequency.value = freq;
    tone.connect(gain);
    gain.connect(audio.destination);
    gain.gain.value = 0.055;
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.19);
    tone.start();
    tone.stop(audio.currentTime + 0.2);
}
$('audio').onclick = () => {
    sound = !sound;
    storage.set('sound', sound);
    updateSound();
    play(660);
};
updateSound();
function save() {
    storage.set(timed ? 'daily' : 'solo', game);
}
function target() {
    return words[timed ? game.rounds.length : (game.position ?? 0)];
}
function select(next) {
    document.activeElement?.blur();
    clearTimeout(finishedTimer);
    game = next;
    timed = game !== null && game !== solo;
    $('one').setAttribute('aria-pressed', String(game === solo));
    $('two').setAttribute('aria-pressed', String(game !== solo));
    $('setup').hidden = game !== null;
    $('play').hidden = game === null;
    if (!game) {
        $('keyboard').hidden = true;
        $('result').hidden = true;
        refreshSetup();
        return;
    }
    words = sequence(game.seed);
    $('toast').textContent = '';
    if (!timed) save();
    render();
    tick();
}
function message(text) {
    clearTimeout(messageTimer);
    $('toast').textContent = text;
    messageTimer = setTimeout(() => ($('toast').textContent = ''), 1350);
}
function reject(text) {
    message(text);
    const row = document.querySelector('.current');
    if (row && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        row.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }], {
            duration: 75,
            iterations: 3,
        });
    play(165);
}
function createKeyboard() {
    alphabet.forEach((letters, i) => {
        const row = document.createElement('div');
        row.className = 'keys';
        const buttons = i === 2 ? ['Enter', ...letters, 'Backspace'] : [...letters];
        for (const letter of buttons) {
            const button = document.createElement('button');
            button.className = 'key';
            if (letter === 'Enter') {
                button.classList.add('enter');
                button.textContent = 'Potrdi';
            } else if (letter === 'Backspace') {
                button.classList.add('back');
                button.setAttribute('aria-label', 'Izbriši');
                button.innerHTML = icon('erase');
            } else {
                keys.set(letter, button);
                button.textContent = letter.toUpperCase();
            }
            button.onclick = () => {
                button.blur();
                input(letter);
            };
            row.append(button);
        }
        $('keyboard').append(row);
    });
}
function render(flip = false) {
    const running = timed && !game.done;
    $('dash').hidden = !running;
    $('progress').hidden = !running;
    document.querySelector('nav').hidden = running;
    $('keyboard').hidden = game.done;
    $('result').hidden = !game.done;
    $('more').textContent = timed ? 'Dvoboj' : 'Nova beseda';
    $('score').textContent = game.solved;
    const rows = game.guesses;
    const used = new Map();
    const board = $('board');
    board.replaceChildren();
    const offset = Math.max(0, rows.length - (game.done ? 6 : 5));
    rows.forEach((guess) =>
        mark(guess, target()).forEach((value, i) => {
            used.set(guess[i], Math.max(value, used.get(guess[i]) ?? 0));
        }),
    );
    for (let n = offset; n < offset + 6; n++) {
        const row = document.createElement('div');
        const active = n === rows.length && !game.done;
        row.className = active ? 'row current' : 'row';
        const word = rows[n] ?? (active ? game.draft : '');
        const marks = rows[n] ? mark(word, target()) : null;
        for (let i = 0; i < 5; i++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.textContent = word[i] ?? '';
            if (marks) {
                cell.classList.add(colors[marks[i]]);
                cell.setAttribute('aria-label', word[i] + ', ' + meanings[marks[i]]);
                if (flip && n === rows.length - 1) cell.style.animation = 'reveal .23s ' + i * 45 + 'ms both';
            } else if (active && i === word.length) cell.classList.add('focus');
            row.append(cell);
        }
        board.append(row);
    }
    keys.forEach((button, key) => {
        const m = used.get(key);
        button.className = 'key ' + (colors[m] ?? '');
        button.setAttribute('aria-label', key.toUpperCase() + (m === undefined ? '' : ', ' + meanings[m]));
    });
}
function updateDraft() {
    const cells = document.querySelectorAll('.current .cell');
    cells.forEach((cell, i) => {
        const value = game.draft[i] ?? '';
        if (value && !cell.textContent) cell.style.animation = 'pop .12s';
        if (!value) cell.style.animation = '';
        cell.textContent = value;
        cell.classList.toggle('focus', i === game.draft.length);
    });
    save();
}
function input(key) {
    if (!game || modal.open || game.done || tick()) return;
    $('toast').textContent = '';
    if (key === 'Backspace') game.draft = game.draft.slice(0, -1);
    else if (key === 'Enter') {
        const guess = game.draft;
        if (guess.length !== 5) return reject('Vnesi pet črk.');
        if (!wordList.has(guess)) return reject('Te besede ni v slovarju.');
        game.guesses.push(guess);
        game.tries++;
        game.draft = '';
        const correct = guess === target();
        if (correct) game.solved++;
        play(correct ? 880 : 390);
        if (timed && correct) return advance(true);
        if (!timed && (correct || game.tries === 6)) return finish();
        save();
        render(true);
        return;
    } else if (keys.has(key) && game.draft.length < 5) {
        game.draft += key;
        play(480);
    } else return;
    updateDraft();
}
function advance(correct) {
    const last = target().toUpperCase();
    game.rounds.push({ correct, tries: game.guesses.length });
    game.guesses = [];
    game.draft = '';
    if (!correct) game.end -= skipCost;
    if (game.end <= Date.now()) game.stoppedOnAdvance = true;
    if (game.rounds.length === words.length || tick()) {
        if (!game.done) finish();
        return;
    }
    save();
    render();
    message(correct ? '✓ ' + last + '   +1' : '−10 s · ' + last);
}
function tick() {
    if (!timed || game.done) return false;
    const remaining = Math.max(0, game.end - Date.now());
    const seconds = Math.ceil(remaining / 1000);
    $('progress').style.transform = 'scaleX(' + Math.min(1, remaining / duelDuration) + ')';
    $('progress').classList.toggle('urgent', seconds <= 15);
    const timer = $('timer');
    const label = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    if (timer.textContent !== label) {
        timer.textContent = label;
        timer.classList.toggle('urgent', seconds <= 15);
        const pulse = seconds > 0 && seconds < duelDuration / 1000 && (seconds <= 10 || seconds % 10 === 0);
        if (pulse && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            timer.animate(
                { transform: ['scale(1)', 'scale(1.12)', 'scale(1)'] },
                { duration: 340, easing: 'ease-in-out' },
            );
        }
    }
    if (seconds === 0) finish();
    return seconds === 0;
}
function stats() {
    return storage.get('stats', { count: 0, wins: 0, streak: 0, best: 0, duels: 0, records: {} });
}
function finish() {
    if (timed) {
        const saved = storage.get('daily', null);
        if (saved?.done && saved.seed === game.seed) {
            duel = saved;
            select(duel);
            showResult();
            return;
        }
    }
    game.done = true;
    const s = stats();
    if (timed) {
        s.duels++;
        s.records[2] = Math.max(s.records[2] ?? 0, game.solved);
    } else {
        s.count++;
        s.wins += game.solved;
        s.streak = game.solved ? s.streak + 1 : 0;
        s.best = Math.max(s.best, s.streak);
    }
    storage.set('stats', s);
    save();
    render(true);
    if (modal.open) modal.close();
    if (timed) showResult();
    else
        finishedTimer = setTimeout(() => {
            if (!modal.open) showResult();
        }, 670);
}
function popup(title, html, actions) {
    $('link').hidden = true;
    $('link').value = '';
    modal.scrollTop = 0;
    $('heading').textContent = title;
    $('body').innerHTML = html;
    $('actions').replaceChildren();
    $('notice').textContent = '';
    actions.forEach(([label, action], i) => {
        const button = document.createElement('button');
        if (!i) button.className = 'primary';
        button.textContent = label;
        button.onclick = action;
        $('actions').append(button);
    });
    if (!modal.open) modal.showModal();
    modal.focus({ preventScroll: true });
}
function dismiss() {
    modal.close();
}
modal.addEventListener('close', () => {
    if (!modal.open) {
        document.activeElement?.blur();
    }
});
$('dismiss').onclick = dismiss;
modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        const r = modal.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss();
    }
});
function newSolo() {
    dismiss();
    const next = ((solo.position ?? 0) + 1) % wordPick.length;
    const seed = solo.seed;
    Object.assign(solo, next ? fresh(seed) : fresh());
    solo.position = next;
    select(solo);
}
function table(rows) {
    return (
        '<table>' +
        rows.map((r) => '<tr>' + r.map((v) => '<td>' + v + '</td>').join('') + '</tr>').join('') +
        '</table>'
    );
}
async function share(value) {
    const field = $('link');
    field.value = value;
    field.rows = value.split('\n').length;
    field.hidden = false;
    field.focus();
    field.select();
    try {
        await navigator.clipboard.writeText(value);
        $('notice').textContent = 'Kopirano v odložišče.';
    } catch {
        $('notice').textContent = 'Kopiraj označeno besedilo.';
    }
}
async function shareDaily() {
    const lines = [
        'Besedle dvoboj · ' + dayLabel(game.seed),
        '⏱ 2 min · Rešeno: ' + game.solved + ' · Poskusi: ' + game.tries,
        game.rounds.map((round) => (round.correct ? '🟩' : '⏭️')).join(''),
    ].filter(Boolean);
    const text = lines.join('\n');
    const url = location.protocol === 'file:' ? null : location.origin + location.pathname;
    const data = url ? { text, url } : { text };
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
        try {
            await navigator.share(data);
            return;
        } catch (error) {
            if (error.name === 'AbortError') return;
        }
    }
    await share(url ? text + '\n\nIgraj ' + url : text);
}
function shareSolo() {
    const symbols = ['⬛', '🟨', '🟩'];
    const grid = game.guesses.map((guess) =>
        mark(guess, target())
            .map((v) => symbols[v])
            .join(''),
    );
    return share(['Besedle dvoboj · ' + (game.solved ? game.tries : 'X') + '/6', ...grid].join('\n'));
}
function showResult() {
    if (!timed) {
        popup(
            game.solved ? 'Odlično!' : 'Zmanjkalo je poskusov',
            '<div class="word">' + target() + '</div><p>Število poskusov: ' + game.tries + ' od 6.</p>',
            [
                ['Nova beseda', newSolo],
                ['Kopiraj rezultat', shareSolo],
                ['Pokaži mrežo', dismiss],
            ],
        );
        return;
    }
    const summary = table([
        ['Rešene besede', game.solved],
        ['Veljavni poskusi', game.tries],
        ['Preskoki', game.rounds.length - game.solved],
    ]);
    const recap = game.rounds.map((r, i) => [words[i].toUpperCase(), r.correct ? '✓' : 'Preskok', r.tries]);
    if (target() && !game.stoppedOnAdvance)
        recap.push([target().toUpperCase(), 'Čas je potekel', game.guesses.length]);
    popup(
        'Dnevni dvoboj',
        '<p>' +
            dayLabel(game.seed) +
            ' · 2 min</p>' +
            summary +
            '<details><summary>Pregled besed</summary>' +
            table(recap) +
            '</details>',
        [
            ['Deli rezultat', shareDaily],
            [
                'Samostojna igra',
                () => {
                    dismiss();
                    select(solo);
                },
            ],
        ],
    );
}
function showSetup() {
    if (modal.open) dismiss();
    select(null);
}
function refreshSetup() {
    if (game) return;
    const today = dailySeed();
    const completed = duel?.seed === today && duel.done;
    if ($('day').textContent === dayLabel(today) && $('start').hidden === completed) return;
    $('day').textContent = dayLabel(today);
    $('intro').hidden = completed;
    $('start').hidden = completed;
    $('completed').hidden = !completed;
    $('shareDaily').hidden = !completed;
    $('lastResult').hidden = !completed;
    if (completed) $('dailyScore').textContent = 'Rešeno: ' + duel.solved + ' · Poskusi: ' + duel.tries;
}
function startDuel() {
    const today = dailySeed();
    duel = storage.get('daily', duel);
    if (!duel || (duel.done && duel.seed !== today)) {
        duel = fresh(today);
        duel.end = Date.now() + duelDuration;
        storage.set('daily', duel);
    }
    select(duel);
    if (duel.done && !modal.open) showResult();
}
function instructions() {
    return (
        '<p>Ugani besedo s petimi črkami. Vpiši jo in pritisni <b>Potrdi</b> ali Enter.</p>' +
        '<div class="info"><span class="sample hit">M</span>Prava črka na pravem mestu.</div>' +
        '<div class="info"><span class="sample near">Š</span>Prava črka na drugem mestu.</div>' +
        '<div class="info"><span class="sample wrong">K</span>Te črke ni ali pa je odveč.</div>'
    );
}
function bindPreference() {
    $('body').insertAdjacentHTML(
        'beforeend',
        '<label class="preference"><input type="checkbox" id="hideIntro">Ne prikazuj več ob zagonu</label>',
    );
    $('hideIntro').checked = storage.get('hideIntro', false);
    $('hideIntro').onchange = (event) => storage.set('hideIntro', event.target.checked);
}
function showRules() {
    popup(
        'Kako igrati?',
        instructions() +
            '<p><b>Samostojno</b> imaš šest poskusov za eno besedo.</p>' +
            '<p><b>Dnevni dvoboj</b> traja 2 minuti. Vsi dobimo iste besede. Preskok stane 10 sekund.</p>' +
            '<p>Zmaga več rešenih besed, ob izenačenju pa manj veljavnih poskusov. Nove besede ob polnoči po slovenskem času.</p>' +
            (timed && !game.done ? '<p>Ura teče tudi med branjem navodil.</p>' : ''),
        [['Razumem', dismiss]],
    );
    bindPreference();
}
$('rules').onclick = showRules;
$('stats').onclick = () => {
    const s = stats();
    popup(
        'Statistika',
        '<b>Samostojno</b>' +
            table([
                ['Odigrano', s.count],
                ['Rešeno', s.wins],
                ['Trenutni niz', s.streak],
                ['Najdaljši niz', s.best],
            ]) +
            '<p><b>Dvoboj</b></p>' +
            table([
                ['Odigrano', s.duels],
                ...Object.entries(s.records).map(([m, n]) => ['Največ rešenih v ' + m + ' min', n]),
            ]) +
            '<p>Rezultati v tem brskalniku.</p>',
        [['Zapri', dismiss]],
    );
};
$('skip').onclick = () => {
    if (!tick() && timed && !game.done) advance(false);
    $('skip').blur();
};
$('one').onclick = () => {
    if (game !== solo) select(solo);
    $('one').blur();
};
$('two').onclick = showSetup;
$('more').onclick = () => (timed ? showSetup() : newSolo());
$('detail').onclick = showResult;
document.addEventListener('keydown', (e) => {
    if (!game || modal.open || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    if (e.key === 'Enter' && e.target.tagName === 'BUTTON') return;
    if (e.key.length === 1 && keys.has(e.key.toLowerCase())) document.activeElement?.blur();
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (keys.has(key) || key === 'Backspace' || key === 'Enter') {
        e.preventDefault();
        if (!e.repeat || key === 'Backspace') input(key);
    }
});
$('start').onclick = startDuel;
$('lastResult').onclick = () => {
    select(duel);
    showResult();
};
$('shareDaily').onclick = () => {
    select(duel);
    showResult();
    shareDaily();
};
createKeyboard();
select(duel && !duel.done ? duel : null);
if (!timed && !storage.get('hideIntro', false)) showRules();
window.addEventListener('storage', (event) => {
    if (event.key !== 'besedle-dvoboj.daily' || !event.newValue) return;
    duel = JSON.parse(event.newValue);
    if (timed && !game.done) {
        game = duel;
        render();
        tick();
    } else refreshSetup();
});
document.addEventListener('visibilitychange', () => {
    refreshSetup();
    tick();
});
window.addEventListener('pageshow', tick);
setInterval(refreshSetup, 1000);
setInterval(tick, 150);
