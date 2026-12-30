import {picker} from './picker.js';
import {themes} from './course.js';
import {createEditor} from '../editor.js';
import {tone,unlock} from '../sound.js';
import {createRace,dt,step,standings,award} from './engine.js';
import {icon} from './art.js';
import {draw} from './view.js';

const $=id=>document.getElementById(id);
export function init(){
  const course=picker($('maps')),arena=$('arena'),expand=$('expand');
  expand.hidden=!(document.fullscreenEnabled&&arena.requestFullscreen);
  expand.onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await arena.requestFullscreen();}
    catch{expand.hidden=true;}
  };
  $('camera').onchange=()=>{if(race){race.favorite=null;race.mode=$('camera').value;$('camera').querySelector('[value=cheer]').disabled=true;paint(0,performance.now());}};
  let names=['',''],invalid=false, race,rule,frame,previous,carry,countdown,paused;
  let lastNoise=0,lastBoard=0,lastOrder='';
  const method=$('method'),amount=$('amount'),prizes=$('prizes'),canvas=$('track');
  function cheer(id){
    if(!race||race.balls.find(b=>b.id===id)?.time)return;
    if(race.favorite==null)race.previousMode=race.mode;
    race.favorite=race.favorite===id?null:id;
    const selected=race.favorite!=null;
    $('camera').querySelector('[value=cheer]').disabled=!selected;
    $('camera').value=race.mode=selected?'cheer':race.previousMode;
    lastBoard=0;paint(0,performance.now());
  }
  canvas.onclick=e=>{
    if(!race)return;
    const box=canvas.getBoundingClientRect();
    const x=e.clientX-box.left-canvas.clientLeft,y=e.clientY-box.top-canvas.clientTop;
    let nearest,distance=22;
    for(const p of race.targets||[]){
      const d=Math.hypot(p.x-x,p.y-y);
      if(d<distance){nearest=p;distance=d;}
    }
    if(nearest)cheer(nearest.id);
  };
  const editor=createEditor('racers','참가자',(next,action)=>{
    invalid=next.length>20;
    if(invalid)editor.draft(action.raw,'최대 20명까지 참가할 수 있어요.');
    else{
      while(next.length<2)next.push('');
      const changed=next.length!==names.length;
      names=next;
      editor.set(names,{keepFocus:action.kind==='edit',raw:action.raw});
      if(changed)options();
      if(action.kind==='add'||action.kind==='paste')editor.focus(action.index);
    }
    validate();
  });
  function validate(){
    const ready=!invalid&&names.every(n=>n.trim())&&(method.value==='custom'
      ?[...prizes.querySelectorAll('input')].some(el=>el.value.trim()):$('prize').value.trim());
    $('race-go').disabled=!ready;
    $('racers-count').textContent=names.length+'명';
    $('race-note').textContent=invalid?'참가자는 최대 20명이에요.':ready?'경기 중 구슬을 누르면 따라가며 응원해요.':'이름과 당첨 결과를 입력해주세요.';
  }
  function options(){
    const n=names.length,value=Math.min(n,Number(amount.value)||1);
    amount.replaceChildren(...names.map((_,i)=>new Option(String(i+1),i+1)));
    amount.value=value;
    while(prizes.children.length>n)prizes.lastChild.remove();
    while(prizes.children.length<n){
      const label=document.createElement('label'),input=document.createElement('input');
      label.textContent=(prizes.children.length+1)+'위';
      input.placeholder='통과';input.oninput=validate;
      label.append(input);prizes.append(label);
    }
  }
  function change(){
    $('amount-label').hidden=['first','last','custom'].includes(method.value);
    $('amount-label').firstChild.textContent=method.value==='exact'?'당첨 순위':'당첨 인원';
    $('prize-label').hidden=method.value==='custom';
    prizes.hidden=method.value!=='custom';validate();
  }
  editor.set(names);options();change();method.onchange=change;$('prize').oninput=validate;
  function show(id){
    for(const section of ['prepare','arena','podium'])$(section).hidden=id!==section;
    document.body.classList.toggle('racing',id==='arena');
    window.scrollTo(0,0);
  }
  function stop(){
    if($('camera').value==='cheer')$('camera').value='first';
    $('camera').querySelector('[value=cheer]').disabled=true;
    cancelAnimationFrame(frame);race=null;
    if(document.fullscreenElement===arena)document.exitFullscreen().catch(()=>{});
    canvas.width=canvas.height=1;
    $('live').replaceChildren();
  }
  function row(b,i,result){
    const el=document.createElement('div'),number=document.createElement('img'),rank=document.createElement('small'),name=document.createElement('span'),end=document.createElement('strong');
    number.src=icon(b);number.alt=(b.id+1)+'번';number.className='race-orb';
    rank.textContent=(i+1)+'위';
    if(!result&&race.favorite===b.id)el.className='favorite';
    name.textContent=b.name;name.title=b.name;
    end.textContent=result??(b.time?'도착':'진행');
    if(!result && b.time)end.title=b.time.toFixed(2)+'초';
    el.append(rank,number,name,end);
    return el;
  }
  function finish(){
    const winners=[],places=[];
    race.order.forEach((b,i)=>{
      const result=award(rule,i+1,names.length);
      const el=row(b,i,result||'통과');
      if(result){el.className='won';winners.push(el.cloneNode(true));}
      places.push(el);
    });
    $('race-record').textContent=themes[race.map][0]+' · 첫 도착 '+race.order[0].time.toFixed(2)+'초 · 마지막 '+race.order.at(-1).time.toFixed(2)+'초';
    $('race-seed').textContent='코스 시드 '+race.seed;
    $('winners').replaceChildren(...winners);$('places').replaceChildren(...places);
    $('podium').querySelector('h2').textContent='오늘의 당첨자';
    stop();show('podium');$('podium').querySelector('h2').focus();tone('raceFinish');
  }
  function paint(delta,now){
    const ranking=standings(race);
    if(race.favorite!=null&&race.order.some(b=>b.id===race.favorite)){
      race.favorite=null;$('camera').value=race.mode=race.previousMode;
      $('camera').querySelector('[value=cheer]').disabled=true;
    }
    draw(canvas,race,ranking,countdown,paused,delta);
    if(now-lastBoard<300&&lastBoard)return;
    lastBoard=now;
    const first=ranking[race.mode==='first'?race.order.length:0];
    $('leader').textContent=countdown>0?'출발 준비':(first.time?'1위 ':'선두 ')+(first.id+1)+'번 '+first.name;
    if(race.favorite!=null)$('leader').textContent='응원 중 · '+(race.favorite+1)+'번 '+names[race.favorite];
    $('elapsed').textContent=(race.ticks*dt).toFixed(1)+'초';
    $('arrived').textContent='도착 '+race.order.length+'/'+ranking.length;
    const order=race.order.length+'|'+race.favorite+'|'+ranking.map(b=>b.id).join(',');
    if(lastOrder===order)return;
    lastOrder=order;
    const live=$('live'),left=live.scrollLeft,top=live.scrollTop;
    live.replaceChildren(...ranking.map((b,i)=>row(b,i)));
    live.scrollLeft=left;live.scrollTop=top;
  }
  function tick(now){
    if(!race||paused)return;
    const delta=Math.min(.1,Math.max(0,(now-previous)/1000));previous=now;
    if(countdown>0){
      const before=Math.ceil(countdown);countdown-=delta;
      if(Math.ceil(countdown)!==before)tone(countdown<=0?'start':'count');
    }else{
      carry+=delta*Number($('speed').value);
      while(carry>=dt){
        const noise=step(race);carry-=dt;
        if(race.order.length===race.balls.length){finish();return;}
        if(race.ticks*dt>race.seconds*3+15){
          stop();show('prepare');$('race-note').textContent='구슬이 멈춰 경기를 중단했어요. 다시 시작해주세요.';return;
        }
        if(noise&&(now-lastNoise>185 || (noise==='arrive'&&now-lastNoise>90))){tone(noise);lastNoise=now;}
      }
    }
    paint(delta,now);frame=requestAnimationFrame(tick);
  }
  function resume(){
    paused=false;$('pause-race').textContent='일시정지';
    previous=performance.now();frame=requestAnimationFrame(tick);
  }
  function pause(){
    if(!race||paused)return;
    paused=true;cancelAnimationFrame(frame);$('pause-race').textContent='계속하기';
    paint(0,performance.now());
  }
  function start(){
    if(race||$('race-go').disabled)return;
    unlock('count');
    rule={mode:method.value,n:Number(amount.value),label:$('prize').value.trim(),
      labels:[...prizes.querySelectorAll('input')].map(input=>input.value.trim())};
    race=createRace(names.map(n=>n.trim()),crypto.getRandomValues(new Uint32Array(1))[0],course(),Number($('duration').value));
    race.mode=$('camera').value='first';
    race.tail=['last','bottom'].includes(rule.mode);
    canvas.setAttribute('aria-label',themes[race.map][0]);
    canvas.title='구슬을 눌러 응원해 보세요';
    $('race-map').textContent=themes[race.map][0];
    lastOrder='';
    countdown=3;carry=lastBoard=lastNoise=0;
    show('arena');resume();
  }
  $('race-go').onclick=$('again').onclick=start;
  $('pause-race').onclick=()=>paused?resume():pause();
  $('revise').onclick=$('quit-race').onclick=()=>{stop();show('prepare');};
  $('fresh').onclick=()=>{
    course.reset();
    names=['',''];invalid=false;editor.clear();editor.set(names);prizes.replaceChildren();
    method.value='first';amount.value='1';$('prize').value='당번';options();change();show('prepare');
  };
  new ResizeObserver(()=>{
    if(paused&&race&&canvas.clientWidth)paint(0,performance.now());
  }).observe(canvas);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  return {pause};
}
