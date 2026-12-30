export function rect(c,x,y,w,h,r,color){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
export function disc(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
export function mechanism(c,o){
  const {x,y,r,dx,dy}=o;
  const spring=o.elastic>.8,wood=o.exit||spring;
  const base=wood?'#c39870':'#9388bb',top=wood?'#f0cfaa':'#cfc6ef';
  if(o.pin){
    disc(c,x,y+3,r,base);disc(c,x,y,r,top);
    disc(c,x,y,r*.78,'#fff9ed');disc(c,x,y,r*.6,top);
    if(r>15){
      disc(c,x,y,r*.31,base);
      disc(c,x-1,y-1,r*.24,'#fff9ed');
    }
    return;
  }
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
  const len=Math.sqrt(o.len2);
  rect(c,-r,3-r,len+2*r,2*r,r,base);
  rect(c,-r,-r,len+2*r,2*r,r,top);
  rect(c,0,-r+1,len,2,1,'#ffffff99');
  if(o.exit||o.boost||spring){
    for(let i=18;i<len-10;i+=o.boost?14:36){
      c.strokeStyle='#ac805c';c.lineWidth=1.7;c.beginPath();
      c.moveTo(i,-3);c.lineTo(i+4,0);c.lineTo(i,3);c.stroke();
    }
  }
  if(o.lift||o.slide){
    rect(c,len/2-10,-4,20,8,4,base);
    for(const j of [-5,0,5])disc(c,len/2+j,0,1.4,'#fff9ed');
  }
  if(len>40)for(const i of [0,len]){
    disc(c,i,0,3.4,base);disc(c,i,-.5,2,'#fff8ea');
  }
  if(o.size){
    disc(c,len/2,0,11,'#766aa3');disc(c,len/2,-1,9,'#fdf6ea');
    rect(c,len/2-5,-2,10,2,1,'#ba9e7d');
  }
  c.restore();
}
export function marble(c,b,small=false){
  c.save();c.translate(b.x,b.y);
  if(small){disc(c,0,0,11,b.color);c.restore();return;}
  glass(c,b);
  c.restore();
}
// A shared 22-unit drawing for both live physics and the results.
function glass(c,b){
  const g=c.createRadialGradient(-3,-5,0,0,0,11);
  g.addColorStop(0,b.color);g.addColorStop(.64,b.color);g.addColorStop(1,'#48415e');
  disc(c,0,0,11,g);
  const light=c.createLinearGradient(0,-11,0,11);
  light.addColorStop(0,'#ffffff9c');light.addColorStop(.39,'#ffffff00');
  light.addColorStop(.64,'#1f12382a');light.addColorStop(.91,b.color+'ba');
  light.addColorStop(1,'#fff7ef85');
  disc(c,0,0,10.6,light);
  c.lineWidth=1.15;c.lineCap='round';c.strokeStyle='#ffffff83';
  const start=.73+(b.angle||0);
  for(let i=0;i<1+Math.floor(b.id/5);i++){
    const a=start+i*.41;
    c.beginPath();c.arc(0,0,8.92,a,a+(b.id<5?.88:.18));c.stroke();
  }
  c.beginPath();c.ellipse(-3.3,-7.2,3.2,1.02,-.38,0,7);c.fillStyle='#ffffffbd';c.fill();
  disc(c,5.6,-5.5,.83,'#ffffffa8');
  c.font='800 '+(b.id<9?11.5:10.3)+'px Arial, sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  c.lineWidth=1.65;c.strokeStyle='#32284559';c.strokeText(b.id+1,0,.8);
  c.fillStyle='#fff';c.fillText(b.id+1,0,.8);
}
const icons=new Map();
export function icon(b){
  if(!icons.has(b.id)){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
    const c=canvas.getContext('2d');c.translate(48,48);c.scale(96/22,96/22);
    glass(c,{id:b.id,color:b.color});
    icons.set(b.id,canvas.toDataURL());
  }
  return icons.get(b.id);
}
