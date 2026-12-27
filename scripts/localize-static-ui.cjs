/* Display-only localization migration. Run without --apply for a dry-run audit. */
const fs = require("node:fs");
const path = require("node:path");
const parser = require("@babel/parser");
const traverse = require("@babel/traverse").default;
const root = path.resolve(__dirname, "..");
const roots = ["src/features", "src/components", "src/app"];
const area = process.argv.find(x => x.startsWith("--area="))?.split("=")[1];
const apply = process.argv.includes("--apply");
const catalogs = Object.fromEntries(["en","hi","hinglish"].map(l => [l, JSON.parse(fs.readFileSync(path.join(root,"src/i18n/locales",l+".json"),"utf8"))]));
const ok = key => Object.hasOwn(catalogs.en,key) && Object.hasOwn(catalogs.hi,key) && Object.hasOwn(catalogs.hinglish,key) && (catalogs.en[key] !== catalogs.hi[key] || catalogs.en[key] !== catalogs.hinglish[key]);
const skipFiles = /(?:^|\/)(?:router|providers|ThemeToggle|LanguageToggle|AppStatePage|LanguageProvider|ProtectedRoute|ProtectedAdminRoute|JarManagementPage|ReportsPage|RouteSEO|Sidebar|Topbar|AppLayout|InvoicePreview|PaymentReceipt)\.jsx$|\/print\/|\/seo\/|(?:Standard|Summary|ReportStyle|Thermal)InvoicePrint\.jsx$/;
const attrs = new Set(["title","label","placeholder","description","subtitle","alt","aria-label","emptyMessage","emptyTitle","buttonLabel","actionLabel","heading","helperText","loadingText","successMessage"]);
const safeCustom = new Set(["Section","SectionHeading","SummaryCard","StatCard","InfoPlaceholder","EmptyState","ErrorState","LoadingState","FormField","PageHeader","AdminPageHeader","ConfirmDialog","Field","InputField","LabeledField","FilterField","FormSection","MetricCard","QuickFilter","DateField","TextField"]);
const alias = "amritStaticT";
const hook = "useAmritStaticLanguage";
function clean(value) {
  const lines=value.split(/\r\n|\n|\r/); let last=0;
  for(let i=0;i<lines.length;i++) if(/[^ \t]/.test(lines[i])) last=i;
  return lines.map((l,i)=>{l=l.replace(/\t/g," ");if(i!==0)l=l.replace(/^ +/,"");if(i!==lines.length-1)l=l.replace(/ +$/,"");return l&&(i!==last?l+" ":l);}).join("");
}
function skip(p) {
  let a=p.findParent(x=>x.isJSXElement());
  while(a) {
    const n=a.node.openingElement.name;
    if(n.type==="JSXIdentifier") {
      if(["script","style","pre","code","textarea","svg"].includes(n.name))return true;
      if(n.name==="option"&&!a.node.openingElement.attributes.some(x=>x.type==="JSXAttribute"&&x.name.name==="value"))return true;
    }
    a=a.findParent(x=>x.isJSXElement());
  }
  return false;
}
function visible(s) { return s && /[a-zA-Z]{2}/.test(s) && !/^https?:|^mailto:|^tel:|^www\.|^[-\w]+@[-\w]+\.[a-z]+$/i.test(s); }
function componentOwner(p) {
  let f=p.getFunctionParent();
  while(f){
    const n=f.node;
    const name=n.id?.name || (f.parentPath?.isVariableDeclarator()&&f.parentPath.node.id.type==="Identifier" ? f.parentPath.node.id.name : "");
    if(n.body?.type==="BlockStatement" && (/^[A-Z]/.test(name)||f.parentPath?.isExportDefaultDeclaration()))return f;
    f=f.findParent(x=>x.isFunction());
  }
  return null;
}
function applyEdits(source, edits){
  let last=source.length+1;
  for(const e of edits.sort((a,b)=>b.start-a.start||b.end-a.end)){
    if(e.end>last)throw Error("overlapping edits");
    source=source.slice(0,e.start)+e.replacement+source.slice(e.end);
    last=e.start;
  }
  return source;
}
function arraySource(p){
  if(p?.isArrayExpression())return p;
  if(p?.isIdentifier()){
    const b=p.scope.getBinding(p.node.name);
    if(b?.constant && b.path.isVariableDeclarator()){
      const init=b.path.get("init");
      if(init?.isArrayExpression())return init;
    }
  }
  return null;
}
function staticMappedLabel(exprPath){
  const n=exprPath.node;
  if(n?.type!=="MemberExpression"||n.computed||n.object.type!=="Identifier"||!["label","title","header","description","subtitle"].includes(n.property.name)) return false;
  const binding=exprPath.scope.getBinding(n.object.name);
  if(!binding||binding.kind!=="param")return false;
  const f=binding.path.isFunction()?binding.path:binding.path.findParent(x=>x.isFunction());
  if(!f||f.node.params[0]?.type!=="Identifier"||f.node.params[0].name!==n.object.name)return false;
  const call=f.parentPath;
  if(!call?.isCallExpression()||call.node.arguments[0]!==f.node)return false;
  const callee=call.get("callee");
  if(!callee.isMemberExpression()||callee.node.computed||callee.node.property.name!=="map")return false;
  const arr=arraySource(callee.get("object"));
  if(!arr)return false;
  const values=[];
  for(const e of arr.node.elements){
    if(!e||e.type!=="ObjectExpression")return false;
    const prop=e.properties.find(x=>x.type==="ObjectProperty"&&!x.computed&&((x.key.type==="Identifier"&&x.key.name===n.property.name)||(x.key.type==="StringLiteral"&&x.key.value===n.property.name)));
    if(prop?.value.type!=="StringLiteral")return false;
    values.push(prop.value.value);
  }
  return values.length>0&&values.some(ok);
}
const stats={}, drafts=[];
function visit(file){
  const rel=path.relative(root,file).replace(/\\/g,"/");
  if(!rel.endsWith(".jsx")||skipFiles.test(rel))return;
  const sec=rel.split("/")[1]==="features"?rel.split("/")[2]:rel.split("/")[1];
  if(area&&(!area.split(",").includes(sec)))return;
  const state=stats[sec]??={files:0,candidates:0,eligible:0,translated:0,mappedLabels:0,untranslated:new Set(),withoutOwner:0};
  const source=fs.readFileSync(file,"utf8");
  const ast=parser.parse(source,{sourceType:"module",plugins:["jsx"]});
  const edits=[],owners=new Map();
  function add(p,node,key,replacement, mapped=false){
    if(!mapped && !visible(key))return;
    if(skip(p))return;
    state.candidates++;
    if(!mapped&&!ok(key)){ if(!Object.hasOwn(catalogs.en,key))state.untranslated.add(key);return; }
    const f=componentOwner(p);
    if(!f){state.withoutOwner++;return;}
    state.eligible++;
    owners.set(f.node,f);
    edits.push({start:node.start,end:node.end,replacement});
    if(mapped)state.mappedLabels++;
    else state.translated++;
  }
  const quoted = k => alias+"("+JSON.stringify(k)+")";
  traverse(ast,{
    JSXText(p){
      const raw=clean(p.node.value), key=raw.trim();
      const lead=raw.startsWith(" ")?" ":"", tail=raw.endsWith(" ")?" ":"";
      add(p,p.node,key,"{"+(lead?JSON.stringify(lead)+" + ":"")+quoted(key)+(tail?" + "+JSON.stringify(tail):"")+"}");
    },
    JSXAttribute(p){
      const n=p.node, tag=p.parentPath.node.name;
      if(n.name.type!=="JSXIdentifier"||!attrs.has(n.name.name)||tag?.type!=="JSXIdentifier")return;
      if(!/^[a-z]/.test(tag.name)&&!safeCustom.has(tag.name))return;
      if(n.value?.type==="StringLiteral")add(p,n.value,n.value.value,"{"+quoted(n.value.value)+"}");
    },
    JSXExpressionContainer(p){
      const pp=p.parentPath;
      const child=pp.isJSXElement()||pp.isJSXFragment();
      if(!child){
        if(!pp.isJSXAttribute()||pp.node.name.type!=="JSXIdentifier"||!attrs.has(pp.node.name.name))return;
        const tag=pp.parentPath.node.name;
        if(tag?.type!=="JSXIdentifier"||(!/^[a-z]/.test(tag.name)&&!safeCustom.has(tag.name)))return;
      }
      function literals(n){
        if(n?.type==="StringLiteral") add(p,n,n.value,quoted(n.value));
        else if(n?.type==="ConditionalExpression"){literals(n.consequent);literals(n.alternate);}
        else if(n?.type==="LogicalExpression"&&n.operator==="&&")literals(n.right);
      }
      literals(p.node.expression);
      const exp=p.get("expression");
      if(child&&staticMappedLabel(exp))add(p,exp.node,"",alias+"("+source.slice(exp.node.start,exp.node.end)+")",true);
    }
  });
  if(!edits.length)return;
  const eol=source.includes("\r\n")?"\r\n":"\n";
  for(const n of owners.keys()){
    const already=n.body.body.some(st=>st.type==="VariableDeclaration"&&st.declarations.some(d=>d.id.type==="ObjectPattern"&&d.id.properties.some(q=>q.value?.name===alias)));
    if(already)continue;
    const i=n.body.directives?.at(-1)?.end??n.body.start+1;
    edits.push({start:i,end:i,replacement:eol+"  const { t: "+alias+" } = "+hook+"();"});
  }
  const hasImport=ast.program.body.some(n=>n.type==="ImportDeclaration"&&n.specifiers.some(s=>s.local.name===hook));
  if(!hasImport){
    let name=path.relative(path.dirname(file),path.join(root,"src/i18n/LanguageProvider")).replace(/\\/g,"/");
    if(!name.startsWith("."))name="./"+name;
    const i=ast.program.directives?.at(-1)?.end??(source.charCodeAt(0)===0xfeff?1:0);
    edits.push({start:i,end:i,replacement:(i?eol:"")+"import { useLanguage as "+hook+" } from "+JSON.stringify(name)+";"+eol});
  }
  const output=applyEdits(source,edits);
  parser.parse(output,{sourceType:"module",plugins:["jsx"]});
  drafts.push({file,output});state.files++;
}
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else visit(f)}}
for(const dir of roots)walk(path.join(root,dir));
if(apply){
  for(const {file,output} of drafts){
    const tmp=file+".amrit-i18n-tmp";
    if(fs.existsSync(tmp))throw Error("existing migration temp file: "+tmp);
    fs.writeFileSync(tmp,output,"utf8");
    fs.renameSync(tmp,file);
  }
}
console.log(JSON.stringify({apply,files:drafts.length,sections:Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,{...v,untranslated:v.untranslated.size}]))},null,2));
