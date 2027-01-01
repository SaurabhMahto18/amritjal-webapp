import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {parse} from "@babel/parser";
const root=fileURLToPath(new URL("../../",import.meta.url));
function* files(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,entry.name);if(entry.isDirectory())yield* files(full);else yield full;}}
function walk(n,visit){if(!n||typeof n!=="object")return;if(n.type)visit(n);for(const [k,v] of Object.entries(n)){if(["loc","start","end","extra","comments","leadingComments","trailingComments","innerComments","tokens"].includes(k))continue;if(Array.isArray(v))for(const c of v)walk(c,visit);else if(v&&typeof v==="object")walk(v,visit);}}
function exists(base){return [base,...[".js",".jsx",".ts",".tsx",".mjs",".json",".css",".svg",".png",".webp"].map(e=>base+e),...["index.js","index.jsx","index.ts","index.tsx"].map(e=>path.join(base,e))].some(p=>fs.existsSync(p));}
test("all app source modules parse and local imports resolve including dormant components",()=>{
 const errors=[];let count=0;for(const file of files(path.join(root,"src"))){
 const ext=path.extname(file);if(ext===".json"){try{JSON.parse(fs.readFileSync(file,"utf8").replace(/^\uFEFF/,""));}catch(e){errors.push(file+": "+e.message)}continue}
 if(!/\.(jsx?|tsx?|mjs)$/.test(ext))continue;count++;
 try{const ast=parse(fs.readFileSync(file,"utf8"),{sourceType:"unambiguous",plugins:["jsx",...(ext.includes("ts")?["typescript"]:[])]});walk(ast,n=>{let source;if(n.type==="ImportDeclaration"||n.type==="ExportNamedDeclaration"||n.type==="ExportAllDeclaration")source=n.source?.value;
 if(n.type==="CallExpression"&&n.callee?.type==="Import"&&n.arguments?.[0]?.type==="StringLiteral")source=n.arguments[0].value;
 if(source?.startsWith(".")&&!exists(path.resolve(path.dirname(file),source)))errors.push(path.relative(root,file)+": unresolved "+source);});}catch(e){errors.push(path.relative(root,file)+": "+e.message);}
 }
 assert.ok(count>300);assert.deepEqual(errors,[]);
});
test("responsive branches lazily invoke only the chosen view and print layouts are untouched",()=>{
 const helper=fs.readFileSync(path.join(root,"src/components/common/ResponsiveOnly.jsx"),"utf8");assert.ok(helper.includes("return isWide===wide?children():null"));assert.ok(helper.includes("store.listeners.size===0"));let count=0;for(const file of files(path.join(root,"src/features"))){if(!file.endsWith(".jsx"))continue;const source=fs.readFileSync(file,"utf8");count+=(source.match(/<ResponsiveOnly at=/g)||[]).length;}assert.ok(count>=80);
 for(const file of ["src/features/ledger/components/CustomerLedgerStatement.jsx","src/features/invoices/components/InvoicePreview.jsx"])assert.ok(!fs.readFileSync(path.join(root,file),"utf8").includes("<ResponsiveOnly"));
 const style=fs.readFileSync(path.join(root,"src/components/common/responsive-only.css"),"utf8");assert.ok(style.includes("prefers-reduced-motion"));assert.ok(style.includes("@media print"));
});