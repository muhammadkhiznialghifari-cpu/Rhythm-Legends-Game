// Canvas scene for Harmonic Summon.
function drawStarVoyage(canvas,{banner=false,lite=false,tone='#ffd884',duration=14000}={}){
    const ctx=canvas.getContext('2d');
    if(!ctx)return ()=>{};
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tau=Math.PI*2;
    // The visual seed is independent of the item draw.
    let seed=7089;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const stars=Array.from({length:lite?120:350},()=>[rnd(),rnd(),rnd(),rnd()*tau]);
    const particles=Array.from({length:lite?26:82},()=>[rnd()*tau,rnd(),rnd()]);
    const smooth=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
    const disk=(c,x,y,r,fill)=>{
        c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
    };
    function glow(c,x,y,r,col,alpha){
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,col);g.addColorStop(1,col+'00');
        c.save();c.globalAlpha*=alpha;disk(c,x,y,r,g);c.restore();
    }
    function makePlanet(){
        const layer=document.createElement('canvas');
        layer.width=layer.height=lite?480:960;
        const c=layer.getContext('2d'),scale=layer.width/480;
        c.setTransform(scale,0,0,scale,layer.width/2,layer.width/2);
        c.rotate(-.38);
        glow(c,0,0,164,'#8d72ff',.56);
        function rings(front){
            c.save();c.scale(1,.235);
            for(let r=124;r<224;r+=1.25){
                if(r>172&&r<180||r>207&&r<215)continue;
                c.globalAlpha=(r>205?.28:.7)*(.3+.7*rnd());
                c.strokeStyle=r<142?'#7d89ec':r<180?'#ffd9bd':'#d8a1ff';
                c.lineWidth=1.35;
                c.beginPath();c.arc(0,0,r,front?0:Math.PI,front?Math.PI:tau);c.stroke();
            }
            c.restore();
        }
        rings(false);
        const sphere=c.createRadialGradient(-64,-80,2,-38,-55,164);
        ['#fff5cf','#ffb986','#cf6ba0','#6946a9','#281d61','#0a0a26'].forEach((col,i)=>sphere.addColorStop(i/5,col));
        disk(c,0,0,110,sphere);c.save();c.clip();
        for(let y=-110;y<110;y+=2){
            c.lineWidth=1+rnd()*5;c.strokeStyle=y%10?'#1d174b24':'#ffc89333';
            c.beginPath();c.moveTo(-120,y);c.quadraticCurveTo(-15,y+34,120,y-1);c.stroke();
        }
        const shade=c.createLinearGradient(-60,-100,34,65);
        shade.addColorStop(0,'#35225b00');shade.addColorStop(1,'#090a2be6');c.fillStyle=shade;c.fillRect(-110,-110,220,220);
        c.restore();rings(true);
        return layer;
    }
    const planet=makePlanet();
    let w,h,m,sky,frame=0,last=-Infinity;
    const start=performance.now();
    function resize(){
        w=canvas.clientWidth;h=canvas.clientHeight;
        if(!w||!h)return;
        const scale=Math.min(devicePixelRatio||1,(lite?960:1700)/Math.max(w,h),2);
        canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
        ctx.setTransform(scale,0,0,scale,0,0);m=Math.min(w,h);
        sky=document.createElement('canvas');sky.width=canvas.width;sky.height=canvas.height;
        const c=sky.getContext('2d');
        c.setTransform(scale,0,0,scale,0,0);
        c.fillStyle='#04071c';c.fillRect(0,0,w,h);
        glow(c,w*.65,h*.48,w*.65,'#28205e',.86);
        c.globalCompositeOperation='lighter';
        for(let i=0;i<90;i++){
            const x=rnd(),y=.83-.68*x+.09*Math.sin(9*x)+.23*(rnd()-.5);
            glow(c,x*w,y*h,(.045+rnd()*.23)*m,x<.42?'#146b9a':i%3?'#7034b7':'#984088',.055+rnd()*.105);
        }
    }
    function draw(time){
        if(!canvas.isConnected)return;
        const t=reduce?.68:banner?0:Math.min(1,(time-start)/duration);
        if(time-last<1000/(lite?30:60)&&t<1){frame=requestAnimationFrame(draw);return}
        last=time;
        if(canvas.clientWidth!==w||canvas.clientHeight!==h)resize();
        if(!w||!h)return;
        ctx.drawImage(sky,0,0,w,h);
        const twist=smooth((t-.36)/.39),warp=twist*(1-smooth((t-.76)/.22));
        const cx=w*.5,cy=h*.48;
        const ink=t>.59?tone:'#86eaff';
        for(const [u,v,z,a] of stars){
            const x=((u+1-t*(.11+z*.25))%1)*w,y=((v+t*z*.12)%1)*h;
            ctx.globalAlpha=.35+.55*z;
            disk(ctx,x,y,.4+z*z*1.15,'#e5edff');
            if(z>.95)glow(ctx,x,y,9,'#aecbff',.48);
        }
        ctx.globalAlpha=1;
        const radius=banner?Math.min(h*.96,w*.28):m*(.52+.7*twist);
        const px=banner?w*.755:w*(.87-.34*t-.93*twist);
        const py=banner?h*.50:h*(.32+.12*t-.52*twist);
        ctx.drawImage(planet,px-radius,py-radius,radius*2,radius*2);
        if(banner)return;
        // Three orbiting trails converge on the gate. The release fans out on the final chord.
        if(!reduce){
            ctx.save();
            ctx.translate(cx,cy);
            const release=smooth((t-12/14)*7);
            const orbit=m*(.65-.54*smooth(t*1.3));
            ctx.rotate(-.32);
            for(let j=0;j<3;j++){
                const angle=t*tau*(1.4+j*.12)+j*tau/3;
                for(let k=0;k<(lite?7:25);k++){
                    const a=angle-k*(lite?.08:.025);
                    ctx.globalAlpha=(1-release)*(.8-k/(lite?9:32));
                    disk(ctx,Math.cos(a)*orbit,Math.sin(a)*orbit*.44,k?1.4:3.5,j===0?'#fff':ink);
                }
            }
            if(release>0){
                ctx.globalAlpha=(1-release)*.9;
                for(const [angle,z] of particles){
                    const d=m*(.12+release*(.3+z*.58));
                    disk(ctx,Math.cos(angle)*d,Math.sin(angle)*d,1+z*2,ink);
                }
            }
            ctx.restore();
        }
        glow(ctx,cx,cy,.57*m,ink,.37*twist);
        // Trace a curved flight path, then bank around the centre and dive into it.
        function point(v){
            if(v<.5){
                const k=v*2;
                return [w*(-.1+.84*k),h*(.68-.21*Math.sin(tau*k)-.2*k)];
            }
            const k=Math.min(1,(v-.5)/.35),a=k*tau*1.25;
            return [cx+w*.24*(1-k)*Math.cos(a),cy+m*.35*(1-k)*Math.sin(a)];
        }
        for(const [angle,z,s] of particles){
            const a=angle+twist*.57;
            const r=((z+twist*.96)%1)**2;
            const dx=Math.cos(a)*w*.74,dy=Math.sin(a)*h*.74;
            ctx.globalAlpha=warp*(.3+.65*s);
            ctx.strokeStyle=ink;ctx.lineWidth=.7+1.6*s;ctx.beginPath();
            ctx.moveTo(cx+r*dx,cy+r*dy);ctx.lineTo(cx+r*dx*(1+.24*warp),cy+r*dy*(1+.24*warp));ctx.stroke();
        }
        ctx.globalAlpha=1;
        if(t<.97){
            ctx.save();ctx.globalCompositeOperation='lighter';
            const [x,y]=point(t);
            for(let band=-1;band<=1;band++){
                let [prevX,prevY]=[x,y];
                for(let j=1;j<=40;j++){
                    const f=j/40,[ax,ay]=point(t-.115*f);
                    const by=ay+band*m*.026*Math.sin(f*4)*f;
                    ctx.globalAlpha=(1-f)**1.5*(1-smooth((t-.81)/.16));
                    ctx.lineWidth=(1-f)*m*(band?.005:.013)+.5;
                    ctx.strokeStyle=band===0?'#e9faff':band===1?ink:'#ac70ff';
                    ctx.beginPath();ctx.moveTo(prevX,prevY);ctx.lineTo(ax,by);ctx.stroke();
                    [prevX,prevY]=[ax,by];
                }
            }
            ctx.globalAlpha=1-smooth((t-.82)/.12);
            glow(ctx,x,y,.13*m,ink,.84);glow(ctx,x,y,.045*m,'#ffffff',.94);
            disk(ctx,x,y,.013*m,'white');ctx.restore();
        }
        // A rotating constellation traces the rarity before the facets meet.
        if(t>.48&&!banner){
            const u=(t-.48)/.52, sides=tone==='#ffda7e'?5:tone==='#ce9aff'?4:3;
            ctx.save();ctx.translate(cx,cy);ctx.rotate(u*2);
            ctx.globalAlpha=Math.min(1,u*6)*.75;
            ctx.strokeStyle=ink;ctx.lineWidth=1.3;
            for(let ring=0;ring<(lite?1:3);ring++){
                ctx.rotate(-u*3.2+ring);ctx.beginPath();
                const radius=m*(.21+.055*ring+.52*(1-smooth(u*2))+smooth((u-.78)*5)*.37);
                for(let i=0;i<=sides;i++){
                    const a=tau*i/sides,x=Math.cos(a)*radius,y=Math.sin(a)*radius;
                    ctx.lineTo(x,y);
                    ctx.fillStyle=ink;ctx.fillRect(x-2,y-2,4,4);
                }
                ctx.stroke();
            }
            ctx.restore();
        }
        // Facets arrive on different trajectories and lock into the reward crystal.
        if(t>.69){
            const size=m*.155;
            ctx.save();ctx.translate(cx,cy);ctx.scale(size,size);
            const shape=[[0,-1],[.62,-.08],[0,1],[-.62,-.08]];
            for(let j=0;j<4;j++){
                const k=1-smooth((t-.69-.019*j)/.18),a=j*tau/4;
                ctx.save();ctx.translate(2.4*k*Math.cos(a),2.4*k*Math.sin(a));ctx.rotate(2*k);
                ctx.globalAlpha=(1-k)*(.98-.14*j);ctx.beginPath();ctx.moveTo(-.1,-.12);
                ctx.lineTo(...shape[j]);ctx.lineTo(...shape[(j+1)%4]);ctx.closePath();
                ctx.fillStyle=j===3?'#fff':ink;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=.012;ctx.stroke();ctx.restore();
            }
            ctx.restore();
        }
        if(!reduce&&t<1)frame=requestAnimationFrame(draw);
    }
    draw(start);
    return ()=>cancelAnimationFrame(frame);
}
