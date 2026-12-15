// The host verifies this file before evaluating it. No other scripts are required.
module.exports = function createLab(api) {
  const levels = api.data['levels.json'];
  const compare = api.wasm['compare.wasm'].compare;
  const bright = '#00ff00', dim = '#009900', soft = '#00cd00', black = '#000000';
  const make = (i,score) => ({
    i, score, filled:levels[i]?.start || 0, misses:0, phase:i===levels.length?'done':'edit'
  });
  function valid(s) {
    if(!s || !Number.isInteger(s.i) || s.i<0 || s.i>levels.length ||
      !Number.isInteger(s.score) || s.score<0 || s.score>s.i+(s.phase==='right'?1:0) ||
      !Number.isInteger(s.misses) || s.misses<0) return false;
    if(s.i===levels.length)return s.phase==='done';
    return ['edit','right','low','high'].includes(s.phase) &&
      Number.isInteger(s.filled) && s.filled>=0 && s.filled<=levels[s.i].n;
  }
  const initial = () => make(0,0);
  function input(s,key) {
    if(s.phase==='done') return key==='ok'?initial():s;
    if(s.phase==='right') return key==='ok'?make(s.i+1,s.score):s;
    const {a,b,n}=levels[s.i];
    if(key==='prev'||key==='next') {
      const filled=Math.max(0, Math.min(n,s.filled+(key==='next'?1:-1)));
      return {...s,filled,phase:'edit'};
    }
    if(key!=='ok')return s;
    const delta=compare(s.filled,n,a,b);
    if(delta===0) return {...s,phase:'right',score:s.score+(s.misses===0?1:0)};
    return {...s,phase:delta<0?'low':'high',misses:s.misses+1};
  }
  function draw(c,s,ui) {
    const rect=(x,y,w,h,ink=bright)=>{c.fillStyle=ink;c.fillRect(x,y,w,h);};
    const text=(value,x,y,size,ink=bright,bold=false,align='left')=>{
      c.fillStyle=ink;c.textBaseline='middle';c.textAlign=align;
      c.font=(bold?'bold ':'')+size+'px sans-serif';c.fillText(String(value),x,y);
    };
    const center=(t,y,size,ink,bold)=>text(t,240,y,size,ink,bold,'center');
    rect(0,0,480,320,black);
    for(let j=0;j<3;j++)rect(22+j*8,33-j*6,5,9+j*6,j===1?soft:bright);
    text('分数实验室',57,31,23,bright,true);
    const done=s.phase==='done', right=s.phase==='right';
    text(done?'已完成':('第 '+(s.i+1)+' / '+levels.length+' 关'),456,31,19,soft,false,'right');
    for(let j=0;j<levels.length;j++) {
      const w=440/levels.length;
      rect(22+Math.round(w*j),56,Math.floor(w)-4,4,j<s.i||j===s.i&&right?bright:dim);
      if(j===s.i&&!right)rect(22+Math.round(w*j),56,16,4);
    }
    if(done){
      center('五关全部完成',108,32,bright,true);
      center('一次答对  '+s.score+' / '+levels.length+' 关',159,24,soft);
      center('分子和分母同时乘或除以同一个',210,21);
      center('非零数，分数的大小不变。',239,21);
    } else {
      const {a,b,n,tip}=levels[s.i];
      const bar=(label,k,total,y,active)=>{
        text(label,23,y+18,24,bright,true);
        const width=332;
        for(let j=0;j<total;j++){
          const x=122+Math.round(j*width/total);
          const w=122+Math.round((j+1)*width/total)-x-3;
          rect(x,y,w,36,active?bright:soft);
          rect(x+2,y+2,w-4,32,black);
          if(j<k)rect(x+4,y+4,w-8,28,active?bright:soft);
        }
        if(active){
          const end=122+Math.round(k*width/total)-2;
          for(let j=0;j<5;j++)rect(end-j-1,y+39+j,2*j+2,1);
        }
      };
      center(right?'一样长，分数相等！':'让两排涂色部分一样长',88,23,bright,true);
      bar(a+' / '+b,a,b,113,false);
      bar(s.filled+' / '+n,s.filled,n,172,true);
      const hint=right?tip:s.phase==='low'?'还短了一点，再加几格。':
        s.phase==='high'?'涂多了，试试减少几格。':s.misses?tip:'下滑加一格，上滑减一格。';
      center(hint,243,20,right?bright:soft);
      if(right && ui.elapsed<560) {
        const t=ui.elapsed/560;
        rect(122,158,Math.round(t*329),3);
        ui.frame(50);
      }
    }
    rect(22,267,436,1,dim);
    text(done?'轻点再练一次':right?'轻点继续':'轻点确认',22,293,18);
    text(!ui.saved?'未能保存':ui.resumed?'已恢复进度':'已保存',456,293,17,soft,false,'right');
  }
  return {initial,valid,input,draw};
};
