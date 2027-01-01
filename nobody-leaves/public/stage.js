// Brings a room picture to life. art/<room>-map.webp holds four grey strips made with the picture: depth, lamplight, lightning, window glass.
// Everything here is decoration: without WebGL, or with reduced motion, the plain picture underneath is the whole game.
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,-a.y)*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D A,M;uniform vec2 look;uniform float t,bolt,kind,open;
float m(float row,vec2 p){return texture2D(M,vec2(clamp(p.x,.002,.998),(row+clamp(p.y,.006,.994))/4.)).r;}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(vec2(i,7.)),h(vec2(i+1.,7.)),f);}
float rain(vec2 p,float s,float sp){p.x+=p.y*.12;p*=vec2(s*1.78,s*.11);float c=floor(p.x);p.y-=t*sp*(.8+.5*h(vec2(c,1.)))+h(vec2(c,3.))*9.;float k=h(vec2(c,floor(p.y)));vec2 f=fract(p);return step(.45,k)*smoothstep(.5,.0,abs(f.x-.5)*3.2)*smoothstep(0.,.6,f.y)*smoothstep(1.,.86,f.y);}
float flakes(vec2 p,float s,float sp){p.x*=1.78;p*=s;p.y-=t*sp;p.x+=.35*sin(t*.5+p.y*.7);vec2 c=floor(p),f=fract(p)-.5;float k=h(c);f-=.55*(vec2(h(c+3.),h(c+9.))-.5);return step(.35,k)*smoothstep(.16*k+.03,.0,length(f));}
void main(){vec2 p=(v-.5)*.975+.5;float d=m(0.,p);for(int i=0;i<4;i++)d=m(0.,p+look*(d-.4));vec2 q=p+look*(d-.4);
vec3 c=pow(texture2D(A,q).rgb,vec3(2.2));float lamp=m(1.,q),sky=m(2.,q),win=m(3.,q);
float f=.5*n(t*7.)+.3*n(t*17.+40.)+.2*n(t*2.3+90.);c*=1.-lamp*(.34*f-.06);
c+=(c*1.8+.05)*sky*vec3(.66,.8,1.)*bolt*1.5;c+=win*vec3(.55,.68,.9)*bolt*.55;
if(kind>.5&&kind<1.5){float r=rain(q,46.,2.1)*.7+rain(q+.37,80.,1.7)*.45;c+=win*r*vec3(.3,.42,.55)*(.28+bolt);if(open>.5)c+=(rain(q*.9,26.,2.6)*.035+rain(q,60.,2.2)*.035*(1.-d))*vec3(.7,.85,1.)*(1.+5.*bolt);}
if(kind>1.5&&kind<2.5){float s=flakes(q,26.,.9)*.8+flakes(q+.3,44.,.7)*.5;c+=win*s*vec3(.6,.7,.85)*.5;if(open>.5)c+=(flakes(q,13.,1.1)*.55+flakes(q+.5,22.,.95)*.4+flakes(q+.2,38.,.7)*.3*(1.-d))*vec3(.8,.88,1.)*.6;}
if(kind>2.5){float tt=t*.9;for(int i=0;i<5;i++){float e=float(i),x=fract(h(vec2(e,2.))+tt*(.16+.1*e))*1.5-.25,y=.3+.15*h(vec2(e,5.));vec2 g=(q-vec2(1.-x,y))*vec2(1.78,1.);c+=win*smoothstep(.05,.0,length(g*vec2(.35,1.)))*mix(vec3(1.,.55,.2),vec3(.6,.75,1.),step(.6,h(vec2(e,8.))))*.7;}
float b=fract(t*.13),pulse=smoothstep(.07,.0,abs(q.x-1.3+b*4.2))*step(.25,h(vec2(floor(t*.13),4.)));c+=c*pulse*(.25+sky*1.6)*vec3(1.,.74,.44);}
vec2 g=q*vec2(1.78,1.)*19.;g+=vec2(t*.13+.5*sin(t*.2+g.y),-t*.1);vec2 gc=floor(g);float k=h(gc);c+=step(.9,k)*smoothstep(.06,.0,length(fract(g)-.5-.5*(vec2(h(gc+1.),h(gc+2.))-.5)))*lamp*(.5+.5*sin(t+k*40.))*vec3(1.,.8,.55)*.16*(1.-open);
c=pow(c,vec3(1./2.2));c+=(h(v*917.+fract(t))-.5)*.014;gl_FragColor=vec4(c,1.);}`;
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
let cur = null;
export const bolt = (size = 1) => { if (cur) cur.hit = { at: performance.now(), size }; return !!cur; };
export const leave = () => { if (cur) { cancelAnimationFrame(cur.id); cur.gl.getExtension('WEBGL_lose_context')?.loseContext(); cur.k.remove(); cur = null; } };
export const stage = async (set, src, kind, paused) => {
  leave(); const k = document.createElement('canvas'), gl = k.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return; const me = { k, gl, hit: null }; cur = me;
  try {
    const [a, map] = await Promise.all([load(`${src}.webp`), load(`${src}-map.webp`)]); if (cur !== me) return;
    const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); } gl.linkProgram(P); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0);
    [a, map].forEach((im, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [n, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, n, v); });
    const U = n => gl.getUniformLocation(P, n); gl.uniform1i(U('A'), 0); gl.uniform1i(U('M'), 1); gl.uniform1f(U('kind'), { rain: 1, wind: 2, train: 3 }[kind] || 0); gl.uniform1f(U('open'), /path|porch/.test(src) ? 1 : 0); const uT = U('t'), uB = U('bolt'), uL = U('look');
    const size = () => { const w = Math.min(1600, Math.round(set.clientWidth * Math.min(devicePixelRatio, 1.5))); if (w && Math.abs(k.width - w) > 8) { k.width = w; k.height = Math.round(w * 9 / 16); gl.viewport(0, 0, k.width, k.height); } }; size(); set.querySelector('img').after(k);
    let x = 0, y = 0, tx = 0, ty = 0, last = 0, next = 9000 + Math.random() * 9000, slow = 0; const aim = (px, py) => { tx = (px / innerWidth - .5) * 2; ty = (py / innerHeight - .5) * 2; };
    me.move = e => aim(e.clientX, e.clientY); me.focus = e => { const r = e.target.closest?.('.spot')?.getBoundingClientRect(); if (r) aim(r.x + r.width / 2, r.y + r.height / 2); };   // the view leans towards the pointer, or the ring the remote is on
    k.addEventListener('webglcontextlost', () => { if (cur === me) { cancelAnimationFrame(me.id); k.remove(); cur = null; } });
    const t0 = performance.now(), tick = now => {
      if (cur !== me) return; me.id = requestAnimationFrame(tick); if (now - last < 30 || paused()) return; const dt = now - last; last = now; if (dt < 400) { slow += dt > 75 ? 1 : -.2; slow = Math.max(0, slow); } if (slow > 40 && location.hash !== '#test') { leave(); return; }   // a television that can’t keep up gets the still picture
      const t = (now - t0) / 1000; size(); x += (tx - x) * .035; y += (ty - y) * .035; if (kind === 'rain' && now - t0 > next) { next = now - t0 + 11000 + Math.random() * 16000; me.hit = { at: now, size: .45 }; }
      let b = 0; if (me.hit) { const s = (now - me.hit.at) / 1000; b = s > 1.6 ? (me.hit = null, 0) : me.hit.size * Math.max(Math.exp(-s * 9), s > .22 ? .8 * Math.exp(-(s - .22) * 5) : 0); }
      gl.uniform1f(uT, t); gl.uniform1f(uB, b); gl.uniform2f(uL, -x * .008 - .004 * Math.sin(t * .23), -y * .005 - .003 * Math.sin(t * .31 + 1)); gl.drawArrays(gl.TRIANGLES, 0, 3); k.classList.add('on'); };
    me.id = requestAnimationFrame(tick); return true;
  } catch (e) { if (cur === me) leave(); }
};
addEventListener('pointermove', e => cur?.move?.(e)); document.addEventListener('focusin', e => cur?.focus?.(e));
