import {readFile,writeFile,mkdir,cp,access} from 'node:fs/promises';
const root=new URL('./',import.meta.url),dest=new URL('./dist/',root);
const read=p=>readFile(new URL(p,root),'utf8');
const manifest=JSON.parse(await read('assets-manifest.json'));
const missing=[];for(const path of manifest.files){try{await access(new URL(path,root));}catch{missing.push(path);}}
if(missing.length)throw new Error('Required photo assets are not included in this public source repository. Restore your authorized local assets before building. Missing '+missing.length+' files; see README.md and assets-manifest.json.');
await mkdir(dest,{recursive:true});
await cp(new URL('public/',root),dest,{recursive:true});
const shared=(await read('public/color-options.js')).split('// One delegated listener')[0].replaceAll('export ','')+'\n'+(await read('public/designs.js')).replaceAll('export ','');
const templates=(await read('public/hand-templates.js')).replaceAll('export ','');
const images=(await read('worker/images.js')).replaceAll('export ','');
const editor=(await read('worker/template-edit.js')).replace("import {templateFor,editShapes} from '../public/hand-templates.js';",'').replaceAll('export ','');
const api=(await read('worker/api.js')).replace("import {handleImage} from './images.js';",'').replace("import {handleTemplateEdit} from './template-edit.js';",'').replace("import {designs} from '../public/designs.js';",'').replace("import {normalizeNailColor} from '../public/color-options.js';",'').replaceAll('export ','');
await writeFile(new URL('_worker.js',dest),shared+'\n'+templates+'\n'+images+'\n'+editor+'\n'+api+'\nexport default {async fetch(request,env){if(new URL(request.url).pathname.startsWith("/api/"))return handleApi(request,env);return env.ASSETS.fetch(request);}};\n');
await writeFile(new URL('_routes.json',dest),JSON.stringify({version:1,include:['/api/*'],exclude:[]}));
console.log('Cloudflare Pages upload prepared in dist/. Bind D1 as DB and Workers AI as AI.');
