/* Arise Calculator: búsqueda simple por mapa, monstruo y grado.
   Los HP y los grados proceden directamente de Monster*.lua.
   MapMonsterSpawn.lua confirma algunos IDs; otros grados se agrupan por familia/modelo. */
'use strict';
const CATALOG_GRADES = ['E','D','C','B','A','S','SS','G','N','M','M+','GM','M++','XM','ULT','OMG'];
const CATALOG_MAP_NAMES = {12:"Kamish's Demise",13:'Lava Hell',14:'Illusory World',15:'Inferno Altar',20:'Contaallien'};
const CATALOG_PAGE_SIZE = 28;
const catById=new Map(ARISE_CATALOG.monsters.map(m=>[m[0],m]));
const catSpawnById=new Map();
for(const s of ARISE_CATALOG.spawns){if(!catSpawnById.has(s[1]))catSpawnById.set(s[1],[]);catSpawnById.get(s[1]).push(s);}
let catSelectedId=null,catPage=0,catFiltered=[],catReady=false;
const catEl=id=>document.getElementById(id);
function catEscape(v){return String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
// El grado inicial E puede venir sin sufijo en el nombre del Lua.
// El dato original se conserva en m[2]; nunca se fusionan registros ni se reescribe su HP.
function catGrade(g){return g === 'Base / sin grado' ? 'E' : g;}
function catGradeOrder(g){const ix=CATALOG_GRADES.indexOf(catGrade(g));return ix<0?999:ix;}
function catNameWithoutGrade(name){return name.replace(/\s*\[(?:E|D|C|B|A|S|SS|G|N|M|M\+|M\+\+|GM|XM|ULT|OMG)\]$/,'');}
function catGradeSource(m){return m[2] === 'Base / sin grado'?'Sin sufijo en el Lua (se presenta como E)':`Sufijo [${catGrade(m[2])}] en el Lua`;}
function catGradeChoice(m, variants){
 const grade=catGrade(m[2]);const duplicates=variants.filter(v=>catGrade(v[2])===grade);
 if(duplicates.length<2)return grade;
 const name=catNameWithoutGrade(m[1]);
 const sameName=duplicates.every(v=>catNameWithoutGrade(v[1])===name);
 return `${grade} · ${sameName?'ID '+m[0]:name+' · ID '+m[0]}`;
}
function catMapLabel(n){return `Mapa ${String(n).padStart(2,'0')}${CATALOG_MAP_NAMES[n]?' · '+CATALOG_MAP_NAMES[n]:''}`;}
function catHp(m){const n=Number(m?.[3]);return n>0&&Number.isFinite(n)?n:NaN;}
/* Reescala exactamente el texto numérico del Lua al exponente múltiplo de 3:
   2.93e122 => 293e120. No depende de coma flotante para mostrar HP. */
function catReadableHp(raw){
    if(raw===null||raw===undefined||raw==='')return 'Sin dato';
    const val=String(raw).trim();
    const match=val.match(/^([+-]?\d+(?:\.\d+)?)e([+-]?\d+)$/i);
    if(!match)return val;
    const exp=Number(match[2]),group=Math.floor(exp/3)*3;
    if(group<3)return val;
    const shift=exp-group;
    let n=match[1],neg=n.startsWith('-');if(neg)n=n.slice(1);
    let [whole,frac='']=n.split('.');let digits=whole+frac, decimalAt=whole.length+shift;
    if(decimalAt>digits.length)digits=digits.padEnd(decimalAt,'0');
    let coefficient=decimalAt>=digits.length?digits:digits.slice(0,decimalAt)+'.'+digits.slice(decimalAt);
    coefficient=coefficient.replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'');
    return (neg?'-':'')+coefficient+'e'+group;
}
function catSelected(){return catById.get(catSelectedId)||null;}
function getSelectedCatalogMonster(){return catSelected();}
function catModelsByMap(map){
    const models=new Map();
    for(const m of ARISE_CATALOG.monsters){
        if(map.startsWith('map:')&&!m[6].includes(map.slice(4)))continue;
        if(map.startsWith('event:')&&!m[8].includes(map.slice(6)))continue;
        if(map==='unmapped'&&(m[6].length||m[8].length))continue;
        if(!models.has(m[5]))models.set(m[5],m[1].replace(/\s*\[(?:E|D|C|B|A|S|SS|G|N|M|M\+|M\+\+|GM|XM|ULT|OMG)\]$/,''));
    }
    // Mantener el orden progresivo del catálogo: los jefes quedan después de enemigos comunes.
    return [...models.entries()];
}
function catEntriesForModel(model,map=catEl('catalogMap').value){
    return ARISE_CATALOG.monsters.filter(m=>m[5]===model && (
      map==='all'||(map==='unmapped'?(!m[6].length&&!m[8].length):map.startsWith('map:')?m[6].includes(map.slice(4)):map.startsWith('event:')?m[8].includes(map.slice(6)):false)
    )).sort((a,b)=>catGradeOrder(a[2])-catGradeOrder(b[2])||a[0]-b[0]);
}
function catAddOption(el,value,label){const option=document.createElement('option');option.value=value;option.textContent=label;el.appendChild(option);}
function catInitMap(){
 const map=catEl('catalogMap');const previous=map.value;map.innerHTML='';
 catAddOption(map,'all','Todos los mapas');
 for(let i=1;i<=22;i++)catAddOption(map,'map:'+i,catMapLabel(i));
 for(let i=1;i<=5;i++)catAddOption(map,'event:'+i,'Evento '+String(i).padStart(2,'0'));
 catAddOption(map,'unmapped','Sin mapa identificado');
 map.value=previous||'map:1';
}
function catPopulateModels(preferredModel){
 const el=catEl('catalogMonster'),entries=catModelsByMap(catEl('catalogMap').value);el.innerHTML='';
 for(const [model,label] of entries)catAddOption(el,model,label);
 if(preferredModel&&entries.some(e=>e[0]===preferredModel))el.value=preferredModel;
 catPopulateGrades();
}
function catPopulateGrades(preferredId){
 const model=catEl('catalogMonster').value,grades=catEntriesForModel(model),el=catEl('catalogGrade');el.innerHTML='';
 for(const m of grades)catAddOption(el,String(m[0]),catGradeChoice(m,grades));
 if(preferredId&&grades.some(m=>m[0]===Number(preferredId)))el.value=String(preferredId);
 catSelectedId=Number(el.value)||null;
 catRenderSelected();
}
function catSelectId(id){
 const m=catById.get(Number(id));if(!m)return;
 const map=catEl('catalogMap');
 if(!((map.value==='all')||(map.value.startsWith('map:')&&m[6].includes(map.value.slice(4)))||(map.value.startsWith('event:')&&m[8].includes(map.value.slice(6)))||(map.value==='unmapped'&&!m[6].length&&!m[8].length))){
   map.value=m[6].length?'map:'+m[6][0]:m[8].length?'event:'+m[8][0]:'unmapped';
 }
 catPopulateModels(m[5]);catPopulateGrades(m[0]);
 catEl('catalogSearch').value='';catCloseSuggest();catPage=0;catRenderTable();
}
function catRenderSelected(){
 const m=catSelected(),pane=catEl('catalogSelected');
 if(!m){pane.innerHTML='<p>No hay monstruos disponibles para esta selección.</p>';return;}
 const exact=catReadableHp(m[3]),sources=(catSpawnById.get(m[0])||[]),curMap=catEl('catalogMap').value;
 const direct=curMap.startsWith('map:')?m[7].includes(curMap.slice(4)):curMap.startsWith('event:')?m[8].includes(curMap.slice(6)):sources.length>0;
 let note='';
 if(curMap.startsWith('map:')||curMap.startsWith('event:'))note=direct?'ID incluido en los puntos de aparición del mapa.':'Variante agrupada por el modelo del monstruo del mapa; el ID de este grado no aparece en los puntos de aparición.';
 else note=sources.length?'ID registrado en los puntos de aparición.':'Sin punto de aparición directo para este ID.';
 const grade=catGrade(m[2]);
 pane.innerHTML=`<div class="selected-eyebrow"><span>Monstruo seleccionado</span><span>ID ${m[0]} · Grado ${catEscape(grade)}</span></div>
   <h2>${catEscape(m[1])}</h2>
   <div class="selected-hp"><div><span class="hp-caption">Vida total (HP)</span><strong id="catalogHpText">${catEscape(exact)}</strong></div><button type="button" class="copy-hp" id="catalogCopyHP" ${!m[3]?'disabled':''}>Copiar HP</button></div>
   <p class="hp-source">Valor original del juego: <code>${catEscape(m[3]??'No definido')}</code> <span>· ${catEscape(m[10])}</span></p>
   <details class="monster-origin"><summary>Ver datos originales y apariciones</summary>
   <div class="origin-content"><p><b>Grado:</b> ${catEscape(catGradeSource(m))} · <b>Modelo:</b> ${catEscape(m[5])}</p>
   <p><b>MonsterType (dato técnico):</b> ${m[4]??'—'} ${m[12]!=null?'· <b>Tower (Lua):</b> '+m[12]:''}</p>
   <p><b>Mapa:</b> ${catEscape(m[6].map(Number).map(catMapLabel).join(', ')||'No identificado')}</p><p>${catEscape(note)}</p>
   ${sources.length?'<p><b>Apariciones directas:</b> '+sources.map(s=>'ID '+s[0]+' (peso '+s[6]+')').join(' · ')+'</p>':''}
   <p>El campo <code>Tower</code> es distinto del número de mapa y se muestra sin interpretarlo como una ubicación.</p></div></details>`;
 const copy=catEl('catalogCopyHP');if(copy)copy.onclick=()=>{const val=exact;navigator.clipboard?.writeText(val).then(()=>{copy.textContent='Copiado ✓';}).catch(()=>{copy.textContent=val;});};
 if(isCalculated){isCalculated=false;catEl('results').style.display='none';}
}
function catRenderTable(){
 if(!catReady)return;
 const map=catEl('catalogMap').value;
 catFiltered=ARISE_CATALOG.monsters.filter(m=>{
   if(map.startsWith('map:')&&!m[6].includes(map.slice(4)))return false;
   if(map.startsWith('event:')&&!m[8].includes(map.slice(6)))return false;
   if(map==='unmapped'&&(m[6].length||m[8].length))return false;
   return true;
 }).sort((a,b)=>a[0]-b[0]);
 catEl('catalogListCount').textContent=`(${catFiltered.length})`;
 catPage=Math.min(catPage,Math.max(0,Math.ceil(catFiltered.length/CATALOG_PAGE_SIZE)-1));
 const page=catFiltered.slice(catPage*CATALOG_PAGE_SIZE,(catPage+1)*CATALOG_PAGE_SIZE);
 catEl('catalogTableBody').innerHTML=page.length?page.map(m=>`<tr><td>${catEscape(m[1])}<small>ID ${m[0]}</small></td><td>${catEscape(catGrade(m[2]))}</td><td><code>${catEscape(catReadableHp(m[3]))}</code></td><td><button type="button" data-id="${m[0]}">Elegir</button></td></tr>`).join(''):'<tr><td colspan="4">Sin resultados.</td></tr>';
 catEl('catalogPageLabel').textContent=`${catPage+1} / ${Math.max(1,Math.ceil(catFiltered.length/CATALOG_PAGE_SIZE))}`;
 catEl('catalogPrev').disabled=catPage===0;
 catEl('catalogNext').disabled=(catPage+1)*CATALOG_PAGE_SIZE>=catFiltered.length;
}
function updateCatalogView(quick=false){if(!catReady)return;catRenderTable();}
function translateCatalogUI(){
 if(!catReady)return;
 // El selector principal conserva el orden y los datos, con independencia del idioma.
 catRenderSelected();catRenderTable();
}
function catCloseSuggest(){const list=catEl('catalogSuggestions');list.hidden=true;list.innerHTML='';catEl('catalogSearch').setAttribute('aria-expanded','false');}
function catSearch(){
 const q=catEl('catalogSearch').value.trim().toLowerCase(),el=catEl('catalogSuggestions');
 if(q.length<2){catCloseSuggest();return;}
 let results=ARISE_CATALOG.monsters.filter(m=>q.split(/\s+/).every(token=>{const grade=CATALOG_GRADES.find(g=>g.toLowerCase()===token);if(grade)return catGrade(m[2])===grade;if(token==='base')return catGrade(m[2])==='E';return (String(m[0])+' '+m[1]+' '+m[5]).toLowerCase().includes(token);}));
 // Preferir coincidencias exactas y las del mapa actual.
 const map=catEl('catalogMap').value;
 results.sort((a,b)=>{
  function score(m){return (String(m[0])===q?0:m[1].toLowerCase()===q?1:m[1].toLowerCase().startsWith(q)?2:3)+(map.startsWith('map:')&&!m[6].includes(map.slice(4))?1:0);}
  return score(a)-score(b)||catGradeOrder(a[2])-catGradeOrder(b[2])||a[0]-b[0];
 });
 results=results.slice(0,10);
 el.hidden=false;catEl('catalogSearch').setAttribute('aria-expanded','true');
 el.innerHTML=results.length?results.map(m=>`<button type="button" data-id="${m[0]}"><span>${catEscape(m[1])}</span><small>ID ${m[0]} · ${catEscape(m[6].length?'Mapa '+m[6][0]:m[8].length?'Evento '+m[8][0]:'Sin mapa')} · HP ${catEscape(catReadableHp(m[3]))}</small></button>`).join(''):'<div class="no-results">Sin coincidencias</div>';
}
function exportCatalogCSV(){
 const q=s=>'"'+String(s??'').replace(/"/g,'""')+'"';
 const rows=[['ID','Monstruo','Grado mostrado','Grado original del registro','HP original Lua','HP legible','Modelo','Mapas asociados','Mapas con aparición directa','Evento','Tower (Lua)','MonsterType (tecnico)','Archivo fuente'],...catFiltered.map(m=>[m[0],m[1],catGrade(m[2]),m[2],m[3],catReadableHp(m[3]),m[5],m[6].join(','),m[7].join(','),m[8].join(','),m[12]??'',m[4],m[10]])];
 const blob=new Blob(['\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='monstruos_'+catEl('catalogMap').value.replace(':','_')+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function renderCatalogDetails(){
 const current=catSelected(),body=catEl('tableBody'),th=catEl('dataTable').querySelectorAll('thead th');
 th.forEach((e,i)=>{e.style.display='';e.textContent=['Grado / ID','HP exacto','Modelo / Mapa','Elegir'][i]});
 catEl('modalTitleDetails').textContent='Grados de '+(current?current[5]:'monstruo');
 if(!current){body.innerHTML='';return;}
 const options=ARISE_CATALOG.monsters.filter(m=>m[5]===current[5]).sort((a,b)=>catGradeOrder(a[2])-catGradeOrder(b[2])||a[0]-b[0]);
 body.innerHTML=options.map(m=>`<tr><td>${catEscape(catGrade(m[2]))} <small>${catEscape(m[1])} · ID ${m[0]}</small></td><td><code>${catEscape(catReadableHp(m[3]))}</code></td><td>${catEscape(m[6].map(Number).map(catMapLabel).join(', ')||'—')}</td><td><button type="button" class="catalog-variant-button" data-id="${m[0]}">Elegir</button></td></tr>`).join('');
 body.onclick=e=>{const btn=e.target.closest('button[data-id]');if(btn){catSelectId(Number(btn.dataset.id));closeDetails();}};
}
function renderCatalogMatrix(){
 const table=catEl('matrixTable'),map=catEl('catalogMap').value,grades=CATALOG_GRADES;
 catEl('modalTitle').textContent='Vidas de monstruos · '+catEl('catalogMap').selectedOptions[0].textContent;
 catEl('btn_matrix_switch').textContent=showRewardMode?'Mostrar vida total':'Mostrar objetivo 1%';
 // Se preservan todas las variantes: una familia puede tener varios IDs para grado E.
 const groups=new Map();
 for(const m of ARISE_CATALOG.monsters){
  if(map.startsWith('map:')&&!m[6].includes(map.slice(4)))continue;
  if(map.startsWith('event:')&&!m[8].includes(map.slice(6)))continue;
  if(map==='unmapped'&&(m[6].length||m[8].length))continue;
  if(!groups.has(m[5]))groups.set(m[5],new Map());
  const variants=groups.get(m[5]),grade=catGrade(m[2]);
  if(!variants.has(grade))variants.set(grade,[]);
  variants.get(grade).push(m);
 }
 const thead='<thead><tr><th>Monstruo</th>'+grades.map(g=>'<th>'+catEscape(g)+'</th>').join('')+'</tr></thead>';
 const tbody=[...groups.entries()].map(([model,variants])=>'<tr><td>'+catEscape(model)+'</td>'+grades.map(g=>{
  const entries=variants.get(g)||[];
  if(!entries.length)return '<td>—</td>';
  return '<td>'+entries.map(m=>{
   const hp=catHp(m),value=showRewardMode?(Number.isFinite(hp)?formatBig(hp*.01):'Sin dato'):catReadableHp(m[3]);
   return '<div class="matrix-variant" title="'+catEscape(m[1])+' · ID '+m[0]+'"><code>'+catEscape(value)+'</code>'+(entries.length>1?'<small>ID '+m[0]+'</small>':'')+'</div>';
  }).join('')+'</td>';
 }).join('')+'</tr>').join('');
 table.innerHTML=thead+'<tbody>'+tbody+'</tbody>';
}
function initCatalog(){
 if(catReady)return;catReady=true;
 catInitMap();
 catPopulateModels();
 catEl('catalogMap').onchange=()=>{catPopulateModels();catPage=0;catRenderTable();catCloseSuggest();};
 catEl('catalogMonster').onchange=()=>catPopulateGrades();
 catEl('catalogGrade').onchange=()=>{catSelectedId=Number(catEl('catalogGrade').value);catRenderSelected();};
 catEl('catalogSearch').oninput=catSearch;
 catEl('catalogSearch').onkeydown=e=>{if(e.key==='Escape')catCloseSuggest();if(e.key==='Enter'){const btn=catEl('catalogSuggestions').querySelector('button[data-id]');if(btn){e.preventDefault();catSelectId(btn.dataset.id);}}};
 catEl('catalogSuggestions').onclick=e=>{const btn=e.target.closest('button[data-id]');if(btn)catSelectId(btn.dataset.id);};
 document.addEventListener('click',e=>{if(!e.target.closest('.quick-search-wrap'))catCloseSuggest();});
 catEl('catalogTableBody').onclick=e=>{const btn=e.target.closest('button[data-id]');if(btn){catSelectId(btn.dataset.id);catEl('catalogAdvanced').open=false;}};
 catEl('catalogPrev').onclick=()=>{if(catPage>0){catPage--;catRenderTable();}};
 catEl('catalogNext').onclick=()=>{if((catPage+1)*CATALOG_PAGE_SIZE<catFiltered.length){catPage++;catRenderTable();}};
 catEl('catalogExportCSV').onclick=exportCatalogCSV;
 catEl('timeLimit').addEventListener('input',()=>{const label=document.querySelector('.time-options summary span');if(label)label.textContent='('+catEl('timeLimit').value+' min)';});
 catEl('userDmg').addEventListener('input',()=>{if(isCalculated&&currentMode==='maps')calculate();});
 ['timeRound','timeLimit'].forEach(id=>catEl(id).addEventListener('input',()=>{if(isCalculated&&currentMode==='maps')calculate();}));
 catRenderTable();
}
document.addEventListener('DOMContentLoaded',initCatalog);
