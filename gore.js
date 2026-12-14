'use strict';

function landscape(now) {
    if (now.getMonth() === 1 && now.getDate() === 3) return 'rojstni-dan.webp';
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return 'ozadja/' + month + '.webp';
}

// Večerna pokrajina, izrisana pri velikosti zaslona.
function paint() {
    const canvas = document.querySelector('#night');
    const c = canvas.getContext('2d');
    const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio);
    canvas.width = w*d;
    canvas.height = h*d;
    c.scale(d,d);
    let seed = 113;
    const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296;
    const gradient = (y,end,...colors) => {
        let g = c.createLinearGradient(0,y,0,end);
        colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
        return g;
    };
    function disc(x,y,r,color) {
        c.fillStyle=color;
        c.beginPath();
        c.arc(x,y,r,0,Math.PI*2);
        c.fill();
    }
    function glow(x,y,r,color) {
        let g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color);
        g.addColorStop(1,'transparent');
        disc(x,y,r,g);
    }
    function shape(color,points) {
        c.fillStyle=color;
        c.beginPath();
        for(const [x,y] of points)c.lineTo(x,y);
        c.closePath();
        c.fill();
    }
    c.fillStyle=gradient(0,.69*h,'#10112f','#222157','#49408c','#9264b0','#ffad9d');
    c.fillRect(0,0,w,h);
    glow(w*.2,h*.66,w*.4,'#ff918647');
    for(let i=0;i<w*h/5300;i++) {
        const x=random()*w,y=random()*h*.56,a=.25+random()*.72;
        c.globalAlpha=a;
        disc(x,y,.4+random()*.9,'#fffbf9');
        if(i%11===0){
            let r=2+random()*3;
            shape('#fff7df',[[x-r,y],[x-.7,y-.8],[x,y-r*1.35],[x+.7,y-.8],[x+r,y],[x+.7,y+.8],[x,y+r*1.35],[x-.7,y+.8]]);
            glow(x,y,3*r,'#ede5ff50');
        }
    }
    c.globalAlpha=1;
    const portrait=w<700 && h>w;
    const mx=w*(portrait?.93:.808),my=h*(portrait?.14:h<=600?.184:.244),r=Math.min(w*.036,h*.045);
    c.save();
    c.translate(mx,my);
    c.rotate(.68);
    c.translate(-mx,-my);
    glow(mx,my,r*3.4,'#ffe9b838');
    c.fillStyle='#ffedbc';
    c.beginPath();
    c.arc(mx,my,r,-.94,3.8);
    c.bezierCurveTo(mx-r*.7,my+r*.52,mx+r*1.14,my+r*.35,mx+r*.59,my-r*.81);
    c.fill();
    c.restore();
    c.save();
    // Na telefonu naj bodo vrhovi vidni ob straneh mreže.
    if(portrait){
        c.translate(-w*.15,h*.13);
        c.scale(w*1.3/1440,h*.87/900);
    }else c.scale(w/1440,h/900);
    for(const [x,y,size] of [[-50,319,1.3],[190,370,.75],[50,374,.4],[955,337,.8],[1250,297,1.2],[1320,370,.6],[1015,403,.45]]) {
        c.save();c.translate(x,y);c.scale(size,size);
        c.fillStyle='#ffcad52e';
        c.fill(new Path2D('M0 5 Q42 3 65 -6 Q75 -14 91 -12 C117 -37 146 -33 165 -15 Q193 -16 212 -4 L294 3 Q177 9 0 5 M80 15 L196 13 L267 16 Z'));
        c.restore();
    }
    function ridge(points,fill,jitter=2){
        let path=[[0,900]];
        for(let i=1;i<points.length;i++){
            const [x0,y0]=points[i-1],[x1,y1]=points[i];
            for(let x=x0;x<x1;x+=4)path.push([x,y0+(x-x0)/(x1-x0)*(y1-y0)+jitter*random()]);
        }
        shape(fill,[...path,points.at(-1),[1440,900]]);
    }
    ridge([[0,430],[74,402],[147,459],[216,417],[295,454],[365,391],[395,422],[408,418],[519,521],[570,470],[730,522],[860,425],[972,490],[1060,380],[1140,460],[1260,410],[1330,460],[1440,380]],'#765ba3',6);
    ridge([[0,470],[80,426],[106,435],[197,345],[230,377],[248,379],[289,428],[314,423],[420,503],[444,495],[615,593],[777,608],[936,516],[978,514],[1088,439],[1130,446],[1240,351],[1302,398],[1350,419],[1440,377]],gradient(345,615,'#51438a','#9071ae'),4);
    shape('#403979',[[0,475],[79,426],[106,435],[197,345],[171,405],[188,397],[136,464],[113,467],[70,541],[0,550]]);
    shape('#c598ce',[[115,428],[197,345],[230,377],[247,380],[283,422],[233,394],[233,405],[195,372],[178,399],[181,380],[143,420],[149,407]]);
    shape('#413677',[[1240,351],[1302,398],[1350,419],[1440,377],[1440,590],[1132,563],[1217,468],[1260,439],[1238,430],[1270,422]]);
    shape('#c299ca',[[1162,421],[1240,351],[1302,398],[1271,387],[1285,408],[1246,380],[1220,394],[1229,379],[1180,418],[1198,398]]);
    ridge([[0,434],[87,494],[151,489],[296,541],[346,533],[481,590],[781,620],[1008,566],[1098,508],[1144,519],[1320,449],[1344,453],[1440,420]],gradient(430,640,'#36336e','#565091'),3);
    function tree(x,y,height,color) {
        c.save();c.translate(x,y);c.scale(height/100,height/100);
        c.fillStyle=color;c.fillRect(-1.5,-86,3,87);
        for(let i=0;i<8;i++){
            const t=-100+i*9.8,s=5+i*1.95;
            shape(color,[[0,t],[-s*.52,t+13],[-s,t+20],[-s*.46,t+18],[-s*.8,t+22],[0,t+19],[s*.8,t+22],[s*.55,t+18],[s,t+20],[s*.46,t+12]]);
        }
        c.restore();
    }
    for(let i=0;i<4;i++){
        const color=['#302f64','#21224f','#161943','#0e1233'][i];
        const pts=[];
        for(let x=0;x<=1440;x+=5){
            const y=644+85*i-(1-Math.sin(Math.PI*x/1440))*165+Math.sin(x*.011+i)*22+Math.sin(x*.027+i)*6;
            pts.push([x,y]);
            if(i<3||x<310||x>1160)tree(x,y+5,(12+random()*26)*(i+1)*.84,color);
        }
        shape(color,[[0,900],...pts,[1440,900]]);
    }
    for(let j=0;j<20;j++){
        const x=184+random()*191,y=590+random()*38;
        glow(x,y,7,'#ffb37990');disc(x,y,1.4,'#ffce94');
    }
    for(const [x,y,s] of [[46,810,376],[121,774,252],[10,816,275],[219,793,172],[1410,787,360],[1339,750,223],[1130,825,175],[1067,842,146]])tree(x,y,s,'#0e1233');
    // Koča in osvetljena okna
    c.translate(1230,703);
    c.fillStyle='#161633';c.fillRect(27,-84,13,45);
    shape('#322340',[[-66,0],[-66,-43],[-29,-83],[7,-44],[7,0]]);
    c.fillStyle='#1c1937';c.fillRect(6,-44,67,44);
    shape('#121430',[[-81,-37],[-30,-93],[40,-93],[85,-37],[1,-37],[-30,-76],[-68,-37]]);
    shape('#766099',[[-81,-37],[-30,-93],[40,-93],[44,-88],[-29,-87]]);
    for(let x of [-55,-22,17,46]){
        glow(x+7,-22,28,'#ff853980');
        for(let i=0;i<2;i++)for(let j=0;j<2;j++){
            c.fillStyle=j?'#ffab54':'#ffdc84';c.fillRect(x+8*i,-32+11*j,6,9);
        }
    }
    disc(-30,-52,5,'#ffdf84');glow(-30,-52,22,'#ffba6266');
    c.translate(-1230,-703);
    c.fillStyle='#0c102e';c.fill(new Path2D('M0 677 Q312 742 586 850 Q970 740 1180 700 Q1280 684 1440 733 V900 H0Z'));
    for(let i=0;i<46;i++){
        const x=random()*370+(i%2?1080:0),y=737+random()*163;
        glow(x,y,6,'#ffd26748');disc(x,y,.4+random(),'#ffda89');
    }
    c.restore();
}

let midnightTimer;
let sport = storage.get('sport', false);
function updateLandscape() {
    if (location.hash === '#sport') {
        sport = true;
        storage.set('sport', true);
        history.replaceState(history.state, '', location.href.split('#')[0]);
    }

    document.body.classList.toggle('sport', sport);
    document.getElementById('night').hidden = sport;
    clearTimeout(midnightTimer);
    if (!sport) {
        document.body.style.removeProperty('--landscape');
        paint();
        return;
    }

    const now = new Date();
    document.body.style.setProperty('--landscape', 'url("' + landscape(now) + '")');
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    midnightTimer = setTimeout(updateLandscape, midnight - now);
}

updateLandscape();
window.addEventListener('hashchange', updateLandscape);
window.addEventListener('resize', () => {
    if (!sport) paint();
});
window.addEventListener('storage', (event) => {
    if (event.key === 'besedle-dvoboj.sport' || event.key === null) {
        sport = storage.get('sport', false);
        updateLandscape();
    }
});
window.addEventListener('pageshow', updateLandscape);
document.addEventListener('visibilitychange', updateLandscape);
