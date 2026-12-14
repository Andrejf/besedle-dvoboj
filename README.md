# Besedle dvoboj

Slovenska besedna igra za enega ali dva igralca. Za igranje zadošča brskalnik. V korenu projekta zaženi `python3 -m http.server 4186 --bind 127.0.0.1` in odpri [igro](http://127.0.0.1:4186/). Za statično gostovanje na GitHub Pages je pripravljen koren projekta. Gradnja ni potrebna.

## Igranje

V samostojni igri ugibaš eno besedo v največ šestih poskusih. Z gumbom »Kopiraj rezultat« lahko deliš barvno mrežo brez besede. Navodila ob zagonu lahko izklopiš ali jih z gumbom z vprašajem znova vklopiš.

V dvoboju izbereš od 1 do 5 minut. Ugibaš, dokler ti ne zmanjka časa. Vsak preskok odšteje deset sekund. Zmaga več rešenih besed, ob izenačenju manj veljavnih ugibov na vseh besedah skupaj. Če sta oba podatka enaka, je izid neodločen.

Po igri izberi »Izzovi« in pošlji kopirano povezavo prijatelju. Tekmec pošlje nazaj povezavo iz »Kopiraj rezultat«. Povezava na lokalni strežnik deluje samo na isti napravi. Če imata vsak svojo kopijo igre, lahko tekmec v meniju »Dvoboj« izbere »Vnesi kodo izziva« in prilepi celotno povezavo ali samo del za znakom `#`. Če odpreš `index.html` kot datoteko, se kopira le koda.

## Podatki in združljivost

Brskalnik v `localStorage` hrani trenutno igro, čas konca dvoboja, nastavitve in statistiko. Čas teče tudi med osvežitvijo strani. Izzivi temeljijo na zaupanju. Koda v fragmentu URL vsebuje oznako BD2, število minut, začetno vrednost generatorja, število rešitev in poskusov prvega igralca. Odgovor doda še število rešitev in poskusov drugega igralca. Polja ločuje vezaj, številke so v osnovi 36. Stari izzivi BD1 trajajo dve minuti.

V `slovar.js` sta seznama Aa in La iz [Besedle](https://besedle.com/datoteke/main.js?v=2), preverjena 14. 12. 2026. Vsebujeta 1.871 rešitev in 3.966 dovoljenih ugibov. Sprememba vrstnega reda rešitev ali algoritma mešanja zahteva novo različico protokola.

## Preverjanje

- `node --test pravila.test.cjs` preveri slovar, barvanje, točkovanje in kode.
- Za preizkus v brskalnikih poleg lokalnega strežnika potrebuješ Playwright. Zaženi `npm install --no-save --no-package-lock playwright`, `npx playwright install chromium webkit` in `node brskalnik.cjs`. Preizkus uporablja ločena brskalniška profila in simulirano uro.
