import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import vm from 'node:vm';

const root=new URL('../../../',import.meta.url);
const source=readFileSync(new URL('index.html',root),'utf8');

test('shared memo duplication creates an independent online draft and preserves the original',async()=>{
  const dom=new JSDOM('<div id="content"><div id="sec-title"></div><div id="sec-sub"></div><div id="product-controls"></div><div id="pg"></div></div>',{url:'https://test.local',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window,records=new Map(),notices=[];
  let offline=false,creates=0;
  const role='owner';
  try{
    w.structuredClone=structuredClone;w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
    w.me={id:'00000000-0000-4000-8000-000000000001'};w.profile={full_name:'Owner'};
    w.can=()=>true;w.esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');w.escAttr=w.esc;
    w.siIcon=()=>'';w.setSecCrumbs=()=>{};w.clearSecCrumbs=()=>{};w.requestAnimationFrame=()=>{};w.document.queryCommandState=()=>false;
    w.jsStr=v=>String(v??'').replaceAll("'","\\'");w.toast=v=>notices.push(v);w.logout=async()=>{};
    w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
    w.sb={auth:{onAuthStateChange(){}},rpc:async(name,args)=>{
      if(name==='communication_create'){
        const id='00000000-0000-4000-8000-'+String(++creates).padStart(12,'0');
        records.set(id,{snapshot:args.p_snapshot,updates:[],metadata:args.p_metadata,source:args.p_source});return{data:id};
      }
      if(name==='communication_import')return{data:[...records].find(([,record])=>record.source===args.p_source)?.[0]};
      if(name==='communication_catalog')return{data:true};
      if(name==='communication_list')return{data:[]};
      if(name==='communication_sync'){
        if(offline)return{error:{message:'offline'}};
        const r=records.get(args.p_id);assert.ok(r);
        if(args.p_update&&!r.updates.some(u=>u.nonce===args.p_nonce))r.updates.push({nonce:args.p_nonce,revision:r.updates.length+1,payload:args.p_update});
        return{data:{role,revision:r.updates.length,snapshot_revision:0,snapshot:args.p_after<0?r.snapshot:null,updates:r.updates.filter(u=>u.revision>args.p_after),presence:[]}};
      }
      throw Error('Unexpected RPC '+name);
    }};
    const evaluate=code=>vm.runInContext(code,dom.getInternalVMContext());
    evaluate('window.structuredClone=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value))');
    evaluate(source.slice(source.indexOf('function pdSelect('),source.indexOf('/* ═',source.indexOf('function pickPdSelect('))));
    evaluate(source.match(/const PRODUCT_COUNTRIES = \[[^\n]+/)[0]);
    const start=source.indexOf('const COMMS_STORE_KEY='),end=source.indexOf('\n',source.indexOf('function printCommunicationMemo()',start));
    evaluate('const LBL_LOGO_SVG="";\n'+source.slice(start,end));
    evaluate(readFileSync(new URL('js/communications-collaboration.js',root),'utf8'));
    evaluate(readFileSync(new URL('js/communications-collaboration-integration.js',root),'utf8'));
    evaluate(readFileSync(new URL('js/communications-access.js',root),'utf8'));
    await w.newCommunicationDraft();
    const originalId=evaluate('_commsCurrent.id'),originalNumber=evaluate('_commsCurrent.communicationNumber');

    const editor=w.document.querySelector('.memo-rich-editor .ProseMirror');
    editor.textContent='Último contenido';
    await new Promise(resolve=>setTimeout(resolve,0));
    evaluate("Object.assign(_commsCurrent,{subject:'Texto actualizado',externalFolio:'MEM-APPROVED',status:'Aprobado',approvedHash:'old',approvedVersion:3,finalPublishedVersion:3,reviewVersions:[{version:3}],reviewParentItemId:'monday-review',comments:[{id:'old-comment'}],signature:'signature-original',additionalSigners:[{signerName:'Ana',signature:'signature-ana'}],tags:['operaciones']});");
    const beforeLocal=w.localStorage.getItem('sierra_communications_v1:'+w.me.id);
    const sourceRecord=records.values().next().value;
    const first=w.commsDuplicate(originalId),second=w.commsDuplicate(originalId);
    assert.equal(await first,true,notices.join('; '));assert.equal(await second,false);assert.equal(creates,2,'double activation creates just one copy');
    const copy=evaluate('_commsCurrent');
    assert.notEqual(copy.id,originalId);assert.notEqual(copy.communicationNumber,originalNumber);assert.equal(copy.subject,'Texto actualizado — copia');
    assert.equal(copy.status,'Borrador');assert.equal(copy.lifecycle,'active');assert.equal(copy.signature,'');assert.equal(copy.additionalSigners[0].signature,'');
    assert.equal(copy.externalFolio,'');assert.equal(copy.approvedHash,'');assert.equal(copy.approvedVersion,0);assert.equal(copy.finalPublishedVersion,0);
    assert.equal(copy.reviewVersions.length,0);assert.equal(copy.comments.length,0);assert.equal(copy.reviewParentItemId,null);
    assert.equal(copy.blocks[0].content,'Último contenido');
    assert.ok(sourceRecord.updates.length,'latest source edits are saved before copying');
    assert.equal(w.localStorage.getItem('sierra_communications_v1:'+w.me.id),beforeLocal,'shared content never goes to localStorage');
    assert.notEqual(records.values().next().value.source,copy.id);
    const count=creates;
    offline=true;
    evaluate("_commsCurrent.subject='Cambio pendiente'");
    assert.equal(await w.commsDuplicate(copy.id),false);assert.equal(creates,count);assert.equal(evaluate('_commsCurrent.id'),copy.id);assert.match(notices.at(-1),/offline|guarden los cambios|permiso/);
    offline=false;
    await w.commsBack();
    assert.equal(evaluate('_commsCurrent'),null);
  }finally{await w.logout?.();await new Promise(resolve=>setTimeout(resolve,30));dom.window.close();}
});
