// Parole de «L'impostore»: comuni, tutte diverse fra loro anche tra categorie (una sola volta ciascuna).
// Per aggiungerne basta scriverle nella riga giusta, separate da virgola.
const P = {
  'Cibo': 'Pizza, Lasagne, Gelato, Tiramisù, Risotto, Polpette, Hamburger, Sushi, Patatine fritte, Minestrone, Pancake, Cioccolato, Popcorn, Frittata, Panettone, Insalata, Pane, Parmigiano, Anguria, Limone, Caffè, Miele, Uovo sodo, Marmellata',
  'Animali': 'Cane, Gatto, Elefante, Giraffa, Pinguino, Delfino, Squalo, Leone, Coniglio, Tartaruga, Serpente, Gufo, Zanzara, Ape, Farfalla, Gallina, Mucca, Cavallo, Orso, Scimmia, Polpo, Pappagallo, Canguro, Riccio',
  'Posti': 'Spiaggia, Supermercato, Aeroporto, Ospedale, Biblioteca, Cinema, Scuola, Ristorante, Museo, Castello, Zoo, Farmacia, Prigione, Chiesa, Campeggio, Discoteca, Parrucchiere, Stazione, Fattoria, Luna park, Ascensore, Cantina, Autogrill, Hotel',
  'Oggetti': 'Ombrello, Forbici, Specchio, Orologio, Chiavi, Candela, Cuscino, Telecomando, Spazzolino, Martello, Lavatrice, Frigorifero, Scopa, Penna, Lampadina, Valigia, Phon, Calcolatrice, Accendino, Scala, Bottiglia, Portafoglio, Sveglia, Ventilatore',
  'Mestieri': 'Cuoco, Pompiere, Idraulico, Dentista, Insegnante, Poliziotto, Postino, Astronauta, Giardiniere, Barista, Fotografo, Meccanico, Contadino, Pilota, Avvocato, Infermiere, Sarto, Elettricista, Veterinario, Muratore, Giornalista, Attore, Pescatore, Bagnino',
  'Sport': 'Calcio, Pallavolo, Basket, Tennis, Nuoto, Sci, Boxe, Rugby, Golf, Ciclismo, Maratona, Surf, Scherma, Tiro con l’arco, Pattinaggio, Judo, Bowling, Arrampicata, Equitazione, Ping pong, Baseball, Formula 1, Canottaggio, Tuffi',
  'Film e TV': 'Film horror, Cartone animato, Western, Commedia romantica, Telegiornale, Quiz a premi, Talent show, Documentario, Supereroi, Fantascienza, Film di guerra, Giallo, Previsioni del tempo, Musical, Telenovela, Reality, Film di pirati, Spie, Zombi, Vampiri, Film muto, Pubblicità, Film di Natale, Programma di cucina',
  'Natura': 'Vulcano, Arcobaleno, Temporale, Montagna, Deserto, Cascata, Foresta, Isola, Neve, Luna, Tramonto, Terremoto, Fiume, Grotta, Nebbia, Girasole, Cactus, Quercia, Conchiglia, Stella cadente, Ghiacciaio, Fungo, Rosa, Onda',
  'Vestiti': 'Cappello, Sciarpa, Guanti, Jeans, Pigiama, Costume da bagno, Cravatta, Calzini, Stivali, Ciabatte, Minigonna, Maglione, Cappotto, Camicia, Occhiali da sole, Cintura, Accappatoio, Abito da sposa, Tuta, Tacchi alti, Felpa, Grembiule, Canottiera, Papillon',
  'Mezzi': 'Bicicletta, Treno, Aereo, Elicottero, Moto, Autobus, Taxi, Trattore, Ambulanza, Monopattino, Barca a vela, Sottomarino, Mongolfiera, Camper, Funivia, Metropolitana, Camion, Razzo, Traghetto, Slitta, Gondola, Skateboard, Carro armato, Ruspa',
  'Feste e giochi': 'Compleanno, Matrimonio, Capodanno, Carnevale, Halloween, Ferragosto, Karaoke, Tombola, Scacchi, Nascondino, Fuochi d’artificio, Grigliata, Picnic, Puzzle, Poker, Laurea, Palloncino, Aquilone, Altalena, Caccia al tesoro, Befana, Torneo di briscola, Freccette, Videogioco',
};
export const PAROLE = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.split(',').map((x) => x.trim())]));
