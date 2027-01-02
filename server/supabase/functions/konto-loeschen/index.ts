import {kontoLoeschen as weg} from '../_shared/wege.js';
// @ts-ignore: Deno is there on the server
Deno.serve((q)=>weg(q,Deno.env.toObject()));
