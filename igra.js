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
let practice = storage.get('practice', null);
let duel = storage.get('daily', null);
let game, words, training, messageTimer;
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
    storage.set(training ? 'practice' : 'daily', game);
}
function target() {
    return words[game.rounds.length];
}
function select(next, isTraining = false) {
    document.activeElement?.blur();
    game = next;
    training = isTraining;
    $('one').setAttribute('aria-pressed', String(training));
    $('two').setAttribute('aria-pressed', String(!training));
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
    const running = !game.done;
    $('dash').hidden = !running;
    $('progress').hidden = !running;
    document.querySelector('nav').hidden = running;
    $('keyboard').hidden = game.done;
    $('result').hidden = !game.done;
    $('more').textContent = training ? 'Nov trening' : 'Dvoboj';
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
        if (guess === target()) {
            game.solved++;
            play(880);
            return advance(true);
        }
        play(390);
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
    if (!game || game.done) return false;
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
    return { duels: 0, records: {}, trainings: 0, trainingBest: 0, ...storage.get('stats', {}) };
}
function finish() {
    const saved = storage.get(training ? 'practice' : 'daily', null);
    if (saved?.done && saved.seed === game.seed) {
        if (training) practice = saved;
        else duel = saved;
        select(saved, training);
        showResult();
        return;
    }
    game.done = true;
    const s = stats();
    if (training) {
        s.trainings++;
        s.trainingBest = Math.max(s.trainingBest, game.solved);
    } else {
        s.duels++;
        s.records[2] = Math.max(s.records[2] ?? 0, game.solved);
    }
    storage.set('stats', s);
    save();
    render(true);
    showResult();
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
function table(rows) {
    return (
        '<table>' +
        rows.map((r) => '<tr>' + r.map((v) => '<td>' + v + '</td>').join('') + '</tr>').join('') +
        '</table>'
    );
}
async function copyResult() {
    const field = $('link');
    try {
        await navigator.clipboard.writeText(field.value);
        $('notice').textContent = 'Kopirano v odložišče.';
    } catch {
        field.focus();
        field.select();
        $('notice').textContent = 'Kopiraj označeno besedilo.';
    }
}
async function shareResult(data) {
    try {
        await navigator.share(data);
    } catch (error) {
        if (error.name !== 'AbortError') $('notice').textContent = 'Deljenje ni uspelo. Poskusi s kopiranjem.';
    }
}
function showSharing() {
    const lines = [
        training ? 'Besedle dvoboj · Trening' : 'Besedle dvoboj · ' + dayLabel(game.seed),
        '⏱ 2 min · Rešeno: ' + game.solved + ' · Poskusi: ' + game.tries,
        game.rounds.map((round) => (round.correct ? '🟩' : '⏭️')).join(''),
    ].filter(Boolean);
    const text = lines.join('\n');
    const url = location.protocol === 'file:' ? null : location.origin + location.pathname;
    const data = url ? { text, url } : { text };
    const actions = [['Kopiraj', copyResult]];
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
        actions.unshift(['Deli', () => shareResult(data)]);
    }
    popup('Deli rezultat', '', actions);
    const field = $('link');
    field.value = url ? text + '\n\nIgraj ' + url : text;
    field.hidden = false;
    field.rows = field.value.split('\n').length + 1;
}
function showResult() {
    const summary = table([
        ['Rešene besede', game.solved],
        ['Veljavni poskusi', game.tries],
        ['Preskoki', game.rounds.length - game.solved],
    ]);
    const recap = game.rounds.map((r, i) => [words[i].toUpperCase(), r.correct ? '✓' : 'Preskok', r.tries]);
    if (target() && !game.stoppedOnAdvance)
        recap.push([target().toUpperCase(), 'Čas je potekel', game.guesses.length]);
    popup(
        training ? 'Trening' : 'Dnevni dvoboj',
        '<p>' +
            (training ? '' : dayLabel(game.seed) + ' · ') +
            '2 min</p>' +
            summary +
            '<details><summary>Pregled besed</summary>' +
            table(recap) +
            '</details>',
        [
            ['Deli rezultat', showSharing],
            training ? ['Nov trening', startTraining] : ['Trening', showTraining],
        ],
    );
}
function showTraining() {
    if (modal.open) dismiss();
    select(null, true);
}
function showSetup() {
    if (modal.open) dismiss();
    select(null);
}
function refreshSetup() {
    if (game) return;
    const today = dailySeed();
    const completed = !training && duel?.seed === today && duel.done;
    const label = training ? 'Trening' : 'Dnevni dvoboj';
    if (
        $('setupTitle').textContent === label &&
        $('day').textContent === dayLabel(today) &&
        $('start').hidden === completed
    )
        return;
    $('day').textContent = dayLabel(today);
    $('day').hidden = training;
    $('setupTitle').textContent = label;
    $('modeInfo').textContent = training
        ? 'Vsak trening prinese nov nabor besed. Treniraš lahko večkrat na dan.'
        : 'En dvoboj na dan. Vsi dobimo iste besede v istem vrstnem redu.';
    $('start').textContent = training ? 'Začni trening' : 'Začni dvoboj';
    $('intro').hidden = completed;
    $('start').hidden = completed;
    $('completed').hidden = !completed;
    $('shareDaily').hidden = !completed;
    $('lastResult').hidden = !completed;
    if (completed) $('dailyScore').textContent = 'Rešeno: ' + duel.solved + ' · Poskusi: ' + duel.tries;
}
function startTraining() {
    if (modal.open) dismiss();
    startGame(true);
}
function startGame(isTraining) {
    const today = dailySeed();
    const key = isTraining ? 'practice' : 'daily';
    let next = storage.get(key, isTraining ? practice : duel);
    if (!next || (next.done && (isTraining || next.seed !== today))) {
        next = isTraining ? fresh() : fresh(today);
        next.end = Date.now() + duelDuration;
        storage.set(key, next);
    }
    if (isTraining) practice = next;
    else duel = next;
    select(next, isTraining);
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
            '<p>V <b>2 minutah</b> ugani čim več besed. Ugibov je neomejeno. Preskok stane 10 sekund.</p>' +
            '<p><b>Dvoboj</b> igraš enkrat na dan z enakimi besedami kot drugi. <b>Trening</b> lahko ponavljaš z naključnimi besedami.</p>' +
            '<p>Zmaga več rešenih besed, ob izenačenju pa manj veljavnih poskusov. Nove besede ob polnoči po slovenskem času.</p>' +
            (game && !game.done ? '<p>Ura teče tudi med branjem navodil.</p>' : ''),
        [['Razumem', dismiss]],
    );
    bindPreference();
}
$('rules').onclick = showRules;
$('stats').onclick = () => {
    const s = stats();
    popup(
        'Statistika',
        '<b>Trening</b>' +
            table([
                ['Odigrano', s.trainings],
                ['Največ rešenih v 2 min', s.trainingBest],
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
    if (game && !game.done && !tick()) advance(false);
    $('skip').blur();
};
$('one').onclick = showTraining;
$('two').onclick = showSetup;
$('more').onclick = () => (training ? startTraining() : showSetup());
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
$('start').onclick = () => startGame(training);
$('lastResult').onclick = () => {
    select(duel);
    showResult();
};
$('shareDaily').onclick = () => {
    select(duel);
    showSharing();
};
createKeyboard();
if (duel && !duel.done) select(duel);
else if (practice && !practice.done) select(practice, true);
else showSetup();
if (!game && !storage.get('hideIntro', false)) showRules();
window.addEventListener('storage', (event) => {
    if (!event.newValue) return;
    if (event.key === 'besedle-dvoboj.daily') duel = JSON.parse(event.newValue);
    else if (event.key === 'besedle-dvoboj.practice') practice = JSON.parse(event.newValue);
    else return;
    const current = training ? practice : duel;
    if (game && !game.done && current?.seed === game.seed) {
        game = current;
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
