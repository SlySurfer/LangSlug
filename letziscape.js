// Painted scenery for Letzigrund night: the Altstetten shopping street, the
// inside of a number 2 tram and the stadium with its wooden roof ring. Every
// layer is painted once at double resolution and reused. Texture rolls use
// their own seed so they never disturb gameplay randomness.
const LetziScape=(()=>{
  const ink='#0a0c1f', orange='#ff6a13', white='#f6f4ee';
  let g=null, seed=27;
  const rnd=n=>Math.floor(n*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
  const pick=a=>a[rnd(a.length)];
  function paint(w,h,fn) {
    const tile=document.createElement('canvas');
    tile.width=Math.ceil(w*2);tile.height=Math.ceil(h*2);
    g=tile.getContext('2d');
    g.scale(2,2);
    fn(w,h);
    g=null;
    return {tile,w,h};
  }
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function fade(y,Y,...colors) {
    const f=g.createLinearGradient(0,y,0,Y);
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));
    return f;
  }
  function glow(x,y,size,c,power='66') {
    const f=g.createRadialGradient(x,y,0,x,y,size);
    f.addColorStop(0,c+power);f.addColorStop(.35,c+'26');f.addColorStop(1,c+'00');
    r(x-size,y-size,size*2,size*2,f);
  }
  function text(s,x,y,size,c,align='left',weight='bold',font='Arial, sans-serif') {
    g.fillStyle=c;g.font=weight+' '+size+'px '+font;g.textAlign=align;g.textBaseline='alphabetic';
    g.fillText(s,x,y);
  }
  function poly(c,...xy) {
    g.fillStyle=c;g.beginPath();g.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
    g.closePath();g.fill();
  }
  function line(c,w,...xy) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
    g.stroke();
  }
  function stamp(layer,x,y=0) {
    ctx.drawImage(layer.tile,0,0,layer.tile.width,layer.tile.height,Math.round(x*4)/4,y,layer.w,layer.h);
  }
  const lit=['#ffd796','#ffbf6b','#fff2c4','#f3a35f','#8fb8ff','#ffe6a8'];

  // -- Street ------------------------------------------------------------
  let street=null;
  const STREET=2400, CHUNK=480;
  function sky(w,h) {
    r(0,0,w,h,fade(0,150,'#070a1d','#141a3f','#33285a','#6a3a68'));
    for(let i=0;i<w*.25;i++){const x=rnd(w),y=rnd(80);r(x,y,.6,.6,'#d8e6ff'+pick(['55','88','bb']));}
  }
  function skyline(w) {
    // Distant Zürich West: slab blocks, cranes and the green Prime Tower.
    for(let x=-20;x<w;x+=10+rnd(22)){
      const bw=14+rnd(26),bh=22+rnd(40);
      r(x,128-bh,bw,bh,pick(['#1a1d3c','#1d2246','#221f45']));
      for(let j=0;j<bh-6;j+=5)for(let i=2;i<bw-2;i+=4) if(rnd(5)===0) r(x+i,128-bh+3+j,1.5,1.5,pick(lit)+'aa');
    }
    const towers=[150,690,1230];
    for(const tx of towers) if(tx<w) {
      poly('#13324a',tx,128,tx,40,tx+22,44,tx+26,128);
      poly('#1f5470',tx+2,128,tx+2,46,tx+10,47,tx+12,128);
      for(let y=48;y<126;y+=4) r(tx+3,y,20,.5,'#7fe0d044');
      r(tx+9,36,2,6,'#ff4a5e');glow(tx+10,37,6,'#ff4a5e','88');
    }
    for(let k=0;k<3;k++) {
      const cx=420+k*740;
      if(cx>w) continue;
      line('#2a2d52',1.4,cx,128,cx,30,cx+46,30);
      line('#2a2d52',.7,cx,36,cx+40,30);
      r(cx+42,30,1,14,'#2a2d52');r(cx+38,44,8,5,'#2a2d52');
      r(cx-1,28,2,2,'#ff4a5e');
    }
  }
  function shop(x,w,kind) {
    // Ground-floor storefront between y=124 and y=176.
    r(x,124,w,52,'#151628');
    if(kind==='migros') {
      r(x,124,w,15,white);r(x,138,w,1.5,orange);
      poly(orange,x+6,136,x+6,126,x+10,126,x+13,131,x+16,126,x+20,126,x+20,136,x+17,136,x+17,131,x+13,135.5,x+9,131,x+9,136);
      text('MIGROS',x+25,135,11,orange,'left','900');
      glow(x+w/2,131,w*.6,'#ff9a4a','30');
    } else if(kind==='coop') {
      r(x,124,w,15,'#fbfbf8');r(x,138,w,1.5,'#d55500');
      text('coop',x+w/2,136,13,'#ff6400','center','900');
      glow(x+w/2,131,w*.6,'#ff8a2a','2a');
    } else if(kind==='kebab') {
      r(x,124,w,13,'#7a1420');text('ALTSTETTEN KEBAB',x+w/2,133.5,7,'#ffd36e','center');
    } else if(kind==='bank') {
      r(x,124,w,13,'#1c2a52');text('BANCOMAT',x+w/2,133.5,7,'#9fd7ff','center');
    } else if(kind==='kiosk') {
      r(x,124,w,13,'#0f4a6a');text('KIOSK',x+w/2,133.5,8,'#fff1b3','center');
    }
    const top=kind==='migros'||kind==='coop'?141:139;
    // Shop windows with shelves, crates and price boards behind the glass.
    for(let i=4;i<w-8;i+=34) {
      const ww=Math.min(30,w-8-i);
      r(x+i,top,ww,28,kind==='migros'||kind==='coop'?'#ffe9b8':'#5d4a63');
      r(x+i,top,ww,28,fade(top,top+28,'#ffffff22','#ffb46a33','#00000044'));
      for(let s=top+6;s<top+27;s+=7){
        r(x+i+1,s,ww-2,1,'#7a5a3e');
        for(let k=x+i+2;k<x+i+ww-3;k+=3+rnd(3)) r(k,s-3-rnd(2),2,3+rnd(2),pick(['#ff6a13','#2b9f4a','#e8d24a','#d43a3a','#3a6bd6','#f2f2f2']));
      }
      r(x+i,top,ww,1,'#ffffff66');
      r(x+i-1,top-1,1,30,'#0c0c18');
    }
    // Sliding door and the yellow-orange welcome mat.
    const dx=x+w-30;
    r(dx,top-2,24,35,'#c9e0ee55');r(dx+12,top-2,1,35,'#9ab');
    r(dx-1,169,26,3,kind==='migros'||kind==='coop'?orange:'#56435b');
  }
  function building(x,w,h,kind) {
    const base=124, top=base-h;
    const col=pick(['#2a2c4d','#2f2a4c','#262f4f','#33304f','#3a2f45']);
    r(x,top,w,h,col);
    r(x,top,w,2,'#ffffff18');
    r(x+w-2,top,2,h,'#00000033');
    for(let y=top+8;y<base-12;y+=17) for(let i=6;i<w-10;i+=16) {
      const on=rnd(3)>0;
      r(x+i,y,9,11,on?pick(lit):'#141a31');
      if(on) {r(x+i,y,9,11,fade(y,y+11,'#ffffff30','#00000000'));r(x+i+4,y,1,11,'#00000035');glow(x+i+4,y+5,9,'#ffc27a','18');}
      r(x+i-1,y+11,11,1.4,'#00000055');
    }
    if(rnd(2)) r(x+8,top-6,10,6,col);
    shop(x,w,kind);
  }
  function fence(x,w) {
    // Construction site fence where the Toi-Toi waits.
    for(let i=0;i<w;i+=22) {
      r(x+i,136,21,40,'#d8d8d0');
      for(let j=0;j<40;j+=4) r(x+i,136+j,21,.6,'#9a9a90');
      for(let k=0;k<21;k+=4) r(x+i+k,136,.6,40,'#9a9a90');
      r(x+i,136,1,40,'#5a5a58');
      r(x+i+2,174,16,4,'#d23a2a');r(x+i+4,174,4,4,white);r(x+i+12,174,4,4,white);
    }
    r(x+10,128,w-20,8,'#ffd84a');text('BAUSTELLE · ZÜRICH WEST',x+w/2,134.5,6,'#1c1c24','center');
  }
  function stop(x) {
    // VBZ shelter for line 2, Farbhof direction.
    r(x,104,120,2,'#9fb6d8');r(x,106,120,3,'#2a3a66');
    for(const px of [x+4,x+60,x+114]) r(px,109,2,67,'#8fa3c8');
    r(x+6,110,108,48,'#9fd4ff1c');r(x+6,110,108,1,'#d8f0ff55');
    r(x+130,92,4,84,'#7d8fb2');
    r(x+120,84,26,14,'#0a3d8c');text('2',x+127,95,10,'#fff');r(x+134,86,10,10,'#ffd400');
    text('H',x+139,94.5,8,'#0a3d8c','center');
    r(x+10,114,40,20,'#0b1530');text('Tram 2 →',x+13,122,6,'#ffd47a');text('Letzigrund 2\'',x+13,130,6,'#ffffff');
    for(let i=0;i<4;i++) r(x+60+i*12,150,9,3,'#2c66c9');
  }
  function road(w) {
    r(0,170,w,54,'#16152a');
    r(0,170,w,6,'#3b3a55');r(0,170,w,1,'#7c7aa3');
    r(0,176,w,48,fade(176,224,'#1b1a33','#0f0f20'));
    for(let x=0;x<w;x+=1) if(rnd(7)===0) r(x,178+rnd(44),1+rnd(3),.6,'#ffffff12');
    // Tram rails catching the shop light.
    for(const y of [194,206]) {r(0,y,w,1.4,'#8c8fb8');r(0,y+1.4,w,.6,'#00000088');}
    for(let x=0;x<w;x+=60) r(x+rnd(20),212,24,.8,'#ffffff20');
  }
  function lamps(w) {
    for(let x=60;x<w;x+=240) {
      r(x,58,2.5,118,'#2a2d48');r(x,58,26,2,'#2a2d48');r(x+20,60,10,3,'#e8e2c0');
      glow(x+25,64,40,'#ffe2a0','55');
      poly('#ffe8b008',x+18,64,x+32,64,x+70,176,x-20,176);
    }
  }
  function wires(w) {
    for(let x=0;x<w;x+=120) {
      line('#0a0c1f',.8,x,48,x+60,52,x+120,48);
      line('#0a0c1f',.5,x,54,x+120,54);
    }
  }
  function buildStreet() {
    seed=27;
    const plan=[];
    // Shops along the street. The fight arenas sit in front of the stores.
    const kinds=['kiosk','migros','bank','coop','kebab','migros','coop','kiosk','migros','coop','bank'];
    let x=170;
    for(const k of kinds) {
      const w=k==='migros'||k==='coop'?150:90;
      plan.push({x,w,h:50+rnd(46),kind:k});
      x+=w+6+rnd(10);
      if(x>2050) break;
    }
    const full={w:STREET,h:H};
    const chunks=[];
    for(let c=0;c<STREET;c+=CHUNK) chunks.push(paint(CHUNK,H,(w,h)=>{
      g.translate(-c,0);
      road(STREET);
      fence(10,150);
      for(const b of plan) if(b.x<c+CHUNK+10 && b.x+b.w>c-10) building(b.x,b.w,b.h,b.kind);
      stop(2140);
      r(2290,40,110,136,'#1d2442');
      lamps(STREET);
      wires(STREET);
      // Pavement edge in front of the shops.
      r(0,172,STREET,4,'#4b4a6a');r(0,172,STREET,.8,'#9a98c4');
    }));
    const far=paint(1400,H,(w,h)=>{sky(w,h);skyline(w);});
    street={chunks,far,full};
  }
  function drawStreet(cam,t) {
    if(!street) buildStreet();
    ctx.save();
    stamp(street.far,-cam*.25);
    for(let i=0;i<street.chunks.length;i++) {
      const x=i*CHUNK-cam;
      if(x>W || x+CHUNK<0) continue;
      stamp(street.chunks[i],x);
    }
    // Wet reflections of the shop signs ripple in the road.
    ctx.globalAlpha=.11+.03*Math.sin(t*2);
    for(let i=0;i<street.chunks.length;i++) {
      const x=i*CHUNK-cam;
      if(x>W || x+CHUNK<0) continue;
      ctx.save();
      ctx.translate(0,2*176+8);ctx.scale(1,-1);
      ctx.beginPath();ctx.rect(x,176-48,CHUNK,46);ctx.clip();
      stamp(street.chunks[i],x);
      ctx.restore();
    }
    ctx.globalAlpha=1;
    // Puddles break the mirror up into streaks.
    const wet=ctx.createLinearGradient(0,176,0,H);
    wet.addColorStop(0,'#0f0f2000');wet.addColorStop(.35,'#0f0f2066');wet.addColorStop(1,'#0b0b18cc');
    ctx.fillStyle=wet;ctx.fillRect(0,176,W,H-176);
    ctx.restore();
  }
  // The tram waiting at the stop at the end of the street.
  function tramSide(x,y,len,doorsOpen=0,label='2  Letzigrund') {
    const h=46, wagon=len/3;
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    const R=(a,b,c,d,col)=>{ctx.fillStyle=col;ctx.fillRect(a,b,c,d);};
    R(-2,-h-6,len+4,h+8,ink);
    R(0,-h-4,len,h+4,'#f2f4f6');
    R(0,-h-4,len,4,'#d4dbe4');
    R(0,-12,len,8,'#1f5fc8');R(0,-4,len,4,'#173f87');
    R(0,-h+12,len,1,'#c6ccd6');
    for(let i=0;i<3;i++) {
      const wx=i*wagon;
      R(wx+wagon-1,-h-4,2,h+4,'#9aa6b8');
      for(let k=8;k<wagon-14;k+=20) {
        R(wx+k,-h+3,15,18,'#16233e');R(wx+k,-h+3,15,4,'#2d4a7a');
        R(wx+k+2,-h+8,4,8,'#ffd7a0');
      }
      const dw=16, dx=wx+wagon/2-dw/2, open=doorsOpen*7;
      R(dx-open,-h+2,dw/2,h-6,'#c8d3e0');R(dx+dw/2+open,-h+2,dw/2,h-6,'#c8d3e0');
      R(dx-open+2,-h+5,dw/2-4,16,'#20345a');R(dx+dw/2+open+2,-h+5,dw/2-4,16,'#20345a');
      if(doorsOpen>0) {R(dx-open+dw/2,-h+2,open*2,h-6,'#ffe2a6');}
    }
    R(len-14,-h+2,12,20,'#16233e');R(len-12,-h-2,10,5,'#101010');
    ctx.fillStyle='#ffb000';ctx.font='bold 4px monospace';ctx.textAlign='right';ctx.fillText(label,len-3,-h+1.5);
    ctx.fillStyle='#fff';ctx.font='bold 6px Arial';ctx.textAlign='left';ctx.fillText('VBZ',6,-6.5);
    R(len-2,-20,3,3,'#fff6c8');
    // Pantograph on the middle wagon.
    ctx.strokeStyle='#3a405a';ctx.lineWidth=1;ctx.beginPath();
    ctx.moveTo(len/2-8,-h-6);ctx.lineTo(len/2,-h-18);ctx.lineTo(len/2+8,-h-6);ctx.stroke();
    R(len/2-6,-h-19,12,1.5,'#3a405a');
    for(let i=0;i<6;i++){ctx.fillStyle='#111';ctx.beginPath();ctx.arc(10+i*(len-20)/5,1,3.2,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }

  // -- Tram interior -------------------------------------------------------
  let cabin=null, cityStrip=null;
  function buildTram() {
    seed=48;
    cityStrip=paint(768,80,(w,h)=>{
      r(0,0,w,h,fade(0,h,'#0d1230','#24204a','#3a2d55'));
      for(let x=-10;x<w;x+=8+rnd(18)) {
        const bw=16+rnd(34),bh=26+rnd(50);
        r(x,h-bh,bw,bh,pick(['#1b1f40','#232348','#1e2a4a']));
        for(let j=4;j<bh-4;j+=7)for(let i=3;i<bw-3;i+=6) if(rnd(3)===0) r(x+i,h-bh+j,3,3,pick(lit)+'cc');
      }
      for(let x=0;x<w;x+=96) {r(x+40,10,2,h-10,'#2b2d4c');r(x+40,10,12,2,'#2b2d4c');glow(x+52,13,16,'#ffd89a','66');}
    });
    cabin=paint(W,H,(w,h)=>{
      // Ceiling, light strip and the advert frames.
      r(0,0,w,h,'#d9dde3');
      r(0,0,w,26,fade(0,26,'#a9b1bf','#cfd5de'));
      r(0,20,w,4,'#fffbe8');glow(w/2,22,200,'#fff6da','33');
      for(let x=30;x<w-30;x+=74) {r(x,8,56,10,'#ffffff');r(x+1,9,54,8,pick(['#ff6a13','#1f5fc8','#2b9f4a','#e8262f']));}
      text('Achtung: Kontrolle!',96,15.5,5.5,'#fff','left');
      // Window band (the city is drawn through it at runtime).
      r(0,30,w,82,'#2a2f3f');
      for(let x=18;x<w-18;x+=58) {r(x,34,52,72,'#00000000');g.clearRect(x,34,52,72);}
      for(let x=18;x<w-18;x+=58) {r(x-2,32,2,76,'#b7bfcc');r(x,32,52,2,'#b7bfcc');r(x,106,52,2,'#b7bfcc');}
      r(w-22,32,2,76,'#b7bfcc');
      // Wall below the windows, VBZ blue band.
      r(0,108,w,68,'#e9ecf0');
      r(0,118,w,5,'#1f5fc8');
      text('VBZ',10,133,8,'#1f5fc8','left','900');
      // Seats in blue moquette.
      for(const sx of [28,92,232,296]) {
        r(sx,128,34,20,'#204f9c');r(sx,128,34,3,'#3a72c8');
        for(let i=0;i<34;i+=3) for(let j=0;j<20;j+=3) if(rnd(3)===0) r(sx+i,128+j,1,1,'#f0a030aa');
        r(sx+2,148,30,6,'#1a3f80');r(sx+4,154,3,22,'#9aa3b2');r(sx+27,154,3,22,'#9aa3b2');
      }
      // Middle doors with their windows and the stop button.
      r(166,36,52,140,'#b3bdc9');r(168,38,23,136,'#c9d2dc');r(193,38,23,136,'#c9d2dc');
      r(171,44,17,60,'#00000000');g.clearRect(171,44,17,60);g.clearRect(196,44,17,60);
      r(191,38,2,136,'#7a8394');
      r(158,110,6,8,'#ffcf00');r(159,111,4,6,'#e8262f');
      r(222,110,6,8,'#ffcf00');r(223,111,4,6,'#e8262f');
      // Yellow grab poles.
      for(const px of [80,158,226,300]) {r(px,24,3,152,'#f3c814');r(px,24,1,152,'#fff3a0');}
      r(0,24,w,2.5,'#c8ced8');
      // Floor.
      r(0,176,w,48,'#3b3f4a');
      r(0,176,w,3,'#ffcf00');
      for(let x=0;x<w;x+=12) r(x,182+(x%24?8:0),8,.8,'#555b68');
      r(0,190,w,34,fade(190,224,'#2c2f39','#17181f'));
      // Gangway bellows at both ends.
      for(const ex of [0,w-14]) {
        r(ex,26,14,150,'#3c3f48');
        for(let y=28;y<176;y+=5) r(ex,y,14,2,'#2a2c33');
      }
    });
  }
  function drawTram(t,speed,wagon,doorOpen,shake) {
    if(!cabin) buildTram();
    ctx.save();
    const jolt=Math.sin(t*23)*.4*shake;
    ctx.translate(0,jolt);
    // City rolls past the windows.
    const scroll=(t*speed)%768;
    stamp(cityStrip,-scroll,30);stamp(cityStrip,768-scroll,30);
    stamp(cabin,0);
    // Hand straps sway with the tram.
    const sway=Math.sin(t*2.3)*.18*(.3+speed/260);
    ctx.fillStyle='#c8ced8';
    for(let x=40;x<W-30;x+=26) {
      if(Math.abs(x-192)<34) continue;
      ctx.save();ctx.translate(x,26);ctx.rotate(sway+Math.sin(t*3+x)*.03);
      ctx.fillStyle='#6a7080';ctx.fillRect(-.5,0,1,12);
      ctx.fillStyle='#f3c814';ctx.beginPath();ctx.arc(0,15,3.2,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#d9dde3';ctx.beginPath();ctx.arc(0,15,2,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
    // Gangway door glow to the next wagon.
    if(doorOpen>0) {
      ctx.globalAlpha=doorOpen;
      ctx.fillStyle='#ffe9a8';ctx.fillRect(W-14,40,14,136);
      ctx.globalAlpha=1;
    }
    ctx.restore();
  }

  // -- Stadium ---------------------------------------------------------------
  let bowl=null;
  function buildStadium() {
    seed=91;
    bowl=paint(W,H,(w,h)=>{
      r(0,0,w,h,'#05060f');
      // Night sky through the oval roof opening.
      g.save();g.beginPath();g.ellipse(w/2,58,150,26,0,0,Math.PI*2);g.clip();
      r(0,0,w,h,fade(30,90,'#0a1030','#1a1c46','#2c2a52'));
      for(let i=0;i<60;i++) r(rnd(w),20+rnd(60),.6,.6,'#ffffffaa');
      // Uetliberg ridge and the flats of Aussersihl beyond the bowl.
      g.beginPath();g.moveTo(0,84);
      for(let x=0;x<=w;x+=8) g.lineTo(x,74-Math.sin(x/70)*10-Math.sin(x/23)*2);
      g.lineTo(w,90);g.lineTo(0,90);g.closePath();g.fillStyle='#10182c';g.fill();
      for(let x=60;x<w-60;x+=26+rnd(20)) {const bh=8+rnd(10);r(x,84-bh,14,bh,'#1a2140');for(let k=0;k<5;k++)r(x+2+rnd(10),84-bh+2+rnd(bh-3),1.4,1.4,pick(lit));}
      g.restore();
      // Warm wooden roof ring: slatted underside around the opening.
      g.save();
      g.beginPath();g.rect(0,0,w,104);g.ellipse(w/2,58,150,26,0,0,Math.PI*2,true);g.clip('evenodd');
      r(0,0,w,104,fade(0,104,'#7a2f1a','#9b4426','#5a2414'));
      for(let x=0;x<w;x+=1.6) r(x,0,.5,104,'#00000030');
      for(let y=6;y<100;y+=9) r(0,y,w,.4,'#ffb07a18');
      for(const [lx,ly] of [[60,18],[110,9],[190,6],[270,9],[322,18],[90,96],[300,96]]) {r(lx,ly,14,4,'#2a1a14');r(lx+3,ly+3,8,1,'#ffeccb');}
      g.restore();
      g.strokeStyle='#e9d8c8';g.lineWidth=1.2;g.beginPath();g.ellipse(w/2,58,150,26,0,0,Math.PI*2);g.stroke();
      // Mast ring of floodlights along the roof edge.
      for(let i=0;i<14;i++) {
        const a=Math.PI+i*Math.PI/13, x=w/2+Math.cos(a)*146, y=58+Math.sin(a)*24;
        line('#cfd6e2',.8,x,y,x+(x-w/2)*.06,y-22);
      }
      // Stands: red seats in tiers, back to front.
      const tiers=[[100,'#5e1418'],[112,'#7a1a1e'],[124,'#931f22']];
      r(0,96,w,60,'#3a0d10');
      for(const [y,c] of tiers) {
        r(0,y,w,12,c);
        for(let x=0;x<w;x+=2.4) r(x,y+1+((x*7)%3),1.6,2.2,'#c4363a');
        r(0,y+11,w,1,'#00000066');
      }
      // Pitch: mown stripes in perspective.
      poly('#1f7a2a',38,140,346,140,384,164,0,164);
      for(let i=0;i<12;i++) {
        const a=38+i*25.7, b=a+25.7, c=i*32, d=c+32;
        if(i%2) poly('#2a9a36',a,140,b,140,d,164,c,164);
      }
      line('#e9f5e5',.6,192,140,192,164);
      g.strokeStyle='#e9f5e5';g.lineWidth=.6;g.beginPath();g.ellipse(192,151,22,5,0,0,Math.PI*2);g.stroke();
      // Running track in red with white lanes, the floor of the fight.
      r(0,164,w,60,'#a8432f');
      poly('#b34a33',0,164,w,164,w,176,0,176);
      for(let k=0;k<5;k++) line('#f1e2d6',.5,0,166+k*2.4,w,166+k*2.4);
      r(0,176,w,48,fade(176,224,'#a2402c','#6a2a1e'));
      for(let k=0;k<4;k++) line('#f1e2d688',.6,0,188+k*9,w,188+k*9);
      // Advertising boards along the pitch.
      r(0,157,w,7,'#0b1030');
      for(let x=0;x<w;x+=64) {
        text(pick(['NIE USENAND GAH','ZÜRI','LETZIGRUND','SÜDKURVE']),x+32,162.5,4.5,'#e9eefc','center');
        r(x+62,157,2,7,'#1c2a6a');
      }
    });
  }
  function drawStadium(t,crowd=1) {
    if(!bowl) buildStadium();
    stamp(bowl,0);
    ctx.save();
    // Südkurve choreo: giant grey letters over the right-hand stand.
    const letters='SÜDKURVE';
    for(let i=0;i<letters.length;i++) {
      const x=218+i*19, y=99+Math.sin(t*1.7+i*.7)*1.2*crowd;
      ctx.fillStyle='#b9bec9';ctx.fillRect(x-1,y-1,17,30);
      ctx.fillStyle='#d9dde6';ctx.fillRect(x,y,15,28);
      ctx.fillStyle='#262838';ctx.font='900 22px Arial';ctx.textAlign='center';ctx.fillText(letters[i],x+7.5,y+24);
    }
    ctx.textAlign='left';
    // Crowd heads bobbing on the left stands.
    for(let x=4;x<212;x+=5) {
      const y=104+((x*13)%22)+Math.abs(Math.sin(t*6*crowd+x))*1.4*crowd;
      ctx.fillStyle=(x/5)%3<1?'#1d4fb8':(x/5)%3<2?'#e9eefc':'#20242e';
      ctx.fillRect(x,y,3,3);
      if((x/5)%7<1){ctx.fillStyle='#ffffffcc';ctx.fillRect(x+1,y-5-Math.sin(t*8+x)*2,1,5);}
    }
    // Floodlights flare and pyro smoke drifts across the curve.
    for(const [x,y] of [[40,14],[150,4],[236,4],[346,14]]) {
      const f=ctx.createRadialGradient(x,y,0,x,y,34);
      f.addColorStop(0,'#ffffffee');f.addColorStop(.18,'#fff8d888');f.addColorStop(1,'#fff8d800');
      ctx.fillStyle=f;ctx.fillRect(x-34,y-34,68,68);
    }
    for(let i=0;i<9;i++) {
      const x=(200+i*31+t*8*(1+i%3))%460-40, y=70+((i*37)%40)+Math.sin(t+i)*4;
      const s=ctx.createRadialGradient(x,y,0,x,y,30);
      s.addColorStop(0,'#c8d0e055');s.addColorStop(1,'#c8d0e000');
      ctx.fillStyle=s;ctx.fillRect(x-30,y-30,60,60);
    }
    // Blue flares in the curve.
    for(let i=0;i<6;i++) {
      const x=224+i*26, y=126+Math.sin(i)*3;
      const on=Math.sin(t*14+i*3)>-.6;
      if(!on) continue;
      const f=ctx.createRadialGradient(x,y,0,x,y,9);
      f.addColorStop(0,'#bfe0ffee');f.addColorStop(.4,'#3a7cffaa');f.addColorStop(1,'#3a7cff00');
      ctx.fillStyle=f;ctx.fillRect(x-9,y-9,18,18);
    }
    ctx.restore();
  }
  return {drawStreet,drawTram,drawStadium,tramSide,length:STREET};
})();
