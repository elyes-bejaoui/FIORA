import * as THREE from 'three';
import { buildPlant } from './src/components/plants3d.js';
const pot={soilY:0.5,soilR:0.3,rimY:0.55,rimR:0.32};
for (const p of [{id:10,name:'Cactus',category:'succulente',size:'petit'},{id:7,name:'Aloe vera',category:'succulente',size:'petit'}]) {
  try { const g=buildPlant(THREE,p,pot); console.log(p.name,'OK',g.children.length); } catch(e){ console.log(p.name,'ERR',e.message); }
}
