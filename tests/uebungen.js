// drawings for the tests: Courtplan itself brings no exercises. lauf() is a list to put into courtplan.data.v1
const T=(id,x,y)=>({id,t:'o',n:id.slice(1),x,y}),B=(x,y,h)=>({id:'b',t:'b',n:'',x:x+3.6,y:y-3.6,holder:h}),L=(id,k,from,pts,o={})=>({id,k,c:'o',from,pts,order:1,...o});
const it=(id,kind,cat,title,frames)=>({id,kind,title,cat,level:'U12',players:'6',minutes:10,desc:'Test',points:['Ein Punkt'],updated:1,diagram:{court:'half',frames}});
const weave=n=>({tokens:[T('o1',75,96),T('o2',24,74),T('o3',126,74),B(75,96,'o1')],lines:[L('p'+n,'pass','o1',[[75,96],[24,74]],{to:'o2'}),L('m'+n,'move','o1',[[75,96],[60,80],[40,60]],{order:2})]});
module.exports=()=>[
 it('t-zickzack','drill','Dribbling','Testdribbling',[{tokens:[T('o1',75,96),B(75,96,'o1')],lines:[L('a','dribble','o1',[[75,96],[50,70],[75,40]]),L('b','shot','o1',[[75,40],[75,15.75]],{order:2})]}]),
 it('t-weave','drill','Passen','Testpassen',[weave(1),weave(2),weave(3)]),
 it('t-horns','play','Angriff Mann-Mann','Horns Test',[weave(1),weave(2)])];
// brett(browser): every context it opens starts with a play of two steps on the board (not over a draft that is there)
module.exports.brett=br=>{
 const make=br.newContext.bind(br),b=JSON.stringify({court:'half',frames:[weave(1),weave(2)],cur:0,editId:null,meta:{title:'',kind:'play',cat:'Angriff Mann-Mann',level:'U14',players:'5',minutes:10,desc:'',points:''}});
 br.newContext=async o=>{const c=await make(o);await c.addInitScript(b=>{try{if(!localStorage.getItem('courtplan.board'))localStorage.setItem('courtplan.board',b)}catch(e){}},b);return c};
 return br;
};
