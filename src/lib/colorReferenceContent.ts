export const REFERENCE_SOURCES = {
  ems: { label: 'FIFe EMS System', url: 'https://fifeweb.org/cats/ems-system/', version: '01.07.2026 (gjeldende på kontrolldato)' },
  breeds: { label: 'FIFe rasestandarder', url: 'https://fifeweb.org/cats/breeds/', version: 'Kontrollert 25.12.2026; enkelte lenker viser utgaven fra 01.01.2027' },
  vgl: { label: 'UC Davis VGL – Feline Coat Color', url: 'https://vgl.ucdavis.edu/resources/cat-coat-color', version: 'Nettressurs kontrollert 25.12.2026' },
  agouti: { label: 'UC Davis VGL – Agouti', url: 'https://vgl.ucdavis.edu/test/agouti-cat', version: 'Nettressurs kontrollert 25.12.2026' },
  white: { label: 'UC Davis VGL – Dominant White & White Spotting', url: 'https://vgl.ucdavis.edu/test/dominant-white-cat', version: 'Nettressurs kontrollert 25.12.2026' },
  glossary: { label: 'UC Davis VGL – Genetics Glossary', url: 'https://vgl.ucdavis.edu/resources/genetics-glossary', version: 'Nettressurs kontrollert 25.12.2026' },
  orange: { label: 'Kaelin mfl. – Sex-linked orange, Current Biology (2025)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12187551/', version: '2025, doi:10.1016/j.cub.2025.04.055' },
  corin: { label: 'FIFe – Full recognition of Corin varieties', url: 'https://fifeweb.org/2026/06/25/full-recognition-of-corin-varieties/', version: 'Gjelder fra 01.07.2026' },
};
export type SourceId = keyof typeof REFERENCE_SOURCES;
export type ReferenceTab = 'breeds' | 'colors' | 'patterns' | 'ems' | 'genetics' | 'examples';
export const REFERENCE_TABS: {id: ReferenceTab; label: string}[] = [
  {id:'breeds',label:'Raseoversikt'}, {id:'colors',label:'Farger'}, {id:'patterns',label:'Mønstre og fargevarianter'},
  {id:'ems',label:'EMS-koder'}, {id:'genetics',label:'Arvelære'}, {id:'examples',label:'Eksempler'},
];
export interface ReferenceEntry {
  id: string; name: string; code?: string; text: string; sources: SourceId[];
  swatch?: string; breeds?: string[]; keywords?: string[];
}
export const COLOR_ENTRIES: ReferenceEntry[] = [
  {id:'pigment',name:'Grunnfarger og pigmenter',text:'Eumelanin gir mørke pigmenter; pheomelanin gir røde/gule pigmenter. Gener for blant annet pigmenttype, fortynning, maske og mønster virker sammen. EMS-navnet er en beskrivelse, ikke en full genotype.',sources:['vgl','orange']},
  ...[
    ['n','Sort / brun (seal) / ruddy / tawny','#25211f','Mørk eumelaninbasert farge. n heter brun (seal) hos maskekatter, brun hos BUR, ruddy hos ABY/SOM og tawny hos OCI.'],
    ['a','Blå','#7d8a96','Fortynnet mørk grunnfarge (d/d).'],
    ['b','Sjokolade','#68422e','Varianter i TYRP1 (B-locus) kan gi sjokolade. B er dominant over b og bˡ; b/b eller b/bˡ gir sjokolade.'],
    ['c','Lilac (lilla)','#b9a9b7','Fortynnet sjokolade. c i EMS er fargen lilac, ikke allelet c i TYR.'],
    ['d','Rød','#d4652f','Orange-anlegget er knyttet til X-kromosomet. Mønster kan være synlig også hos genetisk non-agouti røde katter.'],
    ['e','Creme','#f0d2b0','Fortynnet rødt (d/d).'],
    ['f','Sortskilpadde / brunskilpadde','linear-gradient(110deg,#25211f 50%,#d4652f 50%)','Mørke og røde partier. Hos Neva Masquerade kalles den brunskilpadde.'],
    ['g','Blåskilpadde','linear-gradient(110deg,#7d8a96 50%,#f0d2b0 50%)','Fortynnet skilpadde: blå og creme.'],
    ['h','Sjokoladeskilpadde','linear-gradient(110deg,#68422e 50%,#d4652f 50%)','Sjokolade og rødt.'],
    ['j','Lilacskilpadde','linear-gradient(110deg,#b9a9b7 50%,#f0d2b0 50%)','Lilac og creme.'],
    ['o','Cinnamon / sorrel','#a46b40','bˡ/bˡ ved TYRP1 kan gi cinnamon. Kalles sorrel hos Abyssiner og Somali; det er ikke kjønnsbundet rødt.'],
    ['p','Fawn','#cfb99a','Fortynnet cinnamon.'],
    ['q','Cinnamonskilpadde','linear-gradient(110deg,#a46b40 50%,#d4652f 50%)','Cinnamon og rødt.'],
    ['r','Fawnskilpadde','linear-gradient(110deg,#cfb99a 50%,#f0d2b0 50%)','Fawn og creme.'],
    ['w','Hvit','#fff','Hvit fenotype kan skjule andre farger. EMS w fastslår ikke alene hvilken genetisk årsak til hvitt katten har.'],
  ].map(([code,name,swatch,text]) => ({id:'color-'+code,code,name,swatch,text,sources: (['d','f','g','h','j','q','r'].includes(code)?['ems','orange']:['ems','vgl']) as SourceId[]})),
];
export const PATTERN_ENTRIES: ReferenceEntry[] = [
  {id:'solid',name:'Solid og non-agouti',text:'Non-agouti (a/a ved ASIP) gir normalt ensfarget eumelaninbasert pels. Røde og cremefargede katter kan fortsatt vise tabbymønster. Spøkelsestegninger hos kattunger er ikke i seg selv bevis på agouti.',sources:['agouti','vgl']},
  {id:'agouti',name:'Agouti og tabbymønster',text:'Agouti gir veksling mellom pigmenter langs hårstrået. ASIP og mønstergener er forskjellige: A alene sier ikke om katten er blotched, mackerel, spotted eller ticked.',sources:['agouti','vgl']},
  ...[
    ['21','Uspesifisert tabby','Brukes når EMS-reglene krever uspesifisert mønster, blant annet hos agouti maskekatter. Det er ikke en erstatning for et identifiserbart 22–25-mønster i alle raser.'],
    ['22','Blotched / classic tabby / marbled','Brede, buede tegninger. Hos Bengal beskrives mønsteret som marbled, med rasespesifikke krav.'],
    ['23','Mackerel tabby','Smale striper på kroppen.'],
    ['24','Spotted tabby','Flekker. Bengal kan ha rosetter; Ocicat og Egyptisk mau har sine egne standardbeskrivelser.'],
    ['25','Ticked tabby','Bånd i hårstråene og redusert kroppstegning. Hos ABY/SOM er ticked underforstått, så 25 utelates fra ordinær EMS-kode.'],
    ['11','Shaded','Pigment i de ytre delene av håret; klassisk tipping beskrives omtrent som ytre tredjedel. Dette er en standardbeskrivelse, ikke en sikker genotype.'],
    ['12','Shell / chinchilla','Svært lett tipping, klassisk omtrent ytre åttendedel. Ikke alle raser tillater denne varianten.'],
  ].map(([code,name,text])=>({id:'pattern-'+code,code,name,text,sources:['ems','breeds'] as SourceId[]})),
  {id:'silver',code:'s',name:'Sølv og smoke',text:'Sølv gir lysere, lite pigmenterte deler av håret. Smoke er sølvfenotypen hos non-agouti. Registreringskoden s dokumenterer ikke en bestemt DNA-test eller full arvegang. På hårløse/flock-varianter gjelder særregler.',sources:['ems','breeds']},
  {id:'golden',code:'y',name:'Golden',text:'Varm gyllen bunnfarge er ikke det samme som kjønnsbundet rødt. Flere genetiske faktorer kan påvirke uttrykket. Ikke framstill all golden som én enkel recessiv eller dominant variant; rase og undersøkt DNA-variant må oppgis.',sources:['ems','breeds','corin']},
  {id:'corin',code:'u',name:'Corin',text:'Fullt anerkjent i BLH/BSH og SIB/NEM fra 1.7.2026 innenfor godkjente kombinasjoner. KBL/KBS har ikke-godkjent x-variant. du/eu brukes for genotype, ikke for å fastslå en synlig corin-fenotype hos røde/creme katter.',sources:['corin','ems'],breeds:['BLH','BSH','SIB','NEM','KBL','KBS']},
  {id:'amber',code:'t',name:'Amber og light amber',text:'Amber hos norsk skogkatt skyldes en recessiv MC1R-variant. Mørkt pigment erstattes gradvis av lysere pigment under oppveksten. Light amber er fortynnet amber. t er godkjent amber hos NFO; carnelian hos KBL/KBS er ikke-godkjent x-variant.',sources:['vgl','ems'],breeds:['NFO','KBL','KBS']},
  {id:'charcoal',code:'14',name:'Charcoal hos Bengal',text:'Charcoal er en rasespesifikk variant med foreløpig FIFe-godkjenning i BEN fra 1.6.2025. Koden er ikke en generell betegnelse for mørk tabby hos andre raser.',sources:['ems','breeds'],breeds:['BEN']},
  {id:'point',code:'33',name:'Colourpoint (siamesisk maske)',text:'Temperaturfølsomme TYR-varianter gir mer pigment i kjølige kroppsdeler. cˢ/cˢ gir colourpoint; kattunger fødes lyse. Mange maskeraser utelater 33 fordi masken allerede er et rasekjennetegn.',sources:['vgl','ems']},
  {id:'mink',code:'32',name:'Mink (tonkinesisk maske)',text:'Kombinasjonen cᵇ/cˢ ved TYR gir mink, mellom sepia og colourpoint i pigmentuttrykk. Det er ikke automatisk en FIFe-godkjent variant i enhver rase hvor genotypen kan forekomme.',sources:['vgl','ems']},
  {id:'sepia',code:'31',name:'Sepia (burmesisk maske)',text:'cᵇ/cᵇ ved TYR gir sepia. BUR utelater normalt 31; Bengal bruker koden for sine godkjente sepia-varianter.',sources:['vgl','ems']},
  {id:'white',code:'01–09',name:'Hvite tegninger og dominant hvitt',text:'KIT-varianter for dominant hvitt og white spotting kan DNA-testes. Utbredelsen av hvitt kan ikke beregnes sikkert fra én EMS-kode. Dominant hvitt kan også være forbundet med hørselsnedsettelse; hvit pels alene sier ikke om katten hører normalt.',sources:['white','ems']},
  {id:'tortie',code:'f/g/h/j/q/r',name:'Skilpaddefarger',text:'Fargeflekkene skyldes normalt ulik aktivering av X-kromosomene. De fleste skilpadder er hunner, men sjeldne hannkatter forekommer, blant annet ved kromosomvariasjon eller kimerisme. Ikke skriv «alltid hunn».',sources:['orange','glossary']},
];
export const GENETIC_ENTRIES: ReferenceEntry[] = [
  {id:'dominant',name:'Dominant og recessiv arv',text:'Et dominant anlegg kan komme til uttrykk med én kopi. Et recessivt anlegg trenger normalt to kopier. Dominant betyr ikke vanligst eller best. Flere gener og miljø kan påvirke sluttresultatet.',sources:['glossary','vgl']},
  {id:'dilution',name:'Fortynningsgenet og genbærere',text:'Fortynning (d) er autosomalt recessiv. D/D og D/d er ikke fortynnet; D/d er bærer. d/d gir fortynnet pigment, for eksempel sort til blå eller rød til creme. To dokumenterte D/d-foreldre gir for hver kattunge 25 % D/D, 50 % D/d og 25 % d/d – ikke et garantert antall i et kull.',sources:['vgl','glossary']},
  {id:'sex',name:'Kjønnsbundet arv',text:'Orange-anlegget er X-bundet. En vanlig XY-hann arver X fra mor og Y fra far; en vanlig XX-hunn arver ett X fra hver. Ulike orange-varianter på hunnens X-kromosomer gir normalt skilpadde. Biologiske unntak finnes.',sources:['orange']},
  {id:'homo',name:'Homozygot og heterozygot',text:'Homozygot betyr to like varianter ved et gensted, for eksempel D/D eller d/d. Heterozygot betyr to ulike, for eksempel D/d. En katt kan være homozygot ved ett gensted og heterozygot ved et annet.',sources:['glossary']},
  {id:'phenotype',name:'Fenotype og genotype',text:'Fenotype er det vi kan se eller måle; genotype er genvariantene katten har. EMS beskriver rase og utseende, men er ikke en full genetisk analyse. En blå katt kan ha samme synlige farge som en annen blå katt og likevel bære forskjellige andre anlegg.',sources:['glossary','ems']},
  {id:'carrier',name:'Genbærere – det du ikke kan se',text:'En bærer har én kopi av en recessiv variant uten nødvendigvis å vise egenskapen. Ikke sett «ikke-bærer» bare fordi katten ikke viser fargen. Foreldreopplysninger eller egnet DNA-test kan gi mer kunnskap.',sources:['glossary','vgl']},
  {id:'dna',name:'DNA-testing av fargegener',text:'UC Davis beskriver tester for blant annet ASIP (agouti), MC1R (amber), TYRP1 (sjokolade/cinnamon), TYR (colourpoint), fortynning og birmas hansker. Testen svarer bare på variantene den undersøker. Kontroller raserelevans og laboratoriets forklaring; en negativ test utelukker ikke enhver ukjent variant.',sources:['vgl','white']},
  {id:'uncertainty',name:'Usikkerhet, sølv, golden og mønstergener',text:'Unngå å behandle synlig tipping, EMS-kode eller én golden-test som en full forklaring på alle sølv/golden- og mønsterutfall. Oppgi hvilken variant som er testet. Ved ukjent genotype er «kan være bærer» riktigere enn et sikkert prosenttall.',sources:['vgl','ems','corin']},
];
export const EMS_ENTRIES: ReferenceEntry[] = [
  ...COLOR_ENTRIES.filter(e=>e.code),
  ...PATTERN_ENTRIES.filter(e=>e.code && !['01–09','f/g/h/j/q/r'].includes(e.code)),
  ...[
    ['01','Van','Overveiende hvit med avgrensede fargede områder. TUV utelater 01 fordi van er rasens kjennetegn.'],
    ['02','Harlekin','Mye hvitt med flere fargede partier. Følg rasestandarden for kombinasjonen.'],
    ['03','Bicolour','Hvitt og fargede områder; Ragdoll har egen mønsterbeskrivelse.'],
    ['04','Mitted','Kun Ragdoll (RAG). Ikke bruk som generell kode for hvite poter.'],
    ['05','Snowshoe-tegning','Kun Snowshoe (SNO).'],
    ['09','Annen mengde hvitt','Hvittegning som ikke registreres som 01–05 etter rasens regler.'],
    ['m','Dilute modifier: caramel / apricot','Modifier til fortynnet grunnfarge: am, cm, pm og em. Ikke generelt godkjent; x-status og rasereglene må kontrolleres.'],
    ['x','Ikke-godkjent fargevariant','Skiller en ikke-godkjent variant fra en godkjent variant. Genetisk mulig betyr ikke FIFe-godkjent.'],
    ['non','Ikke-godkjent rase','Plasseres etter rasekoden for en ikke-godkjent rase. Dette er ikke det samme som x for fargevariant.'],
    ['51','Rumpy','Halevariant; kun CYM/MAN.'],['52','Rumpy riser','Halevariant; kun CYM/MAN.'],['53','Stumpy','Halevariant; kun CYM/MAN.'],['54','Longie','Halevariant; kun CYM/MAN.'],
    ['61','Dyp blå øyenfarge','Brukes etter rase- og variantregler. Ikke legg automatisk til hos raser med bare blå øyne.'],
    ['62','Kobber / dyp oransje øyenfarge','Brukes der EMS krever øyenfargekode for varianten.'],
    ['63','Odd-eyed','Ett dypt blått øye, det andre i rasens godkjente øyenfarge.'],
    ['64','Grønn øyenfarge','Brukes etter rase- og variantregler.'],
    ['65','Burmesisk øyenfarge','Gullgul. Utelates normalt hos BUR hvor øyenfargen er underforstått.'],
    ['66','Tonkinesisk øyenfarge','Aquamarin / blågrønn.'],
    ['67','Siamesisk øyenfarge','Intens dyp blå. SIA/BAL w 67 er et særskilt Foreign White-eksempel.'],
    ['68','Albino','Ikke-godkjent variant (x).'],
    ['71','Rette ører','Kun ACL/ACS, som ikke-godkjent x-variant.'],['72','Krøllete ører','Kun ACL/ACS.'],
    ['81','Langhår pelsstruktur','Kun DSP/PEB etter EMS-reglene; ikke generell kode for langhår i andre raser.'],
    ['82','Korthår pelsstruktur','Kun DSP/PEB etter EMS-reglene.'],['83','Brush pelsstruktur','DSP/PEB har ulike godkjenningsregler. Brush er ikke automatisk godkjent i begge.'],
    ['84','Rett pels / non-roan','Rett pels i LPL/LPS og SRL/SRS; non-roan i LYO. Raseavhengig bruk og x-status.'],
  ].map(([code,name,text])=>({id:'ems-'+code,code,name,text,sources:['ems','breeds'] as SourceId[]})),
];
export const EXAMPLE_ENTRIES: ReferenceEntry[] = [
  ...[
    ['NEM','NEM n','Brun (seal), solid maske. 33 er underforstått.'],['NEM','NEM a 21','Blå, agouti maske.'],['NEM','NEM ns 21','Brun (seal) sølv, agouti maske.'],['NEM','NEM d 21','Rød, agouti maske.'],['NEM','NEM e','Creme, solid maske.'],['NEM','NEM f','Brunskilpadde, solid maske.'],['NEM','NEM g 21','Blåskilpadde, agouti maske.'],['NEM','NEM a 09','Blå solid maske med hvitt.'],['NEM','NEM n 09','Brun (seal) solid maske med hvitt.'],['NEM','NEM a 09 21','Blå agouti maske med hvitt.'],
    ['EXO','EXO a','Exotic, blå solid.'],['TUV','TUV d 62','Tyrkisk van, rød (auburn), med oransje øyne. Van-tegningen er underforstått.'],['ACL','ACL n 72','American Curl langhår, svart, krøllete ører.'],['ACS','ACS n 72','American Curl korthår, svart, krøllete ører.'],['LPL','LPL n','LaPerm langhår, svart.'],['LPS','LPS a','LaPerm korthår, blå.'],['TUA','TUA n','Tyrkisk angora, svart.'],['BML','BML ns 11','Burmilla, svart sølv shaded.'],['CHA','CHA','Chartreux, blå. Grunnfargen er underforstått.'],['CYM','CYM n 51','Cymric, svart rumpy.'],['MAN','MAN n 54','Manx, svart longie.'],['EUR','EUR n 22','Europeisk korthår, svart blotched tabby.'],['KBL','KBL n','Kurilsk bobtail langhår, svart.'],['KBS','KBS a','Kurilsk bobtail korthår, blå.'],['KOR','KOR','Korat, sølvblå. Fargen er underforstått; ikke legg til sølvkode s.'],['MAU','MAU ns 24','Egyptisk mau, svart sølv spotted.'],['OCI','OCI b 24','Ocicat, sjokolade spotted.'],['SRL','SRL a','Selkirk Rex langhår, blå.'],['SRS','SRS n','Selkirk Rex korthår, svart.'],['BAL','BAL a','Balineser, blåmasket. 33 utelates.'],['SIA','SIA n','Siameser, brun (seal) maske. 33 utelates.'],['CRX','CRX n','Cornish Rex, svart.'],['DRX','DRX a','Devon Rex, blå.'],['DSP','DSP n','Don sphynx, svart.'],['GRX','GRX n','German Rex, svart.'],['JBS','JBS f 03','Japansk bobtail korthår, sortskilpadde bicolour.'],['OLH','OLH n','Orientalsk langhår, svart.'],['OSH','OSH b','Orientalsk korthår, sjokolade.'],['PEB','PEB n 83','Peterbald, svart brush.'],['SPH','SPH n','Sphynx, svart.'],['THA','THA a','Thai, blåmasket. 33 utelates.'],['BOM','BOM','Bombay, svart. Foreløpig anerkjent rase.'],['LYO','LYO n','Lykoi, svart roan. Foreløpig anerkjent rase.'],
    ['MCO','MCO n 22','Maine Coon, svart blotched tabby.'],['NFO','NFO nt','Norsk skogkatt, amber.'],['SIB','SIB ns 22','Sibirkatt, svart sølv blotched tabby.'],['BSH','BSH a','Britisk korthår, blå.'],['BLH','BLH b','Britisk langhår, sjokolade.'],['ABY','ABY o','Abyssiner, sorrel. Ticked er underforstått; 25 utelates.'],['SOM','SOM n','Somali, ruddy.'],['RUS','RUS','Russisk blå. a utelates fordi blå er rasens eneste farge.'],['RAG','RAG n 04','Ragdoll, brun (seal) mitted. 33 utelates.'],['SBI','SBI a','Hellig birma, blåmasket med rasens hansker.'],['BEN','BEN n 24','Bengal, brown spotted.'],['BUR','BUR n','Burmeser, brun. 31 utelates.'],['SIN','SIN','Singapura, seal sepia ticked. Farge og mønster er underforstått.'],['SOK','SOK','Sokoke, svart blotched. Farge og mønster er underforstått.'],['SNO','SNO n 05','Snowshoe, brun (seal) med Snowshoe-tegning.'],['PER','PER ns 22 64','Perser, svart sølv blotched tabby med grønne øyne.'],
  ].map(([breed,code,text])=>({id:'example-'+code,code,name:code,text,breeds:[breed],sources:['ems','breeds'] as SourceId[]})),
];
