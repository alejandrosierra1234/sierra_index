import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const root=new URL('../../',import.meta.url);
const source=await readFile(process.env.MEMO_SOURCE||new URL('index.html',root),'utf8');
const start=source.indexOf('const COMMS_STORE_KEY='),end=source.indexOf('\n',source.indexOf('function printCommunicationMemo()',start));
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
try{
 const page=await browser.newPage({viewport:{width:816,height:1056}});
 await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.hostname!=='memo-render.invalid')return route.abort();try{await route.fulfill({body:await readFile(new URL(decodeURIComponent(url.pathname.slice(1)),root)),contentType:'font/otf'});}catch{await route.fulfill({status:404,body:''});}});
 await page.setContent('<!doctype html><html><head><base href="https://memo-render.invalid/"></head><body></body></html>');
 await page.addScriptTag({content:`const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),escAttr=esc,siIcon=()=>'',me=null,LBL_LOGO_SVG='';${source.match(/const PRODUCT_COUNTRIES = \[[^\n]+/)[0]}\n${source.slice(start,end)}`});
 const result=await page.evaluate(async()=>{
  const text=(id,richHtml)=>({id,type:'text',style:'regular',richHtml});
  const draft=createCommunicationDraft({communicationNumber:51,subject:'Programación laboral de fin de año 2026',date:'2026-12-17',externalFolio:'COM-2026-051',audience:'Todo el Personal',sender:'Talento Humano',country:'Honduras',company:'Honduras Spinning Mills y Northern Spinning',salutation:'Estimados colaboradores:',closing:'Saludos cordiales,',signerName:'Ana',signerTitle:'Jefe de Talento Humano',additionalSigners:[{signerName:'Luis',signerTitle:'Gerente Corporativo',signerDepartment:'Talento Humano'}],blocks:[
   text('intro','Les informamos las disposiciones laborales correspondientes al cierre de producción de fin de año.'),
   text('production','<strong>1. CIERRE DE PRODUCCIÓN</strong><br><br>Las operaciones de producción se suspenderán el <strong>24 de diciembre de 2026 a las 6:00 a. m.</strong> y se reanudarán el <strong>2 de enero de 2027 a las 6:00 a. m.</strong><br><br>Durante este período se realizarán trabajos de mantenimiento y otras labores necesarias. Los colaboradores asignados deberán presentarse según los días, horarios y turnos establecidos por su jefe inmediato.'),
   {id:'sep1',type:'separator'},
   text('holidays','<strong>2. FERIADOS NACIONALES</strong><br><br>El <strong>25 de diciembre</strong> y el <strong>1 de enero</strong> serán días de descanso con goce de salario, conforme a la legislación laboral vigente.<br><br><strong>Los demás días no constituyen feriados.</strong>'),
   {id:'sep2',type:'separator'},
   text('vacation','<strong>3. VACACIONES</strong><br><br>Para gozar de vacaciones, cada colaborador deberá:<br><br><ol><li>Confirmar con su jefe inmediato las fechas asignadas.</li><li>Recibir la autorización por escrito de su jefe inmediato y de Talento Humano.</li><li>Firmar la documentación correspondiente en Talento Humano antes de salir de vacaciones.</li><li>Reincorporarse a sus labores en la fecha y turno establecidos.</li></ol><br><strong>Las vacaciones pendientes que no puedan gozarse durante este período serán programadas posteriormente, conforme a la ley.</strong>'),
   {id:'sep3',type:'separator'},
   text('compliance','<strong>4. CUMPLIMIENTO DE LA PROGRAMACIÓN LABORAL</strong><br><br>El cierre de producción <strong>no significa que todos los colaboradores estén de vacaciones ni que tengan autorización para ausentarse.</strong><br><br>No presentarse a trabajar en un día asignado, sin autorización o justificación válida, será registrado como <strong>ausencia injustificada</strong>, conforme al Reglamento Interno de Trabajo.<br><br>Es responsabilidad de cada colaborador conocer y cumplir su programación laboral. En caso de dudas, consulte con su jefe inmediato o con Talento Humano.'),
   {id:'sep4',type:'separator'},
   text('thanks','<strong>GRACIAS POR SER PARTE DE SIERRA</strong><br><br>Agradecemos a cada uno de ustedes por su dedicación, compromiso y trabajo a lo largo de este año. Cada esfuerzo ha sido importante para seguir avanzando como empresa.<br><br>Estamos convencidos de que contamos con el equipo humano para seguir creciendo, mejorando y alcanzando nuevas metas en 2027.<br><br>Deseamos que durante estas festividades puedan disfrutar y compartir con sus familias. Contamos con cada uno de ustedes para seguir construyendo juntos el futuro de SIERRA.')
  ]});
  const style=document.createElement('style');style.textContent=communicationPrintCss()+communicationPaginationPrintCss()+communicationAdvancedPrintCss()+memoExportCss();document.head.append(style);
  document.body.innerHTML=memoPageHtml(draft);
  const normalize=s=>s.replace(/\s+/g,' ').trim();
  const original=normalize(document.querySelector('.memo-body').textContent);
  await document.fonts.ready;memoPaginatePrint(document);
  const pages=[...document.querySelectorAll('.memo-print-page')];
  const after=normalize(pages.map(p=>{const b=p.querySelector('.memo-body').cloneNode(true);b.querySelectorAll('.memo-signature-row').forEach(n=>n.remove());return b.textContent;}).join(''));
  return {pages:pages.length,original,after,firstPage:pages[0].innerText,signoff:pages.findIndex(p=>p.innerText.includes('Saludos cordiales,')),signatures:pages.findIndex(p=>p.querySelector('.memo-signature-row')),overflow:pages.some(p=>p.querySelector('.memo-body').getBoundingClientRect().bottom>p.querySelector('.memo-print-content').getBoundingClientRect().bottom+1),items:[...document.querySelectorAll('ol li')].map(n=>n.textContent),transforms:[...document.querySelectorAll('.memo-body [style]')].filter(n=>n.style.transform).length};
 });
 assert.equal(result.original,result.after,'all memo text survives in the original order');
 assert.equal(result.pages,2,'the year-end memo uses two pages');
 assert.match(result.firstPage,/3\. VACACIONES/,'vacation section uses the available space on page one');
 assert.equal(result.signoff,result.signatures,'closing and signatures share a page');
 assert.equal(result.items.length,4);assert.equal(result.overflow,false);assert.equal(result.transforms,0,'normal text is not shrunk');
 if(process.env.MEMO_SCREENSHOT_DIR){await mkdir(process.env.MEMO_SCREENSHOT_DIR,{recursive:true});for(const [i,p] of (await page.locator('.memo-print-page').all()).entries())await p.screenshot({path:`${process.env.MEMO_SCREENSHOT_DIR}/page-${i+1}.png`});}
 const edge=await page.evaluate(async()=>{
  const draft=createCommunicationDraft({communicationNumber:52,subject:'Regresión de paginación',closing:'CIERRE-PROTEGIDO',signerName:'Ana',blocks:[]});
  document.body.innerHTML=memoPageHtml(draft);
  const body=document.querySelector('.memo-body');
  body.innerHTML='<div class="memo-rich-document regular" style="text-align:justify"><strong>INICIO<br><br><br>Texto con <em>formato</em></strong><br><br><ol start="7">'+Array.from({length:35},(_,i)=>'<li>ELEMENTO-'+(i+7)+' '+('Contenido verificable de la lista. '.repeat(4))+'</li>').join('')+'</ol><br><br>FIN</div><p class="memo-closing">CIERRE-PROTEGIDO</p>';
  const before=body.textContent;await document.fonts.ready;memoPaginatePrint(document);
  const pages=[...document.querySelectorAll('.memo-print-page')],items=[...document.querySelectorAll('ol li')];
  const numbers=[...document.querySelectorAll('ol')].flatMap(list=>[...list.children].map((n,i)=>list.start+i));
  const after=pages.map(p=>{const b=p.querySelector('.memo-body').cloneNode(true);b.querySelectorAll('.memo-signature-row').forEach(n=>n.remove());return b.textContent;}).join('');
  return{same:before===after,numbers,count:items.length,formats:document.querySelectorAll('.memo-body em').length,closingWithSignature:document.querySelector('.memo-closing').closest('.memo-print-page')===document.querySelector('.memo-signature-row').closest('.memo-print-page'),overflow:pages.some(p=>p.querySelector('.memo-body').getBoundingClientRect().bottom>p.querySelector('.memo-print-content').getBoundingClientRect().bottom+1)};
 });
 assert.equal(edge.same,true);assert.deepEqual(edge.numbers,Array.from({length:35},(_,i)=>i+7));assert.equal(edge.formats,1);assert.equal(edge.closingWithSignature,true);assert.equal(edge.overflow,false);
 const forced=await page.evaluate(async()=>{
  const draft=createCommunicationDraft({communicationNumber:53,subject:'Despedida al límite',closing:'DESPEDIDA',signerName:'Ana',additionalSigners:[{signerName:'Luis'}],blocks:[]});
  document.body.innerHTML=memoPageHtml(draft);await document.fonts.ready;
  const body=document.querySelector('.memo-body');body.innerHTML='<div style="height:560px">Contenido anterior</div><p class="memo-closing">DESPEDIDA</p>';memoPaginatePrint(document);
  const pages=[...document.querySelectorAll('.memo-print-page')];return{pages:pages.length,together:document.querySelector('.memo-closing').closest('.memo-print-page')===document.querySelector('.memo-signature-row').closest('.memo-print-page'),last:pages.at(-1).innerText};
 });
 assert.equal(forced.together,true);assert.equal(forced.pages,2);assert.match(forced.last,/DESPEDIDA/);
 console.log(JSON.stringify({pages:result.pages,closingWithSignatures:true,contentPreserved:true,numberedListItems:edge.count,overflow:false,forcedSignoff:true}));
}finally{await browser.close();}
