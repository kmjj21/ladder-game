const $=id=>document.getElementById(id);
let race;
async function select(marble){
  if($('game').classList.contains('is-running') || $('export-controls').getAttribute('aria-busy')==='true')return;
  if(marble && !race){
    $('race-tab').disabled=true;
    try { race=(await import('./marble/game.js')).init(); }
    finally { $('race-tab').disabled=false; }
  }
  if(!marble)race?.pause();
  document.title=marble?'구슬 레이스 · LADDER CLUB':'사다리 타기 · 오늘은 누가 걸릴까?';
  $('ladder-main').hidden=marble;
  $('marble').hidden=!marble;
  $('ladder-tab').setAttribute('aria-pressed',String(!marble));
  $('race-tab').setAttribute('aria-pressed',String(marble));
  document.body.classList.toggle('marbles',marble);
  document.querySelector('.brand').childNodes[1].textContent=marble?' 구슬 레이스':' 사다리 타기';
  window.scrollTo(0,0);
  if(!marble)window.dispatchEvent(new Event('resize'));
}
$('race-tab').onclick=()=>select(true);
$('ladder-tab').onclick=()=>select(false);
new MutationObserver(()=>{
  $('race-tab').disabled=$('game').classList.contains('is-running') || $('export-controls').getAttribute('aria-busy')==='true';
}).observe($('game'),{subtree:true,attributes:true,attributeFilter:['aria-busy','class']});
