const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const url = process.argv[2] || 'http://127.0.0.1:4186/';
const errors = [];
const time = Date.now();
async function open(browser, mobile = false) {
    const page = await browser.newPage(
        mobile
            ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
            : { viewport: { width: 1366, height: 800 } },
    );
    page.setDefaultTimeout(4000);
    page.on('pageerror', (err) => {
        errors.push(err);
        console.error(err);
    });
    await page.clock.setFixedTime(time);
    return page;
}
const guess = async (page, word) => {
    for (const key of word) {
        if ('čšž'.includes(key))
            await page.evaluate((k) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k })), key);
        else await page.keyboard.press(key);
    }
    await page.keyboard.press('Enter');
};
const click = (page, text) =>
    page.locator('#actions').getByRole('button', { name: text, exact: true }).click();
async function run(browser) {
    const a = await open(browser);
    await a.goto(url);
    assert.equal(await a.textContent('#heading'), 'Kako igrati?');
    await a.check('#hideIntro');
    await click(a, 'Razumem');
    await a.reload();
    assert.ok(await a.isHidden('#modal'));
    await a.click('#rules');
    assert.ok(await a.isChecked('#hideIntro'));
    await a.click('#dismiss');
    assert.equal(await a.locator('nav button:first-child').getAttribute('id'), 'two');
    assert.equal(await a.getAttribute('#two', 'aria-pressed'), 'true');
    assert.ok(await a.isVisible('#start'));
    assert.ok(await a.isHidden('#timer'));
    await a.click('#one');
    await guess(a, 'aaaaa');
    assert.equal(await a.evaluate(() => game.tries), 0);
    for (let i = 0; i < 5; i++) await a.keyboard.press('Backspace');
    for (const key of 'čšž')
        await a.evaluate((k) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k })), key);
    assert.equal(await a.evaluate(() => game.draft), 'čšž');
    for (let i = 0; i < 3; i++) await a.keyboard.press('Backspace');
    const extra = await a.evaluate(() => [...wordList].find((w) => !wordPick.includes(w)));
    await guess(a, extra);
    assert.equal(await a.locator('.key.hit,.key.wrong,.key.near').count(), new Set(extra).size);
    await guess(a, await a.evaluate(() => target()));
    await click(a, 'Kopiraj rezultat');
    assert.match(await a.inputValue('#link'), /2\/6.*\n.*\n🟩{5}/u);
    await click(a, 'Nova beseda');
    for (let i = 0; i < 6; i++) await guess(a, extra);
    await a.waitForSelector('#modal[open]');
    assert.equal(await a.textContent('#heading'), 'Zmanjkalo je poskusov');
    await click(a, 'Nova beseda');
    assert.equal(await a.evaluate(() => stats().count), 2);
    console.log('Samostojna igra, navodila, fizična tipkovnica in deljenje OK');
    await a.click('#two');
    assert.equal(await a.getAttribute('input:checked', 'value'), '2');
    await a.check('[name=minutes][value="3"]');
    await a.click('#start');
    assert.equal(await a.textContent('#timer'), '3:00');
    const first = await a.evaluate(() => target());
    for (let i = 0; i < 7; i++) await guess(a, extra);
    await guess(a, first);
    const second = await a.evaluate(() => target());
    await a.click('#skip');
    assert.equal(await a.textContent('#timer'), '2:50');
    const third = await a.evaluate(() => target());
    await a.keyboard.press('a');
    await a.clock.setFixedTime(time + 30000);
    await a.reload();
    assert.equal(await a.textContent('#timer'), '2:20');
    assert.equal(await a.evaluate(() => game.draft), 'a');
    assert.equal(await a.evaluate(() => target()), third);
    await a.clock.setFixedTime(time + 170001);
    await a.waitForSelector('#modal[open]');
    assert.deepEqual(await a.locator('#actions button').allTextContents(), ['Izzovi', 'Nov dvoboj']);
    await click(a, 'Izzovi');
    const link = await a.inputValue('#link');
    assert.ok(link.startsWith(url + '#BD2-3-'));
    console.log('Čas, preskok, neomejeno poskusov in osvežitev OK');
    const b = await open(browser, true);
    await b.goto(link);
    await b.reload();
    assert.ok(await b.isHidden('table'));
    assert.equal(await b.textContent('#heading'), 'Na vrsti si!');
    await b.clock.setFixedTime(time + 400000);
    await click(b, 'Sprejmi izziv');
    assert.equal(await b.textContent('#timer'), '3:00');
    assert.equal(await b.evaluate(() => target()), first);
    assert.ok(await b.isDisabled('#stats'));
    for (const [width, height] of [
        [320, 568],
        [844, 390],
        [390, 844],
    ]) {
        await b.setViewportSize({ width, height });
        assert.ok(
            await b.evaluate(
                () =>
                    document.body.scrollWidth <= innerWidth &&
                    document.body.scrollHeight <= innerHeight &&
                    document.querySelector('.enter').getBoundingClientRect().bottom <= innerHeight,
            ),
            'Postavitev ' + width + ' × ' + height,
        );
    }
    for (const key of first)
        await b.getByText(key.toUpperCase(), { exact: true }).and(b.locator('.key')).tap();
    await b.tap('.enter');
    assert.equal(await b.evaluate(() => target()), second);
    await b.tap('#skip');
    assert.equal(await b.evaluate(() => target()), third);
    await b.clock.setFixedTime(time + 570001);
    await b.waitForSelector('#modal[open]');
    assert.equal(await b.textContent('#heading'), 'Zmaga!');
    await click(b, 'Kopiraj rezultat');
    const reply = await b.inputValue('#link');
    await a.goto(reply);
    await a.getByText('Tokrat je zmagal tekmec').waitFor();
    assert.deepEqual(await a.locator('td').allTextContents(), [
        '',
        'Rešeno',
        'Poskusi',
        'Ti',
        '1',
        '8',
        'Tekmec',
        '1',
        '1',
    ]);
    console.log('Izziv, zaslonska tipkovnica, primerjava in povratni rezultat OK');
    await click(a, 'Nov dvoboj');
    await a.check('[name=minutes][value="1"]');
    await a.click('#start');
    const same = await a.evaluate(() => target());
    for (let i = 0; i < 6; i++) await a.click('#skip');
    await click(a, 'Izzovi');
    await a.goto(await a.inputValue('#link'));
    await click(a, 'Sprejmi izziv');
    assert.equal(await a.textContent('#timer'), '1:00');
    assert.equal(await a.evaluate(() => target()), same);
    for (let i = 0; i < 6; i++) await a.click('#skip');
    assert.equal(await a.textContent('#heading'), 'Neodločeno!');
    assert.equal(await a.evaluate(() => stats().duels), 3);
    console.log('Enominutni izziv, iztek s preskoki in neodločen izid OK');
    assert.deepEqual(errors, []);
}
(async () => {
    for (const engine of [chromium, webkit]) {
        console.log(engine.name());
        const browser = await engine.launch();
        try {
            await run(browser);
        } finally {
            await browser.close();
        }
    }
})().catch((err) => {
    console.error(err);
    process.exitCode = 1;
});
