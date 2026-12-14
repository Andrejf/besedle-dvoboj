# Besedle dvoboj

Slovenska besedna igra za enega ali dva igralca. Za igranje zadošča brskalnik. V korenu projekta zaženi `python3 -m http.server 4186 --bind 127.0.0.1` in odpri [igro](http://127.0.0.1:4186/). Za statično gostovanje na GitHub Pages je pripravljen koren projekta. Gradnja ni potrebna.

## Igranje

Trening ima enaka pravila kot dvoboj. Traja 2 minuti in pri vsaki novi igri naključno premeša besede. Treniraš lahko neomejeno. Rezultati treninga se vodijo ločeno in ne porabijo dnevnega poskusa. Navodila ob zagonu lahko izklopiš ali jih z gumbom z vprašajem znova vklopiš.

V dnevnem dvoboju imajo vsi igralci 2 minuti za iste besede v istem vrstnem redu. Vsak preskok odšteje deset sekund. Zmaga več rešenih besed, ob izenačenju manj veljavnih ugibov na vseh besedah skupaj. Če sta oba podatka enaka, je izid neodločen.

»Deli rezultat« odpre sistemsko deljenje ali kopira sporočilo brez rešitev. Spletna povezava odpre igro za trenutni dan. Naslov lokalnega strežnika deluje le na isti napravi. Pri odpiranju iz datoteke se deli samo besedilo.

## Dnevna igra

Dan se zamenja ob polnoči v časovnem pasu Europe/Ljubljana. Število v obliki LLLLMMDD določi vrstni red rešitev ob začetku dvoboja. Igra, začeta pred polnočjo, obdrži prvotni datum in čas konca. Brskalnik hrani poskus, nastavitve in statistiko v `localStorage`. En uradni dvoboj na dan velja za isti profil brskalnika z omogočenim shranjevanjem. Igra ne potrebuje prijave ali strežnika za rezultate.

Privzeto je vse leto prikazana ista gorska pokrajina. Povezava z dodatkom `#sport` vklopi športna ozadja. Izbira ostane v `localStorage` tega brskalnika tudi ob običajnem obisku. Ob deljenju rezultata se uporabi običajna povezava. Športno ozadje se samodejno zamenja glede na mesec po lokalnem času naprave. Samo 3. februarja se namesto februarske slike prikaže rojstnodnevna.

V `slovar.js` sta seznama Aa in La iz [Besedle](https://besedle.com/datoteke/main.js?v=2), preverjena 14. 12. 2026. Vsebujeta 1.871 rešitev in 3.966 dovoljenih ugibov. Za enake dnevne igre morajo vsi igralci uporabljati isti vrstni red slovarja in isti algoritem mešanja.

## Preverjanje

- `node --test pravila.test.cjs` preveri slovar, barvanje, izračun dneva in mešanje besed.
- Za preizkus v brskalnikih poleg lokalnega strežnika potrebuješ Playwright. Zaženi `npm install --no-save --no-package-lock playwright`, `npx playwright install chromium webkit` in `node brskalnik.cjs`. Preizkus uporablja ločena brskalniška profila in simulirano uro.
