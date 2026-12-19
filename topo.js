/* ============ Topographic contour generator (marching squares on seeded noise) ============ */
function rng(seed){ let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function makeNoise(seed){
  const r = rng(seed), N = 64, g = Array.from({length:N*N}, r);
  const sm = t => t*t*(3-2*t), at = (x,y) => g[(y&63)*N + (x&63)];
  const v = (x,y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x-xi), yf = sm(y-yi);
    const a = at(xi,yi), b = at(xi+1,yi), c = at(xi,yi+1), d = at(xi+1,yi+1);
    return (a+(b-a)*xf)*(1-yf) + (c+(d-c)*xf)*yf; };
  return (x,y) => v(x,y)*.62 + v(x*2.07+5,y*2.07+9)*.27 + v(x*4.3+11,y*4.3+3)*.11;
}
const CASE = [[],[[3,2]],[[1,2]],[[3,1]],[[0,1]],[[0,1],[2,3]],[[0,2]],[[0,3]],[[0,3]],[[0,2]],[[0,3],[1,2]],[[0,1]],[[3,1]],[[1,2]],[[3,2]],[]];
function contourPath(seed, W, H, cell, freq, levels){
  const cols = Math.ceil(W/cell)+1, rows = Math.ceil(H/cell)+1, f = makeNoise(seed), v = [];
  let mn = 9, mx = -9;
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){ const x = f(i*cell*freq/ cell*1, j*cell*freq/cell*1); v.push(x); if(x<mn) mn=x; if(x>mx) mx=x; }
  const minor = [], major = [];
  for(let L=1; L<=levels; L++){
    const lvl = mn + (mx-mn)*(L/(levels+1)), out = (L % 4 === 0) ? major : minor;
    for(let j=0;j<rows-1;j++) for(let i=0;i<cols-1;i++){
      const tl = v[j*cols+i], tr = v[j*cols+i+1], br = v[(j+1)*cols+i+1], bl = v[(j+1)*cols+i];
      const c = (tl>lvl?8:0)|(tr>lvl?4:0)|(br>lvl?2:0)|(bl>lvl?1:0); if(!CASE[c].length) continue;
      const x = i*cell, y = j*cell, t = (a,b) => (lvl-a)/(b-a);
      const E = [ [x+cell*t(tl,tr), y], [x+cell, y+cell*t(tr,br)], [x+cell*t(bl,br), y+cell], [x, y+cell*t(tl,bl)] ];
      CASE[c].forEach(([a,b]) => out.push(`M${E[a][0].toFixed(1)} ${E[a][1].toFixed(1)}L${E[b][0].toFixed(1)} ${E[b][1].toFixed(1)}`));
    }
  }
  return {minor:minor.join(""), major:major.join("")};
}
function topoURI(o){
  const {seed, w=800, h=500, cell=9, freq=.06, levels=16, color="#8A93C7", sw=.8, extra=""} = o;
  const p = contourPath(seed, w, h, cell, freq*cell/9, levels);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="${color}" stroke-linecap="round"><path d="${p.minor}" stroke-width="${sw}" opacity=".55"/><path d="${p.major}" stroke-width="${sw*1.7}" opacity=".8"/></g>${extra}</svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}
function initTopo(){
  const s = document.documentElement.style;
  s.setProperty("--topo-page1", topoURI({seed:7,  w:1400,h:900, cell:14,freq:.055,levels:20,color:"#9AA3C7",sw:.8}));
  s.setProperty("--topo-page2", topoURI({seed:19, w:1300,h:900, cell:14,freq:.05, levels:18,color:"#8FB5D6",sw:.8}));
  s.setProperty("--topo-page3", topoURI({seed:33, w:1500,h:900, cell:15,freq:.045,levels:22,color:"#A89CD9",sw:.8}));
  s.setProperty("--topo-a", topoURI({seed:21,w:420,h:260,cell:7,freq:.07,levels:14,color:"#8F83E8",sw:.9}));
  s.setProperty("--topo-b", topoURI({seed:45,w:420,h:260,cell:7,freq:.075,levels:13,color:"#6FAFE8",sw:.9}));
  s.setProperty("--topo-c", topoURI({seed:58,w:420,h:260,cell:7,freq:.065,levels:13,color:"#6BBF9B",sw:.9}));
  s.setProperty("--topo-d", topoURI({seed:64,w:420,h:260,cell:7,freq:.07,levels:13,color:"#E9A27A",sw:.9}));
  s.setProperty("--topo-hero", topoURI({seed:71,w:900,h:560,cell:9,freq:.05,levels:20,color:"#8A7FE0",sw:1}));
  s.setProperty("--topo-side", topoURI({seed:83,w:300,h:260,cell:6,freq:.08,levels:14,color:"#9AA3C7",sw:.8}));
  s.setProperty("--topo-line", topoURI({seed:92,w:1200,h:30,cell:4,freq:.09,levels:3,color:"#9AA3C7",sw:1}));
  const flag = `<g transform="translate(228 70)"><circle r="5" fill="#fff" stroke="#5B4FC9" stroke-width="2"/><path d="M0 -5V-30L22 -23L0 -16" fill="#C9C2F5" stroke="#5B4FC9" stroke-width="2" stroke-linejoin="round"/></g>`;
  s.setProperty("--topo-empty", topoURI({seed:96,w:360,h:180,cell:5,freq:.09,levels:15,color:"#8F83E8",sw:1.1,extra:flag}));
}
