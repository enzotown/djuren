# Mata djuren

Lek för barn 4–7 år: ett hungrigt djur i taget kommer in i gläntan och i korgen längst ner ligger
tre saker. Barnet drar rätt mat till djuret (haren–morot, ekorren–nöt, igelkotten–äpple, fågeln–mask,
räven–fisk, björnen–honung). Rätt mat ger tugg, läte och en stjärna; fel mat ger ett vänligt nej och
efter två försök lyser rätt sak i korgen. Sex rundor, sedan fri lek med alla djuren.

- Live: https://djuren.shipholm.dev
- Källa: `spel/djuren/` i monorepot, publiceras med `bash verktyg/publicera.sh djuren`
- Skal: `index.html` + `app.js` (allt ritas i canvas), `kotten.js` (maskoten), `sw.js` (offline),
  `manifest.webmanifest`, två ikoner och `delningsbild.png` (1200×630).
- Ikoner: `python3 verktyg/ikon-djuren.py`
- Rösten är inspelade mp3-filer (Shipholm TTS); djurens läten är WebAudio-oscillatorer.
- Testkrok: `window.__d` (`state()`, `hits()`, `chips()`, `start()`, `tapMat(id)`, `next()`, `free(id)`).
- Tränar: djur och deras mat i närmiljön (Lgr22 naturvetenskap), ordförråd, orsak–verkan och finmotorik.
