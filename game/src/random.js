
export function createRandom(seed){
 let s=(seed>>>0)||1;
 return function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; };
}
