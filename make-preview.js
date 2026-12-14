import { join } from 'node:path';
const root=import.meta.dir;
const read=(name)=>Bun.file(join(root,'panel',name)).text();
let html=await read('index.html');
html=html.replace('<link rel="stylesheet" href="tree.css">',`<style>${await read('tree.css')}</style>`);
const model=(await read('tree-model.js')).replace('export function buildTreeModel','function buildTreeModel');
const ui=(await read('tree.js')).replace("import { buildTreeModel } from './tree-model.js';",'');
html=html.replace('<script type="module" src="tree.js"></script>',`<script type="module">${model}\n${ui}</script>`);
await Bun.write(join(root,'preview.html'),html);
