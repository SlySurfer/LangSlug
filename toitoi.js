// A blue portable toilet that turns into a walking robot. Step up to it,
// press ↑ and the booth shakes, unfolds two legs and a vulcan arm. Its own
// health bar soaks up every hit. ↓ + X ejects. Wreck it and the hero pops out
// with a moment of invulnerability, like any good arcade vehicle.
const ToiToi=(()=>{
  const blue='#1f86e0', light='#62b8ff', deep='#0b4f9c', ink='#0a1530', steel='#33405e', chrome='#a9bddc';
  const legs=15, body=34, booth={w:22,h:44};
  const state=()=>State.level?.toitoi||null;
  const robot=()=>state()?.robot||null;
  const riding=()=>!!(robot()?.mounted && robot().alive);
  const mid=e=>e.x+e.w/2;
  const upTap=()=>tapped('arrowup')||tapped('w');

  function setup(xs) {
    State.level.toitoi={booths:xs.map(x=>({x,w:booth.w,h:booth.h,state:'idle',t:0,shake:0})),robot:null,used:0};
  }
  function clear() {
    const p=State.player;
    if (riding() && p) restore(p);
    if (State.level) State.level.toitoi=null;
  }
  function restore(p) {
    const foot=p.y+p.h;
    Object.assign(p,{w:16,h:p.standingH||32,crouch:false,riding:false,hidden:false});
    p.y=foot-p.h;
  }
  function fit(p,r) {
    p.riding=true; p.hidden=false;
    p.w=r.w; p.h=r.h; p.x=r.x; p.y=r.y; p.facing=r.facing;
    p.vx=r.vx; p.vy=r.vy; p.onGround=r.onGround;
  }
  function near(p) {
    const s=state();
    if (!s || !p?.alive || p.riding || p.boarding) return null;
    const r=s.robot;
    if (r && r.alive && !r.mounted && Math.abs(mid(p)-mid(r))<r.w/2+7 && p.y+p.h>r.y+8) return r;
    return s.booths.find(b=>b.state==='idle' && Math.abs(mid(p)-b.x)<booth.w/2+7 && p.onGround)||null;
  }

  // Runs before the normal hero update. Returns true while the booth or the
  // robot owns the player.
  function drive(p,dt) {
    const s=state();
    if (!s) return false;
    for (const b of s.booths) {
      b.t+=dt; b.shake=Math.max(0,b.shake-dt);
      if (b.state==='enter' && b.t>=.42) {b.state='shake';b.t=0;AudioFX.dent();}
      else if (b.state==='shake' && b.t>=.5) {b.state='unfold';b.t=0;AudioFX.heavy();burst(b.x,GROUND_BASE-4,12,light);}
      else if (b.state==='unfold' && b.t>=.55) {
        b.state='gone';
        build(b,p);
      }
    }
    const r=s.robot;
    if (r) tickRobot(r,dt);
    if (p.boarding) {
      const b=p.boarding;
      p.vx=0;p.vy=0;
      if (b.state==='enter') p.x+=(b.x-p.w/2-p.x)*Math.min(1,dt*14);
      if (b.state==='gone') p.boarding=null;
      return true;
    }
    if (!p.alive) return false;
    if (!p.riding) {
      const target=near(p);
      if (target && upTap()) {
        if (target.robot) mount(p,target);
        else {
          target.state='enter';target.t=0;target.shake=.5;
          p.boarding=target;p.hidden=true;p.vx=0;
          s.used++;
          AudioFX.ui();
          caption('Besetzt!', Crew.current().name, 1);
        }
        return true;
      }
      return false;
    }
    if (!r || !r.alive) {restore(p);return false;}
    pilot(p,r,dt);
    return true;
  }

  function build(b,p) {
    const s=state();
    const hp=Math.round(14*(difficultyConfig().playerHp>=9?1.25:difficultyConfig().playerHp<=6?.85:1));
    s.robot={robot:true,x:b.x-14,y:GROUND_BASE-49,w:28,h:49,hp,maxHp:hp,alive:true,mounted:false,
      facing:p.facing||1,vx:0,vy:0,onGround:true,shootCd:0,blastCd:0,flash:0,hurt:0,t:0,walk:0,
      squat:0,unfold:0,stompCd:0,ramCd:0,explodeT:0,barrel:0};
    mount(p,s.robot);
    State.shake=4;
    floatText(b.x-24,GROUND_BASE-60,'TOI-BOT!',light);
    caption('TOI-BOT online. Spül-Kanone bereit!', 'TOI-BOT', 2);
  }
  function mount(p,r) {
    r.mounted=true;
    p.boarding=null;
    fit(p,r);
    p.invuln=Math.max(p.invuln,.3);
    AudioFX.pickup();
  }
  function eject(p,r,hurt=false) {
    r.mounted=false;
    restore(p);
    p.x=mid(r)-p.w/2;
    p.y=r.y-p.h+12;
    p.vy=-3.6;p.vx=0;p.onGround=false;
    p._airJumpReady=true;
    p.invuln=Math.max(p.invuln,hurt?1.6:.6);
    AudioFX.jump();
  }

  function tickRobot(r,dt) {
    r.t+=dt;
    r.unfold=Math.min(1,r.unfold+dt*3);
    r.flash=Math.max(0,r.flash-dt);
    r.hurt=Math.max(0,r.hurt-dt);
    r.shootCd=Math.max(0,r.shootCd-dt);
    r.blastCd=Math.max(0,r.blastCd-dt);
    r.stompCd=Math.max(0,r.stompCd-dt);
    r.ramCd=Math.max(0,r.ramCd-dt);
    if (!r.alive) {
      r.explodeT=Math.max(0,r.explodeT-dt);
      if (r.explodeT===0) state().robot=null;
      return;
    }
    if (!r.mounted) {
      // A parked robot settles and idles with a small hydraulic breath.
      r.vx=0;
      r.vy=Math.min(6,r.vy+.2);r.y+=r.vy;
      if (r.y+r.h>=GROUND_BASE) {r.y=GROUND_BASE-r.h;r.vy=0;r.onGround=true;}
      r.squat=Math.max(0,r.squat-dt*4);
    }
  }

  function pilot(p,r,dt) {
    const mx=moveX(), level=State.level;
    const crouch=crouchHeld() && r.onGround;
    if (crouch && jumpTap()) {eject(p,r);return;}
    r.squat=clamp(r.squat+(crouch?dt*6:-dt*6),0,1);
    if (mx && !crouch) r.facing=Math.sign(mx);
    r.vx=crouch?0:mx*1.3;
    r.walk+=Math.abs(r.vx)*dt*6.5;
    if (r.onGround && Math.abs(r.vx)>.1 && Math.floor(r.walk/Math.PI)!==Math.floor((r.walk-Math.abs(r.vx)*dt*6.5)/Math.PI)) {
      State.shake=Math.max(State.shake,1.2);
      AudioFX.land();
      State.particles.push({x:mid(r)-r.facing*6,y:GROUND_BASE-2,vx:-r.facing*.3,vy:-.25,t:.3,col:'#b8c4dd',s:2});
    }
    if (jumpTap() && r.onGround && !crouch) {r.vy=-4.15;r.onGround=false;AudioFX.jump();}
    const wasAir=!r.onGround, fall=r.vy;
    r.x=clamp(r.x+r.vx,Letzi.left(),Math.min(level.length,Letzi.right())-r.w);
    r.vy=Math.min(6,r.vy+.2);
    r.y+=r.vy;
    r.onGround=false;
    if (r.y+r.h>=GROUND_BASE) {
      r.y=GROUND_BASE-r.h;r.vy=0;r.onGround=true;
      if (wasAir && fall>2.2) {
        // Metal Slug landing: a heavy thud that rattles nearby enemies.
        State.shake=Math.max(State.shake,3);
        AudioFX.heavy();
        burst(mid(r),GROUND_BASE-2,10,'#cfd8ec');
        for (const en of State.entities) {
          if (!en.alive || en.type!=='enemy' || en.boss) continue;
          if (Math.abs(mid(en)-mid(r))<30 && en.y+en.h>GROUND_BASE-6) damageEnemy(en,2.5,mid(r));
        }
      }
    }
    // Stomp anyone the robot lands on.
    if (r.vy>1 && r.stompCd<=0) {
      for (const en of State.entities) {
        if (!en.alive || en.type!=='enemy') continue;
        const feet={x:r.x+3,y:r.y+r.h-4,w:r.w-6,h:6};
        if (aabb(feet,en)) {damageEnemy(en,3,mid(r));r.vy=-2.6;r.stompCd=.25;AudioFX.dent();break;}
      }
    }
    const h=Math.round(49-r.squat*12);
    r.y+=r.h-h; r.h=h;
    fit(p,r);
    p.crouch=r.squat>.5;
    p.anim='idle';
    // Twin vulcan on the front arm. Low when squatting, so crouching robots
    // still hit kneeling cashiers and shopping carts.
    if ((shootHeld()||shootTap()) && r.shootCd<=0) {
      r.shootCd=.085;r.flash=.06;r.barrel=(r.barrel+1)%2;
      const y=r.y+(r.squat>.5?18:20)+r.barrel*3;
      const x=r.facing>0?r.x+r.w+9:r.x-13;
      fireBullet({x,y,vx:6.2*r.facing,vy:(r.barrel?.12:-.12),dmg:.8,from:'player',kind:'heavy',w:6,h:3,life:.9});
      State.particles.push({x,y:y+1,vx:.4*r.facing,vy:0,t:.06,col:'#fff',s:8,sprite:'muzzle'});
      if (r.barrel) AudioFX.heavy();
    }
    // C: the flush cannon lobs a blue chemical bomb.
    if (grenadeTap() && r.blastCd<=0) {
      r.blastCd=1.6;
      fireBullet({x:mid(r)+r.facing*4,y:r.y+6,vx:2.9*r.facing,vy:-2.6,dmg:6,from:'player',kind:'flush',
        w:8,h:8,gravity:true,gravityAmount:.13,life:2.4,radius:36});
      AudioFX.grenade();
      floatText(mid(r)-14,r.y-6,'FLUSH!',light);
    }
    // Ramming deals light damage and shoves the target away.
    if (r.ramCd<=0 && Math.abs(r.vx)>.2) {
      for (const en of State.entities) {
        if (!en.alive || en.type!=='enemy' || en.boss) continue;
        if (aabb(r,en)) {damageEnemy(en,1,mid(r));Night.launch(en,r.facing,240);r.ramCd=.35;break;}
      }
    }
  }

  // Called by damagePlayer. The robot soaks up the hit for its pilot.
  function absorb(dmg=1) {
    const p=State.player, r=robot();
    if (!p?.riding || !r?.alive || p.invuln>0) return false;
    breakCombo();
    r.hp-=dmg;r.hurt=.2;
    p.invuln=.4;
    AudioFX.dent();
    State.shake=Math.max(State.shake,2);
    burst(mid(r),r.y+16,6,'#9fd2ff');
    if (r.hp<=2 && r.hp+dmg>2) caption('TOI-BOT: Warnung! Tank fast voll!', 'TOI-BOT', 1.6);
    if (r.hp<=0) wreck(p,r);
    return true;
  }
  function wreck(p,r) {
    r.alive=false;r.explodeT=.9;r.hp=0;
    eject(p,r,true);
    for (const [dx,dy,size] of [[0,10,1.2],[-8,26,1],[9,34,1.1]]) explosionBurst(mid(r)+dx,r.y+dy,size,'#7cc4ff');
    AudioFX.explode(1.2);
    State.shake=6;
    caption('TOI-BOT kaputt! Raus da!', Crew.current().name, 1.4);
  }
  function respawn(p) {
    const r=robot();
    if (r) r.mounted=false;
    restore(p);
    p.boarding=null;
  }
  // Parked outside: leave the robot behind when the scene changes.
  function park(p) {
    const r=robot();
    if (r?.mounted) {r.mounted=false;restore(p);}
    if (state()) state().robot=null;
  }

  // -- Art --------------------------------------------------------------
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  function round(x,y,w,h,rad,c) {
    ctx.fillStyle=c;ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x,y,w,h,rad); else ctx.rect(x,y,w,h);
    ctx.fill();
  }
  function sign(x,y,size) {
    rect(x,y,size,size*1.05,'#f8f9fb');
    ctx.fillStyle='#14151c';
    ctx.font='bold '+(size*.36)+'px Arial, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='alphabetic';
    ctx.fillText('TOI',x+size/2,y+size*.5);
    ctx.fillText('TOI',x+size/2,y+size*.9);
    ctx.fillStyle='#e8262f';
    const hx=x+size*.82, hy=y+size*.14, r=size*.07;
    ctx.beginPath();ctx.arc(hx-r,hy,r,0,Math.PI*2);ctx.arc(hx+r,hy,r,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(hx-r*2,hy+r*.2);ctx.lineTo(hx+r*2,hy+r*.2);ctx.lineTo(hx,hy+r*2.4);ctx.fill();
  }
  // The cabin itself, drawn with its foot at (0,0), facing +x.
  function cabin(h,shake=0,door=0) {
    const w=booth.w, top=-h;
    ctx.save();
    if (shake) ctx.translate(Math.sin(State.runTime*70)*shake*1.6,0);
    rect(-w/2-1,top+3,w+2,h-3,ink);
    round(-w/2,top+2,w,h-2,2,blue);
    round(-w/2-1,top,w+2,5,3,deep);
    rect(-w/2+1,top+1,w-2,1.3,light);
    rect(-w/2+1,top+4,1.4,h-6,light);
    rect(w/2-2.6,top+4,1.6,h-6,deep);
    // Door panel with a lower recess, like the real booths.
    rect(-w/2+3,top+7,w-6,h-9,'#1a78cf');
    rect(-w/2+4,top+h*.58,w-8,h*.34,'#196fbf');
    rect(-w/2+4,top+h*.58,w-8,.8,light);
    sign(-5.5,top+9,11);
    rect(-w/2+3.2,top+h*.5,2.4,4.2,'#11141c');rect(-w/2+3.6,top+h*.5+.6,1.5,3,'#3a4050');
    rect(w/2-3.2,top+h*.45,1.2,1.2,'#9db7d6');
    rect(-w/2,top-1+h,w,1.5,'#152844');
    if (door>0) {
      // The door swings open towards the camera to show a dark interior.
      ctx.globalAlpha=1;
      rect(-w/2+3,top+7,(w-6)*door,h-9,'#08142c');
      rect(-w/2+3+(w-6)*door,top+7,1.5,h-9,light);
    }
    ctx.restore();
  }
  function leg(hipX,hipY,phase,lift) {
    const stride=Math.sin(phase)*5, raise=Math.max(0,-Math.cos(phase))*lift;
    const footX=hipX+stride, footY=-raise;
    const kneeX=(hipX+footX)/2+3, kneeY=(hipY+footY)/2-1;
    ctx.lineCap='round';
    ctx.strokeStyle=ink;ctx.lineWidth=5.2;
    ctx.beginPath();ctx.moveTo(hipX,hipY);ctx.lineTo(kneeX,kneeY);ctx.lineTo(footX,footY-2);ctx.stroke();
    ctx.strokeStyle=steel;ctx.lineWidth=3.6;
    ctx.beginPath();ctx.moveTo(hipX,hipY);ctx.lineTo(kneeX,kneeY);ctx.lineTo(footX,footY-2);ctx.stroke();
    ctx.strokeStyle=chrome;ctx.lineWidth=.9;
    ctx.beginPath();ctx.moveTo(hipX+.6,hipY);ctx.lineTo(kneeX+.6,kneeY);ctx.stroke();
    ctx.fillStyle='#ffcf4a';ctx.beginPath();ctx.arc(kneeX,kneeY,1.6,0,Math.PI*2);ctx.fill();
    round(footX-5,footY-3,10,3.4,1.2,ink);
    round(footX-4.4,footY-2.8,8.8,2.4,1,'#5a6a8e');
  }
  function drawRobot(r) {
    const x=Math.round(mid(r)), foot=Math.round(r.y+r.h);
    const unfold=r.unfold, squat=r.squat;
    const L=legs*unfold*(1-squat*.75);
    const walking=r.onGround && Math.abs(r.vx)>.1;
    const bob=walking?Math.abs(Math.sin(r.walk))*1.4:r.mounted?Math.sin(r.t*3.2)*.5:0;
    ctx.save();
    if (!r.alive) ctx.globalAlpha=clamp(r.explodeT/.9,0,1);
    ctx.fillStyle='rgba(0,0,0,.35)';
    ctx.beginPath();ctx.ellipse(x,GROUND_BASE-1,15,3,0,0,Math.PI*2);ctx.fill();
    ctx.translate(x,foot);ctx.scale(r.facing,1);
    if (r.hurt>0 && Math.floor(r.hurt*40)%2===0) ctx.filter='brightness(1.9)';
    const hipY=-L;
    // Rear leg, cabin, front leg, arm.
    leg(-4,hipY,r.walk+Math.PI,walking?4:0);
    ctx.save();
    ctx.translate(0,hipY-bob);
    // Hip block and back exhaust.
    round(-9,-3,18,5,1.5,ink);rect(-8,-2.4,16,3,'#47577c');
    rect(-14,-30,3.5,10,ink);rect(-13.4,-29,2.3,8,'#6e7da0');
    cabin(body,0,0);
    // Visor slot with the pilot's face behind the glass.
    if (r.mounted) {
      round(-6,-body+3.2,12,4.4,1.5,'#0a1d3c');
      const hero=Crew.current();
      ctx.fillStyle=hero.color;ctx.fillRect(-1,-body+4,5,3);
      ctx.fillStyle='#ffe1c2';ctx.fillRect(1,-body+4.5,3,2);
      rect(-5.4,-body+3.6,2,1,'#9fe3ff');
    } else {
      round(-6,-body+3.2,12,4.4,1.5,'#122a4c');
    }
    // Shoulder flush pod.
    round(-12,-body+6,7,9,2,deep);rect(-11,-body+7,5,2,light);
    ctx.fillStyle='#e9f4ff';ctx.beginPath();ctx.arc(-8.5,-body+12,2.2,0,Math.PI*2);ctx.fill();
    // Vulcan arm.
    const recoil=r.flash>0?-1.5:0;
    const ay=-body+(squat>.5?18:20)+(squat>.5?-L*0:0);
    ctx.save();
    ctx.translate(recoil,0);
    round(6,ay-5,9,9,2.5,steel);rect(7,ay-4,7,1.2,chrome);
    rect(13,ay-2.5,10,2.2,'#262f45');rect(13,ay+.5,10,2.2,'#262f45');
    rect(13,ay-2.3,10,.8,chrome);rect(13,ay+.7,10,.8,chrome);
    rect(21,ay-3.2,2.5,6.6,ink);
    ctx.restore();
    if (r.flash>0) {
      ctx.fillStyle='#fff6b0';ctx.beginPath();
      ctx.moveTo(24,ay-4);ctx.lineTo(31,ay+(r.barrel?1.5:-.5));ctx.lineTo(24,ay+4);ctx.fill();
    }
    // Low health: steam and sparks leak from the seams.
    if (r.alive && r.hp<=r.maxHp*.35 && Math.floor(r.t*9)%3===0) {
      rect(-10+((r.t*31)%16),-body+((r.t*53)%20),1.5,1.5,'#ffd65c');
    }
    ctx.restore();
    leg(5,hipY,r.walk,walking?4:0);
    ctx.restore();
    // Health bar above the robot.
    if (r.alive && r.unfold>=1) {
      const w=30,bx=Math.round(x-w/2),by=Math.round(r.y-6);
      rect(bx-1,by-1,w+2,4,ink);
      rect(bx,by,w*clamp(r.hp/r.maxHp,0,1),2,r.hp<=r.maxHp*.35?'#ff6a7a':light);
    }
  }
  function drawBooth(b) {
    if (b.state==='gone') return;
    ctx.save();
    ctx.fillStyle='rgba(0,0,0,.3)';
    ctx.beginPath();ctx.ellipse(b.x,GROUND_BASE-1,13,2.5,0,0,Math.PI*2);ctx.fill();
    ctx.translate(b.x,GROUND_BASE);
    if (b.state==='unfold') {
      // The booth rises on two telescoping legs as the vulcan arm swings out.
      const t=clamp(b.t/.55,0,1);
      ctx.restore();
      drawRobot({x:b.x-14,y:GROUND_BASE-49,w:28,h:49,unfold:t,squat:0,facing:State.player?.facing||1,
        onGround:true,vx:0,walk:0,t:0,flash:0,hurt:0,alive:true,mounted:true,hp:1,maxHp:1});
      return;
    }
    const door=b.state==='enter'?Math.sin(clamp(b.t/.42,0,1)*Math.PI):0;
    cabin(booth.h,b.state==='shake'?1:b.shake>0?.35:0,door);
    if (b.state==='shake') {
      for (let i=0;i<3;i++) rect(-14+i*12,-booth.h-4-((b.t*40+i*7)%9),2,2,'#cfe8ff');
    }
    ctx.restore();
    const p=State.player;
    if (b.state==='idle' && p && Math.abs(mid(p)-b.x)<60 && !p.riding) {
      const y=GROUND_BASE-booth.h-15+Math.sin(State.runTime*6)*1.5;
      rect(b.x-22,y,44,11,'#0a1530e8');rect(b.x-22,y,44,1,light);
      ctx.fillStyle=light;ctx.font='bold 7px monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';
      ctx.fillText('↑ TOI-BOT',b.x,y+8.5);
      ctx.textAlign='left';
    }
  }
  function draw() {
    const s=state();
    if (!s) return;
    for (const b of s.booths) drawBooth(b);
    const r=s.robot, p=State.player;
    if (r && (r.alive || r.explodeT>0) && !(r.mounted && p && !p.alive)) {
      if (!(r.mounted && p?.invuln>0 && r.hurt<=0 && Math.floor(p.invuln*20)%2===0 && false)) drawRobot(r);
    }
    if (r && r.alive && !r.mounted && p && !p.riding && Math.abs(mid(p)-mid(r))<50) {
      const y=r.y-18;
      rect(mid(r)-15,y,30,10,'#0a1530e8');
      ctx.fillStyle=light;ctx.font='bold 7px monospace';ctx.textAlign='center';
      ctx.fillText('↑ RIDE',mid(r),y+8);ctx.textAlign='left';
    }
  }
  function drawBullet(b) {
    if (b.kind!=='flush') return false;
    ctx.fillStyle=ink;ctx.beginPath();ctx.arc(b.x+4,b.y+4,4.6,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#2a9bff';ctx.beginPath();ctx.arc(b.x+4,b.y+4,3.6,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#bfe7ff';ctx.fillRect(b.x+2,b.y+2,2,1.5);
    State.particles.push({x:b.x+4,y:b.y+4,vx:-b.vx*.1,vy:.2,t:.25,col:'#59b8ff',s:1.5});
    return true;
  }
  function status() {
    const s=state(), r=s?.robot;
    return s ? {booths:s.booths.map(b=>b.state),used:s.used,riding:riding(),
      robot:r?{hp:r.hp,maxHp:r.maxHp,alive:r.alive,mounted:r.mounted,x:r.x}:null} : null;
  }
  return {setup,clear,drive,absorb,respawn,park,draw,drawBullet,riding,robot,status,near,
    hidden:()=>!!State.player?.hidden};
})();
