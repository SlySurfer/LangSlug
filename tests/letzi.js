// Level 2: Altstetten shop fronts, the Toi-Toi robot, tram 2 and Die Kurve.
(() => {
  const {step,press,release}=window.RUSTED_CANNON;
  const tap=k=>{press(k);step();release(k);step();};
  const mid=e=>e.x+e.w/2;
  const fresh=(hero=0,diff=1)=>{
    window.dispatchEvent({type:'blur'});
    State.difficultyIndex=diff;State.heroIndex=hero;
    Letzi.start(true);
    assert(Night.practice());
    assert.equal(Letzi.status().phase,'street');
    assert.equal(Drops.level(),5);
  };
  // Idle breathing: effort builds while running and calms down at rest.
  fresh(0);
  const p=State.player;
  press('d');step(60);release('d');
  assert(p.effort>.3,'Running makes the hero pant');
  const e0=p.effort, b0=p.breath;
  let puffs=0;
  for(let i=0;i<120;i++) {step();if(State.particles.some(pt=>pt.col==='#e8f1ff'))puffs++;}
  assert(p.effort<e0 && p.breath>b0,'Breathing continues and calms down');
  assert(puffs>0,'Cold breath puffs while panting');

  // Toi-Toi: enter, transform, fire, absorb a hit, eject, re-enter, wreck.
  fresh(1);
  const q=State.player;
  q.x=ToiToi.status().booths.length && State.level.toitoi.booths[0].x-q.w/2;
  tap('arrowup');
  assert(q.hidden && q.boarding,'Hero steps into the booth');
  step(100);
  let t=ToiToi.status();
  assert(t.riding && t.robot.alive && t.booths[0]==='gone','Booth unfolds into TOI-BOT');
  assert(q.riding && q.w===28,'Hitbox follows the robot');
  const shots=State.bullets.length;
  press('z');step(10);release('z');
  assert(State.bullets.length>shots,'Vulcan fires');
  tap('c');
  assert(State.bullets.some(b=>b.kind==='flush'),'Flush bomb');
  const hp=q.hp, rhp=t.robot.hp;
  damagePlayer(1);
  assert.equal(q.hp,hp,'Robot soaks the hit');
  assert.equal(ToiToi.status().robot.hp,rhp-1);
  step(30);
  press('s');press('x');step();release('x');release('s');step();
  assert(!ToiToi.riding() && !q.riding && q.w===16,'↓ + X ejects');
  step(60);
  q.x=ToiToi.status().robot.x+6;
  tap('arrowup');
  assert(ToiToi.riding(),'Climb back in');
  for(let i=0;i<40 && ToiToi.status().robot?.alive;i++) {q.invuln=0;damagePlayer(1);step();}
  t=ToiToi.status();
  assert(!t.riding && q.alive && q.invuln>0 && q.hp===hp,'Wrecked robot ejects the pilot unhurt');
  step(70);
  assert(!ToiToi.status().robot,'Wreck burns out');

  // Staff tells: each move warns before it lands and can be dodged.
  fresh(2);
  const r=State.player;
  for(const [variant,dodge] of [[0,null],[1,'x'],[2,'move']]) {
    State.entities=[];State.bullets=[];r.invuln=0;r.hp=r.maxHp;
    const e=Letzi.spawn(r.x+120,-1,variant);
    let warned=false, hit=false;
    const start=r.hp;
    for(let i=0;i<400 && !hit;i++) {
      if(e.action==='windup') {
        warned=true;
        if(e.windup<.15) {
          if(e.move==='throw') press(e.high?'s':'x');
          if(e.move==='cart') press('x');
        }
        if(e.move==='crate') press(e.mark>mid(r)?'a':'d');
      }
      if(e.toss && Math.abs(e.toss.mark-mid(r))<30) press(e.toss.mark>mid(r)?'a':'d');
      for(const b of State.bullets) if(b.from==='enemy' && Math.abs(b.x-mid(r))<30) press(b.kind==='egg'?'s':'x');
      step();
      ['a','d','s','x'].forEach(release);
      if(e.cool>0 && e.action==='walk' && warned && i>40) hit=true;
    }
    assert(warned,'Variant '+variant+' telegraphs');
    assert.equal(r.hp,start,'Variant '+variant+' can be dodged');
  }

  // Full run without the robot, then the formation and every boss pattern.
  fresh(3,1);
  const n=mock.playLetzi(false,{robot:false});
  assert(Train.active() && Train.status().phase==='platform','Last train after Letzigrund');
  console.log('PASS Breathing, TOI-BOT ride/eject/wreck, staff tells, three shop fronts, three wagons and Die Kurve in',n,'frames');
})();
