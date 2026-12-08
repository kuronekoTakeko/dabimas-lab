'use strict';
// Read-only projection of the known public master format. No identity merge by name.
function project(record,ownership){
 if(!record||typeof record.id!=='string'||!record.id.trim()||typeof record.name!=='string'||!record.name.trim()||!['male','female'].includes(record.sex)||!Array.isArray(record.ancestry))throw new TypeError('invalid public record');
 if(record.sex==='male'&&ownership?.owned!==true)throw new Error('unowned public sire');
 const id=p=>p?'ancestor:'+JSON.stringify([record.id,p]):'public:'+JSON.stringify(record.id);
 const map=new Map();
 for(const a of record.ancestry){
  if(typeof a?.path!=='string'||!/^[父母]{1,4}$/.test(a.path)||!a.path.endsWith('父'))throw new Error('unsupported ancestor path');
  const p=a.path.replace(/父/g,'S').replace(/母/g,'D');
  if(map.has(p))throw new Error('duplicate ancestor path');map.set(p,a);
 }
 const slots=new Set(['']);for(const p of map.keys())for(let n=1;n<=p.length;n++)slots.add(p.slice(0,n));
 const factors=a=>Array.isArray(a?.factors)?[...a.factors]:a?.factors??null;
 const horses=[...slots].sort().map(p=>{const a=map.get(p),root=p==='';return {
  id:id(p),name:root?record.name:typeof a?.horse==='string'&&a.horse.trim()?a.horse:null,
  kind:root?(record.sex==='male'?'owned-sire':'public-mare'):'ancestor',sex:root?record.sex:p.endsWith('S')?'male':'female',
  variant:(root?record.variant:a?.variant)??null,factorVariant:(root?record.factorVariant:a?.factorVariant)??null,
  line:(root?record.lineage:a?.line)??null,factors:factors(root?record:a),
  ...(root&&record.sex==='male'?{owned:true,rights:ownership.rights??null}:{}),
  ...(slots.has(p+'S')?{sireId:id(p+'S')}:{}),...(slots.has(p+'D')?{damId:id(p+'D')}:{} )
 };});
 return {rootId:id(''),horses};
}
module.exports=Object.freeze({project});
