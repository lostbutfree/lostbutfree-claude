/* Nos listes par ambiance, choisies à la main dans l'annuaire Radio Browser.
   Pour corriger : ajouter, retirer ou déplacer une ligne « PAYS nom exact ou début
   du nom », puis relancer preparer.mjs (il signale les noms qu'il ne trouve pas). */
export default [
  { id: 'bivouac', nom: 'Soir au bivouac', phrase: 'Le réchaud s\'éteint, la guitare reste.', radios: [
    'US Folk Alley', 'FR OUI FM ACOUSTIC', 'FR Hotmix Acoustic Chill', 'US Radio Paradise Mellow Mix', 'GB Mystery Train Radio', 'FR Le Grigri', 'PL Folk Radio', 'BE Radio Panik'] },
  { id: 'moral', nom: 'Coup de mou', phrase: 'Quand ça ne va pas trop. Du doux, sans te brusquer.', radios: [
    'GB JFSR', 'US Radio Motown', 'NL SoulRadio', 'PT SmoothFM Soul', 'FR France Musique Piano Zen', 'DE SOLO PIANO by Epic Piano', 'GB Blues Radio UK', 'CH Radio Swiss Jazz', 'GB 24/7 Bossa Nova Radio'] },
  { id: 'cote', nom: 'Dans la montée', phrase: 'Pour ne pas poser le pied à terre.', radios: [
    'NL jungletrain.net', 'GB DnBRadio.com', 'GB 24-7 Punk', 'ES punk irratia', 'FR FIP Metal', 'FR FIP Rock', 'IT Virgin Radio Italy', 'IT Radio Freccia', 'DE RADIO BOB Stoner Rock'] },
  { id: 'soleil', nom: 'Plein soleil', phrase: 'Bras nus, vent dans le dos.', radios: [
    'FR FIP Reggae', 'FR OUI FM REGGAE', 'BM Dr. Dick\'s Dub Shack', 'FR AfriOnde Afrobeat', 'PT AfroBeat Radio', 'AR Bsas Cumbia', 'CO Salsa y mas Cali', 'DE Ella Radio - Bossa', 'US Hawaii Reggae Network', 'ES Ibiza Sonica'] },
  { id: 'pluie', nom: 'Pluie sur la toile', phrase: 'Rien d\'autre à faire qu\'écouter.', radios: [
    'RU Nightwave Plaza', 'DE [laut.fm] lofi', 'GB 24/7 Lofi Radio', 'CA TripHop Beats', 'FR FIP Jazz', 'FR TSFJazz', 'US Ambient Sleeping Pill', 'FR Radio Meuh', 'FR Algorythme Lounge & Bossa'] },
  { id: 'folk', nom: 'Folk et racines', phrase: 'Violons, bombardes et vieilles histoires.', radios: [
    'IE Radio Siamsa', 'GB Celtic Music Radio', 'NL Celtcast', 'FR Radio Kreiz Breizh', 'FR Arvorig FM', 'FR Toutes les couleurs du trad', 'US Folk Alley FreshGrass', 'US Outlaw', 'RO Radio Folclor', 'MA Medina FM Amazigh'] },
  { id: 'monde', nom: 'Passer les frontières', phrase: 'Une radio, un pays, sans passeport.', radios: [
    'FR FIP Monde', 'US Radio Paradise World', 'GB Worldwide FM', 'ES Flamenco Radio', 'FR Latcho Flamenco', 'PT RDS Fado', 'DE Balkan Beatz Radio', 'GR 26.rebetiko sealabs', 'MA Yabiladi Chaabi Maroc', 'GL KNR Live Radio', 'IS Létt Bylgjan', 'FK Falklands Radio'] },
  { id: 'nuit', nom: 'Rouler de nuit', phrase: 'La lampe, la route, et des machines qui chantent.', radios: [
    'DE Nightride FM', 'FR Music Radio Synthwave', 'FR FIP Electro', 'DE Hirschmilch Radio', 'FR Rinse France', 'GB NTS Channel 1', 'DE Cashmere Radio', 'BE Kiosk Radio', 'RU Anima Amoris Dub Techno'] },
  { id: 'cafe', nom: 'Café du matin', phrase: 'L\'eau chauffe, la journée aussi.', radios: [
    'FR FIP', 'FR Jazzradio.fr Jazz Manouche', 'FR Chante France', 'FR ICI 100% Chansons françaises', 'BE RTBF La Première', 'FR France Inter', 'AT Electro Swing', 'BE Radio Campus BXL', 'US KEXP'] },
  { id: 'perchees', nom: 'Les perchées', phrase: 'Des radios qui ne ressemblent à aucune autre.', radios: [
    'CZ Radia.cz - Birds', 'CH Brazilian Birds Radio', 'CA Nature Radio Rain', 'GB 24/7 Seawaves Radio', 'AU Australia Forest Sounds', 'US M31 Transport Radio', 'GB ROKit Radio Science Fiction', 'GB 1940s Radio HS', 'BE AudioDrama Radio', 'DE Retro Lofi Chiptune Radio', 'RU [GTA IV] Jazz Nation Radio', 'BE MyNoise Pure Nature'] }
];
