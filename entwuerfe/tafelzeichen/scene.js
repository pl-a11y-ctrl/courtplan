// one scene with everything the board can show
const F=(tokens,lines,guides)=>({id:'f1',tokens,lines,guides,note:''});
exports.scene={court:'half',frames:[F([
 {id:'o1',t:'o',n:'1',x:75,y:112},{id:'o2',t:'o',n:'2',x:24,y:74},{id:'o3',t:'o',n:'3',x:128,y:70,a:200},{id:'o4',t:'o',n:'4',x:101,y:66},{id:'o5',t:'o',n:'5',x:48,y:98},
 {id:'d1',t:'d',n:'X1',x:75,y:97},{id:'d2',t:'d',n:'X2',x:36,y:62},{id:'d3',t:'d',n:'X3',x:124,y:52},{id:'d5',t:'d',n:'X4',x:86,y:44},{id:'d6',t:'d',n:'X5',x:54,y:84},
 {id:'c1',t:'c',n:'T',x:12,y:122},{id:'k1',t:'k',x:139,y:112},{id:'k2',t:'k',x:139,y:126},{id:'b1',t:'b',x:78.6,y:108.4,holder:'o1'}],
 [{id:'l1',k:'dribble',c:'o',pts:[[75,112],[98,103],[112,88]],from:'o1',order:2},
  {id:'l2',k:'screen',c:'o',pts:[[101,66],[84,90]],from:'o4',order:1},
  {id:'l3',k:'pass',c:'o',pts:[[112,88],[128,70]],from:'o1',to:'o3',order:3},
  {id:'l4',k:'move',c:'o',pts:[[24,74],[18,44],[14,12]],from:'o2',order:2},
  {id:'l5',k:'move',c:'d',pts:[[36,62],[26,42],[22,16]],from:'d2',order:2},
  {id:'l6',k:'shot',c:'o',pts:[[128,70],[75,15.75]],from:'o3',order:4},
  {id:'l7',k:'handoff',c:'o',pts:[[48,98],[24,74]],from:'o5',to:'o2',order:1},
  {id:'l8',k:'free',c:'f',pts:[[100,122],[108,117],[118,124],[128,118]]}],['kk','fw'])],cur:0};
