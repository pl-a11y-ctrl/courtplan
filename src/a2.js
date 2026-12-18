// ---------- sample library (original content, read-only)
let lid=0;
const O=(n,x,y)=>({id:'o'+n,t:'o',n:String(n),x,y}),X=(n,x,y)=>({id:'d'+n,t:'d',n:'X'+n,x,y});
const BL=(x,y,holder=null)=>({id:'b',t:'b',n:'',x:R(x+3.6),y:R(y-3.6),holder}),K=(i,x,y)=>({id:'k'+i,t:'k',n:'',x,y}),CO=(x,y)=>({id:'c',t:'c',n:'T',x,y});
// Ln(kind, points, colour, {from, to, order, curved}) – every action names its player and its place in the order
const Ln=(k,pts,c='o',o={})=>({id:'l'+(++lid),k,c,pts,order:1,...o}),F=(tokens,lines=[])=>({tokens,lines});
const SAMPLES=[
{id:'s-mikan',kind:'drill',title:'Mikan-Drill',cat:'Korbleger',level:'U10',players:'1 pro Korb',minutes:4,
 desc:'Unter dem Korb abwechselnd rechts und links ablegen. Den Ball nach dem Korb aus der Luft fangen und ohne Dribbling auf die andere Seite wechseln.',
 points:['Ball immer über Kopfhöhe halten','Rechts mit rechter Hand, links mit linker Hand','Vom inneren Fuß abspringen, Knie hoch','30 Sekunden auf Zeit: Treffer zählen'],
 diagram:{court:'half',frames:[F([O(1,90,24),BL(90,24,'o1')],[Ln('move',[[90,24],[80,31],[68,31],[60,24]],'o',{from:'o1'})]),F([O(1,60,24),BL(60,24,'o1')],[Ln('move',[[60,24],[70,31],[82,31],[90,24]],'o',{from:'o1'})])]}},
{id:'s-zigzag',kind:'drill',title:'Zickzack-Dribbling',cat:'Dribbling',level:'U10',players:'beliebig, in Reihen',minutes:8,
 desc:'Dribbling im Zickzack um die Hütchen, an jedem Hütchen ein Richtungswechsel, zum Abschluss ein Korbleger. Rebound holen und auf der anderen Seite zurück.',
 points:['Richtungswechsel tief und explosiv, Crossover vor dem Hütchen','Kopf oben: Blick zum Korb, nicht auf den Ball','Ball auf der vom Hütchen abgewandten Seite schützen','Variante: zwischen den Beinen oder hinter dem Rücken'],
 diagram:{court:'half',frames:[F([K(1,45,118),K(2,105,100),K(3,45,82),K(4,105,64),O(1,75,134),BL(75,134,'o1')],[Ln('dribble',[[75,134],[54,119],[96,101],[54,83],[96,65],[82,30]],'o',{from:'o1'}),Ln('shot',[[82,30],[75,15.75]],'o',{from:'o1',order:2})])]}},
{id:'s-weave',kind:'drill',title:'Drei-Mann-Weave',cat:'Passen',level:'U12',players:'3er-Gruppen',minutes:10,
 desc:'Drei Spieler:innen laufen über das ganze Feld. Wer passt, läuft hinter der Passempfängerin vorbei auf deren Seite. Abschluss mit Korbleger, ohne Dribbling.',
 points:['Pass vor den Körper der Mitspielerin, nie hinter sie','Nach dem Pass hinter der Empfängerin vorbeilaufen','Breite halten: außen nah an der Seitenlinie','Abschluss mit Korbleger, kein Dribbling erlaubt'],
 diagram:{court:'full',frames:[
  F([O(1,14,30),O(2,14,75),BL(14,75,'o2'),O(3,14,120)],[Ln('move',[[14,30],[56,30]],'o',{from:'o1'}),Ln('pass',[[14,75],[56,30]],'o',{from:'o2',to:'o1'}),Ln('move',[[14,75],[40,56],[88,24]],'o',{from:'o2',order:2}),Ln('move',[[14,120],[72,118]],'o',{from:'o3'})]),
  F([O(1,56,30),BL(56,30,'o1'),O(2,88,24),O(3,72,118)],[Ln('move',[[72,118],[102,116]],'o',{from:'o3'}),Ln('pass',[[56,30],[102,116]],'o',{from:'o1',to:'o3'}),Ln('move',[[56,30],[84,70],[128,124]],'o',{from:'o1',order:2}),Ln('move',[[88,24],[128,30]],'o',{from:'o2'})]),
  F([O(1,128,124),O(2,128,30),O(3,102,116),BL(102,116,'o3')],[Ln('move',[[128,30],[164,32]],'o',{from:'o2'}),Ln('pass',[[102,116],[164,32]],'o',{from:'o3',to:'o2'}),Ln('move',[[102,116],[134,74],[176,26]],'o',{from:'o3',order:2}),Ln('move',[[128,124],[172,120]],'o',{from:'o1'})])]}},
{id:'s-shell',kind:'drill',title:'Shell Drill 4-gegen-4',cat:'Verteidigung',level:'U14',players:'8 (4 gegen 4)',minutes:12,
 desc:'Vier Angreifer:innen passen um die Dreierlinie, die Verteidigung verschiebt bei jedem Pass. Erst ohne Wurf, dann live bis zum Stopp.',
 points:['Ball – ich – Gegner: immer im Dreieck stehen','Bei jedem Pass springen alle zum Ball','Ballferne Seite steht auf der Hilfslinie in Korbmitte','Laut reden: „Ball!“, „Hilfe links!“'],
 diagram:{court:'half',frames:[
  F([O(1,50,90),BL(50,90,'o1'),O(2,100,90),O(3,130,48),O(4,20,48),X(1,53,81),X(2,92,82),X(3,92,52),X(4,32,58)],[Ln('pass',[[50,90],[20,48]],'o',{from:'o1',to:'o4'}),Ln('move',[[32,58],[25,57]],'d',{from:'d4'}),Ln('move',[[53,81],[46,70]],'d',{from:'d1'}),Ln('move',[[92,82],[78,66]],'d',{from:'d2'}),Ln('move',[[92,52],[80,42]],'d',{from:'d3'})]),
  F([O(1,50,90),O(2,100,90),O(3,130,48),O(4,20,48),BL(20,48,'o4'),X(1,46,70),X(2,78,66),X(3,80,42),X(4,25,57)])]}},
{id:'s-closeout',kind:'drill',title:'Closeout mit 1-gegen-1',cat:'Verteidigung',level:'U12',players:'2er-Gruppen',minutes:6,
 desc:'Die Verteidigerin passt aus der Zone auf den Flügel und läuft sofort an. Danach wird 1-gegen-1 bis zum Korb oder Ballgewinn gespielt.',
 points:['Erste zwei Drittel sprinten, dann kurze Stotterschritte','Hände hoch gegen den Wurf, Gewicht auf den Fersen','Grundlinie zumachen, Angreiferin in die Mitte zwingen','Nach jedem Durchgang Rollen tauschen'],
 diagram:{court:'half',frames:[
  F([X(1,75,28),BL(75,28,'d1'),O(1,128,60)],[Ln('pass',[[75,28],[128,60]],'d',{from:'d1',to:'o1'}),Ln('move',[[75,28],[117,53]],'d',{from:'d1',order:2})]),
  F([X(1,117,53),O(1,128,60),BL(128,60,'o1')],[Ln('dribble',[[128,60],[138,36],[102,20]],'o',{from:'o1'}),Ln('move',[[117,53],[126,36]],'d',{from:'d1'}),Ln('shot',[[102,20],[75,15.75]],'o',{from:'o1',order:2})])]}},
{id:'s-2v1',kind:'drill',title:'2-gegen-1 Schnellangriff',cat:'Schnellangriff',level:'U12',players:'3 pro Durchgang',minutes:10,
 desc:'Zwei Angreifer:innen laufen gegen eine Verteidigerin. Wer den Ball hat, greift die Verteidigerin an und passt erst, wenn sie sich festlegt.',
 points:['Ball zügig über die Mitte, Breite halten','Die Verteidigerin zur Entscheidung zwingen','Pass erst, wenn die Verteidigung festgelegt ist','Abschluss mit höchstens einem Pass'],
 diagram:{court:'full',frames:[
  F([O(1,120,50),BL(120,50,'o1'),O(2,120,110),X(1,236,75)],[Ln('dribble',[[120,50],[160,58],[200,64]],'o',{from:'o1'}),Ln('move',[[120,110],[170,116],[214,116]],'o',{from:'o2'}),Ln('move',[[236,75],[224,70]],'d',{from:'d1'})]),
  F([O(1,200,64),BL(200,64,'o1'),O(2,214,116),X(1,224,70)],[Ln('move',[[214,116],[240,108],[252,96]],'o',{from:'o2'}),Ln('pass',[[200,64],[252,96]],'o',{from:'o1',to:'o2'}),Ln('shot',[[252,96],[264.25,75]],'o',{from:'o2',order:2})])]}},
{id:'s-boxout',kind:'drill',title:'Ausblocken 1-gegen-1',cat:'Rebound',level:'U12',players:'2er-Gruppen und Trainer:in',minutes:6,
 desc:'Die Trainerin wirft von oben. Die Verteidigerin sucht sofort Kontakt, blockt aus und holt danach den Rebound.',
 points:['Kontakt suchen: Hüfte an die Gegnerin','Vor- oder Rückwärtsdrehung, Arme breit','Erst blocken, dann zum Ball gehen','Punkte: Rebound Verteidigung +1, Angriff +2'],
 diagram:{court:'half',frames:[F([CO(75,92),BL(75,92,'c'),O(1,40,54),X(1,52,42)],[Ln('shot',[[75,92],[75,15.75]],'o',{from:'c'}),Ln('screen',[[52,42],[40,54]],'d',{from:'d1',to:'o1',order:2}),Ln('move',[[40,54],[34,40],[44,28]],'o',{from:'o1',order:3})])]}},
{id:'s-world',kind:'drill',title:'Wurf rund um die Zone',cat:'Wurf',level:'U10',players:'2er-Gruppen',minutes:8,
 desc:'Wurf von fünf Punkten aus der Mitteldistanz. Die Partnerin rebounded und passt. Erst nach einem Treffer geht es zum nächsten Punkt.',
 points:['Gleiche Wurfroutine an jedem Punkt','Füße zum Korb ausrichten, bevor der Ball kommt','Pro Punkt höchstens zwei Versuche','Variante: Dreierlinie ab U16'],
 diagram:{court:'half',frames:[F([K(1,32,20),K(2,42,50),K(3,75,62),K(4,108,50),K(5,118,20),O(1,30,24),O(2,75,32),BL(75,32,'o2')],[Ln('pass',[[75,32],[30,24]],'o',{from:'o2',to:'o1'}),Ln('move',[[30,24],[42,50],[75,62],[108,50],[118,22]],'o',{from:'o1',order:2})])]}},
{id:'s-layup',kind:'drill',title:'Korbleger-Linien',cat:'Aufwärmen',level:'U10',players:'ganze Mannschaft',minutes:10,
 desc:'Zwei Reihen: rechts die Werferinnen mit Ball, links die Rebounderinnen. Nach dem Korbleger wechselt jede in die andere Reihe.',
 points:['Rechts: rechte Hand, linkes Knie hoch – links umgekehrt','Rebound fangen, bevor der Ball den Boden berührt','Pass zur nächsten Werferin auf Brusthöhe','Nach zwei Minuten die Seite wechseln'],
 diagram:{court:'half',frames:[
  F([O(1,118,100),BL(118,100,'o1'),O(3,124,110),O(5,130,120),O(2,32,100),O(4,26,110)],[Ln('dribble',[[118,100],[98,62],[86,30]],'o',{from:'o1'}),Ln('move',[[32,100],[50,60],[66,32]],'o',{from:'o2'}),Ln('shot',[[86,30],[75,15.75]],'o',{from:'o1',order:2})]),
  F([O(1,86,30),O(2,66,32),BL(66,32,'o2'),O(3,124,110),O(5,130,120),O(4,26,110)],[Ln('pass',[[66,32],[124,110]],'o',{from:'o2',to:'o3'}),Ln('move',[[86,30],[50,70],[22,120]],'o',{from:'o1'}),Ln('move',[[66,32],[104,76],[136,128]],'o',{from:'o2',order:2})])]}},
{id:'s-3v3',kind:'drill',title:'3-gegen-3 Pass und Schnitt',cat:'Spielform',level:'U12',players:'6 (3 gegen 3)',minutes:12,
 desc:'Halbfeld 3-gegen-3 mit einer Regel: Nach jedem Pass wird geschnitten oder ein Block gestellt. Kein Stehen nach dem Pass.',
 points:['Nach jedem Pass schneiden oder blocken','Freie Position sofort auffüllen','Die Verteidigung bleibt drei Angriffe, dann Wechsel','Punkte: Korb 2, Ballgewinn 1'],
 diagram:{court:'half',frames:[F([O(1,75,92),BL(75,92,'o1'),O(2,24,58),O(3,126,58),X(1,75,82),X(2,32,52),X(3,118,52)],[Ln('pass',[[75,92],[24,58]],'o',{from:'o1',to:'o2'}),Ln('move',[[75,92],[60,78],[66,44],[72,30]],'o',{from:'o1',order:2})])]}},
{id:'s-horns',kind:'play',title:'Horns – Pick & Roll',cat:'Angriff Mann-Mann',level:'U16',players:'5',minutes:10,
 desc:'Aufstellung Horns: Große an beiden Ellbogen, Schützen in den Ecken. Die 5 stellt den Block für die 1 und rollt, die 4 löst sich nach oben.',
 points:['Block im richtigen Winkel, Rücken zur Seitenlinie','Ballführerin wartet auf den Block und geht Schulter an Schulter vorbei','Blockstellerin rollt sofort Richtung Korb','Optionen: Rollen, Pop zur 4, Pass in die Ecke'],
 diagram:{court:'half',frames:[
  F([O(1,75,95),BL(75,95,'o1'),O(2,8,14),O(3,142,14),O(4,52,60),O(5,98,60)],[Ln('screen',[[98,60],[84,88]],'o',{from:'o5'})]),
  F([O(1,75,95),BL(75,95,'o1'),O(2,8,14),O(3,142,14),O(4,52,60),O(5,84,88)],[Ln('dribble',[[75,95],[92,100],[110,86],[116,70]],'o',{from:'o1'}),Ln('move',[[84,88],[82,60],[80,30]],'o',{from:'o5',order:2}),Ln('move',[[52,60],[58,80],[64,94]],'o',{from:'o4',order:2})]),
  F([O(1,116,70),BL(116,70,'o1'),O(2,8,14),O(3,142,14),O(4,64,94),O(5,80,30)],[Ln('pass',[[116,70],[80,30]],'o',{from:'o1',to:'o5'})])]}},
{id:'s-5out',kind:'play',title:'5-Out Pass und Schnitt',cat:'Angriff Mann-Mann',level:'U12',players:'5',minutes:10,
 desc:'Alle fünf stehen außerhalb der Dreierlinie. Wer passt, schneidet zum Korb und läuft auf die freie Seite heraus. Die anderen rücken auf.',
 points:['Passen und sofort hart zum Korb schneiden','Freie Positionen auffüllen: immer fünf Plätze besetzt','Abstand halten: vier bis fünf Meter','Back-Door-Schnitt, wenn die Verteidigung überspielt'],
 diagram:{court:'half',frames:[
  F([O(1,75,96),BL(75,96,'o1'),O(2,128,62),O(3,22,62),O(4,140,16),O(5,10,16)],[Ln('pass',[[75,96],[128,62]],'o',{from:'o1',to:'o2'}),Ln('move',[[75,96],[80,60],[82,26]],'o',{from:'o1',order:2}),Ln('move',[[22,62],[46,84],[70,96]],'o',{from:'o3',order:3}),Ln('move',[[10,16],[22,62]],'o',{from:'o5',order:3})]),
  F([O(1,82,26),O(2,128,62),BL(128,62,'o2'),O(3,70,96),O(4,140,16),O(5,22,62)],[Ln('move',[[82,26],[46,22],[12,16]],'o',{from:'o1'}),Ln('pass',[[128,62],[70,96]],'o',{from:'o2',to:'o3'})])]}},
{id:'s-box',kind:'play',title:'Box – Einwurf von der Grundlinie',cat:'Einwurf',level:'U14',players:'5',minutes:8,
 desc:'Box-Aufstellung beim Einwurf unter dem eigenen Korb. Die Ellbogen-Spielerinnen blocken nach unten, danach rollt die 4 zum Korb.',
 points:['Die Einwerferin gibt das Startsignal','Beide Blöcke gleichzeitig stellen','Blockstellerin nach dem Block abrollen','Sicherheitsoption: Pass in die Ecke'],
 diagram:{court:'half',frames:[
  F([O(1,104,-4),{id:'b',t:'b',n:'',x:98.5,y:-4,holder:'o1'},O(2,52,28),O(3,98,28),O(4,52,58),O(5,98,58)],[Ln('screen',[[52,58],[52,36]],'o',{from:'o4'}),Ln('move',[[52,28],[40,42],[30,62]],'o',{from:'o2',order:2}),Ln('screen',[[98,58],[98,36]],'o',{from:'o5'}),Ln('move',[[98,28],[120,22],[140,14]],'o',{from:'o3',order:2})]),
  F([O(1,104,-4),{id:'b',t:'b',n:'',x:98.5,y:-4,holder:'o1'},O(2,30,62),O(3,140,14),O(4,52,36),O(5,98,36)],[Ln('move',[[52,36],[66,22]],'o',{from:'o4'}),Ln('pass',[[104,-4],[66,22]],'o',{from:'o1',to:'o4'})])]}},
{id:'s-zone',kind:'play',title:'Gegen die 2-3-Zone: Hoch-Tief',cat:'Angriff Zone',level:'U16',players:'5 gegen 5',minutes:10,
 desc:'1-3-1-Aufstellung gegen die 2-3-Zone. Ball zum Flügel, dann in die kurze Ecke; die High-Post-Spielerin taucht ab, wenn die Mitte zusammenzieht.',
 points:['Ball zur Seite: die Zone muss sich verschieben','Lücken zwischen zwei Verteidiger:innen besetzen','Hoch-Tief: High Post taucht ab, wenn die Mitte kollabiert','Geduld: mindestens drei Pässe vor dem Wurf'],
 diagram:{court:'half',frames:[
  F([O(1,75,96),BL(75,96,'o1'),O(2,24,62),O(3,126,62),O(4,75,58),O(5,120,16),X(1,58,74),X(2,92,74),X(3,32,38),X(4,118,38),X(5,75,26)],[Ln('pass',[[75,96],[126,62]],'o',{from:'o1',to:'o3'})]),
  F([O(1,75,96),O(2,24,62),O(3,126,62),BL(126,62,'o3'),O(4,75,58),O(5,120,16),X(1,72,70),X(2,114,62),X(3,50,34),X(4,120,28),X(5,90,24)],[Ln('pass',[[126,62],[136,40],[120,16]],'o',{from:'o3',to:'o5',curved:true}),Ln('move',[[75,58],[80,42],[84,30]],'o',{from:'o4',order:2})]),
  F([O(1,75,96),O(2,24,62),O(3,126,62),O(4,84,30),O(5,120,16),BL(120,16,'o5'),X(1,72,70),X(2,114,62),X(3,50,34),X(4,118,22),X(5,96,24)],[Ln('pass',[[120,16],[84,30]],'o',{from:'o5',to:'o4'})])]}}
].map(s=>({...s,sample:true}));

const QUICK=[{title:'Aufwärmen',cat:'Aufwärmen',minutes:10},{title:'Trinkpause',cat:'Pause',minutes:3},{title:'Freiwürfe',cat:'Wurf',minutes:5},{title:'Abschlussspiel 5-gegen-5',cat:'Spielform',minutes:12},{title:'Eigener Block',cat:'Spielform',minutes:10}];
const TEMPLATE={title:'U14 Grundlagen Angriff',team:'U14',focus:'Korbleger, Passen im Laufen, Pick & Roll',
 blocks:[['s-layup',10],['s-zigzag',8],['s-weave',10],['Trinkpause',3,'Pause'],['s-world',10],['s-shell',12],['s-2v1',12],['Trinkpause',3,'Pause'],['s-horns',10],['Abschlussspiel 5-gegen-5',12,'Spielform']]};
