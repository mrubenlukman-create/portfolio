
(()=>{
const W=360,H=560;
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const dpr=Math.min(window.devicePixelRatio||1,2);
cv.width=W*dpr;cv.height=H*dpr;
const endEl=document.getElementById('end');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
let cur=null,last=performance.now(),hideT=0;

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function burst(parts,x,y,col,n=10,sp=160){for(let i=0;i<n;i++){const a=rnd(0,6.28),s=rnd(sp*.3,sp);parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-40,life:rnd(.4,.8),max:.8,col,sz:rnd(2,5)})}}
function updParts(parts,dt){for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;p.vy+=500*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.life<=0)parts.splice(i,1)}}
function drawParts(parts){for(const p of parts){ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.col;ctx.fillRect(p.x,p.y,p.sz,p.sz)}ctx.globalAlpha=1}
function text(t,x,y,size,col,align='center',w=800){ctx.font=`${w} ${size}px "Segoe UI",Arial,sans-serif`;ctx.textAlign=align;ctx.fillStyle=col;ctx.fillText(t,x,y)}

/* ---------- GAME 1: SMASH TOWER (physics puzzle, TNT chain) ---------- */
function smash(S){
  const C=30,X0=215,GY=500,SX=75,SY=410,R=11,MAXP=70;
  let objs=[],parts=[],ball=null,shots=3,aim=null,t=0,over=false,touched=false,shake=0,winT=0,loseT=0,ballT=0;
  const L=["..M..","MGTG.","GGMGG","GGTGG","WGGGW"];
  L.forEach((row,i)=>{const gy=L.length-1-i;[...row].forEach((ch,c)=>{if(ch!=='.')objs.push({c,gy,type:ch,hp:ch==='W'?2:1,x:X0+c*C,py:GY-(gy+1)*C,vy:0})})});
  const at=(c,g)=>objs.some(o=>o.c===c&&o.gy===g);
  const mons=()=>objs.filter(o=>o.type==='M').length;
  function kill(o,col){const i=objs.indexOf(o);if(i<0)return;objs.splice(i,1);burst(parts,o.x+C/2,o.py+C/2,col||({G:'#9fe8ff',W:'#c98a4b',T:'#ff6a3c',M:'#7bff6a'}[o.type]),12)}
  function boom(o){const cx=o.x+C/2,cy=o.py+C/2;kill(o,'#ffb43c');shake=.35;burst(parts,cx,cy,'#ff6a3c',30,280);burst(parts,cx,cy,'#ffd23c',20,200);
    [...objs].forEach(q=>{if(Math.hypot(q.x+C/2-cx,q.py+C/2-cy)<78){if(q.type==='T')boom(q);else kill(q)}})}
  function traj(vx,vy){const pts=[];let x=SX,y=SY,a=vx,b=vy;for(let i=0;i<16;i++){a+=0;b+=900*.05;x+=a*.05;y+=b*.05;pts.push([x,y])}return pts}
  return{
    down(x,y){if(over||ball||shots<=0)return;touched=true;aim={x,y};this.move(x,y)},
    move(x,y){if(!aim)return;let dx=x-SX,dy=y-SY,d=Math.hypot(dx,dy);if(d>MAXP){dx*=MAXP/d;dy*=MAXP/d}aim={x:SX+dx,y:SY+dy}},
    up(){if(!aim)return;const dx=SX-aim.x,dy=SY-aim.y;if(Math.hypot(dx,dy)>14){shots--;ball={x:SX,y:SY,vx:dx*8.5,vy:dy*8.5};ballT=0}aim=null},
    update(dt){t+=dt;shake=Math.max(0,shake-dt);updParts(parts,dt);
      [...objs].sort((a,b)=>a.gy-b.gy).forEach(o=>{if(o.gy>0&&!at(o.c,o.gy-1))o.gy--;const tp=GY-(o.gy+1)*C;if(o.py<tp){o.vy+=1400*dt;o.py=Math.min(tp,o.py+o.vy*dt);if(o.py>=tp){o.vy=0;burst(parts,o.x+C/2,o.py+C,'#ddd',3,60)}}});
      if(ball){ballT+=dt;ball.vy+=900*dt;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
        if(ball.y>GY-R){ball.y=GY-R;ball.vy*=-.35;ball.vx*=.7}
        for(const o of [...objs]){if(!objs.includes(o))continue;const nx=clamp(ball.x,o.x,o.x+C),ny=clamp(ball.y,o.py,o.py+C);
          if(Math.hypot(ball.x-nx,ball.y-ny)<R){
            if(o.type==='T'){boom(o);ball.vx*=.6}
            else if(o.type==='W'){o.hp--;burst(parts,nx,ny,'#c98a4b',6);if(o.hp<=0)kill(o);ball.vx=-Math.abs(ball.vx)*.35;ball.vy*=.5;ball.x=o.x-R-1}
            else{kill(o);ball.vx*=.8;ball.vy*=.8}}}
        if(ball.x>W+40||ball.x<-40||ballT>4||(ball.y>=GY-R-1&&Math.abs(ball.vx)<20))ball=null}
      if(!over){if(mons()===0){winT+=dt;if(winT>.9){over=true;S.end(true,{stars:shots+1>3?3:shots+1,t:'LEVEL CLEARED!',s:'Every monster smashed. Think you can 3-star it?'})}}
        else if(shots<=0&&!ball){loseT+=dt;if(loseT>1.4){over=true;S.end(false,{t:'SO CLOSE!',s:`${mons()} monster${mons()>1?'s':''} still standing.`})}}}},
    draw(){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#59b8ff');g.addColorStop(1,'#d8f3ff');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.save();if(shake>0)ctx.translate(rnd(-5,5)*shake*3,rnd(-5,5)*shake*3);
      ctx.fillStyle='rgba(255,255,255,.8)';[[50,90],[220,60],[300,140]].forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,22,0,7);ctx.arc(x+22,y+6,18,0,7);ctx.arc(x-20,y+8,16,0,7);ctx.fill()});
      ctx.fillStyle='#5dbb4a';ctx.fillRect(0,GY,W,H-GY);ctx.fillStyle='#8a5a30';ctx.fillRect(0,GY+14,W,H);
      ctx.fillStyle='#6b4423';ctx.fillRect(SX-5,SY+10,10,GY-SY-10);
      for(const o of objs){const x=o.x,y=o.py;
        if(o.type==='G'){ctx.fillStyle='rgba(160,230,255,.85)';rr(x+1,y+1,C-2,C-2,4);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.moveTo(x+6,y+8);ctx.lineTo(x+13,y+5);ctx.stroke()}
        else if(o.type==='W'){ctx.fillStyle=o.hp>1?'#b8793a':'#9a6330';rr(x+1,y+1,C-2,C-2,3);ctx.fill();ctx.strokeStyle='#6b4423';ctx.lineWidth=2;ctx.stroke();if(o.hp<2){ctx.beginPath();ctx.moveTo(x+6,y+4);ctx.lineTo(x+16,y+16);ctx.lineTo(x+10,y+26);ctx.stroke()}}
        else if(o.type==='T'){const p=1+Math.sin(t*8)*.04;ctx.save();ctx.translate(x+C/2,y+C/2);ctx.scale(p,p);ctx.fillStyle='#e53935';rr(-C/2+1,-C/2+1,C-2,C-2,5);ctx.fill();text('TNT',0,5,11,'#fff');ctx.restore()}
        else{ctx.fillStyle='#6fe052';ctx.beginPath();ctx.arc(x+C/2,y+C/2+1,C/2-2,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x+10,y+12,5,0,7);ctx.arc(x+20,y+12,5,0,7);ctx.fill();ctx.fillStyle='#111';ctx.beginPath();ctx.arc(x+11,y+13,2.2,0,7);ctx.arc(x+21,y+13,2.2,0,7);ctx.fill()}}
      ctx.restore();
      // sling bands + ball
      const bp=aim||(ball?null:{x:SX,y:SY});
      if(bp){ctx.strokeStyle='#3a2410';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(SX-8,SY+4);ctx.lineTo(bp.x,bp.y);ctx.lineTo(SX+8,SY+4);ctx.stroke();ctx.fillStyle='#ff4d4d';ctx.beginPath();ctx.arc(bp.x,bp.y,R,0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.5)';ctx.beginPath();ctx.arc(bp.x-3,bp.y-3,3,0,7);ctx.fill()}
      if(ball){ctx.fillStyle='#ff4d4d';ctx.beginPath();ctx.arc(ball.x,ball.y,R,0,7);ctx.fill()}
      if(aim){traj((SX-aim.x)*8.5,(SY-aim.y)*8.5).forEach(([x,y],i)=>{ctx.fillStyle=`rgba(255,255,255,${.9-i*.05})`;ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill()})}
      drawParts(parts);
      if(!touched){const k=(t%1.6)/1.6,hx=SX-45*Math.min(k*1.4,1),hy=SY+20*Math.min(k*1.4,1);
        const tr=traj(45*8.5*Math.min(k*1.4,1),-20*8.5*Math.min(k*1.4,1)).slice(0,10);tr.forEach(([x,y])=>{ctx.fillStyle='rgba(255,255,255,.6)';ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill()});
        text('DRAG BACK & RELEASE!',W/2,60,21,'#fff');ctx.fillStyle='rgba(0,0,0,.25)';text('HIT THE TNT!',W/2,86,15,'#fff')}
      for(let i=0;i<3;i++){ctx.globalAlpha=i<shots?1:.25;ctx.fillStyle='#ff4d4d';ctx.beginPath();ctx.arc(24+i*26,H-26,9,0,7);ctx.fill()}ctx.globalAlpha=1;
      text(`Monsters: ${mons()}`,W-16,H-20,15,'#fff','right')}
  }
}

/* ---------- GAME 2: BRICK RUSH (breakout with bomb bricks) ---------- */
function brick(S){
  const BW=42,BH=16,GAP=4,X0=21,Y0=80,PY=510,R=7,SPD=330;
  let bricks=[],parts=[],pad={x:W/2,w:84},ball,lives=3,t=0,over=false,touched=false,trail=[],endT=0;
  const cols=['#ff4d8d','#ff9a3c','#ffd23c','#7bff6a','#4de1ff'];
  for(let r=0;r<5;r++)for(let c=0;c<7;c++){const bomb=(r===2&&(c===1||c===5));bricks.push({x:X0+c*(BW+GAP),y:Y0+r*(BH+GAP),hp:r<2?2:1,bomb,col:cols[r]})}
  function reset(){ball={x:pad.x,y:PY-R-2,vx:0,vy:0,stuck:true}}reset();
  function hit(b){b.hp--;burst(parts,b.x+BW/2,b.y+BH/2,b.col,6,120);if(b.hp<=0){const i=bricks.indexOf(b);if(i>=0)bricks.splice(i,1);burst(parts,b.x+BW/2,b.y+BH/2,b.col,10);
    if(b.bomb){burst(parts,b.x+BW/2,b.y+BH/2,'#ffb43c',24,260);[...bricks].forEach(q=>{if(Math.hypot(q.x-b.x,q.y-b.y)<60){const j=bricks.indexOf(q);if(j>=0){bricks.splice(j,1);burst(parts,q.x+BW/2,q.y+BH/2,q.col,8)}}})}}}
  return{
    down(x){if(over)return;touched=true;pad.x=clamp(x,pad.w/2,W-pad.w/2);if(ball.stuck){ball.stuck=false;ball.vx=rnd(-70,70);ball.vy=-Math.sqrt(SPD*SPD-ball.vx*ball.vx)}},
    move(x){pad.x=clamp(x,pad.w/2,W-pad.w/2)},up(){},
    update(dt){t+=dt;updParts(parts,dt);
      if(ball.stuck){ball.x=pad.x;ball.y=PY-R-2}else if(!over){
        ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;trail.push([ball.x,ball.y]);if(trail.length>8)trail.shift();
        if(ball.x<R){ball.x=R;ball.vx=Math.abs(ball.vx)}if(ball.x>W-R){ball.x=W-R;ball.vx=-Math.abs(ball.vx)}if(ball.y<R){ball.y=R;ball.vy=Math.abs(ball.vy)}
        if(ball.vy>0&&ball.y+R>=PY&&ball.y<PY+12&&Math.abs(ball.x-pad.x)<pad.w/2+R){const a=clamp((ball.x-pad.x)/(pad.w/2),-.95,.95);ball.vx=SPD*a*.95;ball.vy=-Math.sqrt(SPD*SPD-ball.vx*ball.vx);ball.y=PY-R}
        for(const b of bricks){const nx=clamp(ball.x,b.x,b.x+BW),ny=clamp(ball.y,b.y,b.y+BH),dx=ball.x-nx,dy=ball.y-ny;
          if(dx*dx+dy*dy<R*R){if(dx===0&&dy===0)ball.vy*=-1;else if(Math.abs(dx)>Math.abs(dy)){ball.vx=Math.sign(dx)*Math.abs(ball.vx)}else{ball.vy=Math.sign(dy)*Math.abs(ball.vy)}hit(b);break}}
        if(ball.y>H+10){lives--;trail=[];if(lives>0)reset()}}
      if(!over){if(bricks.length===0){endT+=dt;if(endT>.7){over=true;S.end(true,{stars:lives,t:'BRICKS DESTROYED!',s:'Smooth. Now try it with power-ups.'})}}
        else if(lives<=0){endT+=dt;if(endT>.6){over=true;S.end(false,{t:'OUT OF BALLS!',s:`${bricks.length} bricks left. So close.`})}}}},
    draw(){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1b0f3d');g.addColorStop(1,'#3d1560');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      for(const b of bricks){ctx.fillStyle=b.col;rr(b.x,b.y,BW,BH,4);ctx.fill();if(b.hp>1){ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=2;ctx.stroke()}
        if(b.bomb){ctx.fillStyle='#111';ctx.beginPath();ctx.arc(b.x+BW/2,b.y+BH/2+1,5,0,7);ctx.fill();ctx.strokeStyle='#ffd23c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x+BW/2+2,b.y+BH/2-3);ctx.lineTo(b.x+BW/2+6,b.y+BH/2-7);ctx.stroke()}}
      trail.forEach(([x,y],i)=>{ctx.fillStyle=`rgba(255,255,255,${i/trail.length*.4})`;ctx.beginPath();ctx.arc(x,y,R*(i/trail.length),0,7);ctx.fill()});
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(ball.x,ball.y,R,0,7);ctx.fill();
      ctx.fillStyle='#4de1ff';rr(pad.x-pad.w/2,PY,pad.w,12,6);ctx.fill();
      drawParts(parts);
      if(!touched){text('SLIDE TO MOVE · TAP TO LAUNCH',W/2,H/2+40,17,'#fff');text('💣 Bombs clear nearby bricks',W/2,H/2+66,14,'#ffd23c')}
      for(let i=0;i<lives;i++){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(24+i*20,H-22,6,0,7);ctx.fill()}
      text(`Bricks: ${bricks.length}`,W-16,H-17,15,'#fff','right')}
  }
}

/* ---------- GAME 3: POP RUSH (tap-to-pop color match) ---------- */
function pop(S){
  const COLS=7,ROWS=8,P=44,TS=40,X0=26,Y0=140,GOAL=30;
  const pal=['#ff4d8d','#4de1ff','#ffd23c'];
  let grid=[],parts=[],moves=6,popped=0,t=0,idle=0,over=false,touched=false,endT=0,fx=[];
  for(let c=0;c<COLS;c++)for(let r=0;r<ROWS;r++){grid.push({c,r,col:Math.floor(Math.random()*3),px:X0+c*P,py:Y0+r*P-300-c*10})}
  const find=(c,r)=>grid.find(o=>o.c===c&&o.r===r);
  function group(o){const out=[o],seen=new Set([o]);for(let i=0;i<out.length;i++){const q=out[i];[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{const n=find(q.c+a,q.r+b);if(n&&!seen.has(n)&&n.col===o.col){seen.add(n);out.push(n)}})}return out}
  function best(){let b=[];grid.forEach(o=>{const g=group(o);if(g.length>b.length)b=g});return b}
  function settle(){for(let c=0;c<COLS;c++){const col=grid.filter(o=>o.c===c).sort((a,b)=>b.r-a.r);col.forEach((o,i)=>{o.r=ROWS-1-i})}}
  return{
    down(x,y){if(over)return;touched=true;idle=0;const c=Math.floor((x-X0)/P),r=Math.floor((y-Y0)/P);if(c<0||r<0||c>=COLS||r>=ROWS)return;const o=find(c,r);if(!o)return;
      const g=group(o);if(g.length<2){fx.push({x:o.px+TS/2,y:o.py+TS/2,t:.3});return}
      moves--;popped+=g.length;g.forEach(q=>{burst(parts,q.px+TS/2,q.py+TS/2,pal[q.col],8,150);grid.splice(grid.indexOf(q),1)});
      fx.push({x:x,y:y,t:.7,txt:'+'+g.length});settle()},
    move(){},up(){},
    update(dt){t+=dt;idle+=dt;updParts(parts,dt);fx.forEach(f=>f.t-=dt);fx=fx.filter(f=>f.t>0);
      grid.forEach(o=>{const tx=X0+o.c*P,ty=Y0+o.r*P;o.px+=(tx-o.px)*Math.min(1,dt*14);o.py+=(ty-o.py)*Math.min(1,dt*10)});
      if(!over){const settled=grid.every(o=>Math.abs(o.py-(Y0+o.r*P))<2);
        if(popped>=GOAL){endT+=dt;if(endT>.7){over=true;S.end(true,{stars:moves>=2?3:moves>=1?2:1,t:'GOAL REACHED!',s:`${popped} tiles popped with ${moves} moves to spare.`})}}
        else if(settled&&(moves<=0||best().length<2)){endT+=dt;if(endT>.7){over=true;S.end(false,{t:moves<=0?'OUT OF MOVES!':'NO MORE MATCHES!',s:`Popped ${popped} of ${GOAL}. Try a bigger group first.`})}}}},
    draw(){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#ff9a5c');g.addColorStop(1,'#ff4d8d');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.fillStyle='rgba(0,0,0,.2)';rr(X0-8,Y0-8,COLS*P+12,ROWS*P+12,16);ctx.fill();
      text('POP '+GOAL+' TILES',W/2,52,26,'#fff');text(`${Math.min(popped,GOAL)} / ${GOAL}`,W/2,88,20,'#ffe');
      ctx.fillStyle='rgba(0,0,0,.25)';rr(W/2-60,100,120,26,13);ctx.fill();text(`Moves: ${moves}`,W/2,119,16,'#fff');
      const hint=idle>3&&!over?best():[];
      grid.forEach(o=>{ctx.fillStyle=pal[o.col];rr(o.px,o.py,TS,TS,10);ctx.fill();ctx.fillStyle='rgba(255,255,255,.35)';rr(o.px+4,o.py+4,TS-8,10,5);ctx.fill();
        if(hint.includes(o)){ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.globalAlpha=.5+Math.sin(t*8)*.5;rr(o.px,o.py,TS,TS,10);ctx.stroke();ctx.globalAlpha=1}});
      drawParts(parts);fx.forEach(f=>{ctx.globalAlpha=Math.min(1,f.t*2);text(f.txt||'✖',f.x,f.y-(.7-f.t)*60,22,'#fff');ctx.globalAlpha=1});
      if(!touched)text('TAP MATCHING GROUPS!',W/2,H-30,18,'#fff')}
  }
}

/* ---------- STAGE ---------- */
const GAMES=[
 {src:'games/Tessellate.html',name:'Tessellate',kind:'Piece-fitting puzzle · portrait, one thumb',
  desc:'A tin box on a lamp-lit table holds 12 coloured pieces that tile an 11×5 board exactly. Open the lid and rebuild the picture.',
  notes:['Classic: 60 levels where some pieces start locked in place and the loose count rises from 3 to 11. Levels are generated with an exact-cover solver, so every one is solvable.','Memory: 30 levels where the solution is shown, then hidden. Endless: an 8×8 block-clearing score chase.','Difficulty comes from taking pieces away, not adding rules. Hints cost coins, never progress.','Guided level 1 teaches drag, rotate and flip, then unlocks the other modes.']},
 {src:'games/titan-smash/index.html',heavy:true,name:'Titan Smash',kind:'3D cannon action · improved from my teammate\'s prototype',
  desc:'A 3D cannon-vs-fleet game. The base prototype is my teammate\'s Titan Smash, and I worked on improving its core loop, balance and presentation.',
  notes:['Rebalance: tuned enemy health, player damage and reload speed so ships break in about 28 shots instead of about 50 on level 50.','Core loop: a combo system that raises damage and shortens skill cooldowns, free cooldown-based skills, and a titan stagger that rewards big hits with a short slow-motion beat.','New content: an Exploding Shot booster with an introduction card, combo splashes and bonus coins, and a boss shield with point defence.','Presentation and polish: a modern navy theme (ships, guns, names, colours), animated ships, and saved progress.']},
 {src:'games/SeedSort.html',name:'Seed Sort',kind:'Sort puzzle · cozy garden',
  desc:'Sort colourful seeds and flowers into pots until every pot holds one colour.',
  notes:['A best-first solver guarantees every level is winnable and powers the hint button.','Soft colours, bouncy pots and a "Your Garden" meta layer keep the tone calm rather than competitive.','Extra pots and rewarded-style "need more room" moments show how I think about monetisation and ad hooks.']},
 {src:'games/PopOut3D.html',name:'Pop Out 3D',kind:'3D cube puzzle · tap to slide out',
  desc:'A soft, pastel 3D puzzle. Each cube has an arrow: tap it to slide it out the way it points, clear the whole stack, and drag to turn the view. Wrong moves cost a heart.',
  notes:['The first levels auto-hint if the player stalls, so nobody gets stuck without reading instructions.','A heart-based fail state gives a clean "Oh no!" moment, ideal for a retry or call to action.','Pastel look and chunky rounded UI keep it readable at phone size.']},
 {src:'games/CozyCove.html',name:'Cozy Cove',kind:'3D fishing · hold to cast',
  desc:'A relaxed 3D fishing game: hold to cast, catch fish, fill your Fishdex and upgrade at the Tackle Shop.',
  notes:['One-input core loop: hold to charge the cast, release to throw.','Collection (Fishdex) and shop upgrades give a quick sense of progression.','Warm sunset palette and minimal UI so the world stays in focus.']},
 {src:'games/Tidewhistle.html',name:'Tidewhistle',kind:'3D island adventure · quests',
  desc:'A tap-to-explore 3D island prototype with a quest checklist, collectibles and fishing, built from my play notes on a fishing adventure game\'s mechanics (original art and names).',
  notes:['A short quest checklist unlocks step by step and ticks off automatically.','Species cards and a clear action button keep the next goal obvious.','Designed from analysing mechanics and structure of an existing game, then re-creating it as an original prototype.']},
 {id:'smash',fn:smash,name:'Smash Tower',kind:'Physics puzzle · inspired by my Angry Smash work',cta:'▶ PLAY FULL GAME',
  desc:'Drag, release, and chain TNT through a tower of glass and wood. The structure collapses under gravity, so every shot can change the whole board.',
  notes:['One verb only: slingshot. No tutorial text, just an animated aim hint that vanishes on first touch.','TNT sits at the structural centre so one good shot clears most of the tower: big payoff, but only if you aim well.','3 shots for 3 monsters: wasteful shots lose, so the level is winnable but demands a plan.','Blast radius, ball speed loss through glass and wood HP are the tuning knobs.'],
  flow:[['0–3s','Animated aim hint & TNT in view'],['3–10s','First shot: obvious cause and effect'],['10–25s','Collapse and chain reaction'],['End','Win or near-fail → CTA']]},
 {id:'brick',fn:brick,name:'Brick Rush',kind:'Arcade · inspired by my Brick Smash work',cta:'▶ INSTALL NOW',
  desc:'Classic brick-breaker with a twist: bomb bricks blow up their neighbours. Slide to move, tap to launch.',
  notes:['Two-hit bricks at the top add resistance, so the player feels progress rather than a one-shot sweep.','Bomb bricks are placed in the middle rows, where one lucky hit clears a pocket and creates a "wow" moment.','Paddle angle control gives skill expression, so near-fails feel like the player\'s fault, not the game\'s.','Ball speed, paddle width and lives (3) are the main difficulty dials.'],
  flow:[['0–3s','Ball on paddle, bright colours'],['3–10s','First bricks break, bomb in sight'],['10–25s','Chain explosion pocket'],['End','Clear or lose → CTA']]},
 {id:'pop',fn:pop,name:'Pop Rush',kind:'Tap puzzle · inspired by my Pop Fest work',cta:'▶ PLAY FULL GAME',
  desc:'Tap groups of matching tiles to pop them. The board collapses, and you only have 6 moves to hit the goal.',
  notes:['Only 3 colours so big groups appear naturally and the first tap is always satisfying.','Goal of 30 tiles in 6 moves means about 5 tiles per move: the player must look for the biggest groups, not tap randomly.','A pulsing hint highlights the best group after 3s of idle, to rescue stuck players without any text.','Board is randomised per play; for a shipped ad I would hand-craft seeds to guarantee a fair, exciting first move.'],
  flow:[['0–3s','Board drops in, tap prompt'],['3–10s','First big pop and collapse'],['10–25s','Plan moves toward goal'],['End','Goal or out of moves → CTA']]}
];
let idx=0,game=null;
const S={end(win,o){document.getElementById('eStars').textContent=win?'★'.repeat(o.stars||1)+'☆'.repeat(3-(o.stars||1)):'';
  document.getElementById('eTitle').textContent=o.t;document.getElementById('eSub').textContent=o.s;
  document.getElementById('eCta').textContent=win?GAMES[idx].cta:'▶ TRY AGAIN';
  endEl.classList.toggle('lose',!win);endEl.classList.add('show')}};
const fr=document.getElementById('fr');
/* render prototypes at a real phone size (390x800) and scale to the frame */
function fit(){if(fr.hidden)return;const w=cv.parentElement.clientWidth||352;fr.style.width='390px';fr.style.height='800px';fr.style.transformOrigin='0 0';fr.style.transform='scale('+(w/390)+')'}
addEventListener('resize',fit);
function start(i){idx=i;endEl.classList.remove('show');const g=GAMES[i];
  document.querySelectorAll('.tab').forEach((b,j)=>b.classList.toggle('on',j===i));
  const scr=cv.parentElement;
  const ph=document.getElementById('ph'),phB=document.getElementById('phB'),phS=document.getElementById('phS');
  fr.onload=null;
  if(g.src){game=null;cv.style.display='none';scr.style.aspectRatio='390/800';
    fr.hidden=true;fr.removeAttribute('src');
    /* poster: the game only loads when the visitor taps Play */
    ph.hidden=false;document.getElementById('phT').textContent=g.name;document.getElementById('phK').textContent=g.kind;
    phB.hidden=false;phB.disabled=false;phS.textContent=g.heavy?'Large game: about 10 seconds to load the first time':'Loads when you tap';
    document.getElementById('phF').href=g.src;
    phB.onclick=()=>{phB.disabled=true;phB.hidden=true;let sec=0;const label=()=>'Loading '+g.name+'… '+sec+'s'+(g.heavy?' · large game, about 10–20s':'');phS.textContent=label();
      const iv=setInterval(()=>{if(ph.hidden||idx!==i){clearInterval(iv);return}sec++;phS.textContent=label();if(sec===30)phS.innerHTML='Still loading… try <a href="'+g.src+'" target="_blank" rel="noopener" style="color:#b6ff3c">full screen</a>'},1000);
      fr.onload=()=>{clearInterval(iv);ph.hidden=true;fr.hidden=false;fit()};
      fr.hidden=false;fit();fr.src=g.src}}
  else{ph.hidden=true;fr.hidden=true;fr.removeAttribute('src');scr.style.aspectRatio='360/560';cv.style.display='block';game=g.fn(S)}
  document.getElementById('info').innerHTML=`<h3>${g.name}</h3><div class="kind">${g.kind}</div><p style="margin:0">${g.desc}</p>
  <h4>Design notes</h4><ul>${g.notes.map(n=>`<li>${n}</li>`).join('')}</ul>
  ${g.flow?`<h4>Ad flow</h4><div class="flow">${g.flow.map(f=>`<div><b>${f[0]}</b>${f[1]}</div>`).join('')}</div>`:`<a class="btn s open" target="_blank" rel="noopener" href="${g.src}">⛶ Open full screen</a>`}
  <p class="note">${g.src?'Playable prototype built by me. Play it in the phone frame or open it full screen.':'Quick ad concept built for this portfolio. It mimics mechanics I work on and is not shipped game content.'}</p>`}
const GRP={0:'Start here',3:'More prototypes',6:'Ad concepts'};
document.getElementById('tabs').innerHTML=GAMES.map((g,i)=>(GRP[i]?'<span class="grp"'+(i===0?' style="margin-left:0"':'')+'>'+GRP[i]+'</span>':'')+`<button class="tab" data-i="${i}">${g.name}</button>`).join('');
/* bring the phone into view so the Play button is never below the fold */
function phoneIntoView(){const p=document.querySelector('.phone');if(p)p.scrollIntoView({block:'center'})}
document.getElementById('tabs').addEventListener('click',e=>{const b=e.target.closest('.tab');if(b){start(+b.dataset.i);phoneIntoView()}});
const retry=()=>start(idx);
document.getElementById('eRetry').onclick=retry;document.getElementById('eCta').onclick=retry;
function pos(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]}
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);const[x,y]=pos(e);game&&game.down(x,y)});
cv.addEventListener('pointermove',e=>{const[x,y]=pos(e);game&&game.move(x,y)});
cv.addEventListener('pointerup',()=>game&&game.up());
cv.addEventListener('pointercancel',()=>game&&game.up());
function loop(now){const dt=Math.min(.033,(now-last)/1000);last=now;ctx.setTransform(dpr,0,0,dpr,0,0);
  if(game){game.update(dt);game.draw()}requestAnimationFrame(loop)}
let inited=false;window.initPlay=(name)=>{const k=name?GAMES.findIndex(g=>g.name===name):-1;if(inited){start(k>=0?k:idx)}else{inited=true;start(k>=0?k:0);requestAnimationFrame(loop)}if(k>=0)setTimeout(phoneIntoView,450)};window.pausePlay=()=>{fr.removeAttribute('src')};
})();
