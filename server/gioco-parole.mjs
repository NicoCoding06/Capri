// Domande e parole dei giochi del Gran Casinò (originali). Per aggiungerne basta una riga in più.
import { PAROLE } from './parole-impostore.mjs';
const righe = (s) => s.trim().split('\n').map((x) => x.trim()).filter(Boolean);

// «Chi è più probabile che…»
export const PROBABILE = righe(`
si addormenti al cinema dopo dieci minuti
dimentichi il compleanno del suo migliore amico
diventi famoso per sbaglio
sopravviva più a lungo in un film di zombi
muoia per primo in un film horror
mandi un messaggio alla persona sbagliata
pianga per una pubblicità
si perda anche con il navigatore acceso
arrivi in ritardo al proprio matrimonio
litighi con un distributore automatico
adotti dieci gatti
parli nel sonno
finisca il telefono alle due del pomeriggio
rida a un funerale senza volerlo
bruci anche l’acqua della pasta
si iscriva in palestra e ci vada una volta sola
risponda «anche a te» quando non c’entra niente
compri una cosa inutile alle tre di notte
vinca un milione e lo spenda in una settimana
faccia amicizia con uno sconosciuto in coda
cada camminando in piano
diventi il capo di tutti gli altri
scappi all’estero senza dirlo a nessuno
canti a squarciagola in macchina
rubi le patatine dal piatto degli altri
si tagli i capelli da solo e se ne penta
creda a una notizia falsa
tenga un segreto fino alla tomba
non tenga un segreto neanche per cinque minuti
rompa il telefono entro il mese
mangi il dolce prima della cena
si presenti vestito male alla festa sbagliata
vinca un reality show
faccia uno scherzo e venga scoperto subito
parli con le piante
si commuova guardando un tramonto
prenda la multa più assurda
ordini sempre lo stesso piatto
legga le istruzioni prima di montare un mobile
monti un mobile e avanzi sei viti
faccia finta di aver visto un film famoso
urli per un ragno piccolissimo
trovi soldi per terra
diventi milionario
vada a vivere su un’isola deserta
dimentichi dove ha parcheggiato
si addormenti alla propria festa
inventi una scusa perfetta in due secondi
venga beccato mentre balla da solo
organizzi una vacanza e sbagli le date
rimanga chiuso fuori casa
litighi per un gioco da tavolo
faccia la foto a ogni piatto
risponda a un messaggio dopo tre giorni
sparisca quando è ora di lavare i piatti
diventi un personaggio dei cartoni animati
parta per lo spazio senza pensarci due volte
si metta a dare consigli che non segue
rida alla propria battuta
sia già pronto quando dice «sto arrivando»
sia ancora sul divano quando dice «sto arrivando»
finisca sul telegiornale locale
cambi idea tre volte davanti al menù
abbia ancora gli auguri di due anni fa da leggere
guardi il finale di una serie senza aspettare gli altri
faccia amicizia con il cane e non con il padrone
sbagli porta e si sieda alla riunione sbagliata
metta la sveglia dieci volte e non la senta mai
diventi il cattivo della storia
sopravviva una settimana senza telefono
non resista un’ora senza telefono
regali una cosa ricevuta in regalo
parli male del capo con il capo dietro
scriva un libro sulla propria vita
faccia una dieta che dura fino a cena
salvi tutti in un’emergenza
prenda il comando in un’emergenza e peggiori le cose
si innamori in vacanza
faccia da testimone a tutti noi
tenga ancora un peluche sul letto`);

// «Chi l’ha scritto?»: ognuno risponde, poi si indovina di chi è ogni risposta
export const SCRITTO = righe(`
Il superpotere più inutile che vorresti
Il titolo del film sulla tua vita
Cosa faresti se fossi invisibile per un’ora?
La scusa peggiore che hai mai usato
Che nome daresti a una tua barca?
La prima cosa che salveresti da casa in fiamme (non vale una persona)
Se fossi un animale, saresti…
Una legge che faresti subito
La cosa più strana che hai mangiato
Il tuo ultimo pensiero prima di dormire
Una cosa che fanno tutti e che non sopporti
Il mestiere che da piccolo volevi fare
Cosa c’è di sicuro nel tuo zaino o nelle tue tasche?
La canzone che ti vergogni di conoscere a memoria
Il regalo peggiore che hai ricevuto
Con chi vorresti restare chiuso in ascensore?
Che cosa ti fa arrabbiare in tre secondi?
Il posto dove andresti stasera, se si potesse
Un oggetto di casa tua che nessuno capisce
La tua frase più ripetuta
Che cosa compreresti con dieci milioni?
Una cosa in cui sei stranamente bravo
Una cosa in cui sei un disastro
Lo slogan della tua campagna elettorale
Il nome del tuo ristorante
Che cosa ci sarebbe nel tuo museo?
La cosa più inutile che hai comprato
Il piatto che mangeresti tutti i giorni
Un odore che ti riporta indietro nel tempo
Cosa diresti a un alieno appena sceso?
La paura più sciocca che hai
Il soprannome che ti daresti
Che cosa fai quando nessuno ti vede?
L’ultima cosa che hai cercato sul telefono (quella raccontabile)
Un’abitudine che non ammetteresti
Il gusto di gelato che toglieresti dal mondo
La prima regola della tua isola
Il tuo record personale più assurdo
Una cosa che faresti se avessi più coraggio
Che cosa scriveresti su un cartello in autostrada?
Il personaggio inventato che ti somiglia
La parola italiana più bella
La parola italiana più brutta
Il momento della giornata che preferisci
Un consiglio sbagliato che hai seguito
Il tuo piano per l’apocalisse
Il film che hai visto più volte
Cosa metteresti nella pizza per far arrabbiare tutti?
Un talento che pagheresti per avere
Che cosa ti fa ridere anche se non dovrebbe?
La vacanza peggiore, in poche parole
Il tuo messaggio vocale tipico
Se avessi un robot, cosa gli faresti fare per primo?
Che cosa ti manca di quando avevi dieci anni?
La domanda che non vuoi più sentirti fare
Un complimento strano che hai ricevuto
Il tuo modo di dire «sto bene» quando non è vero
La cosa che perdi sempre
Una bugia che dici spesso
Che cosa ci sarebbe scritto sulla tua maglietta?`);

const lista = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
export const FRONTE = { ...PAROLE,
  'Personaggi': lista('Giulio Cesare, Leonardo da Vinci, Cleopatra, Napoleone, Babbo Natale, Pinocchio, Dracula, Dante Alighieri, Cristoforo Colombo, Garibaldi, Mozart, Beethoven, Albert Einstein, Biancaneve, Cappuccetto Rosso, Robin Hood, Sherlock Holmes, Zorro, Ulisse, Cenerentola, Robinson Crusoe, Frankenstein, Re Artù, Marco Polo, Galileo Galilei, Michelangelo, Van Gogh, La Gioconda, Don Chisciotte, Aladino'),
  'Da mimare': lista('Lavarsi i denti, Guidare nel traffico, Stendere i panni, Pescare, Fare la doccia, Cambiare un pannolino, Tagliare la cipolla, Farsi un selfie, Perdere il treno, Suonare la batteria, Scacciare una zanzara, Montare una tenda, Fare le flessioni, Cucinare gli spaghetti, Aprire un regalo, Camminare sul ghiaccio, Dirigere un’orchestra, Portare a spasso il cane, Dormire in piedi, Starnutire, Fare la fila, Sciogliersi dal caldo, Mettersi le lenti, Parcheggiare, Volare, Fare la valigia, Guardare un film horror, Vincere la coppa, Cadere dalla sedia, Passare l’aspirapolvere') };
// parole da disegnare: cose che si vedono
export const DISEGNA = [...['Cibo', 'Animali', 'Posti', 'Oggetti', 'Natura', 'Vestiti', 'Mezzi'].flatMap((c) => PAROLE[c]),
  ...lista('Drago, Fantasma, Sirena, Unicorno, Robot, Pirata, Mummia, Alieno, Strega, Cavaliere, Tesoro, Mappa, Bomba, Corona, Ancora, Bussola, Clessidra, Chitarra, Pianoforte, Tamburo, Telescopio, Microfono, Pupazzo di neve, Casa sull’albero, Ponte, Piramide, Igloo, Faro, Mulino a vento, Labirinto, Trappola, Ragnatela, Lucchetto, Calamita, Dado, Bersaglio, Medaglia, Barba, Occhio, Mano, Impronta, Scheletro, Cuore spezzato, Pioggia, Fulmine, Eclissi, Pianeta, Buco nero, Nuvola, Foglia')];
