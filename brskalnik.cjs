const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const url = process.argv[2] || 'http://127.0.0.1:4186/';
const errors = [];
const time = Date.parse('2027-02-03T00:15:00Z');
async function open(browser, mobile = false) {
    const page = await browser.newPage(
        mobile
            ? {
                  viewport: { width: 390, height: 844 },
                  timezoneId: 'America/New_York',
                  isMobile: true,
                  hasTouch: true,
              }
            : { timezoneId: 'Europe/Ljubljana', viewport: { width: 1366, height: 800 } },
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
    const backgrounds = await a.evaluate(() =>
        Array.from({ length: 12 }, (_, i) => landscape(new Date(2027, i, 1))),
    );
    assert.equal(new Set(backgrounds).size, 12);
    await a.evaluate(
        (files) =>
            Promise.all(
                files.map((src) => {
                    const image = new Image();
                    image.src = src;
                    return image.decode();
                }),
            ),
        backgrounds,
    );
    await a.click('#one');
    assert.equal(await a.textContent('#start'), 'Začni trening');
    await a.click('#start');
    assert.equal(await a.textContent('#timer'), '2:00');
    const trainingSeed = await a.evaluate(() => game.seed);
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
    for (let i = 0; i < 6; i++) await guess(a, extra);
    await guess(a, await a.evaluate(() => target()));
    assert.equal(await a.textContent('#score'), '1');
    await a.click('#skip');
    assert.equal(await a.textContent('#timer'), '1:50');
    await a.clock.setFixedTime(time + 30000);
    await a.reload();
    assert.equal(await a.textContent('#timer'), '1:20');
    assert.equal(await a.evaluate(() => game.seed), trainingSeed);
    await a.clock.setFixedTime(time + 110001);
    await a.waitForSelector('#modal[open]');
    assert.equal(await a.textContent('#heading'), 'Trening');
    await a.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }));
    await click(a, 'Deli rezultat');
    assert.match(await a.inputValue('#link'), /Trening.*\n.*Rešeno: 1 · Poskusi: 8/);
    await a.click('#dismiss');
    await a.click('#more');
    assert.equal(await a.textContent('#timer'), '2:00');
    assert.notEqual(await a.evaluate(() => game.seed), trainingSeed);
    for (let i = 0; i < 12; i++) await a.click('#skip');
    assert.equal(await a.evaluate(() => stats().trainings), 2);
    assert.equal(await a.evaluate(() => stats().duels), 0);
    await a.click('#dismiss');
    await a.clock.setFixedTime(time);
    console.log('Trening, ura, preskoki, neomejeno ugibov in ločena statistika OK');
    await a.click('#two');
    assert.equal(await a.textContent('#day'), '3. 2. 2027');
    assert.ok(
        await a.evaluate(() =>
            getComputedStyle(document.body, '::before').backgroundImage.includes('rojstni-dan.webp'),
        ),
    );
    await a.click('#start');
    assert.equal(await a.textContent('#timer'), '2:00');
    const first = await a.evaluate(() => target());
    for (let i = 0; i < 7; i++) await guess(a, extra);
    await guess(a, first);
    const second = await a.evaluate(() => target());
    await a.click('#skip');
    assert.equal(await a.textContent('#timer'), '1:50');
    const third = await a.evaluate(() => target());
    await a.keyboard.press('a');
    await a.clock.setFixedTime(time + 30000);
    await a.reload();
    assert.equal(await a.textContent('#timer'), '1:20');
    assert.equal(await a.evaluate(() => game.draft), 'a');
    assert.equal(await a.evaluate(() => target()), third);
    await a.clock.setFixedTime(time + 110001);
    await a.waitForSelector('#modal[open]');
    await a.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }));
    await click(a, 'Deli rezultat');
    await a.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await click(a, 'Kopiraj');
    assert.equal(await a.textContent('#notice'), 'Kopiraj označeno besedilo.');
    const text = await a.inputValue('#link');
    assert.ok(text.includes('3. 2. 2027') && text.includes('Rešeno: 1 · Poskusi: 8'));
    assert.ok(text.endsWith('Igraj ' + url));
    assert.ok(!text.toLowerCase().includes(first));
    await a.reload();
    assert.ok(await a.isHidden('#start'));
    await a.click('#shareDaily');
    assert.equal(await a.inputValue('#link'), text);
    await a.click('#dismiss');
    await a.click('#two');
    await a.click('#lastResult');
    assert.ok((await a.textContent('#body')).includes(first.toUpperCase()));
    await a.click('#dismiss');
    await a.click('#two');
    assert.ok(await a.isHidden('#start'));
    await a.click('#one');
    await a.click('#start');
    for (let i = 0; i < 12; i++) await a.click('#skip');
    await a.click('#dismiss');
    await a.click('#two');
    assert.ok(await a.isHidden('#start'));
    assert.equal(await a.textContent('#dailyScore'), 'Rešeno: 1 · Poskusi: 8');
    console.log('En dnevni dvoboj, osvežitev, kopiranje in nespremenjen rezultat po treningu OK');
    const b = await open(browser, true);
    await b.goto(url);
    await click(b, 'Razumem');
    assert.ok(
        await b.evaluate(
            () => getComputedStyle(document.body, '::before').backgroundImage.includes('ozadja/02.webp'),
        ),
    );
    await b.clock.setFixedTime(time + 400000);
    await b.tap('#start');
    assert.equal(await b.textContent('#timer'), '2:00');
    assert.equal(await b.evaluate(() => target()), first);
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
    await b.clock.setFixedTime(time + 510001);
    await b.waitForSelector('#modal[open]');
    await b.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', {
            value: {
                async writeText(value) {
                    window.copied = value;
                },
            },
        });
        Object.defineProperty(navigator, 'canShare', { value: () => true });
        Object.defineProperty(navigator, 'share', {
            value: async (data) => {
                window.sent = data;
            },
        });
    });
    await click(b, 'Deli rezultat');
    assert.equal(await b.evaluate(() => window.copied), undefined);
    await click(b, 'Kopiraj');
    assert.equal(await b.evaluate(() => window.sent), undefined);
    assert.equal(await b.textContent('#notice'), 'Kopirano v odložišče.');
    const copied = await b.evaluate(() => window.copied);
    assert.equal(copied, await b.inputValue('#link'));
    await click(b, 'Deli');
    const shared = await b.evaluate(() => window.sent);
    assert.equal(copied, shared.text + '\n\nIgraj ' + url);
    assert.equal(shared.url, url);
    assert.ok(shared.text.includes('Rešeno: 1 · Poskusi: 1'));
    console.log('Enake besede v različnih časovnih pasovih in deljenje brez izziva OK');

    await a.clock.setFixedTime(Date.parse('2027-02-04T20:00:00Z'));
    await a.waitForSelector('#start');
    await a.click('#start');
    assert.notEqual(await a.evaluate(() => target()), first);
    for (let i = 0; i < 12; i++) await a.click('#skip');
    assert.equal(await a.evaluate(() => stats().duels), 2);

    const c = await browser.newPage({ timezoneId: 'Europe/Ljubljana' });
    await c.clock.install({ time: new Date('2027-02-02T22:59:50Z') });
    await c.goto(url);
    await click(c, 'Razumem');
    await c.click('#start');
    assert.ok(
        await c.evaluate(
            () => getComputedStyle(document.body, '::before').backgroundImage.includes('ozadja/02.webp'),
        ),
    );
    await c.clock.fastForward(11000);
    assert.ok(
        await c.evaluate(() =>
            getComputedStyle(document.body, '::before').backgroundImage.includes('rojstni-dan.webp'),
        ),
    );
    assert.equal(await c.evaluate(() => game.seed), 20270202);
    await c.clock.fastForward(110000);
    await c.click('#dismiss');
    await c.click('#two');
    await c.click('#start');
    assert.equal(await c.evaluate(() => target()), first);
    await c.clock.fastForward(86400000);
    assert.ok(
        await c.evaluate(
            () => getComputedStyle(document.body, '::before').backgroundImage.includes('ozadja/02.webp'),
        ),
    );
    console.log('Nov dan, dvoboj čez polnoč in ozadje samo 3. februarja OK');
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
