import {width,dt} from './engine.js';
import {rect,disc,marble,mechanism} from './art.js';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

export function draw(canvas,race,ranking,countdown,paused,delta){
  const scale=Math.min(devicePixelRatio||1,2),w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  }
  const {finish,sections}=race.course,active=ranking.slice(race.order.length);
  const all=race.mode==='all',last=race.mode==='last'||(race.mode==='auto'&&race.tail);
  const favorite=active.find(b=>b.id===race.favorite);
  const lead=favorite??(last?active.at(-1):active[0]);
  const group=active.filter(b=>Math.abs(b.y-lead.y)<320);
  const center=group.reduce((sum,b)=>sum+b.y,0)/group.length;
  const target=race.mode==='auto'?lead.y*.55+center*.45:lead.y;
  const spread=group[0].y-group.at(-1).y;
  const close=finish-lead.y<290;
  const desired=close||favorite?1:1-.14*Math.min(1,spread/300);
  race.zoom=(race.zoom??1)+(desired-(race.zoom??1))*(1-Math.exp(-delta*3));
  // Fold the overview into columns so long tracks remain legible.
  const cols=all?Math.max(1,Math.round(Math.sqrt((finish+90)*w/(width*h)))):1;
  const span=(finish+90)/cols;
  const zoom=all?Math.min(w/(width*cols),h/span):Math.min(w/width,h/365)*race.zoom;
  const c=canvas.getContext('2d'),height=h/zoom;
  const goal=clamp(target-height*(close?.54:.42),0,Math.max(0,finish+82-height));
  if(!all){
    const follow=(race.camera||0)+(goal-(race.camera||0))*(1-Math.exp(-delta*8));
    race.camera=clamp(follow,Math.max(0,lead.y-height*.82),Math.max(0,lead.y-height*.12));
  }
  race.targets=[];
  c.setTransform(scale,0,0,scale,0,0);
  c.fillStyle='#e5deed';c.fillRect(0,0,w,h);
  c.translate((w-width*cols*zoom)/2,all?(h-span*zoom)/2:0);c.scale(zoom,zoom);
  c.textAlign='center';c.textBaseline='middle';
  for(let col=0;col<cols;col++){
    const top=all?col*span:race.camera,bottom=top+(all?span:height);
    c.save();c.translate(col*width,-top);
    c.beginPath();c.rect(0,top,width,bottom-top);c.clip();
    c.fillStyle='#faf5ea';c.fillRect(0,top,width,bottom-top);
    for(const x of [0,355])rect(c,x,top,5,height,0,'#d9cbe1');
    for(const section of sections){
      if(section.bottom<top||section.top>bottom)continue;
      for(const o of section.items){
        if(!o.size&&(!o.pin||o.r<14))continue;
        c.save();
        c.strokeStyle='#b9a4cd55';c.lineWidth=1.3;c.beginPath();
        c.arc(o.cx??o.x,o.cy??o.y,(o.size||o.r)+6,0,7);c.stroke();c.restore();
      }
      for(const o of section.items)mechanism(c,o);
    }
    c.fillStyle='#8875ac';c.font='bold 13px sans-serif';c.fillText('S T A R T',180,138);
    const gate=180*Math.max(0,1-race.ticks*dt/.17);
    if(gate)for(const x of [0,360-gate])rect(c,x,95,gate,11,5,'#9883da');
    for(let i=0;i<36;i++)for(let j=0;j<2;j++){
      c.fillStyle=(i+j)%2?'#fff':'#534670';c.fillRect(i*10,finish+j*10-10,10,10);
    }
    c.fillStyle='#654ab7';c.font='900 22px sans-serif';c.fillText('FINISH',180,finish+36);
    const labels=[];
    for(const b of [lead,...active.filter(b=>b!==lead)]){
      if(b.y<top-12||b.y>bottom+12)continue;
      race.targets.push({id:b.id,x:(w-width*cols*zoom)/2+(col*width+b.x)*zoom,
        y:(all?(h-span*zoom)/2:0)+(b.y-top)*zoom});
      if(b===favorite){
        disc(c,b.x,b.y,16,'#f7bb42');disc(c,b.x,b.y,14,'#fff9ed');
      }
      marble(c,b,all);if(all)continue;
      c.font='bold 12px sans-serif';
      const chars=Array.from(b.name),name=chars.length>6?chars.slice(0,5).join('')+'…':b.name;
      const size=c.measureText(name).width+12,x=clamp(b.x,size/2,width-size/2);
      for(const dy of [-23,23,-43,43]){
        const y=b.y+dy;
        if(y<top+10||y>bottom-10||labels.some(l=>Math.abs(y-l.y)<19&&Math.abs(x-l.x)<(size+l.size)/2)
          ||active.some(a=>Math.abs(a.y-y)<20&&Math.abs(a.x-x)<size/2+10))continue;
        labels.push({x,y,size});rect(c,x-size/2,y-9,size,18,7,b===favorite?'#905414':b===lead?'#6049b3':'#ffffffed');
        c.fillStyle=b===lead?'white':'#40365c';c.fillText(name,x,y);break;
      }
    }
    c.restore();
  }
  const message=paused?'일시정지':countdown>0?Math.ceil(countdown):race.ticks*dt<.48?'출발!':'';
  if(message){
    c.setTransform(scale,0,0,scale,w*scale/2,h*scale/2);
    c.font='900 '+(paused?22:46)+'px sans-serif';
    rect(c,-68,-40,136,80,30,'#fffdf8ed');c.fillStyle='#6550b9';c.fillText(message,0,2);
  }
}
