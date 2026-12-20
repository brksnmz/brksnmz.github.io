(() => {
  const hills = document.getElementById('bp-terrain')
  if (!hills) return
  const surface = hills.getContext('2d',{alpha:true})
  if (!surface) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const clamp = x => Math.min(1, Math.max(0,x))
  const blend = (a,b,t) => a+(b-a)*t
  function soft(v) { const x=clamp(v); return x*x*(3-2*x) }
  const bell = x => Math.exp(-x*x)
  const {sin,cos} = Math
  let cw=0,ch=0,W=0,H=0,span=0,ym=0,unit=0,small=false
  let image,pixels,clearInk,planes,coords,haze
  let awake=!reduced.matches,visible=true,frame=0,previous=null,time=0,wait=0
  let amount=0,goal=0,fx=.67,fy=.55,tx=.67,ty=.55,hold=0,drag=null
  const mix=new Float64Array([1,0,0,0]),origin=new Float64Array(4)
  let destination=0,clock=0,changing=false
  const bases = [190,214,257,294,340,340,386]
  const weights = [.29,.405,.555,.67,.94,.85,.82]
  const focus = [486,302,500,185,456,131,496]
  const grain = [1.22,1.15,.94,.69,.37,.36,.30]
  const rows = [120,112,94,88,78,67,54]
  const gaps = [1.52,1.52,1.92,1.92,2.4,2.4,2.4]
  const pitch = [.94,.94,1.36,1.36,1.73,1.73,1.73]

  // Each layer has its own fixed stipple pattern, measured down from its crest.
  // Fractional sampling keeps individual points coherent as the slopes move.
  function stipple(k){
    let seed=1713+6055*k
    function random() {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      return seed/4294967296
    }
    const count=rows[k], spacing=gaps[k], scatter=grain[k]
    const ratio=W/span
    const height=Math.ceil((count*pitch[k]*1.4+12)*ym)+4
    const layer=new Uint8ClampedArray(W*height)
    for(let row=0;row<count;row++){
      const st=row/count, shift=random()*.65
      const fall=row*pitch[k]*(1+.36*st)
      const depth=(.31+.69*(1-st)**2.03)*weights[k]*soft((1-st)/.32)
      for(let col=-20;col<span/spacing+20;col++){
        const x=(col+shift)*spacing+(random()-.5)*scatter*2.6+sin(.044*col+.061*row)*st*17
        const y=fall+(random()-.5)*scatter*2.4+.68*sin(.068*(x+610-span)+.24*k)+st*3.4*sin(x*.029+k)
        const size=(.47+.45*random()+k*.048)*(1-.23*st)*unit
        const opacity=depth*(.48+.67*random())
        const u=x*ratio, v=(y+6)*ym
        if(u<0 || u>=W)continue
        const rad=size+.5
        for(let a=Math.max(0,Math.ceil(u-rad)); a<=Math.min(W-1,u+rad);a++){
          const d=(a-u)*(a-u)
          for(let b=Math.max(0,Math.ceil(v-rad));b<=Math.min(height-1,v+rad);b++){
            const l=d+(b-v)*(b-v)
            if(l>rad*rad) continue
            const strength=Math.min(1,rad-Math.sqrt(l))*opacity
            const pos=a*height+b
            layer[pos]+=strength*(255-layer[pos])
          }
        }
      }
    }
    return {layer,height}
  }

  function tint() {
    if(!image)return
    const rgba=getComputedStyle(hills).color.match(/[0-9.]+/g).map(Number)
    const ink=new Uint8ClampedArray([rgba[0],rgba[1],rgba[2],0])
    clearInk=new Uint32Array(ink.buffer)[0]
    drawHills()
  }
  function resizeHills(){
    const bounds=hills.getBoundingClientRect()
    const w=Math.round(bounds.width),h=Math.round(bounds.height)
    if(!w||!h||(w===cw && h===ch))return
    cw=w;ch=h;small=cw<=675
    const dpi=small?2.45:Math.min(2,Math.max(1.6,1620/cw))
    W=hills.width=Math.round(cw*dpi)
    H=hills.height=Math.round(ch*dpi)
    span=small?610:Math.max(830,Math.min(1020,cw*310/ch))
    ym=H/310
    unit=Math.sqrt(ym*W/span)
    image=surface.createImageData(W,H)
    pixels=new Uint32Array(image.data.buffer)
    haze=Float32Array.from({length:H},(_,y)=>soft((H-3*ym-y)/(49*ym)))
    planes=weights.map((_,k)=>stipple(k))
    coords=Array.from({length:W},(_,i)=>{
      const u=i/(W-1),x=610-span+u*span
      const east=small?soft((u-.39)/.33):soft((u-.60)/.245)
      const margin=soft((1-u)/(small?.096:.078))*soft(u/(small?.165:.112))
      const scale=small?.76+.24*east:.70+.30*east
      const air=weights.map((_,k)=>{
        const near=bell((x-focus[k])/158)
        const extra=small?0:bell((x+175+44*cos(2*k))/163)
        const side=.50+.50*near+.31*extra
        const start=Math.max(0,430-k*72)
        const strength=k<3?.37:.76
        const mist=small?1:strength+(1-strength)*soft((x-start+134)/235)
        return margin*side*mist
      })
      return {x,u,air,scale,cap:(small?.655:.613)+east*(small?.305:.347)}
    })
    tint()
  }

  const ridges=new Float64Array(7)
  // Layered, drifting mixtures. The asymmetry, widths and separation of
  // the component peaks vary independently, including while being steered.
  function profile(c,t) {
    const x=c.x
    const a=t*.265, b=t*.173, d=t*.319
    const s1=sin(a), s2=sin(b), s3=sin(d)
    const rise=1-cos(t*.214)
    const skew=sin(t*.137)*.26
    const broad=1+.20*sin(t*.235)-.08*rise
    const offset=42*s1+27*s2
    const split=sin(t*.144)**2
    const tall=1+.16*s3
    const shift=(x-610+span)
    const width=span*(.049+.12*fy)
    const local=amount*bell((shift-fx*span)/width)
    const shoulder=amount*bell((shift-fx*span)/(width*2.22))
    const delta=local*(96-37*fy)-17*shoulder
    const left=bell((x+151+62*s2)/(105+22*s3))
    const mid=bell((x-130+67*s1)/(114*broad))
    const mx=511-95*s2+15*s3
    const w=132*broad*(1+(x>mx?skew:-skew))
    const right=bell((x-mx)/w)
    const twin=bell((x-mx-112+26*s3)/(92+13*s1))
    const main=(1-.55*split)*right+.71*split*twin
    const profileA=190+10*cos(.031*x-.61*s3)-64*bell((x-570+38*s1)/(148-24*s2))+13*sin(x*.012+.79*s2)
    const profileB=214-27*bell((x-317+offset)/(84*broad))-45*bell((x-696+70*s2)/157)+14*cos(x*.016-2+s1)
    const profileC=257-18*bell((x-223-24*s2)/61)-97*tall*bell((x-580+offset)/(128-26*s1))+12*cos(x*.018+.7*s3)
    const profileD=294-56*bell((x-241-67*s1)/(102*broad))-47*bell((x-645+42*s3)/112)+16*sin(x*.016+1+s2)
    const profileE=340-123*tall*main+17*cos(x*.025-2.4+.80*s3)
    const profileF=340-48*bell((x-184+offset)/(125-23*s3))+22*cos(x*.017-1-.95*s2)
    const profileG=386-93*bell((x-587+89*s1)/(190+24*s3))+9*cos(.041*x+.8*s3)
    ridges[0]=profileA-32*left-16*rise*mid-delta*.62
    ridges[1]=profileB-29*left-14*mid-delta*.76
    ridges[2]=profileC-48*left-17*mid-delta
    ridges[3]=profileD-51*bell((x+96+58*s1)/129)-.66*delta
    ridges[4]=profileE-86*left-(9+15*rise)*mid-1.07*delta
    ridges[5]=profileF-57*bell((x+214-27*s3)/115)-.57*delta
    ridges[6]=profileG-43*bell((x+207+31*s1)/138)-.38*delta
    if(mix[0]===1)return
    for(let k=0;k<7;k++)ridges[k]*=mix[0]
    for(let mode=1;mode<=3;mode++){
      if(mix[mode]===0)continue
      const modeX=mode===1?.61:mode===2?.41:.74
      const breadth=mode===1?.165:mode===2?.10:.086
      const loc=modeX+.046*sin(a)
      for(let k=0;k<7;k++){
        const center=loc+(mode===3?.034:.052)*cos(k*2.41+b)
        const u=c.u-center
        const z=mode===3?(u<0?2.7:.95):1
        const peak=bell(u/(breadth*z))
        const extra=mode===2?.99*bell((u-.341)/(.103+.015*s1)):0
        const density=(peak+extra)*(1+.12*sin(k*1.4+d))
        const shape=bases[k]+26-((108+10*cos(k*2))*density+13*cos(c.u*19+k+b))-delta*(.7+.27*sin(k))
        ridges[k]+=mix[mode]*shape
      }
    }
  }
  function drawHills(){
    if(!image)return
    pixels.fill(clearInk)
    const dst=image.data
    const t=time
    for(let i=0;i<W;i++){
      const c=coords[i]
      profile(c,t)
      let front=H+8*ym
      for(let k=6;k>=0;k--){
        const raw=(400-ridges[k])*c.scale
        const edge=c.cap*310
        const amplitude=raw<=edge-34 ? raw : edge-34+34*Math.tanh((raw-edge+34)/34)
        const top=H-amplitude*ym
        if(top>front+5*ym || top>H+4*ym)continue
        const start=top-6*ym
        const {height,layer}=planes[k]
        const lo=Math.max(0,Math.ceil(start))
        const hi=Math.min(H,Math.ceil(front+3*ym),Math.floor(start+height-1))
        const floor=Math.floor(start),sub=start-floor
        const alpha=c.air[k]
        let src=i*height+lo-floor
        let dest=4*(i+lo*W)+3
        for(let y=lo;y<hi;y++,src++,dest+=W*4){
          const dot=layer[src]+(layer[src-1]-layer[src])*sub
          if(!dot)continue
          const cutoff=y<front-2*ym?1:soft((front+3*ym-y)/(5*ym))
          const ink=dot*alpha*haze[y]*cutoff
          dst[dest]+=ink*(1-dst[dest]/255)
        }
        front=Math.min(front,top)
      }
    }
    surface.putImageData(image,0,0)
  }

  // Drift back through the original landscape between distribution shapes.
  let next=0, rest=12
  function nextDistribution(){
    next=next%3+1
    origin.set(mix)
    destination=next
    clock=0
    changing=true
  }

  function tick(now){
    frame=0
    if(!visible || document.hidden || !awake)return
    const elapsed=previous===null?0:Math.min(.09,(now-previous)/1000)
    previous=now
    wait+=elapsed
    if(wait>=.032){
      const step=wait
      wait=0
      time+=step*.76
      if(hold>0){
        hold-=step
        if(hold<=0 && drag===null)goal=0
      }
      amount=blend(amount,goal,1-Math.exp(-step*(goal?2.0:1.05)))
      fx=blend(fx,tx,1-Math.exp(-step*3))
      fy=blend(fy,ty,1-Math.exp(-step*2))
      if(!changing){
        rest-=step
        if(rest<=0)nextDistribution()
      }
      if(changing){
        clock+=step
        const phase=soft(clock/(destination?4.2:6.5))
        for(let k=0;k<4;k++)mix[k]=blend(origin[k],k===destination?1:0,phase)
        if(!destination&&phase===1){changing=false;rest=9}
        if(destination && clock>11.5){
          origin.set(mix)
          destination=0
          clock=0
        }
      }
      drawHills()
    }
    frame=requestAnimationFrame(tick)
  }
  function schedule(){
    cancelAnimationFrame(frame)
    previous=null;wait=0;frame=0
    if(awake&&visible&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  function point(event,press){
    if(!awake&&!press)return
    const box=hills.getBoundingClientRect()
    tx=clamp((event.clientX-box.left)/box.width)
    ty=clamp((event.clientY-box.top)/box.height)
    if(amount<.015 || !awake){fx=tx;fy=ty}
    goal=press?1:.86
    hold=press?3.3:0
    if(!awake){amount=1;drawHills()}
  }
  hills.addEventListener('pointerdown',event=>{
    if(!event.isPrimary)return
    drag=event.pointerId
    if(hills.setPointerCapture)hills.setPointerCapture(drag)
    point(event,true)
  })
  hills.addEventListener('pointermove',event=>{
    if(!event.isPrimary)return
    if(drag===event.pointerId)point(event,true)
    else if(event.pointerType==='mouse' && awake)point(event,false)
  })
  function release(event){
    if(drag!==event.pointerId)return
    drag=null
    hold=2.5
  }
  hills.addEventListener('pointerup',release)
  hills.addEventListener('pointercancel',release)
  hills.addEventListener('lostpointercapture',release)
  hills.addEventListener('pointerleave',()=>{if(drag===null && hold<=0)goal=0})
  reduced.addEventListener('change',()=>{
    awake=!reduced.matches
    goal=0;hold=0
    schedule()
  })
  document.addEventListener('visibilitychange',schedule)
  if(typeof IntersectionObserver!=='undefined'){
    const watcher = new IntersectionObserver(entries=>{
      visible=entries[0].isIntersecting
      schedule()
    })
    watcher.observe(hills)
  }
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(resizeHills).observe(hills)
  else window.addEventListener('resize',resizeHills)
  resizeHills();schedule()

})();
