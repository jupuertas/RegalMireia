const REGNES = {
  Animalia: "Pluricel·lulars que s'alimenten ingerint. Sense paret cel·lular.",
  Plantae: "Fan la fotosíntesi. Paret de cel·lulosa i reserva de midó.",
  Fungi: "Digereixen fora del cos i absorbeixen. Paret de quitina.",
  Protista: "Eucariotes que no són animals, plantes ni fongs."
};
const DOMINIS = {
  Eukarya: "Cèl·lules amb nucli i orgànuls.",
  Bacteria: "Unicel·lulars sense nucli, amb peptidoglicà a la paret.",
  Archaea: "Unicel·lulars sense nucli ni peptidoglicà; molts viuen en ambients extrems."
};
const METABOLISMES = {
  Bacteria: {
    "Fotoautòtrof": "Energia de la llum i carboni del CO₂.",
    "Quimioautòtrof": "Energia de reaccions químiques i carboni del CO₂.",
    "Heteròtrof": "Obté el carboni de matèria orgànica."
  },
  Archaea: {
    "Metanogen": "Produeix metà per obtenir energia.",
    "Quimioautòtrof": "Energia de reaccions químiques i carboni del CO₂.",
    "Heteròtrof": "Obté el carboni de matèria orgànica.",
    "Fotoheteròtrof": "Aprofita la llum, però el carboni és orgànic."
  }
};

// Totes les cartes vénen de l'Excel (tools/importa_excel.py). Ja no hi ha cartes d'exemple.
const FITXES_INICIALS = [...CARTES_EXCEL];
