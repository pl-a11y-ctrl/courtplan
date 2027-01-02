// ---------- short ways to write a drawing (the introduction uses them), ready blocks and the template for a plan
let lid=0;
const O=(n,x,y)=>({id:'o'+n,t:'o',n:String(n),x,y}),X=(n,x,y)=>({id:'d'+n,t:'d',n:'X'+n,x,y});
const BL=(x,y,holder=null)=>({id:'b',t:'b',n:'',x:R(x+3.6),y:R(y-3.6),holder}),K=(i,x,y)=>({id:'k'+i,t:'k',n:'',x,y}),CO=(x,y)=>({id:'c',t:'c',n:'T',x,y});
// Ln(kind, points, colour, {from, to, order, curved}) – every action names its player and its place in the order
const Ln=(k,pts,c='o',o={})=>({id:'l'+(++lid),k,c,pts,order:1,...o}),F=(tokens,lines=[])=>({tokens,lines});
const QUICK=[{title:'Aufwärmen',cat:'Aufwärmen',minutes:10},{title:'Trinkpause',cat:'Pause',minutes:3},{title:'Freiwürfe',cat:'Wurf',minutes:5},{title:'Abschlussspiel 5-gegen-5',cat:'Spielform',minutes:12},{title:'Eigener Block',cat:'Spielform',minutes:10}];
const TEMPLATE={title:'U14 Grundlagen Angriff',team:'U14',focus:'Korbleger, Passen im Laufen, Pick & Roll',
 blocks:[['Korbleger',10,'Korbleger'],['Dribbling',8,'Dribbling'],['Passen im Laufen',10,'Passen'],['Trinkpause',3,'Pause'],['Wurf',10,'Wurf'],['Verteidigung 4-gegen-4',12,'Verteidigung'],['Schnellangriff 2-gegen-1',12,'Schnellangriff'],['Trinkpause',3,'Pause'],['Pick & Roll',10,'Spielform'],['Abschlussspiel 5-gegen-5',12,'Spielform']]};
