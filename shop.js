import {build,arch,inch,parseLength,limits,presets,csv,dxf} from './case.js'
import {perspective,orth,sheet} from './draw.js'
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
let cfg={...presets.wall},mode='assembled',opened=false,pick='',m
const titles={w:'Width',h:'Height',d:'Depth',min:'Min. opening'}
for(const [k,title] of Object.entries(titles)){
  $(k==='min'?'#minimum':'#dims').insertAdjacentHTML('beforeend',`<div class="length"><label for="${k}">${title}</label><div class="step"><button data-key="${k}" data-dir="-1" aria-label="Decrease ${title}">−</button><input id="${k}" data-size="${k}" type="text" autocomplete="off" spellcheck="false" aria-label="${title} in inches"><button data-key="${k}" data-dir="1" aria-label="Increase ${title}">+</button></div></div>`)
}
function setControls(){
  for(const k of Object.keys(titles))$('#'+k).value=inch(cfg[k])
  for(const k of ['t','b','n'])$('#'+k).value=cfg[k]
  for(const b of $$('[data-wood]'))b.setAttribute('aria-pressed',b.dataset.wood===cfg.finish)
}
function reset(which){
  cfg={...presets[which]};opened=false;pick='';mode='assembled'
  $('#preset').value=which;setControls();update()
}
function update(){
  let msg=''
  const out={...cfg}
  for(const [key,desc] of Object.entries(titles)){
    const box=$('#'+key)
    box.removeAttribute('aria-invalid')
    try{
      const v=parseLength(box.value)
      const [low,high]=limits[key]
      if(v<low||v>high)throw Error(`Use ${inch(low)} to ${inch(high)}.`)
      out[key]=v
    }catch(error){box.setAttribute('aria-invalid','true');if(!msg)msg=desc+' · '+error.message}
  }
  for(const k of ['t','b','n'])out[k]=Number($('#'+k).value)
  if(!msg) {
    cfg=out
    m=build(out)
    if(!m.n&&pick==='C')pick=''
    if(!m.ok)msg=`Smallest opening is ${inch(m.shortest)}. ${m.needed<=768?'Increase height to '+inch(m.needed)+' or reduce the minimum.':'Remove a shelf or reduce the minimum.'}`
  }
  const invalid=!!$('[aria-invalid=true]')
  document.body.classList.toggle('invalid',invalid)
  $('main').classList.toggle('failed',!!msg)
  $('#fit').innerHTML=msg?`<strong>${invalid?'Check dimensions':'Opening too small'}</strong><span>${msg} ${invalid?'Showing last valid geometry.':''}</span>`:`<strong>✓ &nbsp; Openings pass</strong><span>Smallest ${inch(m.shortest)} &nbsp; · &nbsp; Required ${inch(m.min)}</span>`
  for(const b of $$('[data-export],#preview'))b.disabled=!!msg
  $('#printbox').innerHTML=msg?'':sheet(m)
  show()
}
function show(){
  const assembly=mode==='assembled'
  $('#figure').innerHTML=assembly?perspective(m,{explode:opened,pick}):orth(m,mode==='section')
  for(const b of $$('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===mode)
  $('#explode').disabled=!assembly
  $('#explode').setAttribute('aria-pressed',opened&&assembly)
  $('#explode span').textContent=opened&&assembly?'Assemble':'Explode'
  $('#marks').innerHTML=m.parts.map(p=>`<button title="Isolate ${p.name}" aria-label="Isolate ${p.name}" data-isolate="${p.id}" aria-pressed="${p.id===pick}">${p.id}</button>`).join('')
  $('#caption').textContent=(pick?m.parts.find(z=>z.id===pick).name+' · select again to clear':assembly?'Select a part to isolate':mode==='front'?'Front elevation':'Section through center')
  $('#totals').textContent=`${m.count} pieces  ·  ${m.area.toFixed(2)} ft² net`
  $('tbody').innerHTML=m.parts.map(r=>`<tr class="${pick===r.id?'picked':''}"><td><button data-isolate="${r.id}" aria-pressed="${pick===r.id}"><b>${r.id}</b>${r.name}</button></td><td>${r.qty}</td><td>${inch(r.len)}</td><td>${inch(r.wid)}</td><td>${inch(r.thk)}</td></tr>`).join('')
  $('#details').innerHTML=`<span>Clear openings, bottom up</span><strong>${m.gaps.map(g=>inch(g)).join(' &nbsp; / &nbsp; ')}</strong><p>${m.n?'Shelf undersides at '+m.levels.map(v=>inch(v)).join(', ')+' above base. Allow 1/16″ per side and a 1/4″ front setback.':'Top and bottom fit between the full-height sides.'} Back included in depth. Net area excludes waste.</p>`
}
function edit(){ $('#preset').value='custom';update() }
for(const input of $$('[data-size]')){
  input.onfocus=()=>input.select()
  input.oninput=edit
  input.onchange=()=>{if(!input.hasAttribute('aria-invalid'))input.value=inch(cfg[input.id])}
  input.onkeydown=e=>{if(e.key==='Enter')input.blur();if(e.key==='Escape'){input.value=inch(cfg[input.id]);update();input.blur()}}
}
for(const b of $$('[data-dir]'))b.onclick=()=>{
  const k=b.dataset.key
  const [l,r]=limits[k]
  $('#'+k).value=inch(Math.max(l,Math.min(r,cfg[k]+(Number(b.dataset.dir)*1))))
  edit()
}
for(const k of ['t','b','n'])$('#'+k).onchange=edit
for(const b of $$('[data-wood]'))b.onclick=()=>{
  cfg.finish=b.dataset.wood
  for(const z of $$('[data-wood]'))z.setAttribute('aria-pressed',z===b)
  edit()
}
$('#reset').onclick=()=>reset('wall')
$('#preset').onchange=e=>reset(e.target.value)
for(const b of $$('[data-tab]'))b.onclick=()=>{mode=b.dataset.tab;pick='';show()}
$('#explode').onclick=()=>{opened=!opened;pick='';show()}
$('.design').onclick=e=>{
  const k=e.target.closest('[data-isolate]')?.dataset.isolate||e.target.closest('[data-part]')?.dataset.part
  if(k){mode='assembled';pick=pick===k?'':k;show()}
}
function save(file,type,content) {
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([content],{type}));a.download=file;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('#cad').onclick=()=>save('A-101.dxf','application/dxf',dxf(m))
$('#csv').onclick=()=>save('A-101-cutlist.csv','text/csv',csv(m))
$('#preview').onclick=()=>{
  $('#previewbox').innerHTML=sheet(m).replaceAll('pahatch','aahatch').replaceAll('pbhatch','bbhatch').replaceAll('pcshadow','ccshadow').replace(/id="pc/g,'id="cc').replace(/url\(#pc/g,'url(#cc')
  $('#modal').showModal();scaleSheet()
}
function scaleSheet(){
  if(!$('#modal').open)return
  const scale=$('#previewbox').clientWidth/1584
  $('#previewbox').firstElementChild.style.transform='scale('+scale+')'
  $('#previewbox').style.height=(scale*1008)+'px'
}
window.onresize=scaleSheet
$('#close').onclick=()=>$('#modal').close()
$('#pdf').onclick=()=>{$('#modal').close();window.print()}
$('#print').onclick=()=>window.print()
setControls()
update()
