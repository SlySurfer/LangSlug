// Level 2 · Altstetten to Letzigrund. After House of Klaus the friends cut
// through Zürich West, where Coop and Migros staff have declared a price war
// on them. Clear three shop fronts (a Toi-Toi robot waits at the building
// site), fight wagon by wagon through tram 2, then face the Südkurve itself:
// the fans form a giant centipede in the Letzigrund. Then the last train home.
const Letzi=(()=>{
  const street=LetziScape.length;
  const arenas=[
    {cam:250, waves:[0,1,0,2], cap:2, label:'MIGROS'},
    {cam:880, waves:[1,0,2,0,1], cap:3, label:'COOP', kebab:true},
    {cam:1530, waves:[2,1,0,1,0,2], cap:3, label:'PREISKRIEG'}
  ];
  const wagons=[[0,1,0],[2,0,1,2],[1,2,0,1,2]];
  const looks=[
    {key:'migros',accent:'#ffd27a',blue:'#f07015',navy:'#b8520a',red:'#fff1de',badge:'M',name:'MIGROS'},
    {key:'coop',accent:'#ff8a1f',blue:'#3d4250',navy:'#262932',red:'#ff6400',badge:'C',name:'COOP'},
    {key:'metzg',accent:'#ff5a5a',blue:'#eef1f5',navy:'#c9d1dc',red:'#d8262f',badge:'M',name:'METZG'}
  ];
  const styles=[
    {move:'throw', hp:12, pace:52, keep:112, warn:.52, call:['DUCK!','JUMP!'], color:'#ffb347'},
    {move:'cart', hp:15, pace:58, keep:0, warn:.55, call:['JUMP!'], color:'#ff7a1f'},
    {move:'crate', hp:13, pace:46, keep:96, warn:.5, call:['MOVE!'], color:'#ff6a6a'}
  ];
  const state=()=>State.level?.letzi||null;
  const active=()=>!!state();
  const mid=e=>e.x+e.w/2;
  const staff=()=>State.entities.filter(e=>e.alive && e.grocer);

  function start(preview=false) {
    if(preview) {
      hardResetCampaign();
      startMission(0);
      Night.setPractice(true);
      Object.assign(State.level.route,{power:3,bonus:2,refilled:true});
    }
    const l=State.level,p=State.player;
    const s=l.letzi={phase:'street',t:0,leg:0,arena:-1,cleared:0,sent:0,next:0,wave:null,lock:null,
      wagon:0,wagonsCleared:0,tram:{speed:0,door:0,arrive:0},fade:preview?0:.5,wipe:null,
      wide:false,finished:false,beaten:0,robots:0,goT:0,boss:null};
    Object.assign(l,{length:street,solids:[],spawns:[],spawnIndex:0,triggers:[],decors:[]});
    Object.assign(l.route,{active:0,hold:0,upgradeT:0,drops:[]});
    Object.assign(State,{entities:[],bullets:[],particles:[],floats:[],boss:null,vehicle:null,
      camX:0,checkpointX:40,hitstop:0,shake:0,bannerTimer:0,caption:null,captionQueue:[]});
    Object.assign(State.missionStats,{letzi:true,staff:0,wagons:0,kurve:0});
    Bus.skip(); Moves.reset(); clearInputs(); breakCombo();
    const hp=Math.min(p.maxHp,p.hp+2);
    Object.assign(p,makePlayer(),{x:40,maxHp:p.maxHp,hp});
    ToiToi.setup([96]);
    Music.play(0);
    State.hudBanner='LEVEL 2 · ALTSTETTEN';State.bannerTimer=2.2;
    caption('Coop und Migros händ Krieg erklärt. Uf zum Letzigrund!', Crew.current().name, 3);
    return s;
  }

  // -- Grocers ------------------------------------------------------------
  function spawn(x,dir,variant) {
    const style=styles[variant];
    const hp=Math.round(style.hp*difficultyConfig().enemyHp);
    const e={type:'enemy',kind:'grocer',grocer:true,letzi:true,variant,move:style.move,
      x,y:GROUND_BASE-34,w:18,h:34,facing:dir,vx:0,vy:0,onGround:true,alive:true,
      hp,maxHp:hp,score:350,walkPhase:0,animT:0,hurtT:0,action:'enter',elapsed:0,duration:0,
      cool:.5+(State.entities.length%3)*.35,windup:0,throws:0,entering:false};
    State.entities.push(e);
    return e;
  }
  function phase(e,action,duration) {
    e.action=action;e.elapsed=0;e.duration=duration;
    e.windup=action==='windup'?duration:0;
    e.vx=0;
  }
  function bounds() {
    const s=state();
    if(s.phase==='street') return s.lock!=null ? [s.lock+4,s.lock+W-4] : [State.camX+2,State.camX+W-2];
    if(s.phase==='tram') return [s.wagon*W+16,s.wagon*W+W-(s.wagonsCleared>s.wagon && s.wagonsCleared<3?2:16)];
    return [4,W-4];
  }
  function update(e,p,dt) {
    if(e.kurve) return Kurve.update(e,p,dt);
    if(!e.grocer || !e.alive) return;
    const cfg=difficultyConfig(), style=styles[e.variant];
    const [left,right]=bounds();
    e.y=GROUND_BASE-e.h;
    e.cool=Math.max(0,e.cool-dt);
    if(e.toss) tossStep(e,p,dt);
    if(!p?.alive) return;
    const dx=mid(p)-mid(e), d=Math.abs(dx);
    if(e.action==='enter') {
      // Walk in from the edge, then pick a fight.
      const dir=Math.sign((left+right)/2-mid(e))||-1;
      e.facing=dir;e.vx=style.pace*1.4*dir*cfg.enemySpeed;
      e.x+=e.vx*dt;e.walkPhase+=Math.abs(e.vx)*dt*.18;
      if(mid(e)>left+14 && mid(e)<right-14) phase(e,'walk',0);
      return;
    }
    if(e.action==='walk') {
      e.facing=Math.sign(dx)||e.facing;
      const busy=State.entities.some(a=>a!==e && a.alive && a.grocer && (a.action==='windup'||a.action==='dash'||a.action==='slap'));
      if(d<17 && e.cool<=0 && !busy) {phase(e,'slap',.36*cfg.fireDelay);AudioFX.ui();return;}
      if(e.cool<=0 && !busy && d<(style.move==='cart'?165:190) && d>(style.move==='cart'?34:46)) {
        e.high=style.move==='throw' ? (e.throws++%2===0) : false;
        e.mark=mid(p);
        phase(e,'windup',style.warn*cfg.fireDelay);
        AudioFX.ui();
        return;
      }
      let want=0;
      if(style.keep) {
        if(d>style.keep+26) want=Math.sign(dx);
        else if(d<style.keep-34) want=-Math.sign(dx);
      } else if(d>40) want=Math.sign(dx);
      // Never stack on a colleague.
      const crowd=State.entities.some(a=>a!==e && a.alive && a.grocer && a.action!=='enter' &&
        Math.abs(mid(a)-mid(e))<16 && (mid(a)-mid(e))*want>0);
      e.vx=crowd?0:want*style.pace*cfg.enemySpeed;
      e.x=clamp(e.x+e.vx*dt,left,right-e.w);
      e.walkPhase+=Math.abs(e.vx)*dt*.18;
      return;
    }
    e.elapsed+=dt;
    const t=Math.min(1,e.elapsed/Math.max(.001,e.duration));
    if(e.action==='windup') {
      e.windup=e.duration-e.elapsed;
      if(style.move!=='crate') e.facing=Math.sign(dx)||e.facing;
      if(t<1) return;
      if(style.move==='throw') throwItem(e);
      else if(style.move==='cart') {
        e.from=mid(e);
        e.end=clamp(mid(e)+e.facing*Math.min(178,Math.abs(e.mark-mid(e))+38),left+10,right-10);
        e.hit=false;
        phase(e,'dash',Math.max(.2,Math.abs(e.end-e.from)/(290*cfg.enemySpeed)));
        AudioFX.slash();
        return;
      } else {
        e.toss={t:0,from:mid(e),y:e.y+4,mark:e.mark,life:.78};
        AudioFX.jump();
      }
      phase(e,'recover',.62*cfg.fireDelay);
      e.cool=(1.25+.25*(e.variant===2))*cfg.fireDelay;
      return;
    }
    if(e.action==='slap') {
      if(t<1) return;
      if(Math.abs(dx)<24 && p.y+p.h>e.y+6) damagePlayer(1);
      burst(mid(e)+e.facing*10,e.y+14,5,style.color);
      AudioFX.slash();
      phase(e,'recover',.55*cfg.fireDelay);
      e.cool=1.1*cfg.fireDelay;
      return;
    }
    if(e.action==='dash') {
      e.x=e.from+(e.end-e.from)*t-e.w/2;
      const cart={x:e.facing>0?e.x+e.w:e.x-16,y:GROUND_BASE-15,w:16,h:15};
      if(!e.hit && aabb(cart,p)) {
        e.hit=true;
        damagePlayer(1);
      } else if(!e.hit && !p.onGround && Math.abs(mid(p)-mid(cart))<12) {
        e.hit=true; Night.dodge(e,p);
      }
      if(t>=1) {phase(e,'recover',.72*cfg.fireDelay);e.cool=1.4*cfg.fireDelay;AudioFX.dent();}
      return;
    }
    if(e.action==='recover' && t>=1) phase(e,'walk',0);
  }
  function throwItem(e) {
    const high=e.high;
    const y=high?GROUND_BASE-27:GROUND_BASE-8;
    State.bullets.push({x:mid(e)+e.facing*8,y,w:7,h:high?5:7,vx:2.55*e.facing*difficultyConfig().enemySpeed,vy:0,
      dmg:1,from:'enemy',life:2.6,kind:high?'egg':'melon',gravity:false,radius:0,spin:0});
    AudioFX.slash();
  }
  function tossStep(e,p,dt) {
    const c=e.toss;
    c.t+=dt;
    if(c.t<c.life) return;
    e.toss=null;
    burst(c.mark,GROUND_BASE-3,9,'#d9a35a');
    AudioFX.dent();
    if(!p?.alive) return;
    if(Math.abs(mid(p)-c.mark)<16 && p.y+p.h>GROUND_BASE-18) damagePlayer(1);
    else if(Math.abs(mid(p)-c.mark)<34) Night.dodge(e,p);
  }

  // -- Flow -----------------------------------------------------------------
  function wave(list,cap) {return {list,cap,sent:0,next:.6};}
  function runWave(s,dt,spawnAt) {
    const w=s.wave;
    if(!w) return false;
    w.next-=dt;
    const alive=staff().length;
    if(w.sent<w.list.length && alive<w.cap && w.next<=0) {
      const [x,dir]=spawnAt(w.sent);
      spawn(x,dir,w.list[w.sent]);
      s.spawned=(s.spawned||0)+1;
      w.sent++;w.next=1.05;
      return false;
    }
    return w.sent===w.list.length && alive===0;
  }
  function streetStep(s,dt) {
    const p=State.player;
    if(s.lock==null) {
      const next=arenas[s.arena+1];
      if(next && mid(p)>next.cam+W*.42) {
        s.arena++;s.lock=Math.max(next.cam,Math.round(State.camX));
        s.wave=wave(next.waves,next.cap);
        State.checkpointX=next.cam+40;
        caption(['Migros-Kasse: Rabatt uf d Fresse!','Coop-Lager: Mir händ no Platz im Kühlregal.','Preiskrieg! Coop und Migros zäme!'][s.arena],next.label,2.2);
        AudioFX.alarm();
      }
      // The tram waits at the stop: board it at the end of the street.
      if(s.arena===arenas.length-1 && mid(p)>2262 && !s.wipe) {
        if(ToiToi.riding()) caption('S TOI-BOT passt nöd is Tram!', 'VBZ', 1.6);
        go(s,'tram');
      }
      return;
    }
    const a=arenas[s.arena];
    const done=runWave(s,dt,i=>{
      const right=(i%3)!==1;
      return right ? [s.lock+W+6,-1] : [s.lock-24,1];
    });
    if(done) {
      s.lock=null;s.wave=null;s.cleared++;s.goT=2.4;
      p.grenadeCd=0;
      addScore(500);
      if(a.kebab) Street.spawn({kind:'kebab',x:a.cam+W*.6,y:GROUND_BASE-20});
      caption(s.arena===arenas.length-1?'Tram 2 wartet! Ab zum Letzigrund!':'Feierabend! Weiter!', 'STREET',1.8);
      Night.finisher(p);
    }
  }
  function tramStep(s,dt) {
    const tram=s.tram, p=State.player;
    tram.speed=s.wagonsCleared>=3 ? Math.max(0,tram.speed-90*dt) : Math.min(230,tram.speed+60*dt);
    if(s.wagonsCleared>=3) {
      if(tram.speed>0) return;
      tram.arrive+=dt;
      if(tram.arrive>.6 && !s.wipe) {
        caption('Letzigrund! Uusstiige!', 'VBZ', 1.6);
        go(s,'stadium');
      }
      return;
    }
    if(s.wagonsCleared>s.wagon) {
      // Open the gangway and move on through it.
      tram.door=Math.min(1,tram.door+dt*2.5);
      if(mid(p)>s.wagon*W+W-22 && !s.wipe) go(s,'wagon');
      return;
    }
    tram.door=Math.max(0,tram.door-dt*3);
    const left=s.wagon*W;
    const done=runWave(s,dt,i=>{
      // From the far gangway, or through the middle doors.
      return i%3===2 ? [left+186,-1] : [left+W-30,-1];
    });
    if(done) {
      s.wagonsCleared++;s.wave=null;
      State.missionStats.wagons++;
      p.hp=Math.min(p.maxHp,p.hp+1);p.grenadeCd=0;
      addScore(600);
      burst(mid(p),p.y+9,12,'#75ffe0');
      if(s.wagonsCleared===2) Street.spawn({kind:'kebab',x:left+W*.6,y:GROUND_BASE-20});
      caption(s.wagonsCleared>=3?'Wagen frei! Nächschte Halt: Letzigrund.':'Wagen frei!  +1 HP  ·  Weiter nach vorne →','VBZ',2);
      if(s.wagonsCleared>=3) Night.finisher(p);
    }
  }
  function go(s,to) {
    s.wipe={to,t:0};
  }
  function enter(s,to) {
    const l=State.level,p=State.player;
    State.bullets=[];
    State.entities=[];
    Moves.reset();
    if(to==='tram') {
      ToiToi.park(p);
      ToiToi.clear();
      s.phase='tram';s.wide=true;s.wagon=0;
      l.length=W*3;
      p.x=30;State.camX=0;State.checkpointX=30;
      s.wave=wave(wagons[0],2);
      caption('Im Tram 2: Billett? Nei — Coop-Mitarbeiter!', 'VBZ', 2);
      AudioFX.alarm();
    } else if(to==='wagon') {
      s.wagon++;
      p.x=s.wagon*W+22;State.camX=s.wagon*W;State.checkpointX=p.x;
      s.tram.door=0;
      s.wave=wave(wagons[s.wagon],s.wagon?3:2);
    } else if(to==='stadium') {
      s.phase='stadium';s.wide=true;
      l.length=W;
      p.x=60;State.camX=0;State.checkpointX=60;
      ToiToi.setup([22]);
      s.boss=Kurve.begin();
      Music.play(0);
    }
    Object.assign(p,{y:GROUND_BASE-p.h,vx:0,vy:0,onGround:true});
  }
  function tick(dt) {
    const s=state();
    s.t+=dt;s.leg+=dt;
    s.fade=Math.max(0,s.fade-dt);
    s.goT=Math.max(0,s.goT-dt);
    if(s.wipe) {
      s.wipe.t+=dt;
      if(s.wipe.t>=.38 && !s.wipe.done) {s.wipe.done=true;enter(s,s.wipe.to);}
      if(s.wipe.t>=.76) s.wipe=null;
      return true;
    }
    if(s.finished) {
      s.leg+=0;
      if(s.leg>=2.4) finish();
      return false;
    }
    if(s.phase==='street') streetStep(s,dt);
    else if(s.phase==='tram') tramStep(s,dt);
    else if(s.phase==='stadium') {
      Kurve.tick(dt);
      if(Kurve.defeated() && !s.finished) {
        s.finished=true;s.leg=0;
        State.missionStats.kurve=1;
      }
    }
    return false;
  }
  function finish() {
    const p=State.player;
    ToiToi.park(p);
    ToiToi.clear();
    State.level.letzi=null;
    Train.start();
  }
  // Whole update for one frame while the level is running.
  function step(dt) {
    const s=state(), p=State.player;
    if(tick(dt)) {updateParticles(dt);return;}
    if(!state()) return;
    updatePlayer(dt);
    clampPlayer(p);
    updateEnemies(dt);
    if(p.alive && State.mode==='PLAY') Moves.update(dt);
    updateBullets(dt);
    updateParticles(dt);
    camera(dt);
  }
  function clampPlayer(p) {
    if(!p?.alive) return;
    const s=state(), [left,right]=bounds();
    const x=clamp(p.x,left,right-p.w);
    if(x!==p.x) {p.x=x;p.vx=0;}
    if(s.phase==='street' && s.arena===arenas.length-1 && s.lock==null) return;
  }
  function camera(dt=0) {
    const s=state(), p=State.player;
    if(!s || !p) return;
    if(s.phase==='street') {
      let aim=s.lock!=null ? s.lock : clamp(mid(p)-W*.4,0,street-W);
      // Metal Slug rule: the camera never scrolls back.
      aim=Math.max(aim,State.camX);
      if(dt) State.camX+=clamp(aim-State.camX,-260*dt,260*dt);
      else State.camX=aim;
    } else if(s.phase==='tram') State.camX=s.wagon*W;
    else State.camX=0;
  }
  function respawn() {
    const p=State.player;
    ToiToi.respawn(p);
    p.x=State.checkpointX;
    camera();
  }
  function left() {return bounds()[0];}
  function right() {return bounds()[1];}

  function onDefeat(en) {
    if(en.grocer) {
      State.missionStats.staff++;
      const s=state();
      if(s?.wave && s.wave.sent===s.wave.list.length && staff().length===0) Night.finisher(en);
    }
  }
  function hit(en,dmg,srcX) {
    if(en.kurve) return Kurve.hit(en,dmg,srcX);
    return false;
  }

  // -- Drawing --------------------------------------------------------------
  function draw(cam) {
    const s=state();
    if(s.phase==='street') {
      LetziScape.drawStreet(cam,s.t);
      ctx.save();ctx.translate(-cam,0);
      const doors=clamp((State.player?.x-2150)/60,0,1);
      LetziScape.tramSide(2200,GROUND_BASE+2,190,doors);
      ctx.restore();
    } else if(s.phase==='tram') {
      LetziScape.drawTram(s.t,s.tram.speed,s.wagon,s.tram.door,s.tram.speed/230);
    } else {
      LetziScape.drawStadium(s.t,Kurve.crowd());
    }
  }
  function drawActor(en) {
    if(en.kurve) {Kurve.drawSegment(en);return true;}
    if(!en.grocer) return false;
    if(!en.alive && !(en.deadT>0)) return true;
    const style=styles[en.variant], look=looks[en.variant];
    const raised=en.alive && (en.action==='windup' || en.action==='slap');
    const tile=Inspectors.costume(look,raised);
    if(en.toss) drawCrate(en);
    if(!tile) return true;
    if(en.alive && en.action==='dash') drawCart(en);
    Inspectors.figure(en,tile,raised,style.color,()=>tell(en,style));
    if(en.alive && en.action!=='dash' && style.move==='cart') {
      // The cart waits beside its pusher between charges.
      ctx.save();ctx.globalAlpha=.9;drawCart(en,true);ctx.restore();
    }
    return true;
  }
  function drawCart(e,parked=false) {
    const x=e.facing>0?e.x+e.w+(parked?-2:0):e.x-16-(parked?-2:0), y=GROUND_BASE-15;
    ctx.save();
    ctx.translate(Math.round(x),y);
    ctx.fillStyle='#0d0f1c';ctx.fillRect(-1,0,18,12);
    ctx.fillStyle='#c9d2de';
    for(let i=0;i<16;i+=3) ctx.fillRect(i,1,1,10);
    for(let j=1;j<11;j+=3) ctx.fillRect(0,j,16,1);
    ctx.fillStyle='#ff6a13';ctx.fillRect(0,0,16,2);
    const hx=e.facing>0?-3:16;
    ctx.fillStyle='#c9d2de';ctx.fillRect(hx,-3,3,2);
    ctx.fillStyle='#222';ctx.beginPath();ctx.arc(3,13.5,1.8,0,Math.PI*2);ctx.arc(13,13.5,1.8,0,Math.PI*2);ctx.fill();
    if(!parked) {ctx.fillStyle='#ffffffaa';for(let i=0;i<3;i++)ctx.fillRect(-e.facing*(6+i*5)+(e.facing>0?-4:16),3+i*3,4,1);}
    ctx.restore();
  }
  function drawCrate(e) {
    const c=e.toss, t=clamp(c.t/c.life,0,1);
    const x=c.from+(c.mark-c.from)*t, y=c.y+(GROUND_BASE-10-c.y)*t-70*t*(1-t)*1.6;
    ctx.save();
    // Landing marker.
    ctx.fillStyle=Math.floor(State.runTime*12)%2?'#ff6a6a':'#ffd0d0';
    for(const side of [-1,1]) ctx.fillRect(c.mark+side*16-1,GROUND_BASE-3,2,4);
    ctx.fillRect(c.mark-10,GROUND_BASE-1,20,1);
    ctx.translate(x,y);ctx.rotate(t*5);
    ctx.fillStyle='#4a2f1a';ctx.fillRect(-6,-5,12,10);
    ctx.fillStyle='#c98a4b';ctx.fillRect(-5,-4,10,8);
    ctx.fillStyle='#8a5a2e';ctx.fillRect(-5,-1,10,1);
    ctx.fillStyle='#e8262f';ctx.fillRect(-3,-3,2,2);ctx.fillStyle='#2b9f4a';ctx.fillRect(1,-3,2,2);
    ctx.restore();
  }
  function tell(e,style) {
    const x=Math.round(mid(e));
    if(e.action==='windup' || e.action==='slap') {
      const call=e.action==='slap'?'!':style.move==='throw'?(e.high?'DUCK!':'JUMP!'):style.call[0];
      ctx.fillStyle='#100f29';ctx.fillRect(x-19,e.y-20,38,13);
      if(e.action==='windup') {ctx.fillStyle=style.color;ctx.fillRect(x-18,e.y-10,36*e.windup/Math.max(.01,e.duration),2);}
      ctx.fillStyle=style.color;ctx.font='bold 8px monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';
      ctx.fillText(call,x,e.y-12);ctx.textAlign='left';
      if(style.move==='crate' && e.action==='windup') {
        ctx.fillStyle=style.color;
        for(const side of [-1,1]) ctx.fillRect(e.mark+side*16-1,GROUND_BASE-3,2,4);
      }
      if(style.move==='cart' && e.action==='windup') {
        ctx.fillStyle=style.color;
        for(let i=12;i<120;i+=8) ctx.fillRect(x+e.facing*i,GROUND_BASE-2,e.facing*4,1);
      }
    }
  }
  function drawBullet(b) {
    if(b.kind==='egg') {
      ctx.fillStyle='#100f29';ctx.beginPath();ctx.ellipse(b.x+3.5,b.y+2.5,4.6,3.6,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.ellipse(b.x+3.5,b.y+2.5,3.6,2.6,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#ff6a13';ctx.fillRect(b.x+1,b.y+2,5,1);
      return true;
    }
    if(b.kind==='melon') {
      const a=State.runTime*14*Math.sign(b.vx);
      ctx.save();ctx.translate(b.x+3.5,b.y+3.5);ctx.rotate(a);
      ctx.fillStyle='#100f29';ctx.beginPath();ctx.arc(0,0,4.6,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#ff8a1a';ctx.beginPath();ctx.arc(0,0,3.6,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#ffc06a';ctx.fillRect(-3,-.5,6,1);
      ctx.restore();
      return true;
    }
    return Kurve.drawBullet(b);
  }
  function foreground() {
    const s=state();
    if(!s) return;
    if(s.phase==='stadium') Kurve.foreground();
  }
  function hud() {
    const s=state();
    if(!s) return;
    const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const txt=(t,x,y,size,c,align='left',max)=>{ctx.fillStyle=c;ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(t,x,y,max);};
    ctx.save();
    box(0,27,W,14,'#080e23f7');
    box(0,27,40,13,'#1f5fc8');txt('VBZ',20,37,10,'#fff','center');
    const stops=['Altstetten','Tram 2','Letzigrund'];
    const at=s.phase==='street'?0:s.phase==='tram'?1:2;
    for(let i=0;i<3;i++) {
      const x=50+i*82;
      txt(stops[i],x,37,8,i===at?'#ffd27a':'#c8d2ea');
      if(i<2) box(x+(i?40:56),33,i?36:22,1.5,i<at?'#5aeaff':'#4b5675');
    }
    let line='', accent='#ffd27a';
    if(s.phase==='street') {
      line=s.lock!=null ? arenas[s.arena].label+' '+(s.wave.sent-staff().length)+'/'+s.wave.list.length : 'GO →';
    } else if(s.phase==='tram') {
      line=s.wagonsCleared>s.wagon||s.wagonsCleared>=3 ? 'WEITER →' : 'WAGEN '+(s.wagon+1)+'/3';
    } else line='DIE KURVE';
    box(296,27,88,13,'#1b2943');
    txt(line,340,37,8.5,accent,'center',84);
    if(s.phase==='street' && s.lock==null && (s.goT>0 || s.arena<0) && Math.floor(s.t*3)%2===0) {
      txt('GO →',W-30,96,14,'#ffd27a','center');
    }
    if(s.phase==='tram' && (s.wagonsCleared>s.wagon) && s.wagonsCleared<3 && Math.floor(s.t*3)%2===0) {
      txt('→',W-26,120,16,'#5aeaff','center');
    }
    if(s.phase==='stadium') Kurve.hud();
    const r=ToiToi.robot();
    if(r && r.alive && r.mounted) {
      box(0,55,76,13,'#0a1530f0');box(0,55,2,13,'#62b8ff');
      txt('TOI-BOT',5,64,8,'#62b8ff');
      for(let i=0;i<r.maxHp;i++) box(44+i*2.2,59,1.6,5,i<r.hp?'#62b8ff':'#2a3550');
    }
    const fadeIn=s.fade>0 ? s.fade/.5 : 0;
    const wipe=s.wipe ? (s.wipe.t<.38 ? s.wipe.t/.38 : 1-(s.wipe.t-.38)/.38) : 0;
    const a=Math.max(fadeIn,wipe);
    if(a>0) {ctx.globalAlpha=clamp(a,0,1);box(0,0,W,H,'#080c23');}
    ctx.restore();
  }
  function status() {
    const s=state();
    return s ? {spawned:s.spawned||0,phase:s.phase,arena:s.arena,locked:s.lock!=null,cleared:s.cleared,wagon:s.wagon,
      wagonsCleared:s.wagonsCleared,staff:staff().length,finished:s.finished,
      boss:s.phase==='stadium'?Kurve.status():null,toitoi:ToiToi.status()} : null;
  }
  return {active,start,step,tick,update,drawActor,drawBullet,draw,foreground,hud,camera,respawn,
    onDefeat,hit,status,left,right,spawn,arenas,
    wide:()=>!!state()?.wide,
    bossFight:()=>state()?.phase==='stadium' && Kurve.fighting()};
})();
