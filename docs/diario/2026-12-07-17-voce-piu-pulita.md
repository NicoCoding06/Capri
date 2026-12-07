---
data: 2026-12-07
tag: voce, whisper, audio
---
# Riconoscimento vocale: audio più pulito, nomi giusti e un modello «Massima»

## Il problema
Nico trova ancora brutto il riconoscimento vocale. Rileggendo tutto il percorso della voce (microfono → pulizia → Whisper → comando),
sono venuti fuori quattro punti deboli **prima** di Whisper e uno **dopo**:
1. **Ricampionamento grezzo.** Il microfono registra a 48 000 campioni al secondo, Whisper ne vuole 16 000.
   Il codice faceva una media mobile e prendeva un campione ogni 3. Quel filtro lascia «ripiegare» i suoni acuti dentro la banda della voce
   (aliasing) e ammorbidisce s, z, t: proprio le consonanti che in italiano distinguono le parole.
2. **Filtri del browser.** Soppressione del rumore e guadagno automatico di Chrome sono fatti per le videochiamate:
   per un riconoscitore come Whisper, che è già abituato al rumore, spesso peggiorano la voce.
3. **Volume regolato sul picco.** Un colpo secco (il dito sul telefono) abbassava il volume di tutta la frase.
4. **Nomi scritti «a orecchio».** Whisper non conosce la tua musica: «metti sfera e basta».
5. Il modello più preciso disponibile era «small».

## Le correzioni

### 1. Ricampionamento di qualità

```js
const n=Math.ceil(x.length*16000/from),oc=new OfflineAudioContext(1,n,16000),b=oc.createBuffer(1,x.length,from);b.copyToChannel(x,0);
const s=oc.createBufferSource();s.buffer=b;const hp=oc.createBiquadFilter();hp.type='highpass';hp.frequency.value=80;
s.connect(hp);hp.connect(oc.destination);s.start();return (await oc.startRendering()).getChannelData(0);
```

- `OfflineAudioContext` è un «mixer» del browser che lavora senza altoparlanti e più veloce del tempo reale. Creato a 16 000 Hz, ricampiona con un vero filtro anti-aliasing.
- `createBuffer(…, from)`: l'audio entra alla sua frequenza originale (48 000), il contesto lo converte.
- Il passa-alto a 80 Hz toglie rimbombo, vibrazioni e rumore del vento, dove la voce non c'è.
- Se il browser non lo supporta, resta il metodo vecchio (`mcDown`).

### 2. Microfono «crudo»

```js
audio:{channelCount:1,echoCancellation:true,noiseSuppression:false,autoGainControl:false}
```

La cancellazione dell'eco resta accesa: se suona la musica dal telefono, il microfono non la deve sentire.

### 3. Volume sulla media, non sul picco
Il guadagno ora porta la voce a un livello medio costante (RMS ≈ 0,1, circa -20 dB) e si ferma prima di far tagliare i picchi.
Nella prova l'audio mandato a Whisper è: 16 000 Hz, RMS 0,097, picco 0,31.

### 4. Nomi corretti con le parole di Capri

```js
const mm=String(text||'').match(/^(\s*(?:metti(?:mi)?|suona(?:mi)?|riproduci|...)\b\s*)(.*)$/i);
```

Solo nei comandi musicali, quello che segue «metti…» viene confrontato con i nomi che Capri conosce (artisti, album, playlist, generi):
- `mcNorm` toglie maiuscole, accenti, spazi e punteggiatura: «Sfera e basta» → `sferaebasta`;
- `mcLev` è la distanza di Levenshtein, cioè quante lettere vanno cambiate per passare da una parola all'altra.
  `sferaebasta` contro `sferaebbasta` = 1 lettera, somiglianza 92%;
- si prova prima con gruppi di 4 parole, poi 3, 2, 1, e si sostituisce se la somiglianza è almeno dell'80% e il nome ha almeno 5 lettere.

Ticket e note dettati **non** vengono toccati: «portare il libro a Marco» resta parola per parola.

### 5. Il modello «Massima»
Nel selettore della voce, accanto a Veloce e Precisa, c'è **Massima**: Whisper large-v3-turbo (q5_0).
Ha lo stesso «orecchio» del modello più grande di Whisper, ma un decodificatore a 4 strati invece di 32. Per l'italiano sbaglia molto meno di «small».
Costa però: 550 MB da scaricare, circa 1 GB di memoria, circa 3 volte più lento. Per questo chiede conferma prima di scaricarlo.
Se è troppo lento sul tablet, si torna a «Precisa» con un tocco.

## Come è stato provato
- Con il finto Whisper che «sente» `metti sfera e basta`: la chat mostra «metti Sfera Ebbasta» e parte Sfera Ebbasta.
- `nuovo ticket portare il libro a Marco domani` → ticket «Portare il libro a Marco» per domani, testo invariato.
- Ho intercettato l'audio inviato: 16 kHz, 2,8 s, volume medio corretto.
- Limite: qui non posso scaricare i modelli veri, quindi la qualità reale va provata sul tablet. Il percorso è lo stesso.

## Cosa si impara
- Spesso un riconoscitore «sbaglia» perché riceve audio rovinato: prima di cambiare modello conviene pulire l'ingresso.
- Ridurre la frequenza di campionamento richiede un filtro vero, altrimenti i suoni acuti diventano rumore.
- Una correzione «furba» va limitata ai casi giusti: sui nomi aiuta, su un testo dettato potrebbe cambiare il significato.
