import {themes,buildCourse} from './course.js';
import {mechanism} from './art.js';
export function picker(root){
  const mix=themes.length-1;
  let selected=String(mix);
  const list=[...themes,['랜덤 맵']];
  for(const i of [mix,...themes.slice(0,mix).map((_,index)=>index),themes.length]){
    const [name]=list[i];
    const button=document.createElement('button'),canvas=document.createElement('canvas');
    canvas.width=300;canvas.height=156;
    const c=canvas.getContext('2d');
    c.translate(60,21);c.scale(.5,.5);
    if(i===themes.length){
      c.fillStyle='#7864be';c.font='900 110px sans-serif';c.fillText('?',147,140);
    }else{
      const section=buildCourse(()=>i===9?.72:i===10?.24:.02,i,15,2).sections[0];
      c.translate(0,-section.y);
      for(const o of section.items)mechanism(c,o);
    }
    button.append(canvas,name);button.setAttribute('aria-pressed',String(i===mix));
    button.onclick=()=>{
      for(const other of root.children)other.setAttribute('aria-pressed',String(other===button));
      selected=i===themes.length?'random':String(i);
      button.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'});
    };
    root.append(button);
  }
  for(const [id,by] of [['prev-map',-1],['next-map',1]]){
    document.getElementById(id).onclick=()=>root.scrollBy({left:by*root.clientWidth*.85,behavior:'smooth'});
  }
  const current=()=>selected;
  current.reset=()=>{
    selected=String(mix);
    for(const button of root.children)button.setAttribute('aria-pressed',String(button===root.firstElementChild));
    root.scrollLeft=0;
  };
  return current;
}
