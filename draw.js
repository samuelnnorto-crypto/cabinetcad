import {inch,arch} from './case.js'
const ink='#173c54',pen='#36576b',amber='#b96920'
const styles=`<style>text{font-family:"Plex Sans",Arial,sans-serif;fill:#173c54} .measure{font-family:"Plex Mono",monospace;paint-order:stroke;stroke:#fffefa;stroke-width:6px;stroke-linejoin:round} .proj{vector-effect:non-scaling-stroke;stroke-width:.88;stroke:#294558;stroke-linejoin:round}.axis{font-size:12px;font-weight:500}</style>`
const svg=(w,h,title,body)=>`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}" viewBox="0 0 ${w} ${h}"><title>${title}</title>${styles}${body}</svg>`
const line=(a,b,color=pen,thick=1,dash='')=>`<path d="M${a.join(' ')}L${b.join(' ')}" fill="none" stroke="${color}" stroke-width="${thick}" stroke-dasharray="${dash}"/>`
const face=(pts,paint)=>`<polygon class="proj" fill="${paint}" points="${pts.map(v=>v.join(',')).join(' ')}"/>`
function label(x,y,txt,size=15,anchor='start',weight=450,color=ink) {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" style="font-size:${size}px;font-weight:${weight};fill:${color}">${txt}</text>`
}
function measure(a,b,dx,dy,caption,sz=15) {
  const l=[a[0]+dx,a[1]+dy],r=[b[0]+dx,b[1]+dy]
  let angle=Math.atan2(r[1]-l[1],r[0]-l[0])*180/Math.PI
  if(angle>90)angle-=180
  if(angle< -90)angle+=180
  let out=line(a,l,pen,.78)+line(b,r,pen,.78)+line(l,r,pen,1)
  for(const p of [l,r])out+=line([p[0]-4,p[1]+4],[p[0]+4,p[1]-4],ink,1.6)
  const x=(l[0]+r[0])/2,y=(l[1]+r[1])/2
  return out+`<text class="measure" transform="translate(${x} ${y}) rotate(${angle})" text-anchor="middle" dominant-baseline="central" style="font-size:${sz}px">${caption}</text>`
}
function wood(m,prefix) {
  const cols=m.finish==='Oak'?['#deb987','#f2d6ae','#c8945c','#e2bf8a','#bd8755','#966234']:['#926042','#b17b56','#734c36','#aa7353','#754a37','#633a28']
  let defs=''
  const faceNames=['front','top','vert','back','end','side']
  for(const [k,key] of faceNames.entries()) {
    const clr=cols[k],vert=['vert','back','side'].includes(key),tilt=vert?90:key==='top'?18:21
    let grain=''
    for(let i=0;i<18;i++){
      const y=i*6.8, delta=Math.cos(i*.7)
      grain+=`<path d="M0 ${y} q45 ${delta*9} 92 .1 t92 .3 t92 0 t92 0 t92 -.2" stroke="${i%4===0?'white':'#542200'}" stroke-opacity=".104" stroke-width="${i%3===0?1.2:.72}" fill="none"/>`
      grain+=`<path d="M0 ${y+3} q62 ${delta*6} 120 0 t120 .3 t120 -.7 t120 0" stroke="#411900" stroke-opacity=".08" stroke-width=".65" fill="none"/>`
    }
    defs+=`<pattern id="${prefix}${key}" width="450" height="122.4" patternUnits="userSpaceOnUse" patternTransform="rotate(${tilt})"><rect width="451" height="123" fill="${clr}"/>${grain}</pattern>`
  }
  defs+=`<linearGradient id="${prefix}shadow" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2a160a" stop-opacity=".44"/><stop offset="1" stop-color="#2a160a" stop-opacity="0"/></linearGradient>`
  return '<defs>'+defs+'</defs>'
}

export function perspective(m,{explode=false,pick='',w=770,h=565,prefix='iso',dims=true}={}) {
  const {w:W,h:H,d:D}=m
  const e=explode?Math.min(W,H)*.16:0
  const each=m.boards.map(([k,x,y,z,w,d,h])=>{
    const offset={A:[x===0?-e:e,0,0],B:[0,0,z===0?-e:e],C:[0,-1.25*e,0],D:[0,1.75*e,0]}[k]
    return {k,x:x+offset[0],y:y+offset[1],z:z+offset[2],w,d,h,offset}
  })
  function raw(x,y,z){return [.93*x+.684*y,.31*x-.48*y-z]}
  const cloud=each.flatMap(({x,y,z,w,d,h})=>[0,w].flatMap(a=>[0,d].flatMap(b=>[0,h].map(c=>raw(x+a,y+b,z+c)))))
  const [minx,maxx,miny,maxy]=[0,1].flatMap(i=>[Math.min(...cloud.map(a=>a[i])),Math.max(...cloud.map(a=>a[i]))])
  const padding=dims&&!explode?135:46
  const scale=Math.min((w-padding)/(maxx-minx),(h-(dims&&!explode?98:44))/(maxy-miny))
  const point=(x,y,z)=>{
    const [u,v]=raw(x,y,z)
    return [w/2+(u-(maxx+minx)/2)*scale,h/2+(v-(maxy+miny)/2)*scale-(dims&&!explode?14:0)]
  }
  let out=wood(m,prefix)
  const at=(face)=>'url(#'+prefix+face+')'
  if(e)for(const a of each){
    const c=[a.x+a.w/2,a.y+a.d/2,a.z+a.h/2]
    out+=line(point(...c),point(...c.map((v,i)=>v-a.offset[i])),pen,.9,'5 4')
  }
  for (const {k,x,y,z,w:W,d:D,h:H} of each) {
    const P=(u,v,l)=>point(x+u*W,y+v*D,z+l*H)
    const front=[P(0,0,0),P(1,0,0),P(1,0,1),P(0,0,1)]
    const side=[P(1,0,0),P(1,1,0),P(1,1,1),P(1,0,1)]
    const top=[P(0,0,1),P(1,0,1),P(1,1,1),P(0,1,1)]
    const hl=pick===k
    const fill=part=>hl?part==='top'?'#96ded2':part==='side'?'#288b83':'#51b1a4':at(part)
    out+=`<g data-part="${k}" opacity="${pick&&!hl?.26:1}"><title>${k} · ${m.parts.find(p=>p.id===k).name}</title>`
    out+=face(side,fill(k==='A'?'side':'end'))
    out+=face(front,fill(k==='D'?'back':k==='A'?'vert':'front'))
    if(!e&&k==='D'&&!pick){
      for(const z of [...m.levels,m.h-m.t]){
        const end=Math.max(z-Math.min(100,m.shortest*.63),m.t)
        out+=`<polygon fill="${at('shadow')}" points="${[point(m.t,y,z),point(m.w-m.t,y,z),point(m.w-m.t,y,end),point(m.t,y,end)].map(v=>v.join(',')).join(' ')}"/>`
      }
    }
    out+=face(top,fill(k==='D'?'end':'top'))+'</g>'
  }
  if(dims&&!e) {
    out+=measure(point(0,0,0),point(W,0,0),0,42,arch(W),17)
    out+=measure(point(W,0,0),point(W,D,0),31,32,inch(D),17)
    out+=measure(point(0,0,0),point(0,0,H),-44,0,arch(H),17)
  }
  return svg(w,h,'Assembled cabinet in a parallel projection',out)
}
// Orthographic drawings. At print size 12 SVG units per model inch give 1:8.
export function orth(m,section=false,{w=770,h=565,px=0,prefix='front'}={}) {
  const span=section?m.d:m.w
  const scale=px?px/16:Math.min((w-180)/span,(h-131)/m.h)
  const l=(w-span*scale)/2,r=l+span*scale,bot=(h+m.h*scale)/2,top=bot-m.h*scale
  const P=(x,z)=>[l+x*scale,bot-z*scale]
  const size=px?13:16
  let out=`<defs><pattern id="${prefix}hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v5" stroke="#9a6f45" stroke-width="1.4"/></pattern></defs>`
  if(!section)out+=`<rect x="${l}" y="${top}" width="${r-l}" height="${bot-top}" fill="#faf3e9" stroke="${ink}"/>`
  for(const [k,x,y,z,W,D,H] of m.boards){
    if(section?k==='A':k==='D')continue
    const a=section?y:x,b=section?D:W
    const pts=[P(a,z),P(a+b,z),P(a+b,z+H),P(a,z+H)]
    out+=face(pts,section?'#faefda':k==='C'?'#ddb581':'#f4d6aa')
    if(section)out+=face(pts,`url(#${prefix}hatch)`)
  }
  out+=measure([l,top],[r,top],0,-31,arch(span),size)
  out+=measure([l,bot],[l,top],-40,0,arch(m.h),size)
  if(m.n)out+=measure(P(section?4:m.t+1,0),P((section?m.depth:m.w-m.t-1),0),0,38,'C · '+inch(section?m.sd:m.sw),size-1)
  const spacing=Math.min(...m.gaps)*scale
  if(spacing>=size*3.25){
    m.gaps.forEach((g,i)=>{
      const z=i?m.levels[i-1]+m.t:m.t
      out+=measure(P(span,z),P(span,z+g),36,0,inch(g),size-1)
    })
  }else out+=label(r+18,top+15,'See gaps',12)
  if(!section) {
    out+=line([(r+l)/2,top-13],[(r+l)/2,bot+13],pen,.9,'10 3 2 3')
    if(m.gaps.at(-1)*scale>45)out+=label((l+r)/2-13,top+34,'A',14,'end',650)
  }
  return svg(w,h,section?'Section A with applied back':'Front elevation',out)
}


export function sheet(m) {
  const rows=m.parts.map(p=>`<tr><td>${p.id}</td><td>${p.name}</td><td>${p.qty}</td><td>${inch(p.len)}</td><td>${inch(p.wid)}</td><td>${inch(p.thk)}</td></tr>`).join('')
  return `<article class="sheet-frame">
    <div class="sheet-title"><div><h1>Frameless open cabinet</h1><p>Elevation, section and cut schedule</p></div><div class="sheet-ref">CabinetCAD &nbsp; / &nbsp; Casework study &nbsp; &nbsp; <strong>A–101</strong></div></div>
    <div class="orthos">
    <section>${orth(m,false,{w:735,h:680,px:12,prefix:'pa'})}<h3>01 &nbsp; Front elevation <em>1 1/2″ = 1′-0″</em></h3></section>
    <section>${orth(m,true,{w:407,h:680,px:12,prefix:'pb'})}<h3>02 &nbsp; Section A <em>1 1/2″ = 1′-0″</em></h3></section>
    <aside>${perspective(m,{w:360,h:310,dims:false,prefix:'pc'})}
      <h3>03 &nbsp; Assembly <em>Not to scale</em></h3>
      <h4>Construction notes</h4>
      <p>${m.finish} veneer. Full-height sides. Fit the top and bottom between sides. Apply the ${inch(m.b)} back over the rear edges.</p>
      <p>${m.n?'Shelf C has 1/16″ side clearance per edge and a 1/4″ front setback. Shelves end at the back panel.':'Open interior without intermediate shelves.'}</p>
      <p>Verify material thickness, wall fixings, joinery and loads separately. No tooling allowance included.</p>
    </aside></div>
    <div class="sheet-foot"><div><h3>04 &nbsp; Cut schedule <em>Nominal panel dimensions in inches</em></h3><table><thead><tr><th>Mark</th><th>Part</th><th>Qty</th><th>Length</th><th>Width</th><th>Thick.</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div><h3>Heights above cabinet base</h3><p>Shelf undersides · ${m.levels.map(v=>inch(v)).join(' / ')||'None'}</p><p>Clear openings, bottom up · ${m.gaps.map(v=>inch(v)).join(' / ')}</p>
    <p>${m.count} pieces &nbsp; / &nbsp; ${m.area.toFixed(2)} ft² net &nbsp; / &nbsp; Minimum requested ${inch(m.min)}</p><b>${m.ok?'For coordination only':'Clearance check failed'} · 17 × 11 in · Print at 100%</b>
    <div class="reference"><div></div>1″ print check</div></div></div></article>`
}
