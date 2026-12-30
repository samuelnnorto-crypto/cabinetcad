/** Distances are integers in sixteenths of an inch until an export boundary. */
export const unit=16
export const presets={
  wall:{w:480,h:576,d:192,t:12,b:4,n:2,min:144,finish:'Oak'},
  tall:{w:392,h:672,d:240,t:12,b:8,n:3,min:144,finish:'Walnut'},
  media:{w:588,h:304,d:280,t:10,b:4,n:1,min:120,finish:'Oak'}
}
export const limits={w:[192,768],h:[192,768],d:[128,320],min:[32,288]}
export function parseLength(str) {
  // Feet are optional. Fractions must fit exactly on the 1/16" grid.
  let s=String(str).trim().replace(/[’′]/g,"'").replace(/[″”]$/,'"').replace(/"$/,'').trim()
  let ft=0
  const feet=s.match(/^(\d+)\s*'\s*-?\s*/)
  if(feet) {ft=Number(feet[1])*192;s=s.slice(feet[0].length)}
  let value
  if(feet&&!s) value=ft
  else if(/^(?:\d+\.?\d*|\.\d+)$/.test(s)) value=ft+Number(s)*16
  else {
    const a=s.match(/^(?:(\d+)(?:\s+|-))?(\d+)\/(\d+)$/)
    if (!a || ![2,4,8,16].includes(+a[3]) || +a[2]>=+a[3]) throw Error('Use inches, e.g. 30 1/2 or 2′-6″.')
    value=ft+(+(a[1]||0)+a[2]/a[3])*16
  }
  if(!Number.isSafeInteger(value))throw Error('Use a multiple of 1/16″.')
  return value
}
export function inch(v,quote=true) {
  if(!Number.isSafeInteger(v))throw Error('Unknown scale')
  if(v<0)return '-'+inch(-v,quote)
  const i=Math.floor(v/16)
  let n=v%16,d=16
  while(n && n%2===0) {n/=2;d/=2}
  return (i?String(i):n?'':'0')+(n?(i?' ':'')+n+'/'+d:'')+(quote?'″':'')
}
export const arch=v=>v>=192?Math.floor(v/192)+'′-'+inch(v%192):inch(v)
export function build(p) {
  for(const [k,[lo,hi]] of Object.entries(limits)) {
    if(!Number.isInteger(p[k])||p[k]<lo||p[k]>hi)throw Error(k+' must be between '+inch(lo)+' and '+inch(hi))
  }
  const {w,h,d,t,b,n,min,finish}=p
  if(![8,10,12].includes(t)||![4,8].includes(b)||!Number.isInteger(n)||n<0||n>4||!['Oak','Walnut'].includes(finish))throw Error('Unsupported panel configuration')
  const inside=w-2*t, depth=d-b, sw=inside-2,sd=depth-4
  const parts=[
    {id:'A',name:'Side',qty:2,len:h,wid:depth,thk:t},
    {id:'B',name:'Top / bottom',qty:2,len:inside,wid:depth,thk:t},
    ...(n?[{id:'C',name:'Loose shelf',qty:n,len:sw,wid:sd,thk:t}]:[]),
    {id:'D',name:'Applied back',qty:1,len:h,wid:w,thk:b}
  ]
  // Divide the residual opening on the fabrication grid. Gaps differ by at most one tick.
  const clear=h-(2+n)*t
  const levels=Array.from({length:n},(_,i)=>(i+1)*t+Math.round(clear*(i+1)/(n+1)))
  const gaps=[...levels,h-t].map((l,i)=>l-(i?levels[i-1]+t:t))
  const shortest=Math.min(...gaps)
  const needed=(2+n)*t+(n+1)*min
  const count=parts.reduce((sum,row)=>sum+row.qty,0)
  const area=parts.reduce((a,r)=>a+r.qty*r.len*r.wid,0)/(16*16*144)
  const boards=[
    ['D',0,depth,0,w,b,h],
    ['A',0,0,0,t,depth,h],
    ['B',t,0,0,inside,depth,t],
    ...levels.map(z=>['C',t+1,4,z,sw,sd,t]),
    ['A',w-t,0,0,t,depth,h],
    ['B',t,0,h-t,inside,depth,t]
  ]
  return {...p,inside,depth,sw,sd,parts,boards,levels,gaps,shortest,needed,count,area,ok:shortest>=min}
}

export function csv(m) {
  if(!m.ok)throw Error('Clearance check failed')
  const rows=[['mark','part','qty','length_in','width_in','thickness_in','finish','length_fraction_in','width_fraction_in','thickness_fraction_in'],
    ...m.parts.map(p=>[p.id,p.name,p.qty,p.len/16,p.wid/16,p.thk/16,m.finish,inch(p.len,false),inch(p.wid,false),inch(p.thk,false)])]
  return rows.map(row=>row.join(',')).join('\r\n')+'\r\n'
}
// The first two views reference assembled dimensions. CUT contains individual full-size blanks.
export function dxf(m) {
  if(!m.ok)throw Error('Clearance check failed')
  const a=[]
  function put(...pairs){a.push(...pairs)}
  let handle=256
  const id=()=> (handle++).toString(16).toUpperCase()
  put(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,1,9,'$MEASUREMENT',70,0,
  9,'$HANDSEED',5,'F000',0,'ENDSEC',0,'SECTION',2,'TABLES')
  const layers=[['0',7],['CUT',3],['LABELS',6],['FRONT',5],['SECTION',4],['NOTE',2]]
  put(0,'TABLE',2,'LAYER',5,'20',100,'AcDbSymbolTable',70,layers.length)
  for(const [layer,color] of layers) put(0,'LAYER',5,id(),330,'20',100,'AcDbSymbolTableRecord',100,'AcDbLayerTableRecord',2,layer,70,0,62,color,6,'CONTINUOUS')
  put(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES')
  function rect(layer,x,y,w,h) {
    put(0,'LWPOLYLINE',5,id(),100,'AcDbEntity',8,layer,100,'AcDbPolyline',90,4,70,1)
    for (const [u,v] of [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]) put(10,u/16,20,v/16)
  }
  function text(x,y,str,h=5,layer='LABELS'){
    put(0,'TEXT',5,id(),100,'AcDbEntity',8,layer,100,'AcDbText',10,x/16,20,y/16,30,0,40,h/16,1,str,100,'AcDbText')
  }
  const measure=v=>inch(v,false)+'"'
  const off=m.w+128
  for (const [k,x,y,z,w,d,h] of m.boards) {
    if(k!=='D')rect('FRONT',x,z,w,h)
    if(k!=='A')rect('SECTION',off+y,z,d,h)
  }
  text(0,m.h+48,'OPEN CASE  |  MODEL SPACE 1:1  |  ALL DIMENSIONS IN INCHES',7,'NOTE')
  text(0,-16,'Front  '+measure(m.w)+' x '+measure(m.h),6,'NOTE')
  text(off,-16,'Section  '+measure(m.d)+' deep',6,'NOTE')
  text(0,-34,'CUT: rectangular blanks only. Verify joinery and tooling before manufacture.',5,'NOTE')
  let x=0,y=-96
  for (const part of m.parts) {
    for(let i=1;i<=part.qty;i++){
      rect('CUT',x,y-part.wid,part.len,part.wid)
      text(x,y+9,part.id+i+'  '+part.name+'  '+measure(part.len)+' x '+measure(part.wid)+' x '+measure(part.thk),4)
      x+=part.len+48
    }
    y-=part.wid+52;x=0
  }
  put(0,'ENDSEC',0,'EOF')
  return a.join('\r\n')+'\r\n'
}
