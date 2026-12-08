---
data: 2026-12-09
tag: grafica, mascotte
---
# Una nuvoletta malinconica al posto dello scarabocchio

## Il problema
La vecchia mascotte era uno scarabocchio con un nome, «Sbaffo». Nico ha detto che il nome non c'entrava niente con l'atmosfera malinconica del tema, e che la mascotte non deve avere un nome.

Nico aveva anche chiesto di usare Punpun, o un Punpun modificato. Non si può: Punpun è un personaggio protetto di Inio Asano, e ritoccarlo non cambia le cose, perché si riconoscerebbe comunque. Del manga si prende solo l'atmosfera: malinconia, disegno semplice e un po' storto, cieli grigi.

## L'idea
Una piccola nuvola stanca, disegnata a matita. Ha due puntini per occhi, sopracciglia un po' all'ingiù e una bocca piatta, rassegnata. Fluttua piano e ogni tanto le cade una goccia di pioggia. Non ha nome e non parla di sé.

## Il codice, passo passo
1. **Il disegno.** Prima la nuvola «pulita», in un riquadro 64×64: un contorno a gobbe, due cerchietti per gli occhi, due trattini per le sopracciglia e un archetto per la bocca. Poi il programma `tools/matita.py` lo trasforma in tratto a matita: campiona le linee, le fa tremare un poco e chiude i giri «a mano», un po' oltre il punto di partenza. Il risultato sostituisce il simbolo `sb-art`, così ovunque compariva la vecchia mascotte ora c'è la nuvola, senza cambiare il resto del codice.

2. **Più grande nel riquadro.** La nuvola è larga e bassa, quindi nel quadrato restava piccola. Basta stringere la finestra del simbolo:

```html
<symbol id="sb-art" viewBox="6 6 52 52">
```

`viewBox` dice quale parte del disegno mostrare. Mostrando 52×52 invece di 64×64, la nuvola appare circa un quarto più grande.

3. **La goccia.** È un elemento HTML vuoto messo sotto la nuvola:

```html
<i class="nv-drop" aria-hidden="true"></i>
```

e il CSS la anima:

```css
@keyframes nvDrip{0%,60%{opacity:0;transform:translateY(-2px) scale(.5)}66%{opacity:.8;transform:translateY(0) scale(1)}88%{opacity:.75;transform:translateY(18px) scale(.9,1.1)}94%,100%{opacity:0;transform:translateY(24px) scale(.6)}}
```

- Per il 60% del tempo la goccia non si vede.
- Poi compare sotto la nuvola (66%), scende di 18 px allungandosi un po' (88%) e sparisce (94%).
- Il giro dura 6 secondi, quindi c'è una goccia ogni tanto, non un temporale.
- Si usano solo `transform` e `opacity`: il browser li fa con la scheda grafica, senza pesare sul processore. Per lo stesso motivo non si anima niente dentro l'SVG.
- `background:currentColor`: la goccia ha lo stesso colore della nuvola, in chiaro e in scuro.

4. **Quando non serve.** Se tocchi la nuvola in Oggi, salta e smette di piovere per un attimo (`.cp-bot.zap .nv-drop{animation:none}`). Nella ricerca vuota si guarda intorno senza piovere. Con la modalità leggera o con «riduci movimento» la goccia non c'è.

5. **Frasi.** Tolte le due frasi in cui la mascotte si presentava. Al loro posto: «Piove piano. Passerà.» e «Una goccia alla volta, come te.».

## Come è stato provato
Foto su telefono, in chiaro e in scuro: schermata di accesso, Oggi (in alto a destra), pagina vuota di Libri. Due fotogrammi della goccia fermati a metà animazione: prima appena sotto la nuvola, poi più in basso. Nessun errore nella pagina.

## Cosa si impara
Cambiare un simbolo SVG usato con `<use>` cambia il disegno in tutto il sito in un colpo solo. Le animazioni leggere si fanno su elementi HTML con `transform` e `opacity`.
