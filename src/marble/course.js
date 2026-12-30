export const themes=[
 ['데굴데굴','slide zig slope slide zig'],
 ['빙글빙글','mill twins rotor mill twins'],
 ['통통통','pins bumper pins spring bumper'],
 ['빙빙탈출','funnel orbit neck funnel neck'],
 ['길을 찾아라','fork merge fork slalom merge'],
 ['우당탕탕','spring rocker jump shuttle rocker'],
 ['우주 대작전','planet orbit twins planet bumper'],
 ['구슬 놀이공원','fast slide jump fast rocker'],
 ['구슬 공장','door shuttle piston door shuttle'],
 ['대혼돈 레이스','mill fork pins jump door bumper twins orbit rocker funnel slide fast'],
 ['랜덤 믹스','']
];
// [hub x, maximum reach]. Reserve a marble diameter between swept discs.
export const layouts=[
 [[180,113]], [[98,62],[262,62]], [[129,90],[296,36]],
 [[53,33],[180,54],[307,33]], [[57,40],[180,40],[303,40]]
];
function wheels({arm,pin,rail,range,pattern,kind}){
  const row=layouts[pattern];
  const offset=range(-1,1)*(pattern===0?29:5);
  const direction=range(0,1)<.5?1:-1;
  row.forEach(([center,max],j)=>{
    const size=pattern===0&&range(0,1)<.5?range(120,132):range(.89,1)*max;
    const x=center+offset*(size>115?.38:1)+range(-2,2);
    const y=pattern===0?range(81,92):pattern===2&&j===0?64:range(39,104);
    const rate=direction*(j%2?-1:1)*range(155,207)/Math.max(45,size);
    const phase=range(0,Math.PI);
    arm(x,y,size,rate,phase);
    if((j===0&&kind==='mill')||range(0,1)<.32)arm(x,y,size,rate,phase+Math.PI/2);
  });
  if(pattern===0){
    // Side deflectors stay beyond the rotor's swept circle.
    rail(0,218,range(55,81),range(43,58));rail(360,228,-range(52,78),range(37,52));
  }else if(kind==='twins'){
    pin(range(146,205),238,range(19,31),.91);
    pin(47,230,range(13,21),.84);pin(312,234,range(13,21),.87);
  }else{
    rail(0,215,range(99,159),range(38,66));
    rail(360,209,-range(93,134),range(40,61));
  }
}
// Funnel lips briefly close to less than one ball width, then release a pack.
// All motion depends only on course time. The two ends never intersect.
function pulse({rail,range,pin,kind}){
  const center=range(141,219),hz=range(1.28,1.51);
  rail(-35,0,center-7,83,{slide:34,hz});
  rail(395,0,center-353,83,{slide:-34,hz});
  if(kind==='rebound'){
    pin(center+range(-29,29),191,range(22,32),1.08);
    pin(center>180?65:295,213,20,.92);
    pin(center>180?292:68,263,range(17,23),1.04);
  }else{
    const pivot=center+range(-18,18);
    rail(pivot-78,179,78,-34,{elastic:.84});
    rail(pivot,145,94,67,{elastic:.84});
    pin(pivot-59,250,range(17,23),1.035);
  }
}
export const modules={
 pulse,rebound:pulse,
 slope:({rail,range})=>{rail(0,0,range(166,222),range(83,111));rail(360,133,-range(149,191),range(78,104));},
 zig:({rail,range})=>{
   rail(0,0,range(155,195),range(62,80));rail(360,97,-range(162,198),range(61,79));rail(0,190,range(133,177),range(54,71));
 },
 slide:({rail,range})=>{
   const step=range(20,26),bend=range(66,91);
   let y=0;
   for(let i=1;i<=10;i++){
     const u=i/10,h=bend*(1-(1-u)**2)+(132-bend)*u;
     rail((i-1)*step,y,step,h-y,{curve:true});y=h;
   }
   rail(360,159,-range(125,177),range(62,83),{exit:true});
 },
 pins:({pin,range})=>{
   for(let j=0;j<5;j++){
     const count=j%2===0?6:5;
     // Leave at least 28 world units clear at both walls for a 22-unit marble.
     const gap=count===5?range(56,61):range(51,52);
     const left=180-(count-1)*gap/2+range(-3,3);
     for(let k=0;k<count;k++)pin(left+k*gap,j*54+range(-2,2),range(7,10),range(.78,.85));
   }
 },
 bumper:({pin,range})=>{
   for(let j=0;j<3;j++){
     const pair=j%2===1;
     const centers=pair?[101,259]:[62,180,298];
     const large=Math.floor(range(0,centers.length));
     centers.forEach((x,k)=>pin(x+range(-8,8),j*113+range(-6,6),k===large?range(30,34):range(17,27),range(.95,1.055)));
   }
 },
 mill:wheels,rotor:wheels,twins:wheels,
 door:({rail,range})=>{
   const shift=range(-25,25),gap=range(64,83),slide=range(8,13),hz=range(2,3.7);
   rail(-32,0,212+shift-gap/2,65,{slide,hz});rail(392,0,-212+shift+gap/2,65,{slide:-slide,hz});
   rail(107,132,range(124,156),range(26,44),{slide:range(42,60),lift:9});
 },
 shuttle:({rail,range})=>{
   rail(78,0,range(165,204),range(32,57),{slide:range(34,44),lift:19});
   rail(282,149,-range(165,204),range(32,57),{slide:-range(34,44),lift:-19});
 },
 piston:({rail,range})=>{
   const slide=range(20,31);
   rail(73,0,0,range(65,97),{slide});rail(287,0,0,range(65,97),{slide:-slide});
   rail(85,170,range(178,231),42,{lift:18,hz:range(5,8),elastic:.73});
 },
 spring:({pin,rail,range})=>{
   for(const x of [68,180,292])pin(x,range(0,26),range(17,32),range(1.03,1.1));
   rail(0,115,range(136,172),62,{elastic:range(.82,.97),lift:10,hz:6});
   pin(258,199,range(20,36),1.04);
 },
 funnel:({rail,range})=>{
   for(const [h,x] of [[0,range(111,177)],[139,range(191,252)]]){
     const half=range(28,46),d=range(72,94);
     rail(0,h,x-half,d);rail(360,h,x+half-360,d);
   }
 },
 orbit:({pin,rail,range})=>{
   pin(155,44,range(39,61),.87);rail(360,0,-range(83,106),94);
   pin(267,183,range(29,49),.93);rail(0,134,range(107,142),76);
 },
 fork:({rail,range})=>{
   const x=range(146,190);
   rail(x,0,range(56,91)-x,range(74,108));rail(x,0,range(253,305)-x,range(46,72));
   rail(x,0,0,range(139,191));rail(360,124,-range(82,122),63);rail(0,172,range(61,104),39);
 },
 neck:({rail,range})=>{
   const x=range(134,215),half=range(26,40),h=range(40,66);
   rail(0,0,x-half,79);rail(360,0,x+half-360,79);
   for(const wall of [x-half,x+half])rail(wall,79,0,h);
   rail(360,184,-range(192,250),range(42,66));
 },
 jump:({rail,range})=>{
   rail(0,0,range(141,187),range(76,92),{elastic:range(.83,.99),lift:14,hz:5});
   rail(360,157,-range(130,183),range(68,85),{elastic:range(.81,.96),lift:-12,hz:6});
 },
 fast:({rail,pin,range})=>{rail(0,0,range(174,210),range(139,180),{boost:true});pin(276,205,range(26,39),1.02);rail(360,0,-range(67,106),93);},
 rocker:({arm,range})=>{arm(164,38,range(102,122),2.35,0,true);arm(196,191,range(102,122),-2.65,1,true);},
 merge:({rail,pin,range})=>{
   const x=range(159,201);
   rail(0,5,x-47,101);rail(360,5,x-313,101);rail(x,-18,0,78);
   pin(x,171,range(16,35),.9);
 },
 slalom:({pin,range})=>{pin(97,0,range(32,52),.78);pin(241,98,range(36,58),.81);pin(108,208,range(30,52),.84);},
 planet:({pin,range})=>{
   pin(180,45,range(42,66),.94);pin(42,6,range(10,18),.89);pin(318,12,range(11,19),.88);
   pin(76,182,range(24,42),.97);pin(282,190,range(27,45),.96);pin(177,215,range(11,22),.86);
 }
};
export function move(o,time){
  const t=time*o.rate+o.phase;
  if(o.size){
    const a=o.rock ? .48*Math.sin(t):t;
    o.omega=o.rock ? .48*o.rate*Math.cos(t):o.rate;
    o.dx=2*o.size*Math.cos(a);o.dy=2*o.size*Math.sin(a);
    o.x=o.cx-o.dx/2;o.y=o.cy-o.dy/2;
  }else{
    // A cam profile gives a short open phase, followed by a smooth close.
    const cam=o.kind==='pulse'||o.kind==='rebound';
    const u=(1-Math.sin(t))/2;
    const displacement=cam?1-2*u**3:Math.sin(t);
    const velocity=o.rate*Math.cos(t)*(cam?3*u**2:1);
    o.x=o.base+o.slide*displacement;o.y=o.home+o.lift*displacement;
    o.vx=o.slide*velocity;o.vy=o.lift*velocity;
  }
}
// Use swept bounds, including the next module, so a guide never pinches a moving part.
function guideEdges(sections,range){
  for(const sign of [1,-1]){
    const wall=sign===1?0:360;
    const distance=x=>(x-wall)*sign;
    const spans=[];
    for(const s of sections)for(const o of s.items){
      if(o.guide)continue;
      const reach=o.size?o.size+o.r:o.r;
      const vertical=o.rock?o.size*Math.sin(.48)+o.r:reach;
      const near=o.size?distance(o.cx)-reach:o.pin?distance(o.x)-reach:
        Math.min(distance(o.base),distance(o.base+o.dx))-Math.abs(o.slide)-reach;
      if(near>102)continue;
      const top=o.size?o.cy-vertical:o.pin?o.y-reach:o.home+Math.min(0,o.dy)-Math.abs(o.lift)-reach;
      const bottom=o.size?o.cy+vertical:o.pin?o.y+reach:o.home+Math.max(0,o.dy)+Math.abs(o.lift)+reach;
      spans.push({top,bottom,blocked:near<=10&&!o.size});
    }
    spans.sort((a,b)=>a.top-b.top);
    spans.push({top:sections.at(-1).end,bottom:Infinity,blocked:true});
    let floor=133,last=0;
    for(const span of spans){
      const gap=span.top-floor;
      if(gap>=94&&span.top-last>305){
        const h=floor+range(0,gap-94)+47;
        const s=sections.find(s=>s.end>h);
        const add=o=>s.items.push({...o,kind:s.kind,guide:true});
        const form=range(0,1);
        if(form<.26){
          add({pin:true,x:wall-sign*5,y:h,r:range(19,25),elastic:range(.72,.94)});
        }else{
          const length=range(43,66),rise=range(25,36);
          const steps=form<.69?1:4;
          let prev=0;
          for(let i=1;i<=steps;i++){
            const u=i/steps,next=rise*(1.6*u-.6*u*u);
            const dx=sign*length/steps,dy=next-prev;
            add({x:wall+dx*(i-1),y:h-rise/2+prev,dx,dy,r:6,len2:dx*dx+dy*dy,elastic:.48,curve:steps>1});
            prev=next;
          }
        }
        last=h;
      }
      floor=Math.max(floor,span.bottom);
      if(span.blocked)last=Math.max(last,span.top);
    }
  }
}
const contests=[
 ['pulse','rocker','rebound'], ['rebound','mill','pulse'], ['rebound','pins','pulse'],
 ['pulse','orbit','rebound'], ['pulse','fork','rebound'], ['rebound','spring','pulse'],
 ['rebound','planet','pulse'], ['pulse','jump','rebound'], ['pulse','piston','rebound'],
 ['rebound','twins','pulse'], ['pulse','bumper','rebound']
];
const pace=[2.92,2.95,3.55,2.42,1.84,3.16,2.86,2.82,2.5,2.93,2.75];
export function buildCourse(random,map,seconds,n){
  const mixed=map===10,pool=themes[map][1].split(' '),sections=[],moving=[],buckets=[];
  const patterns=[],range=(a,b)=>a+(b-a)*random();
  let y=236,side=random()<.5,bag=[];
  const count=Math.max(5,Math.round((seconds-2-n*.29)/(pace[map]*.72+.28*3.55)));
  const contestsForMap=contests[map];
  const offset=Math.floor(range(0,3));
  const [split,throat]=mixed&&count<=7&&random()<.5?['neck','fork']:['fork','neck'];
  const lastOpen=count<=7?3:count-2-Number((count-2)%3===1);
  for(let i=0;i<count;i++){
    if(!bag.length)bag=mixed?[...Object.keys(modules).filter(k=>modules[k]!==pulse),'mill','rotor','twins']:[...pool];
    // A mix always includes a split and a bottleneck, even on short courses.
    const forced=mixed&&i===2&&!sections.some(s=>s.kind===split)?split:
      mixed&&i===4&&!sections.some(s=>s.kind===throat)?throat:null;
    // Keep the split and neck, and reserve the last ordinary slot for a wheel
    // when the shuffled mix has not drawn one yet.
    const needWheel=mixed&&i===lastOpen&&!sections.some(s=>s.pattern!==undefined);
    const choices=needWheel?bag.filter(k=>modules[k]===wheels):bag;
    const choice=forced??choices[Math.floor(random()*choices.length)];
    const index=bag.indexOf(choice);
    const finale=i===count-1;
    const challenge=finale||(i>=Math.floor(count*.24)&&i%3===1);
    const closing=mixed?contestsForMap[offset%2*2]:contestsForMap[0];
    const contest=finale?closing:contestsForMap[(offset+Math.floor(i/3))%3];
    const kind=forced?bag.splice(index,1)[0]:challenge?contest:bag.splice(index,1)[0];
    const items=[];
    const phase=random()*Math.PI*2,sign=side?-1:1,X=x=>side?360-x:x;
    const speed=(.91+.18*random())*(random()<.5?-1:1),stretch=.96+.08*random();
    function rail(x,h,dx,dy,extra={}){
      dy*=stretch;
      const o={kind,x:X(x),base:X(x),y:y+h*stretch,home:y+h*stretch,dx:sign*dx,dy,
        len2:dx*dx+dy*dy,r:6,phase,slide:0,lift:0,...extra};
      if(o.slide||o.lift)o.rate=(o.hz||2.6)*speed;
      items.push(o);
      if(o.rate){moving.push(o);move(o,0);}
    }
    function arm(x,h,size,rate,offset=0,rock=false){
      rail(x,h,size*2,0,{size,cx:X(x),cy:y+h*stretch,phase:phase+offset,rate:rate*sign*speed,rock,elastic:rock?.72:.81});
    }
    function pin(x,h,r,elastic){
      // Free-standing bumpers leave a rolling lane; attached guides have no gap.
      const center=Math.max(r+35,Math.min(360-r-35,x));
      items.push({kind,x:X(center),y:y+h*stretch,r,elastic,pin:true});
    }
    let pattern;
    if(modules[kind]===wheels){
      if(!patterns.length)patterns.push(0,1,2,3,4);
      pattern=patterns.splice(Math.floor(random()*patterns.length),1)[0];
    }
    modules[kind]({rail,arm,pin,range,pattern,kind});
    // Even a following rotor at full extension needs room for a marble.
    const bottom=Math.max(...items.map(o=>o.size?o.cy+o.size+6:o.pin?o.y+o.r:o.home+Math.abs(o.lift)+Math.max(0,o.dy)+6));
    const end=Math.max(y+305,bottom+107)+random()*17;
    sections.push({kind,y,end,items,pattern});

    y=end;side=!side;
  }
  guideEdges(sections,range);
  for(const section of sections){
    const {y,end,items}=section;
    // Junction guides may extend outside the original module. Use the same
    // conservative bounds for drawing and collision lookup, including ball radius.
    section.top=y-90;
    section.bottom=end;
    for(const o of items)if(o.guide){
      section.top=Math.min(section.top,o.y-o.r-11);
      section.bottom=Math.max(section.bottom,o.y+(o.dy||0)+o.r+11);
    }
    for(let k=Math.floor(section.top/128);k<=Math.floor(section.bottom/128);k++)(buckets[k]??=[]).push(...items);
  }
  return {sections,moving,buckets,finish:y+24};
}