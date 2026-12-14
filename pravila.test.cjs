const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = ['slovar.js', 'pravila.js'].map((file) => fs.readFileSync(file, 'utf8')).join('\n');
const { wordPick, wordList, mark, code, decode, sequence, outcome } = vm.runInNewContext(
    source + '\n({wordPick,wordList,mark,code,decode,sequence,outcome})',
);

test('Vse rešitve so dovoljeni petčrkovni ugibi', () => {
    assert.equal(wordPick.length, 1871);
    assert.equal(new Set(wordPick).size, 1871);
    assert.equal(wordList.size, 3966);
    assert.ok(wordPick.includes('agora'));
    assert.ok(wordPick.every((word) => wordList.has(word)));
    assert.ok([...wordList].every((word) => /^[abcčdefghijklmnoprsštuvzž]{5}$/.test(word)));
});

test('Zelene črke imajo prednost pred rumenimi, vsaka šteje le enkrat', () => {
    assert.equal(mark('maska', 'vrana').join(''), '01002');
    assert.equal(mark('aaaaa', 'maska').join(''), '02002');
    assert.equal(mark('ššššš', 'štart').join(''), '20000');
    assert.equal(mark('žolca', 'žolca').join(''), '22222');
});

const a = { solved: 3, tries: 8 },
    b = { solved: 3, tries: 9 };
test('Najprej štejejo rešitve, nato manj poskusov', () => {
    assert.ok(outcome(a, b) > 0);
    assert.ok(outcome(b, a) < 0);
    assert.equal(outcome(a, a), 0);
    assert.ok(outcome({ solved: 4, tries: 15 }, a) > 0);
});

test('Izziv in odgovor ohranita trajanje, vrstni red in oba rezultata', () => {
    for (const seed of [0, 5, 79823, 4294967295]) {
        for (const minutes of [1, 2, 3, 4, 5]) {
            const invite = decode('https://example.org/igra/#' + code(seed, minutes, a));
            assert.equal(invite.minutes, minutes);
            assert.deepEqual({ ...invite.a }, a);
            assert.equal(invite.b, null);
            assert.deepEqual(sequence(seed), sequence(invite.seed));
            assert.equal(new Set(sequence(seed)).size, 1871);
            const reply = decode(code(seed, minutes, a, b));
            assert.deepEqual({ ...reply.a }, a);
            assert.deepEqual({ ...reply.b }, b);
            assert.equal(reply.minutes, minutes);
        }
    }
    assert.equal(decode('BD1-1-2-3').minutes, 2);
    for (const bad of [
        'BD1-1-3-1',
        'BD2-9-1-1-1',
        'BD2-0-1-2-3',
        'BD2-2-zzzzzzz-1-1',
        'BD2-1-1-1-2-3',
        'abc',
    ]) {
        assert.equal(decode(bad), undefined);
    }
});
