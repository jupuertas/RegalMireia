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

// ✏️ Fitxes d'exemple (els països que tenen cartes a l'Excel les substitueixen). Format: [codi ISO, país, latitud, longitud, tipus, nom, text]
const MOSTRES = [
 ["FI","Finlàndia",66.5,25.7,"animal","Ren","Tant els mascles com les femelles poden tenir banyes."],
 ["NO","Noruega",61,8.5,"animal","Fraret","Ocell marí amb un bec de colors molt vius."],
 ["DK","Dinamarca",55.7,11.5,"animal","Cigne mut","És l'ocell nacional de Dinamarca."],
 ["DE","Alemanya",51,10,"insecte","Cérvol volant","Un dels escarabats més grans d'Europa."],
 ["CZ","Txèquia",49.8,15.5,"animal","Llúdriga","Gran nedadora de rius i estanys."],
 ["HU","Hongria",47.2,19.5,"animal","Pioc salvatge","Un dels ocells voladors més pesants."],
 ["HR","Croàcia",44.6,15.2,"flor","Degènia del Velebit","Flor groga pròpia de les muntanyes croates."],
 ["AL","Albània",41.1,20,"animal","Àguila daurada","Albània és coneguda com el país de les àguiles."],
 ["GR","Grècia",37.8,21,"animal","Tortuga careta","Fa els nius a platges com les de Zakynthos."],
 ["IN","Índia",22,79,"animal","Paó","L'ocell nacional de l'Índia."],
 ["TH","Tailàndia",15.5,101,"animal","Elefant asiàtic","Un símbol molt estimat del país."],
 ["VN","Vietnam",16,107.5,"flor","Lotus","Neix al fang i floreix sobre l'aigua."],
 ["CN","Xina",32,104,"animal","Panda gegant","S'alimenta sobretot de bambú."],
 ["JP","Japó",36,138,"flor","Flor del cirerer","A la primavera se celebra mirant-la florir."],
 ["PH","Filipines",10,124,"animal","Tarser filipí","Petit primat nocturn d'ulls enormes."],
 ["ID","Indonèsia",-8.6,119.5,"animal","Dragó de Komodo","El llangardaix més gran del món."],
 ["SG","Singapur",1.35,103.8,"flor","Orquídia Vanda Miss Joaquim","La flor nacional de Singapur."]
].map(([iso,pais,lat,lng,tipus,nom,text],i)=>({id:"b_"+i,creada:i-2000,domini:"Eukarya",regne:tipus==="flor"?"Plantae":"Animalia",iso,pais,lat,lng,tipus,nom,text}));

const FITXES_INICIALS = [
  ...MOSTRES.filter(m => !CARTES_EXCEL.some(c => c.iso === m.iso)),
  ...CARTES_EXCEL
];
