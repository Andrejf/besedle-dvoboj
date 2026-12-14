const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = ['slovar.js', 'pravila.js'].map((file) => fs.readFileSync(file, 'utf8')).join('\n');
const { wordPick, wordList, mark, dailySeed, dayLabel, sequence } = vm.runInNewContext(
    source + '\n({wordPick,wordList,mark,dailySeed,dayLabel,sequence})',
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

test('Dan se spremeni ob polnoči v Ljubljani tudi poleti', () => {
    assert.equal(dailySeed(new Date('2027-02-02T22:59:59Z')), 20270202);
    assert.equal(dailySeed(new Date('2027-02-02T23:00:00Z')), 20270203);
    assert.equal(dailySeed(new Date('2027-06-30T22:00:00Z')), 20270701);
    assert.equal(dayLabel(20270203), '3. 2. 2027');
});

test('V enem dnevu se besede ne ponovijo, naslednji dan se vrstni red zamenja', () => {
    const first = sequence(20270203);
    assert.equal(new Set(first).size, wordPick.length);
    assert.deepEqual(first, sequence(20270203));
    assert.notDeepEqual(first.slice(0, 5), sequence(20270204).slice(0, 5));
});
