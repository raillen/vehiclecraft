(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();function e(){let e=new Map;return{register(t){if(e.has(t.name))throw Error(`Command "${t.name}" is already registered.`);e.set(t.name,t)},list(){return Array.from(e.values()).map(e=>({name:e.name,summary:e.summary,inputSchema:e.inputSchema}))},has(t){return e.has(t)},dispatch(t,n){let r=e.get(t);return r?r.execute(n):{ok:!1,command:t,data:null,diagnostics:[{code:`COMMAND_NOT_FOUND`,severity:`error`,path:`command`,message:`Unknown command "${t}".`}]}}}}var t=0x811c9dc5,n=16777619;function r(e){let r=t;for(let t=0;t<e.length;t+=1){let i=e.charCodeAt(t);r^=i&255,r=Math.imul(r,n),r^=i>>>8&255,r=Math.imul(r,n)}return r>>>0}function i(e){let t=e>>>0,n=()=>{t=t+0x6d2b79f5>>>0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296};return{seedInt:e>>>0,nextFloat:n,nextRange:(e,t)=>t<=e?e:e+(t-e)*n(),nextInt:(e,t)=>{let r=Math.ceil(e),i=Math.floor(t);return i<=r?r:r+Math.floor(n()*(i-r+1))},nextTriangular:(e,t,r)=>{if(t<=e)return e;let i=Math.max(e,Math.min(t,r)),a=n();return a<(i-e)/(t-e)?e+Math.sqrt(a*(t-e)*(i-e)):t-Math.sqrt((1-a)*(t-e)*(t-i))},nextBoolean:(e=.5)=>n()<e,pickWeighted:e=>{let t=e[0],r=e[e.length-1];if(!t||!r)throw RangeError(`Cannot pick from an empty weighted list.`);let i=0;for(let t of e)i+=Math.max(0,t.weight??1);if(i<=0)return t.value;let a=n()*i;for(let t of e)if(a-=Math.max(0,t.weight??1),a<=0)return t.value;return r.value},pickOne:e=>{let t=e[0];if(t===void 0)throw RangeError(`Cannot pick from an empty list.`);let r=e[Math.min(e.length-1,Math.floor(n()*e.length))];return r===void 0?t:r}}}function a(e,t,n,i){return r(JSON.stringify([e,t,n,i]))}function o(e,t,n,r){return i(a(e,t,n,r))}function s(e,t){return`seed-${r(`${e}::next::${t}`).toString(16).padStart(8,`0`)}`}var c=(()=>{let e=new Uint32Array(256);for(let t=0;t<256;t+=1){let n=t;for(let e=0;e<8;e+=1)n=n&1?0xedb88320^n>>>1:n>>>1;e[t]=n>>>0}return e})();function l(e,t=0,n=e.length){let r=0xffffffff;for(let i=t;i<n;i+=1)r=(c[(r^(e[i]??0))&255]??0)^r>>>8;return(r^0xffffffff)>>>0}function u(e){let t=1,n=0;for(let r=0;r<e.length;r+=1)t=(t+(e[r]??0))%65521,n=(n+t)%65521;return(n<<16|t)>>>0}var d=class{bytes=new Uint8Array(65536);length=0;bitBuffer=0;bitCount=0;writeBits(e,t){for(this.bitBuffer|=e<<this.bitCount,this.bitCount+=t;this.bitCount>=8;)this.pushByte(this.bitBuffer&255),this.bitBuffer>>>=8,this.bitCount-=8}writeCode(e,t){let n=0;for(let r=0;r<t;r+=1)n|=(e>>>r&1)<<t-1-r;this.writeBits(n,t)}pushByte(e){if(this.length===this.bytes.length){let e=new Uint8Array(this.bytes.length*2);e.set(this.bytes),this.bytes=e}this.bytes[this.length]=e,this.length+=1}finish(){return this.bitCount>0&&this.pushByte(this.bitBuffer&255),this.bitBuffer=0,this.bitCount=0,this.bytes.slice(0,this.length)}},f=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],p=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],m=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],h=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];function g(e,t){t<=143?e.writeCode(48+t,8):t<=255?e.writeCode(400+t-144,9):t<=279?e.writeCode(t-256,7):e.writeCode(192+t-280,8)}function _(e,t){let n=e.length-1;for(;n>0&&(e[n]??0)>t;)--n;return n}function v(e,t,n){let r=_(f,t);g(e,257+r),(p[r]??0)>0&&e.writeBits(t-(f[r]??0),p[r]??0);let i=_(m,n);e.writeCode(i,5),(h[i]??0)>0&&e.writeBits(n-(m[i]??0),h[i]??0)}var y=32768,b=24,x=258;function S(e){let t=new d;t.writeBits(120,8),t.writeBits(1,8),t.writeBits(1,1),t.writeBits(1,2);let n=new Int32Array(32768).fill(-1),r=new Int32Array(y).fill(-1),i=t=>((e[t]??0)<<10^(e[t+1]??0)<<5^(e[t+2]??0))*0x9e3779b1>>>17,a=t=>{if(t+2>=e.length)return;let a=i(t);r[t%y]=n[a]??-1,n[a]=t},o=0;for(;o<e.length;){let s=0,c=0;if(o+2<e.length){let t=n[i(o)]??-1,a=0;for(;t>=0&&o-t<=y&&a<b;){let n=0,i=Math.min(x,e.length-o);for(;n<i&&e[t+n]===e[o+n];)n+=1;if(n>s&&(s=n,c=o-t,n===i))break;t=r[t%y]??-1,a+=1}}if(s>=3){v(t,s,c);for(let e=0;e<s;e+=1)a(o+e);o+=s}else g(t,e[o]??0),a(o),o+=1}g(t,256);let s=u(e),c=t.finish(),l=new Uint8Array(c.length+4);return l.set(c),l[c.length]=s>>>24&255,l[c.length+1]=s>>>16&255,l[c.length+2]=s>>>8&255,l[c.length+3]=s&255,l}function C(e,t,n){let r=e+t-n,i=Math.abs(r-e),a=Math.abs(r-t),o=Math.abs(r-n);return i<=a&&i<=o?e:a<=o?t:n}function w(e,t,n){let r=e*4,i=new Uint8Array((r+1)*t),a=new Uint8Array(r);for(let e=0;e<t;e+=1){let t=e*r,o=0,s=1/0,c=new Uint8Array(r);for(let i of[0,1,2,4]){let l=0;for(let o=0;o<r;o+=1){let s=n[t+o]??0,c=o>=4?n[t+o-4]??0:0,u=e>0?n[t-r+o]??0:0,d=e>0&&o>=4?n[t-r+o-4]??0:0,f=s-(i===0?0:i===1?c:i===2?u:C(c,u,d))&255;a[o]=f,l+=f<128?f:256-f}l<s&&(s=l,o=i,c=a.slice())}i[e*(r+1)]=o,i.set(c,e*(r+1)+1)}return i}function T(e,t,n){let r=new Uint8Array(8+n.length+4),i=new DataView(r.buffer);i.setUint32(0,n.length);for(let e=0;e<4;e+=1)r[4+e]=t.charCodeAt(e);r.set(n,8),i.setUint32(8+n.length,l(r,4,8+n.length));for(let t=0;t<r.length;t+=1)e.push(r[t]??0)}function E(e,t,n){if(n.length!==e*t*4)throw RangeError(`RGBA buffer size does not match width × height × 4.`);let r=new Uint8Array(13),i=new DataView(r.buffer);i.setUint32(0,e),i.setUint32(4,t),r[8]=8,r[9]=6;let a=[137,80,78,71,13,10,26,10];return T(a,`IHDR`,r),T(a,`IDAT`,S(w(e,t,n))),T(a,`IEND`,new Uint8Array),Uint8Array.from(a)}var D=[{id:`realistic-pbr`,label:`PBR realista`,description:`Proporções reais, segmentação plena e texturas PBR de 256 px.`,isImplemented:!0,segmentMultiplier:1,roughnessBias:0,saturationMultiplier:1,textureResolution:256,quantizeRgb555:!1},{id:`stylized-hq`,label:`Estilizado HQ`,description:`Cores mais saturadas, superfícies mais foscas e texturas de 128 px.`,isImplemented:!0,segmentMultiplier:.85,roughnessBias:.08,saturationMultiplier:1.2,textureResolution:128,quantizeRgb555:!1},{id:`retro-ps1`,label:`Retrô PS1`,description:`Silhueta facetada, texturas de 64 px em RGB555 com dithering e filtro nearest. Snapping de vértices e UV afim no viewport ainda não implementados.`,isImplemented:!0,segmentMultiplier:.34,roughnessBias:.2,saturationMultiplier:.9,textureResolution:64,quantizeRgb555:!0},{id:`cartoon-cozy`,label:`Cartoon Cozy (planejado)`,description:`Planejado: cantos muito arredondados e proporções exageradas.`,isImplemented:!1,segmentMultiplier:1.15,roughnessBias:.14,saturationMultiplier:1.24,textureResolution:128,quantizeRgb555:!1},{id:`retro-futurist`,label:`Retrofuturista (planejado)`,description:`Planejado: Space-Age/Atompunk como no PropCraft; é estilo, não família.`,isImplemented:!1,segmentMultiplier:1.25,roughnessBias:-.1,saturationMultiplier:1.18,textureResolution:256,quantizeRgb555:!1}];function O(e){let t=D.find(t=>t.id===e);if(!t)throw Error(`Unknown artistic style: ${e}`);return t}var k=[{id:`paint-solid`,label:`Pintura sólida`,texture:`paint`,defaultColor:`#c8302a`,roughness:.32,metalness:0,clearcoat:1},{id:`paint-metallic`,label:`Pintura metálica`,texture:`paint`,defaultColor:`#5d6b78`,roughness:.28,metalness:.55,clearcoat:1},{id:`plastic-trim`,label:`Plástico texturizado`,texture:`plastic-grain`,defaultColor:`#1d1f22`,roughness:.72,metalness:0,clearcoat:0},{id:`rubber-tire`,label:`Borracha de pneu`,texture:`rubber-tread`,defaultColor:`#1b1b1c`,roughness:.9,metalness:0,clearcoat:0},{id:`chrome`,label:`Cromado`,texture:`turned-metal`,defaultColor:`#d9dee4`,roughness:.1,metalness:1,clearcoat:0},{id:`aluminum-machined`,label:`Alumínio usinado`,texture:`turned-metal`,defaultColor:`#b9c0c7`,roughness:.3,metalness:.9,clearcoat:0},{id:`steel-painted`,label:`Aço pintado`,texture:`paint`,defaultColor:`#2b2d30`,roughness:.5,metalness:.3,clearcoat:0},{id:`metal-dark`,label:`Metal escurecido`,texture:`turned-metal`,defaultColor:`#3a3c40`,roughness:.45,metalness:.85,clearcoat:0},{id:`glass-tinted`,label:`Vidro`,texture:`glass`,defaultColor:`#22303a`,roughness:.05,metalness:0,clearcoat:0},{id:`lamp-lens`,label:`Lente de lanterna`,texture:`lamp-lens`,defaultColor:`#e9eef2`,roughness:.08,metalness:0,clearcoat:0},{id:`lamp-emitter`,label:`Emissor de luz`,texture:`flat`,defaultColor:`#fff6e0`,roughness:.4,metalness:0,clearcoat:0},{id:`interior-dark`,label:`Interior escuro`,texture:`flat`,defaultColor:`#0d0f12`,roughness:.95,metalness:0,clearcoat:0},{id:`grille-mesh`,label:`Tela de grade`,texture:`honeycomb-grille`,defaultColor:`#16181b`,roughness:.6,metalness:.2,clearcoat:0},{id:`interior-plastic`,label:`Plástico interno`,texture:`plastic-grain`,defaultColor:`#2a2c30`,roughness:.8,metalness:0,clearcoat:0},{id:`seat-fabric`,label:`Tecido de banco`,texture:`fabric`,defaultColor:`#3a3d44`,roughness:.92,metalness:0,clearcoat:0},{id:`seat-leather`,label:`Couro de banco`,texture:`leather`,defaultColor:`#4a2e22`,roughness:.55,metalness:0,clearcoat:0}],A=[{id:`gloss`,roughness:.16,metalness:0,clearcoat:1,clearcoatRoughness:.04,iridescence:0,flake:0},{id:`metallic`,roughness:.34,metalness:.62,clearcoat:1,clearcoatRoughness:.05,iridescence:0,flake:1},{id:`pearl`,roughness:.26,metalness:.3,clearcoat:1,clearcoatRoughness:.05,iridescence:.35,flake:.5},{id:`satin`,roughness:.44,metalness:.1,clearcoat:.35,clearcoatRoughness:.35,iridescence:0,flake:0},{id:`matte`,roughness:.74,metalness:0,clearcoat:0,clearcoatRoughness:1,iridescence:0,flake:0},{id:`chrome`,roughness:.07,metalness:1,clearcoat:.2,clearcoatRoughness:.05,iridescence:0,flake:0},{id:`chameleon`,roughness:.22,metalness:.55,clearcoat:1,clearcoatRoughness:.04,iridescence:1,flake:.6}];function j(e){return A.find(t=>t.id===e)??A[0]}function M(e){let t=k.find(t=>t.id===e);if(!t)throw Error(`Unknown material preset: ${e}`);return t}var N=[-4,0,-3,1,2,-2,3,-1,-3,1,-4,0,3,-1,2,-2];function P(e,t){let n=(Math.trunc(e)%4+4)%4,r=N[(Math.trunc(t)%4+4)%4*4+n];return r===void 0?0:r}function ee(e,t=0){let n=Math.max(0,Math.min(255,Math.round(e+t)))>>3;return n<<3|n>>2}function F(e,t,n,r={}){let i=r.contrastBoost??1,a=r.brightnessScale??1;for(let r=0;r<n;r+=1)for(let n=0;n<t;n+=1){let o=(r*t+n)*4,s=e[o],c=e[o+1],l=e[o+2];if(s===void 0||c===void 0||l===void 0)continue;let u=P(n,r),d=((s-128)*i+128)*a,f=((c-128)*i+128)*a,p=((l-128)*i+128)*a;e[o]=ee(d,u),e[o+1]=ee(f,u),e[o+2]=ee(p,u)}}function I(e,t,n){let r=Math.imul(e+731|0,0xec4ba7)^Math.imul(t+1871|0,32452843)^Math.imul(n|0,668265261);return r=Math.imul(r^r>>>13,49979687),r=Math.imul(r^r>>>16,67867967),((r^r>>>11)>>>8)/16777216}function te(e,t){return t>0?(e%t+t)%t:e}function ne(e,t,n,r=0,i=0){let a=Math.floor(e),o=Math.floor(t),s=e-a,c=t-o;s=s*s*(3-2*s),c=c*c*(3-2*c);let l=te(a,r),u=te(a+1,r),d=te(o,i),f=te(o+1,i),p=I(l,d,n),m=I(u,d,n),h=I(l,f,n),g=I(u,f,n);return p+(m-p)*s+(h-p)*c+(p-m-h+g)*s*c}function re(e,t,n,r,i=4){let a=0,o=.53,s=n;for(let n=0;n<i;n+=1)a+=o*ne(e*s,t*s,r+n*101,s,s),s*=2,o*=.5;return a}function ie(e){return Math.exp(-e*e)}function ae(e,t,n){let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)}var oe=[.55,.57,.58],se=[.7,.72,.74],ce=[.36,.31,.24],le=[.17,.094,.072],ue=[.614,.315,.153];function de(e){let t=e.replace(`#`,``),n=Number.parseInt(t,16);return t.length!==6||!Number.isFinite(n)?[.6,.6,.6]:[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}function fe(e,t){let n=.2126*e[0]+.7152*e[1]+.0722*e[2];return[n+(e[0]-n)*t,n+(e[1]-n)*t,n+(e[2]-n)*t]}function pe(e,t,n){let r=Math.min(1,Math.max(0,n));return[e[0]+(t[0]-e[0])*r,e[1]+(t[1]-e[1])*r,e[2]+(t[2]-e[2])*r]}function L(e,t){return[e[0]*t,e[1]*t,e[2]*t]}var me=e=>(e%1+1)%1;function he(e,t,n,r){let i=t*70,a=0,o=0,s=Math.floor(i);for(let t=-1;t<=1;t+=1){let c=s+t;if(I(c,0,r+11)>n*.55)continue;let l=I(c,1,r+13),u=.08+.45*I(c,2,r+17),d=me(e-l);if(d>u)continue;let f=ae(0,.04,d)*(1-ae(u-.06,u,d)),p=.05+.18*I(c,3,r+19),m=(i-c-.5-.3*(I(c,4,r+23)-.5))/p;a=Math.max(a,ie(m)*f),o=Math.max(o,f)}return[a,o]}function ge(e,t,n,r,i){if(r.wear>0){let[a]=he(t,n,r.wear,r.seed);e.color=pe(e.color,i,a*.85),e.height-=a*.5,e.roughness+=(.55-e.roughness)*a;let o=Math.max(ae(.12,0,n),ae(.9,1,n)),s=ae(.55,.75,re(t,n,12,r.seed+5))*o*r.wear;e.color=pe(e.color,oe,s),e.height-=s*.3}if(r.rust>0){let i=re(t,n,4,r.seed+3)*.65+(1-n)*.55-(1.2-r.rust);if(i>0){let a=re(t,n,24,r.seed+29),o=ae(0,.04,i);e.color=pe(e.color,pe(le,ue,ae(.27,.68,a)),o),e.roughness+=(.92-e.roughness)*o,e.metalness*=1-o,e.height+=o*(a-.5)*.6}e.color=L(e.color,1-.34*Math.exp(-Math.abs(i)*60)*r.rust)}if(r.dirt>0){let i=Math.min(1,r.dirt*(1-n)**1.5*(.6+.8*re(t,n,6,r.seed+31)));e.color=pe(e.color,ce,i),e.roughness+=(.95-e.roughness)*i,e.metalness*=1-i*.8}}function _e(e,t,n,r,i,a,o,s){switch(i.wrap){case`racing-stripes`:return a===`detail`?e:r>.87&&r<.972?t:e;case`side-stripe`:return a===`lower`&&Math.abs(r-.62)<.035?t:e;case`two-tone`:return a===`lower`&&r<.42?t:e;case`fade`:return a===`upper`?e:pe(t,e,ae(.15,.75,r));case`camo`:{let i=re(n*2,r,3,o+77),a=L(pe(e,t,.5),.6);return i>.56?t:i<.42?a:e}case`carbon`:{let e=(Math.floor(n*64)+Math.floor(r*64))%4<2,t=me(n*64),i=me(r*64),a=Math.sin((e?i:t)*Math.PI);s.height+=a*.35,s.roughness=.18+.12*(1-a),s.metalness=.1;let o=e?.16:.11;return[o,o,o*1.08]}case`none`:return e}}function ve(e,t,n,r,i){let a=r.paint,o=a?fe(de(a.secondaryColor),r.saturation):i,s=a?_e(i,o,t,n,a,r.zone,r.seed,e):i;e.height+=(re(t,n,24,r.seed)-.5)*.12;let c=a?.flake??+(r.variant===`metallic`);if(c>0&&a?.wrap!==`carbon`){let i=I(Math.floor(t*180),Math.floor(n*180),r.seed+7);s=L(s,1+c*(i>.93?.3:(i-.5)*.12)),e.height+=c*(I(Math.floor(t*180),Math.floor(n*180),r.seed+9)-.5)*.05}if(a?.finish===`pearl`){let e=ne(t*6,n*3,r.seed+41,6,3);s=pe(s,[s[0]*.92,s[1]*1.02,s[2]*1.12],e*.5)}e.color=s,ge(e,t,n,r,r.metalness>.5?se:oe)}function ye(e,t,n,r){let[i,a]=r.variant.split(`|`);if(e.color=L(e.color,1+.08*(ne(t*128,n*64,r.seed,128,64)-.5)),!(n>.3&&n<.7))e.color=L(e.color,1.18),e.height+=.08*Math.sin(n*Math.PI*40)*ae(.3,.2,Math.abs(n-.15)+0),a===`whitewall`&&(Math.abs(n-.12)<.045||Math.abs(n-.88)<.045)&&(e.color=[.9,.9,.88]);else if(i===`street`){for(let t of[.4,.5,.6]){let r=ie((n-t)/.014);e.color=L(e.color,1-.65*r),e.height-=r}me(t*90+n*4)<.07&&(e.color=L(e.color,.7),e.height-=.5)}else if(i===`all-terrain`){let r=(n-.3)/.4,i=Math.floor(r*3),a=me(t*36+i%2*.5)<.22||me(r*3)<.12;e.color=L(e.color,a?.45:1.05),e.height+=a?-1:.2}ge(e,t,n,{...r,wear:0,rust:0},oe)}function be(e,t,n,r){let i=ne(n*420,.5,r.seed,420,0)-.5,a=ne(t*32,n*8,r.seed+3,32,8)-.5;e.color=L(e.color,1+.12*i+.04*a),e.height+=i*.15,e.roughness+=i*.06,ge(e,t,n,{...r,wear:0,rust:r.rust*.5},se)}function R(e,t,n,r){let i=t*16,a=n*16*1.1547,o=Math.floor(a),s=i+o%2*.5,c=s-Math.floor(s)-.5,l=a-o-.5,u=ae(.42,.36,Math.max(Math.abs(c)*1.1547+Math.abs(l)*.5,Math.abs(l)));e.color=L(e.color,u>.5?.3:1.7),e.height-=u,ge(e,t,n,{...r,wear:0,rust:0},oe)}function xe(e,t,n,r){let i=Math.sin(me(t*96)*Math.PI),a=Math.sin(me(n*96)*Math.PI),o=(Math.floor(t*96)+Math.floor(n*96))%2==0?i:a;e.height+=o*.4,e.color=L(e.color,.85+.2*o+.06*(ne(t*64,n*64,r.seed,64,64)-.5)),ge(e,t,n,{...r,wear:0,rust:0},oe)}function Se(e,t,n,r){let i=r.variant===`vinyl`,a=ae(.62,.8,ne(t*140,n*140,r.seed,140,140));e.height-=i?0:a*.6,e.color=L(e.color,1-(i?.02:.1)*a),e.roughness=i?.32:e.roughness+a*.15,ge(e,t,n,{...r,rust:0},L(e.color,1.3))}function Ce(e,t,n,r){let i={color:r,height:.5,roughness:n.roughness,metalness:n.metalness};switch(n.recipe){case`paint`:ve(i,e,t,n,r);break;case`rubber-tread`:ye(i,e,t,n);break;case`turned-metal`:be(i,e,t,n);break;case`plastic-grain`:i.height+=(ne(e*160,t*160,n.seed,160,160)-.5)*.35,i.color=L(i.color,1+.06*(ne(e*96,t*96,n.seed+2,96,96)-.5)),ge(i,e,t,{...n,wear:n.wear*.3,rust:0},L(r,1.4));break;case`glass`:ge(i,e,t,{...n,wear:0,rust:0,dirt:n.dirt*.5},r);break;case`lamp-lens`:{let n=Math.abs(Math.sin(e*Math.PI*24))*Math.abs(Math.sin(t*Math.PI*12));i.color=L(r,.94+.06*n),i.height+=n*.5;break}case`honeycomb-grille`:R(i,e,t,n);break;case`fabric`:xe(i,e,t,n);break;case`leather`:Se(i,e,t,n)}return i}var z={paint:.3,"rubber-tread":3,"turned-metal":1,"plastic-grain":1.6,glass:.4,"lamp-lens":2,"honeycomb-grille":3,fabric:2,leather:1.8,flat:0};function we(e){return JSON.stringify([e.recipe,e.variant,e.baseColor,Math.round(e.wear*100),Math.round(e.dirt*100),Math.round(e.rust*100),e.seed,e.resolution,e.quantizeRgb555,Math.round(e.saturation*100),Math.round(e.roughness*100),Math.round(e.metalness*100),e.paint,e.zone])}var B=e=>Math.round(Math.min(1,Math.max(0,e))*255);function V(e){let t=Math.max(4,Math.round(e.resolution)),n=new Uint8ClampedArray(t*t*4),r=new Uint8ClampedArray(t*t*4),i=new Float32Array(t*t),a=fe(de(e.baseColor),e.saturation);for(let o=0;o<t;o+=1)for(let s=0;s<t;s+=1){let c=Ce((s+.5)/t,(o+.5)/t,e,a),l=(o*t+s)*4;n[l]=B(c.color[0]),n[l+1]=B(c.color[1]),n[l+2]=B(c.color[2]),n[l+3]=255,r[l]=255,r[l+1]=B(c.roughness),r[l+2]=B(c.metalness),r[l+3]=255,i[o*t+s]=c.height}let o=new Uint8ClampedArray(t*t*4),s=z[e.recipe]*t/256;for(let e=0;e<t;e+=1)for(let n=0;n<t;n+=1){let r=(e,n)=>i[(n+t)%t*t+(e+t)%t]??.5,a=(r(n+1,e)-r(n-1,e))*.5*s,c=(r(n,e+1)-r(n,e-1))*.5*s,l=Math.hypot(a,c,1),u=(e*t+n)*4;o[u]=B(-a/l*.5+.5),o[u+1]=B(-c/l*.5+.5),o[u+2]=B(1/l*.5+.5),o[u+3]=255}return e.quantizeRgb555&&F(n,t,t),{baseColor:{width:t,height:t,data:n},normal:{width:t,height:t,data:o},metallicRoughness:{width:t,height:t,data:r}}}function Te(e,t){let n=O(t),r=e.texture===`flat`?4:e.texture===`paint`?Math.min(512,n.textureResolution*2):n.textureResolution;return{recipe:e.texture,variant:e.textureVariant,baseColor:e.baseColor,wear:e.wear,dirt:e.dirt,rust:e.rust,seed:e.textureSeed,resolution:r,quantizeRgb555:n.quantizeRgb555,saturation:n.saturationMultiplier,roughness:e.roughness,metalness:e.metalness,paint:e.paint,zone:e.paint?.zone??`detail`}}var Ee=0x46546c67,De=0x4e4f534a,Oe=5130562,ke=34962,Ae=34963;function je(e){return e<=.04045?e/12.92:((e+.055)/1.055)**2.4}function Me(e){let t=Number.parseInt(e.replace(`#`,``),16);return Number.isFinite(t)?[je((t>>16&255)/255),je((t>>8&255)/255),je((t&255)/255)]:[.5,.5,.5]}var Ne=e=>e+3&-4;function Pe(e,t){let n=Math.hypot(e[0],e[1],e[2])||1,r=t*Math.PI/360,i=Math.sin(r)/n;return[e[0]*i,e[1]*i,e[2]*i,Math.cos(r)]}function Fe(e,t){let n=0,r=e.parentPivotId?t.get(e.parentPivotId):void 0;for(;r;)n+=1,r=r.parentPivotId?t.get(r.parentPivotId):void 0;return n}function Ie(e){let t=[],n=0,r=[],i=[],a=[],o=new Map,s=[],c=[],l=new Map,u=[],d=[],f=new Set,p=O(e.recipe.style),m=(e,i)=>{let a=new Uint8Array(Ne(e.byteLength));a.set(e);let o={buffer:0,byteOffset:n,byteLength:e.byteLength};return i!==void 0&&(o.target=i),r.push(o),t.push(a),n+=a.byteLength,r.length-1},h=(e,t)=>m(new Uint8Array(e.buffer,e.byteOffset,e.byteLength),t),g=(e,t)=>{let n=l.get(e);return n===void 0?(s.push({bufferView:m(E(t.width,t.height,t.data)),mimeType:`image/png`}),c.push({source:s.length-1,sampler:0}),l.set(e,c.length-1),c.length-1):n},_=t=>{let n=JSON.stringify([t.materialSlot,t.material]),r=o.get(n);if(r!==void 0)return r;let i=t.material,s=Te(i,e.recipe.style),c=we(s),l=V(s),u=i.texture!==`flat`,d={name:`${t.materialSlot}_${i.preset}`,pbrMetallicRoughness:{baseColorFactor:[1,1,1,i.opacity],baseColorTexture:{index:g(`${c}:base`,l.baseColor)},metallicFactor:u?1:i.metalness,roughnessFactor:u?1:i.roughness,...u?{metallicRoughnessTexture:{index:g(`${c}:mr`,l.metallicRoughness)}}:{}},...u?{normalTexture:{index:g(`${c}:normal`,l.normal),scale:1}}:{},emissiveFactor:i.emissiveIntensity>0?Me(i.emissiveColor):[0,0,0],extras:{preset:i.preset,texture:i.texture,textureVariant:i.textureVariant,paint:i.paint}},p={};if(i.clearcoat>0&&(p.KHR_materials_clearcoat={clearcoatFactor:i.clearcoat,clearcoatRoughnessFactor:i.paint?.clearcoatRoughness??.05}),(i.paint?.iridescence??0)>0&&(p.KHR_materials_iridescence={iridescenceFactor:i.paint?.iridescence,iridescenceIor:1.6,iridescenceThicknessMinimum:250,iridescenceThicknessMaximum:650}),i.emissiveIntensity>0&&(p.KHR_materials_emissive_strength={emissiveStrength:1+i.emissiveIntensity*5}),Object.keys(p).length>0){d.extensions=p;for(let e of Object.keys(p))f.add(e)}return i.opacity<.999&&(d.alphaMode=`BLEND`),a.push(d),o.set(n,a.length-1),a.length-1},v=e=>{let{positions:t,normals:n,uvs:r,indices:a}=e.mesh,o=t.length/3,s=[1/0,1/0,1/0],c=[-1/0,-1/0,-1/0];for(let e=0;e<t.length;e+=3)for(let n=0;n<3;n+=1){let r=t[e+n]??0;s[n]=Math.min(s[n]??0,r),c[n]=Math.max(c[n]??0,r)}i.push({bufferView:h(t,ke),componentType:5126,count:o,type:`VEC3`,min:s,max:c});let l=i.length-1;i.push({bufferView:h(n,ke),componentType:5126,count:o,type:`VEC3`});let d=i.length-1;i.push({bufferView:h(r,ke),componentType:5126,count:o,type:`VEC2`});let f=i.length-1;i.push({bufferView:h(a,Ae),componentType:5125,count:a.length,type:`SCALAR`});let p=i.length-1;return u.push({name:e.partId,primitives:[{attributes:{POSITION:l,NORMAL:d,TEXCOORD_0:f},indices:p,material:_(e)}]}),u.length-1},y=e.metadata.pivots,b=new Map(y.map(e=>[e.id,e])),x=[];d.push({name:`${e.recipe.generatorId}:${e.recipe.seed}`,children:x,extras:{vehiclecraft:{recipe:e.recipe,axes:e.metadata.axes,pivotMode:e.metadata.pivotMode,dimensions:e.metadata.dimensions,pivots:y,lightChannels:e.metadata.lightChannels,animations:e.metadata.animations.map(({name:e,label:t,loop:n})=>({name:e,label:t,loop:n})),sockets:e.metadata.sockets,groundContacts:e.metadata.groundContacts,modules:e.metadata.modules}}});let S=new Map,C=new Map,w=[...y].sort((e,t)=>Fe(e,b)-Fe(t,b));for(let e of w){let t=e.parentPivotId?b.get(e.parentPivotId):void 0,n=t?t.origin:[0,0,0],r=[];d.push({name:e.id,translation:[e.origin[0]-n[0],e.origin[1]-n[1],e.origin[2]-n[2]],children:r,extras:{role:e.role,kind:e.kind,axis:e.axis,limits:e.limits,label:e.label}}),S.set(e.id,d.length-1),C.set(e.id,r),(t?C.get(t.id):x)?.push(d.length-1)}let T=new Set(e.metadata.lightChannels.filter(e=>!e.defaultOn).flatMap(e=>e.partIds)),D=new Map;for(let t of e.parts){let e=y.filter(e=>e.partIds.includes(t.partId)).sort((e,t)=>Fe(t,b)-Fe(e,b))[0],n=e?e.origin:[0,0,0],r=t.transform.position;d.push({name:t.partId,mesh:v(t),translation:[r[0]-n[0],r[1]-n[1],r[2]-n[2]],...T.has(t.partId)?{scale:[0,0,0]}:{},extras:{label:t.label,ownerModule:t.ownerModule,tags:t.tags,materialSlot:t.materialSlot}}),D.set(t.partId,d.length-1),(e?C.get(e.id):x)?.push(d.length-1)}let k=[];for(let t of e.metadata.animations){let n=[],r=[];for(let a of t.tracks){let t=Float32Array.from(a.times);i.push({bufferView:h(t),componentType:5126,count:t.length,type:`SCALAR`,min:[Math.min(...a.times)],max:[Math.max(...a.times)]});let o=i.length-1,s=(e,t,s,c)=>{i.push({bufferView:h(e),componentType:5126,count:a.times.length,type:t}),n.push({input:o,output:i.length-1,interpolation:a.interpolation}),r.push({sampler:n.length-1,target:{node:s,path:c}})};if(a.target.kind===`pivot`){let e=b.get(a.target.id),t=S.get(a.target.id);if(!e||t===void 0)continue;if(e.kind===`rotation`)s(Float32Array.from(a.values.flatMap(t=>Pe(e.axis,t))),`VEC4`,t,`rotation`);else{let n=d[t]?.translation??[0,0,0];s(Float32Array.from(a.values.flatMap(t=>[0,1,2].map(r=>(n[r]??0)+(e.axis[r]??0)*t))),`VEC3`,t,`translation`)}}else{let t=e.metadata.lightChannels.find(e=>e.id===a.target.id);for(let e of t?.partIds??[]){let t=D.get(e);t!==void 0&&s(Float32Array.from(a.values.flatMap(e=>[e,e,e])),`VEC3`,t,`scale`)}}}r.length>0&&k.push({name:t.name,samplers:n,channels:r,extras:{label:t.label,loop:t.loop}})}let A=p.quantizeRgb555,j={asset:{version:`2.0`,generator:`VehicleCraft Studio`},scene:0,scenes:[{nodes:[0]}],nodes:d,meshes:u,materials:a,textures:c,images:s,samplers:[{magFilter:A?9728:9729,minFilter:A?9728:9987,wrapS:10497,wrapT:10497}],accessors:i,bufferViews:r,buffers:[{byteLength:n}],...k.length>0?{animations:k}:{},...f.size>0?{extensionsUsed:Array.from(f).sort()}:{}},M=new TextEncoder().encode(JSON.stringify(j)),N=Ne(M.byteLength),P=20+N+8+n,ee=new Uint8Array(P),F=new DataView(ee.buffer);F.setUint32(0,Ee,!0),F.setUint32(4,2,!0),F.setUint32(8,P,!0),F.setUint32(12,N,!0),F.setUint32(16,De,!0),ee.fill(32,20,20+N),ee.set(M,20);let I=20+N;F.setUint32(I,n,!0),F.setUint32(I+4,Oe,!0);let te=I+8;for(let e of t)ee.set(e,te),te+=e.byteLength;return ee}var Le=`VehicleCraft Studio`,Re=`0.2.0`;function ze(e){return`${JSON.stringify(e,null,2)}\n`}function Be(e){if(new TextEncoder().encode(e).byteLength>1048576)return{ok:!1,value:null,diagnostics:[{code:`RECIPE_TOO_LARGE`,severity:`error`,path:`json`,message:`O arquivo de receita passa de 1 MiB, o limite de importação.`,hint:`Importe apenas o JSON da receita exportado pelo VehicleCraft, sem dados extras.`}]};try{return{ok:!0,value:JSON.parse(e),diagnostics:[]}}catch{return{ok:!1,value:null,diagnostics:[{code:`RECIPE_INVALID_JSON`,severity:`error`,path:`json`,message:`O texto importado não é um JSON válido.`,hint:`Confira se o arquivo não foi cortado ou editado à mão com vírgulas sobrando.`}]}}}var Ve=[{id:`universal`,label:`Universal`},{id:`dimensions`,label:`Dimensões`},{id:`body`,label:`Carroceria`},{id:`wheels`,label:`Rodas`},{id:`lights`,label:`Iluminação`},{id:`glazing`,label:`Vidros`},{id:`powertrain`,label:`Trem de força`},{id:`details`,label:`Detalhes`},{id:`materials`,label:`Materiais e paleta`},{id:`wear`,label:`Desgaste`},{id:`export`,label:`Pivô e eixos`}];function He(e){let t=e.indexOf(`.`);return t<0?``:e.slice(0,t)}function Ue(e,t){return!e.visibleWhen||e.visibleWhen(t)}function We(e){return e.type===`enum`||e.type===`part`}function Ge(e,t){let n=e[t];if(typeof n!=`number`)throw Error(`Parameter "${t}" is not a number.`);return n}function H(e,t){let n=e[t];if(typeof n!=`string`)throw Error(`Parameter "${t}" is not a string.`);return n}function Ke(e,t){let n=e[t];if(typeof n!=`boolean`)throw Error(`Parameter "${t}" is not a boolean.`);return n}function qe(e,t){return!e.availableWhen||e.availableWhen(t)}var Je=`vehiclecraft-alpha-01`;function Ye(e,t=`seed`){if(typeof e!=`string`)return{code:`SEED_INVALID_TYPE`,severity:`error`,path:t,message:`A semente (seed) precisa ser um texto não vazio.`,hint:`Digite qualquer palavra ou código curto (ex.: "hatch-azul-01").`};let n=e.trim();return n.length<1||n.length>128?{code:`SEED_INVALID_LENGTH`,severity:`error`,path:t,message:`A semente precisa ter entre 1 e 128 caracteres.`,hint:`Informe um texto curto sem deixar o campo vazio.`}:n===e?null:{code:`SEED_WHITESPACE_PADDING`,severity:`error`,path:t,message:`A semente não pode começar nem terminar com espaços em branco.`,hint:`Remova os espaços extras no início ou no final do texto da semente.`}}var Xe=/^#[0-9a-fA-F]{6}$/;function Ze(e){return typeof e==`object`&&!!e&&!Array.isArray(e)}function Qe(e){return e===0||e===1||e===2}function $e(e){return typeof e==`string`&&D.some(t=>t.id===e)}function et(e,t,n){switch(e.type){case`float`:case`int`:{let r=e.unit?` ${e.unit}`:``;return typeof t!=`number`||!Number.isFinite(t)?{code:`PARAM_INVALID_NUMBER`,severity:`error`,path:n,message:`O campo "${e.label}" precisa receber um número válido.`,hint:`Informe um valor entre ${e.min}${r} e ${e.max}${r}.`}:e.type===`int`&&!Number.isInteger(t)?{code:`PARAM_EXPECTED_INTEGER`,severity:`error`,path:n,message:`O campo "${e.label}" aceita apenas números inteiros (sem casas decimais).`,hint:`Escolha um número inteiro entre ${e.min}${r} e ${e.max}${r}.`}:t<e.min-1e-9||t>e.max+1e-9?{code:`PARAM_OUT_OF_RANGE`,severity:`error`,path:n,message:`O valor informado em "${e.label}" (${t}${r}) está fora do limite permitido (${e.min} a ${e.max}${r}).`,hint:`Ajuste "${e.label}" para um valor dentro de ${e.min}–${e.max}${r}.`}:null}case`bool`:return typeof t==`boolean`?null:{code:`PARAM_INVALID_BOOLEAN`,severity:`error`,path:n,message:`O campo "${e.label}" aceita apenas ligado ou desligado.`,hint:`Use a chave liga/desliga para alternar essa opção.`};case`enum`:case`part`:if(typeof t!=`string`)return{code:`PARAM_INVALID_CHOICE_TYPE`,severity:`error`,path:n,message:`O campo "${e.label}" precisa selecionar uma das opções disponíveis.`,hint:`Escolha um dos cards disponíveis nesta seção.`};if(!e.choices.some(e=>e.value===t)){let r=e.choices.map(e=>e.label).slice(0,4).join(`, `);return{code:`PARAM_INVALID_CHOICE`,severity:`error`,path:n,message:`A opção "${t}" não existe para o campo "${e.label}".`,hint:`Selecione uma das opções válidas (ex.: ${r}).`}}return null;case`color`:return typeof t!=`string`||!Xe.test(t)?{code:`PARAM_INVALID_COLOR`,severity:`error`,path:n,message:`A cor informada em "${e.label}" não está no formato hexadecimal válido.`,hint:`Use uma cor hexadecimal de 6 dígitos (ex.: #c9a273) ou clique em uma amostra da paleta.`}:null}}function tt(e,t,n,r,i,a){let o=[];if(!Ze(e))return{isValid:!1,diagnostics:[{code:`RECIPE_NOT_OBJECT`,severity:`error`,path:`$`,message:`A receita fornecida não é um objeto JSON válido.`,hint:`Verifique se o arquivo importado começa com "{" e foi exportado pelo VehicleCraft.`}],normalizedRecipe:null};let s=e.schemaVersion;s!==t&&o.push({code:`RECIPE_UNSUPPORTED_SCHEMA_VERSION`,severity:`error`,path:`schemaVersion`,message:`A versão do esquema da receita ("${String(s)}") não é compatível com esta versão do estúdio.`,hint:`Esta versão aceita receitas com schemaVersion = ${t}.`});let c=e.generatorId;c!==n&&o.push({code:`RECIPE_GENERATOR_MISMATCH`,severity:`error`,path:`generatorId`,message:`A receita pertence à família "${String(c)}", mas o gerador selecionado espera "${n}".`,hint:`Use a importação de receita ou selecione a família correspondente antes de aplicar.`});let l=e.generatorVersion;l!==r&&o.push({code:`RECIPE_GENERATOR_VERSION_MISMATCH`,severity:`error`,path:`generatorVersion`,message:`A versão do gerador na receita ("${String(l)}") não corresponde à versão esperada (${r}).`,hint:`Atualize o campo generatorVersion ou exporte uma nova receita a partir do modelo atual.`});let u=Ye(e.seed,`seed`);u&&o.push(u);let d=e.style;if(!$e(d))o.push({code:`RECIPE_INVALID_STYLE`,severity:`error`,path:`style`,message:`O estilo visual "${String(d)}" não existe no catálogo do VehicleCraft.`,hint:`Selecione um estilo disponível no menu de estilo visual no topo do estúdio.`});else{let e=D.find(e=>e.id===d);e&&!e.isImplemented&&o.push({code:`RECIPE_UNIMPLEMENTED_STYLE`,severity:`error`,path:`style`,message:`O estilo visual "${e.label}" ainda está planejado e não foi ativado nesta fase.`,hint:`Escolha um dos estilos implementados: PBR realista, Estilizado HQ ou Retrô PS1.`})}let f=e.lod;Qe(f)||o.push({code:`RECIPE_INVALID_LOD`,severity:`error`,path:`lod`,message:`O nível de detalhe (LOD) precisa ser 0 (alto), 1 (médio) ou 2 (baixo).`,hint:`Defina o campo lod como 0, 1 ou 2.`});let p=e.lockedParameters,m=[];if(p!==void 0){if(!Array.isArray(p))o.push({code:`RECIPE_INVALID_LOCKS`,severity:`error`,path:`lockedParameters`,message:`A lista de parâmetros travados (lockedParameters) está mal formatada.`,hint:`Forneça uma lista de chaves com namespace (ex.: ["car.lengthMeters"]).`});else{let e=new Set(i.map(e=>e.key));for(let t of p)typeof t!=`string`||!e.has(t)?o.push({code:`RECIPE_UNKNOWN_LOCK_KEY`,severity:`warning`,path:`lockedParameters`,message:`A trava "${String(t)}" não corresponde a nenhum parâmetro desta família e foi ignorada.`}):m.includes(t)||m.push(t)}}let h=e.parameters,g={};if(!Ze(h))o.push({code:`RECIPE_MISSING_PARAMETERS`,severity:`error`,path:`parameters`,message:`A receita não contém o bloco "parameters" com as medidas e opções do objeto.`,hint:`Inclua um objeto JSON válido em "parameters" com os valores da família.`});else{let e=new Map(i.map(e=>[e.key,e]));for(let t of Object.keys(h))e.has(t)||o.push({code:`PARAM_UNKNOWN_KEY`,severity:`warning`,path:`parameters.${t}`,message:`O parâmetro desconhecido "${t}" foi ignorado ao carregar a receita.`});for(let e of i){let t=h[e.key],n=t===void 0?e.defaultValue:t,r=et(e,n,`parameters.${e.key}`);r?o.push(r):g[e.key]=n}for(let e of i){if(e.type!==`enum`&&e.type!==`part`)continue;let t=e.choices.find(t=>t.value===g[e.key]);t&&!qe(t,g)&&o.push({code:`PARAM_CHOICE_UNAVAILABLE`,severity:`error`,path:`parameters.${e.key}`,message:`A opção "${t.label}" de "${e.label}" não combina com as outras escolhas atuais.`,hint:t.unavailableHint??`Escolha outra opção ou mude primeiro o parâmetro que a restringe.`})}}if(!o.some(e=>e.severity===`error`)){let e=a(g);o.push(...e)}if(o.some(e=>e.severity===`error`))return{isValid:!1,diagnostics:o,normalizedRecipe:null};let _=typeof e.presetId==`string`?e.presetId:void 0;return{isValid:!0,diagnostics:o,normalizedRecipe:{schemaVersion:t,generatorId:n,generatorVersion:r,seed:e.seed,style:d,lod:f,lockedParameters:m,parameters:g,..._===void 0?{}:{presetId:_}}}}var nt=class extends Error{};function rt(e,t,n){for(let r of e){if(He(r.key)!==t)throw new nt(`Key "${r.key}" of "${n}" must use namespace "${t}.".`);if(r.owner!==n)throw new nt(`Key "${r.key}" declares owner "${r.owner}", expected "${n}".`);if(!r.subSeedComponent.startsWith(`${n}:`))throw new nt(`Key "${r.key}" must derive its sub-seed from "${n}:".`)}}function it(e,t){let n=at(e,t),r=t.randomOrder===void 0?{}:{randomOrder:t.randomOrder};if(n.type===`float`||n.type===`int`){if(t.randomWeightsWhen)throw new nt(`"${e.key}" is numeric: use randomRangeWhen.`);return{...n,...r,...t.randomRangeWhen?{randomRangeWhen:t.randomRangeWhen}:{}}}if(t.randomRangeWhen)throw new nt(`"${e.key}" is not numeric: use randomWeightsWhen.`);if(n.type===`enum`||n.type===`part`)return{...n,...r,...t.randomWeightsWhen?{randomWeightsWhen:t.randomWeightsWhen}:{}};if(t.randomWeightsWhen)throw new nt(`"${e.key}" has no choices: randomWeightsWhen is invalid.`);return{...n,...r}}function at(e,t){if(e.type===`float`||e.type===`int`){let n=t.min??e.min,r=t.max??e.max;if(n<e.min||r>e.max||n>r)throw new nt(`Override of "${e.key}" must narrow [${e.min}, ${e.max}].`);let i=t.defaultValue??e.defaultValue;if(typeof i!=`number`||i<n||i>r)throw new nt(`Override default of "${e.key}" must be a number inside [${n}, ${r}].`);return{...e,min:n,max:r,defaultValue:i}}if(We(e)){let n=t.allowedChoices,r=n?e.choices.filter(e=>n.includes(e.value)):e.choices;if(n&&r.length!==n.length)throw new nt(`Override of "${e.key}" lists unknown choices.`);let i=t.defaultValue??e.defaultValue;if(typeof i!=`string`||!r.some(e=>e.value===i))throw new nt(`Override default of "${e.key}" must be an allowed choice.`);return e.type,{...e,choices:r,defaultValue:i}}if(t.min!==void 0||t.max!==void 0||t.allowedChoices!==void 0)throw new nt(`Override of "${e.key}" uses fields that its type does not support.`);if(t.defaultValue===void 0)return e;if(typeof t.defaultValue!=typeof e.defaultValue)throw new nt(`Override default of "${e.key}" changes the parameter type.`);return{...e,defaultValue:t.defaultValue}}function ot(e,t,n){let r=`module`in e?e:{module:e},i=[r.module,...t.map(e=>e.module)],a=new Set;for(let e of[...i,{namespace:n.namespace,id:n.id}]){if(a.has(e.namespace))throw new nt(`Namespace "${e.namespace}" is declared twice in "${n.id}".`);a.add(e.namespace)}let o=[];for(let e of[r,...t]){rt(e.module.schema,e.module.namespace,e.module.id);let t=e.overrides??{};for(let n of Object.keys(t))if(!e.module.schema.some(e=>e.key===n))throw new nt(`Override "${n}" does not exist in module "${e.module.id}".`);for(let n of e.module.schema){let e=t[n.key];o.push(e?it(n,e):n)}}rt(n.schema,n.namespace,n.id),o.push(...n.schema);let s=new Set;for(let e of o){if(s.has(e.key))throw new nt(`Duplicate key "${e.key}" in "${n.id}".`);s.add(e.key)}return{schema:o,modules:i}}var st=`base`,ct={"factory-classic":{primary:`#b3261e`,secondary:`#f2f2ee`,trim:`#1d1f22`},"urban-pastel":{primary:`#8fc6c2`,secondary:`#f4efe6`,trim:`#3b3f44`},utility:{primary:`#e8e6df`,secondary:`#2f3a2f`,trim:`#1b1c1e`},racing:{primary:`#f2c200`,secondary:`#111214`,trim:`#111214`},midnight:{primary:`#1f2a44`,secondary:`#c9ced6`,trim:`#0f1012`}},lt=e=>e[`base.palette`]===`custom`,ut=[`#b3261e`,`#f2f2ee`,`#1f2a44`,`#8fc6c2`,`#f2c200`,`#2f3a2f`,`#5d6b78`,`#111214`],dt={id:st,version:1,namespace:`base`,label:`Base universal`,schema:[{key:`base.scaleMultiplier`,type:`float`,owner:st,label:`Multiplicador de escala`,description:`1 = escala real em metros. Use outros valores só para brinquedos, miniaturas ou gigantes.`,unit:`×`,min:.25,max:4,step:.05,defaultValue:1,group:`universal`,affects:`geometry`,randomPolicy:`fixed`,subSeedComponent:`base:scale`},{key:`base.palette`,type:`enum`,owner:st,label:`Paleta`,description:`Cores principal, secundária e de acabamento. "Personalizada" libera os três seletores de cor.`,defaultValue:`factory-classic`,choices:[{value:`factory-classic`,label:`Fábrica clássica`},{value:`urban-pastel`,label:`Pastel urbano`},{value:`utility`,label:`Utilitária`},{value:`racing`,label:`Corrida`},{value:`midnight`,label:`Meia-noite`},{value:`custom`,label:`Personalizada`,weight:0}],group:`materials`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`base:palette`},{key:`base.primaryColor`,type:`color`,owner:st,label:`Cor principal`,description:`Cor da carroceria quando a paleta é personalizada.`,defaultValue:`#b3261e`,palette:ut,visibleWhen:lt,group:`materials`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`base:palette`},{key:`base.secondaryColor`,type:`color`,owner:st,label:`Cor secundária`,description:`Teto em dois tons, faixas e detalhes quando a paleta é personalizada.`,defaultValue:`#f2f2ee`,palette:ut,visibleWhen:lt,group:`materials`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`base:palette`},{key:`base.trimColor`,type:`color`,owner:st,label:`Cor de acabamento`,description:`Plásticos, borrachas e frisos quando a paleta é personalizada.`,defaultValue:`#1d1f22`,palette:[`#1d1f22`,`#3b3f44`,`#0f1012`,`#5b5f66`],visibleWhen:lt,group:`materials`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`base:palette`},{key:`base.paintFinish`,type:`part`,owner:st,label:`Acabamento da pintura`,description:`Tipo de pintura ou envelopamento: brilho, flocos metálicos, pérola, acetinado, fosco, cromo ou camaleão.`,defaultValue:`gloss`,choices:[{value:`gloss`,label:`Brilhante`,description:`Pintura sólida com verniz espelhado.`,icon:`finish-gloss`,weight:4},{value:`metallic`,label:`Metálica`,description:`Flocos de alumínio sob verniz: brilho que muda com a luz.`,icon:`finish-metallic`,weight:3},{value:`pearl`,label:`Perolizada`,description:`Pigmento de mica com leve reflexo colorido.`,icon:`finish-pearl`,weight:1.5},{value:`satin`,label:`Acetinada`,description:`Meio-brilho suave, típico de envelopamento.`,icon:`finish-satin`,weight:1},{value:`matte`,label:`Fosca`,description:`Sem reflexo especular; marca sujeira com facilidade.`,icon:`finish-matte`,weight:.8},{value:`chrome`,label:`Cromo`,description:`Envelopamento espelhado tingido pela cor principal.`,icon:`finish-chrome`,weight:.2},{value:`chameleon`,label:`Camaleão`,description:`Película de interferência: a cor muda com o ângulo.`,icon:`finish-chameleon`,weight:.3}],previewTags:[`body`],previewView:`three-quarter`,group:`materials`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`base:finish`},{key:`base.wrapPattern`,type:`part`,owner:st,label:`Envelopamento e grafismo`,description:`Desenho aplicado sobre a pintura usando a cor secundária da paleta.`,defaultValue:`none`,choices:[{value:`none`,label:`Liso`,description:`Só a cor principal.`,icon:`wrap-none`,weight:6},{value:`racing-stripes`,label:`Faixas`,description:`Duas faixas sobre capô, teto e tampa.`,icon:`wrap-stripes`,weight:1},{value:`side-stripe`,label:`Faixa lateral`,description:`Faixa na altura da cintura.`,icon:`wrap-side`,weight:1},{value:`two-tone`,label:`Duas cores`,description:`Metade inferior na cor secundária.`,icon:`wrap-two-tone`,weight:1},{value:`fade`,label:`Degradê`,description:`Transição suave da cor principal para a secundária.`,icon:`wrap-fade`,weight:.6},{value:`carbon`,label:`Fibra de carbono`,description:`Trama de carbono 2×2 com relevo.`,icon:`wrap-carbon`,weight:.4},{value:`camo`,label:`Camuflado`,description:`Manchas orgânicas em três tons.`,icon:`wrap-camo`,weight:.3}],previewTags:[`body`],previewView:`three-quarter`,group:`materials`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`base:wrap`},{key:`base.wear`,type:`float`,owner:st,label:`Desgaste`,description:`Riscos direcionais e pintura gasta nas bordas (0 = novo, 1 = muito usado).`,min:0,max:1,step:.05,defaultValue:.1,group:`wear`,affects:`material`,randomPolicy:`triangular`,subSeedComponent:`base:wear`},{key:`base.dirt`,type:`float`,owner:st,label:`Sujeira`,description:`Poeira e lama concentradas na parte baixa das peças.`,min:0,max:1,step:.05,defaultValue:.15,group:`wear`,affects:`material`,randomPolicy:`triangular`,subSeedComponent:`base:wear`},{key:`base.rust`,type:`float`,owner:st,label:`Ferrugem`,description:`Frentes de oxidação que avançam a partir das bordas baixas das peças metálicas.`,min:0,max:1,step:.05,defaultValue:0,group:`wear`,affects:`material`,randomPolicy:`triangular`,subSeedComponent:`base:wear`},{key:`base.pivotMode`,type:`enum`,owner:st,label:`Pivô do veículo`,description:`Onde fica a origem do asset exportado. Não altera a geometria relativa.`,defaultValue:`ground-center`,choices:[{value:`ground-center`,label:`Chão, centro do entre-eixos`},{value:`rear-axle`,label:`Chão, eixo traseiro`},{value:`bounds-center`,label:`Centro dos bounds`}],group:`export`,affects:`metadata`,randomPolicy:`fixed`,subSeedComponent:`base:pivot`},{key:`base.forwardAxis`,type:`enum`,owner:st,label:`Eixo frontal`,description:`Para onde a frente aponta no arquivo exportado. +Z é o padrão do glTF.`,defaultValue:`+z`,choices:[{value:`+z`,label:`+Z (glTF)`},{value:`-z`,label:`−Z`},{value:`+x`,label:`+X`},{value:`-x`,label:`−X`}],group:`export`,affects:`metadata`,randomPolicy:`fixed`,subSeedComponent:`base:pivot`}]};function ft(e){return ct[H(e,`base.palette`)]||{primary:H(e,`base.primaryColor`),secondary:H(e,`base.secondaryColor`),trim:H(e,`base.trimColor`)}}var pt=`glazing`,mt={id:pt,version:2,namespace:`glazing`,label:`Vidros`,schema:[{key:`glazing.tintColor`,type:`color`,owner:pt,label:`Cor do vidro`,description:`Tonalidade do vidro.`,defaultValue:`#22303a`,palette:[`#22303a`,`#2c3b33`,`#151a1f`,`#3a4a5a`,`#4b3b2a`],group:`glazing`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`glazing:tint`},{key:`glazing.opacity`,type:`float`,owner:pt,label:`Opacidade do vidro`,description:`Quanto o vidro esconde o fundo escuro (0,3 = transparente, 0,95 = película forte).`,min:.3,max:.95,step:.05,defaultValue:.55,group:`glazing`,affects:`material`,randomPolicy:`triangular`,subSeedComponent:`glazing:tint`},{key:`glazing.frameStyle`,type:`part`,owner:pt,label:`Moldura dos vidros`,description:`Friso em volta de cada vidro.`,defaultValue:`rubber-black`,choices:[{value:`rubber-black`,label:`Borracha`,description:`Borracha preta aparente.`,icon:`frame-rubber`},{value:`chrome-trim`,label:`Cromado`,description:`Friso cromado fino.`,icon:`frame-chrome`},{value:`body-color`,label:`Cor do carro`,description:`Moldura pintada na cor principal.`,icon:`frame-body`},{value:`flush`,label:`Faceado`,description:`Sem moldura: vidro rente à carroceria.`,icon:`frame-flush`}],previewTags:[`glazing`],previewView:`side`,group:`glazing`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`glazing:frame`}]},ht=`lights`,gt={id:ht,version:2,namespace:`lights`,label:`Iluminação`,schema:[{key:`lights.headlampShape`,type:`part`,owner:ht,label:`Farol`,description:`Formato dos faróis dianteiros.`,defaultValue:`rectangular`,choices:[{value:`round`,label:`Redondo`,description:`Farol circular clássico.`,icon:`lamp-round`},{value:`rectangular`,label:`Retangular`,description:`Bloco retangular de cantos suaves.`,icon:`lamp-rect`},{value:`swept`,label:`Alongado`,description:`Trapézio inclinado para trás.`,icon:`lamp-swept`},{value:`slim-led`,label:`LED fino`,description:`Faixa estreita com DRL integrada.`,icon:`lamp-slim`},{value:`twin-round`,label:`Duplo redondo`,description:`Dois faróis circulares por lado.`,icon:`lamp-twin`}],previewTags:[`headlamp`],previewView:`front`,group:`lights`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`lights:head`},{key:`lights.taillampShape`,type:`part`,owner:ht,label:`Lanterna`,description:`Formato das lanternas traseiras.`,defaultValue:`vertical-strip`,choices:[{value:`vertical-strip`,label:`Vertical`,description:`Faixa vertical no canto.`,icon:`tail-vertical`},{value:`horizontal-bar`,label:`Horizontal`,description:`Bloco horizontal largo.`,icon:`tail-bar`},{value:`round`,label:`Redonda`,description:`Lanterna circular.`,icon:`tail-round`},{value:`wraparound`,label:`Envolvente`,description:`Bloco largo que domina o canto traseiro.`,icon:`tail-wrap`}],previewTags:[`taillamp`],previewView:`rear`,group:`lights`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`lights:tail`},{key:`lights.drlStyle`,type:`part`,owner:ht,label:`Luz diurna (DRL)`,description:`Assinatura de luz diurna dentro do farol.`,defaultValue:`none`,choices:[{value:`none`,label:`Sem DRL`,description:`Só farol baixo e alto.`,icon:`drl-none`},{value:`strip`,label:`Faixa`,description:`Filete de LED no topo do farol.`,icon:`drl-strip`},{value:`ring`,label:`Anel`,description:`Anel de LED em volta do projetor.`,icon:`drl-ring`}],previewTags:[`headlamp`],previewView:`front`,group:`lights`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`lights:drl`},{key:`lights.bezelFinish`,type:`enum`,owner:ht,label:`Moldura dos faróis`,description:`Material da moldura em volta de faróis e lanternas.`,defaultValue:`black`,choices:[{value:`black`,label:`Preta`,weight:2},{value:`chrome`,label:`Cromada`}],group:`lights`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`lights:bezel`},{key:`lights.fogLamps`,type:`bool`,owner:ht,label:`Faróis de neblina`,description:"Instala faróis de neblina nos soquetes `fog` quando a família os oferece.",defaultValue:!1,trueWeight:.35,group:`lights`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`lights:fog`},{key:`lights.emissiveIntensity`,type:`float`,owner:ht,label:`Brilho das luzes`,description:`Intensidade emissiva quando uma luz está acesa. Quais luzes acendem é pose (painel de animação), não receita.`,min:0,max:1,step:.05,defaultValue:.35,group:`lights`,affects:`material`,randomPolicy:`fixed`,subSeedComponent:`lights:emissive`}]},_t=`powertrain`;function vt(e){let t=H(e,`powertrain.type`);return{hasExhaust:t!==`electric`,hasChargePort:t!==`combustion`,needsCoolingIntake:t!==`electric`}}var yt={id:_t,version:2,namespace:`powertrain`,label:`Trem de força`,schema:[{key:`powertrain.type`,type:`part`,owner:_t,label:`Motorização`,description:`Combustão, híbrido ou elétrico. Muda escapamento, tomada de recarga e dicas de grade.`,defaultValue:`combustion`,choices:[{value:`combustion`,label:`Combustão`,description:`Escapamento, sem tomada de recarga.`,icon:`power-combustion`,weight:3},{value:`hybrid`,label:`Híbrido`,description:`Escapamento e tomada de recarga.`,icon:`power-hybrid`},{value:`electric`,label:`Elétrico`,description:`Tomada de recarga, sem escapamento.`,icon:`power-electric`,weight:1.5}],previewTags:[`exhaust`,`charge-port`],previewView:`rear`,group:`powertrain`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`powertrain:type`},{key:`powertrain.exhaustLayout`,type:`part`,owner:_t,label:`Escapamento`,description:`Quantidade e posição das ponteiras.`,defaultValue:`single`,choices:[{value:`single`,label:`Simples`,description:`Uma ponteira no lado direito.`,icon:`exhaust-single`,weight:3},{value:`dual-side`,label:`Dupla lateral`,description:`Uma ponteira em cada lado.`,icon:`exhaust-dual`},{value:`center-twin`,label:`Dupla central`,description:`Duas ponteiras no centro.`,icon:`exhaust-center`}],previewTags:[`exhaust`],previewView:`rear`,visibleWhen:e=>e[`powertrain.type`]!==`electric`,group:`powertrain`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`powertrain:exhaust`},{key:`powertrain.exhaustTipDiameterMm`,type:`int`,owner:_t,label:`Diâmetro da ponteira`,description:`Diâmetro externo de cada ponteira de escapamento.`,unit:`mm`,min:35,max:120,step:5,defaultValue:50,visibleWhen:e=>e[`powertrain.type`]!==`electric`,group:`powertrain`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`powertrain:exhaust`}]},bt=`seating`,xt={id:bt,version:1,namespace:`seating`,label:`Bancos`,schema:[{key:`seating.frontStyle`,type:`part`,owner:bt,label:`Bancos dianteiros`,description:`Formato dos bancos da primeira fila.`,defaultValue:`bucket`,choices:[{value:`bucket`,label:`Concha`,description:`Banco individual com apoio de cabeça.`,icon:`seat-bucket`,weight:3},{value:`sport`,label:`Esportivo`,description:`Abas laterais altas e encosto inteiriço.`,icon:`seat-sport`},{value:`bench`,label:`Inteiriço`,description:`Banco corrido clássico.`,icon:`seat-bench`,weight:.4}],previewTags:[`seat`],previewView:`three-quarter`,group:`details`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`seating:style`},{key:`seating.upholstery`,type:`part`,owner:bt,label:`Revestimento`,description:`Material dos bancos.`,defaultValue:`fabric`,choices:[{value:`fabric`,label:`Tecido`,description:`Tecido trançado fosco.`,icon:`upholstery-fabric`,weight:3},{value:`leather`,label:`Couro`,description:`Couro com grão e leve brilho.`,icon:`upholstery-leather`},{value:`vinyl`,label:`Vinil`,description:`Courvin liso e brilhante.`,icon:`upholstery-vinyl`,weight:.6}],previewTags:[`seat`],previewView:`three-quarter`,group:`details`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`seating:material`},{key:`seating.color`,type:`color`,owner:bt,label:`Cor dos bancos`,description:`Cor do revestimento.`,defaultValue:`#33363c`,palette:[`#33363c`,`#4a2e22`,`#c9b79a`,`#7a1f1f`,`#1d2a44`,`#d8d2c6`],group:`details`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`seating:material`}]},St=`wheel-set`,Ct=.0254;function wt(e){let t=Ge(e,`wheels.rimDiameterInches`),n=Ge(e,`wheels.tireWidthMm`),r=n*Ge(e,`wheels.tireAspectPercent`)/100/1e3,i=t*Ct/2;return{rimRadius:i,tireRadius:i+r,tireWidth:n/1e3,sidewallHeight:r}}var Tt={id:St,version:2,namespace:`wheels`,label:`Conjunto de rodas`,schema:[{key:`wheels.rimStyle`,type:`part`,owner:St,label:`Aro`,description:`Desenho do aro e da face da roda.`,defaultValue:`steel-hubcap`,choices:[{value:`steel-plain`,label:`Aço simples`,description:`Disco estampado com porcas aparentes.`,icon:`rim-steel`},{value:`steel-hubcap`,label:`Calota`,description:`Aro de aço coberto por calota plástica.`,icon:`rim-hubcap`},{value:`five-spoke`,label:`5 raios`,description:`Liga leve com cinco raios largos.`,icon:`rim-five`},{value:`multi-spoke`,label:`Multirraios`,description:`Raios finos em número ajustável.`,icon:`rim-multi`},{value:`mesh`,label:`Colmeia`,description:`Raios cruzados formando malha.`,icon:`rim-mesh`,weight:.6}],previewTags:[`wheel`],previewView:`wheel`,group:`wheels`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`wheel-set:rim`},{key:`wheels.spokeCount`,type:`int`,owner:St,label:`Número de raios`,description:`Quantidade de raios para aros multirraios ou colmeia.`,min:6,max:12,step:1,defaultValue:8,visibleWhen:e=>e[`wheels.rimStyle`]===`multi-spoke`||e[`wheels.rimStyle`]===`mesh`,group:`wheels`,affects:`geometry`,randomPolicy:`uniform`,subSeedComponent:`wheel-set:rim`},{key:`wheels.rimDiameterInches`,type:`int`,owner:St,label:`Diâmetro do aro`,description:`Diâmetro nominal do aro, como no código do pneu (R14 = 14").`,unit:`in`,min:10,max:24,step:1,defaultValue:14,group:`wheels`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`wheel-set:size`},{key:`wheels.tireWidthMm`,type:`int`,owner:St,label:`Largura do pneu`,description:`Largura nominal da seção do pneu (175/65 R14 = 175 mm).`,unit:`mm`,min:25,max:395,step:5,defaultValue:175,group:`wheels`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`wheel-set:size`},{key:`wheels.tireAspectPercent`,type:`int`,owner:St,label:`Perfil do pneu`,description:`Altura do flanco em % da largura (175/65 R14 = 65%).`,unit:`%`,min:25,max:100,step:5,defaultValue:65,group:`wheels`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`wheel-set:size`},{key:`wheels.treadPattern`,type:`part`,owner:St,label:`Banda de rodagem`,description:`Desenho da banda de rodagem gravado na textura do pneu.`,defaultValue:`street`,choices:[{value:`street`,label:`Rua`,description:`Sulcos circunferenciais e lamelas.`,icon:`tread-street`},{value:`all-terrain`,label:`Uso misto`,description:`Blocos largos para terra.`,icon:`tread-terrain`},{value:`slick`,label:`Slick`,description:`Banda lisa de pista.`,icon:`tread-slick`,weight:.3}],previewTags:[`tire`],previewView:`wheel`,group:`wheels`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`wheel-set:tread`},{key:`wheels.rimFinish`,type:`enum`,owner:St,label:`Acabamento do aro`,description:`Material do aro: pintado, cromado ou alumínio usinado.`,defaultValue:`painted`,choices:[{value:`painted`,label:`Pintado`,weight:2},{value:`chrome`,label:`Cromado`},{value:`machined`,label:`Usinado`}],group:`wheels`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`wheel-set:finish`},{key:`wheels.rimColor`,type:`color`,owner:St,label:`Cor do aro`,description:`Cor usada quando o acabamento é pintado.`,defaultValue:`#9aa1a8`,palette:[`#9aa1a8`,`#2b2d30`,`#f2f2ee`,`#c9a54a`,`#111214`],visibleWhen:e=>e[`wheels.rimFinish`]===`painted`,group:`wheels`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`wheel-set:finish`},{key:`wheels.boltCount`,type:`int`,owner:St,label:`Parafusos`,description:`Número de porcas no cubo (visível em LOD0).`,min:3,max:8,step:1,defaultValue:4,group:`wheels`,affects:`geometry`,randomPolicy:`uniform`,subSeedComponent:`wheel-set:hub`},{key:`wheels.rimDepth`,type:`float`,owner:St,label:`Profundidade do aro`,description:`Quanto raios e cubo ficam recuados em relação ao lábio (0 = face plana, 1 = muito côncavo).`,min:0,max:1,step:.05,defaultValue:.35,group:`wheels`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`wheel-set:rim`},{key:`wheels.caliperColor`,type:`color`,owner:St,label:`Cor das pinças de freio`,description:`Pinça visível atrás dos raios (cinza = sem pintura).`,defaultValue:`#8d9297`,palette:[`#8d9297`,`#c8102e`,`#f2c200`,`#1f5fbf`,`#111214`],group:`wheels`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`wheel-set:brake`},{key:`wheels.whitewall`,type:`bool`,owner:St,label:`Faixa branca`,description:`Faixa branca clássica no flanco do pneu.`,defaultValue:!1,trueWeight:.08,group:`wheels`,affects:`material`,randomPolicy:`weighted`,subSeedComponent:`wheel-set:tread`}]},Et=e=>typeof e[`car.bodyStyle`]==`string`?e[`car.bodyStyle`]:`hatch`,Dt=e=>typeof e[`car.era`]==`string`?e[`car.era`]:`nineties`,Ot=(e,t,n)=>typeof e[t]==`number`?e[t]:n,kt={eighties:0,nineties:1,"two-thousands":2,modern:3},U=(e,t,n)=>({min:e,mode:t,max:n}),At={hatch:{length:U(3.6,3.9,4.3),wheelbaseRatio:U(.62,.645,.67),height:U(1.4,1.46,1.55),width:U(1.58,1.68,1.8),clearance:U(.12,.15,.18),frontOverhang:U(.52,.56,.6)},sedan:{length:U(4.2,4.5,4.9),wheelbaseRatio:U(.57,.6,.62),height:U(1.38,1.44,1.5),width:U(1.65,1.75,1.85),clearance:U(.12,.14,.16),frontOverhang:U(.45,.48,.52)},wagon:{length:U(4.2,4.45,4.8),wheelbaseRatio:U(.57,.6,.62),height:U(1.42,1.48,1.56),width:U(1.65,1.75,1.85),clearance:U(.12,.145,.17),frontOverhang:U(.45,.48,.52)},suv:{length:U(4.1,4.4,4.8),wheelbaseRatio:U(.58,.6,.63),height:U(1.58,1.68,1.8),width:U(1.75,1.82,1.9),clearance:U(.18,.2,.24),frontOverhang:U(.5,.54,.58)},pickup:{length:U(4.4,4.75,5.2),wheelbaseRatio:U(.56,.59,.62),height:U(1.55,1.7,1.82),width:U(1.7,1.82,1.9),clearance:U(.19,.22,.25),frontOverhang:U(.42,.46,.5)}},jt={eighties:{rake:U(48,53,57),belt:U(.54,.58,.62),tumblehome:U(.03,.06,.1),rim:U(12,13,14)},nineties:{rake:U(52,56,60),belt:U(.57,.61,.64),tumblehome:U(.07,.11,.15),rim:U(13,14,16)},"two-thousands":{rake:U(55,59,63),belt:U(.6,.63,.66),tumblehome:U(.09,.13,.17),rim:U(14,16,17)},modern:{rake:U(57,62,67),belt:U(.62,.66,.7),tumblehome:U(.1,.15,.22),rim:U(16,17,19)}},Mt=e=>({min:e.min,max:e.max,mode:e.mode}),Nt={length:e=>Mt(At[Et(e)].length),height:e=>Mt(At[Et(e)].height),width:e=>{let t=At[Et(e)].width,n=(Ot(e,`car.lengthMeters`,4)-3.6)/1.6;return{min:t.min,max:t.max,mode:t.min+(t.max-t.min)*Math.min(1,Math.max(0,n+.2))}},wheelbase:e=>{let t=At[Et(e)].wheelbaseRatio,n=Ot(e,`car.lengthMeters`,4);return{min:n*t.min,max:n*t.max,mode:n*t.mode}},clearance:e=>Mt(At[Et(e)].clearance),frontOverhang:e=>Mt(At[Et(e)].frontOverhang),rake:e=>{let t=jt[Dt(e)].rake,n=Et(e)===`pickup`||Et(e)===`suv`?4:0;return{min:t.min-n,max:t.max-n,mode:t.mode-n}},belt:e=>Mt(jt[Dt(e)].belt),tumblehome:e=>Mt(jt[Dt(e)].tumblehome),rim:e=>{let t=jt[Dt(e)].rim,n=+(Et(e)===`suv`||Et(e)===`pickup`)+ +(Ot(e,`car.lengthMeters`,4)>4.45);return{min:t.min+n,max:t.max+n,mode:t.mode+n}},tireWidth:e=>{let t=12.5*Ot(e,`wheels.rimDiameterInches`,14)+(Et(e)===`suv`||Et(e)===`pickup`?15:0);return{min:t-15,max:t+15,mode:t}},aspect:e=>{let t=Et(e)===`suv`||Et(e)===`pickup`?.1:Et(e)===`hatch`?0:.02,n=.57+.02*kt[Dt(e)]+t,r=Ot(e,`wheels.rimDiameterInches`,14)*25.4,i=(n*1e3-r)/(2*Ot(e,`wheels.tireWidthMm`,175))*100;return{min:i-5,max:i+5,mode:i}}},Pt=e=>t=>e[Dt(t)],Ft=e=>t=>e[Et(t)],It={era:()=>({eighties:1,nineties:1.3,"two-thousands":1.2,modern:1.5}),doorCount:Ft({hatch:{3:1,5:2.5},sedan:{2:.6,4:3},wagon:{3:.2,5:3},suv:{3:.4,5:3},pickup:{2:1.5,4:1.5}}),rearShape:Ft({hatch:{upright:2,sloped:2,kammback:1},sedan:{upright:2,sloped:1},wagon:{upright:3,sloped:1},suv:{upright:2,sloped:1.5,kammback:1},pickup:{upright:1}}),nose:Pt({eighties:{boxy:4,wedge:2,rounded:.5},nineties:{rounded:3,wedge:2,boxy:1},"two-thousands":{rounded:3,wedge:1.5,boxy:.3},modern:{wedge:2,rounded:3,boxy:.6}}),grille:Pt({eighties:{slot:3,bar:1.5,mesh:.5,closed:.05},nineties:{slot:2.5,mesh:1,bar:.6,closed:.2},"two-thousands":{mesh:2,slot:1.5,bar:1,closed:.3},modern:{mesh:2.5,closed:1,bar:1,slot:.5}}),bumper:Pt({eighties:{"black-plastic":2,chrome:2,"body-color":.2},nineties:{"body-color":2,"black-plastic":1.5,chrome:.1},"two-thousands":{"body-color":3,"black-plastic":.6,chrome:.05},modern:{"body-color":3,"black-plastic":.8,chrome:.02}}),headlamp:Pt({eighties:{rectangular:3,round:2,"twin-round":1.5,swept:.2,"slim-led":0},nineties:{rectangular:2,swept:2,round:.5,"twin-round":.3,"slim-led":0},"two-thousands":{swept:3,rectangular:1,"twin-round":.6,"slim-led":.4,round:.2},modern:{"slim-led":3,swept:2,rectangular:.3,round:.2,"twin-round":.1}}),taillamp:Pt({eighties:{"vertical-strip":2,"horizontal-bar":2,wraparound:1,round:1},nineties:{"vertical-strip":2.5,wraparound:1.5,"horizontal-bar":1,round:.3},"two-thousands":{wraparound:2.5,"vertical-strip":1.5,"horizontal-bar":1,round:.5},modern:{"horizontal-bar":3,wraparound:2,"vertical-strip":1,round:.1}}),drl:Pt({eighties:{none:1,strip:0,ring:0},nineties:{none:1,strip:.05,ring:0},"two-thousands":{none:2,strip:1,ring:1},modern:{strip:3,ring:2,none:.3}}),rimStyle:Pt({eighties:{"steel-hubcap":3,"steel-plain":2,mesh:1,"multi-spoke":1,"five-spoke":.5},nineties:{"steel-hubcap":2,"five-spoke":2,"multi-spoke":1,"steel-plain":1,mesh:.5},"two-thousands":{"five-spoke":3,"multi-spoke":2,mesh:1,"steel-hubcap":1,"steel-plain":.3},modern:{"multi-spoke":3,"five-spoke":2,mesh:1,"steel-hubcap":.3,"steel-plain":.2}}),finish:Pt({eighties:{gloss:4,metallic:2,pearl:.2,satin:0,matte:.1,chrome:0,chameleon:0},nineties:{gloss:3,metallic:3,pearl:.6,satin:.1,matte:.1,chrome:0,chameleon:.05},"two-thousands":{metallic:3,gloss:2,pearl:1,satin:.3,matte:.3,chrome:.05,chameleon:.1},modern:{metallic:3,gloss:2,pearl:1.5,satin:.8,matte:.6,chrome:.1,chameleon:.15}}),sunroof:Pt({eighties:{none:4,sliding:1,panoramic:0},nineties:{none:4,sliding:1,panoramic:.05},"two-thousands":{none:3,sliding:1,panoramic:.5},modern:{none:2,sliding:1,panoramic:1.5}}),mirrorStyle:Pt({eighties:{classic:3,aero:.2},nineties:{classic:1,aero:1},"two-thousands":{aero:3,classic:.3},modern:{aero:3,classic:.1}}),handleStyle:Pt({eighties:{pull:3,flush:.2},nineties:{pull:3,flush:.5},"two-thousands":{pull:3,flush:.5},modern:{pull:1.5,flush:2}}),characterLine:Pt({eighties:{smooth:2,crease:1.5},nineties:{smooth:3,crease:.5},"two-thousands":{smooth:1.5,crease:1.5},modern:{crease:3,smooth:1}}),cladding:Ft({hatch:{none:4,rocker:.6,full:.3},sedan:{none:5,rocker:.4,full:0},wagon:{none:3,rocker:.6,full:.5},suv:{none:.5,rocker:1,full:3},pickup:{none:1,rocker:1,full:2}})},Lt=`ground.car`,Rt=(...e)=>t=>e.includes(t[`car.bodyStyle`]);function zt(e){let t=e[`car.bodyStyle`];return t===`hatch`||t===`wagon`||t===`suv`}var Bt=`Hatch, perua e SUV contam a tampa traseira: escolha 3 ou 5 portas.`,Vt=`Sedã e picape não têm tampa traseira contada como porta: escolha 2 ou 4 portas.`,Ht=[{value:`2`,label:`2 portas`,description:`Duas portas laterais (sedã cupê, picape cabine simples).`,icon:`doors-2`,availableWhen:e=>!zt(e),unavailableHint:Vt},{value:`3`,label:`3 portas`,description:`Duas portas laterais + tampa traseira.`,icon:`doors-3`,availableWhen:zt,unavailableHint:Bt},{value:`4`,label:`4 portas`,description:`Quatro portas laterais (sedã, picape cabine dupla).`,icon:`doors-4`,availableWhen:e=>!zt(e),unavailableHint:Vt},{value:`5`,label:`5 portas`,description:`Quatro portas laterais + tampa traseira.`,icon:`doors-5`,availableWhen:zt,unavailableHint:Bt}],Ut=Lt,Wt=[{key:`car.bodyStyle`,type:`part`,owner:Ut,label:`Carroceria`,description:`Arquitetura da carroceria: define volumes, abertura traseira e proporções típicas.`,defaultValue:`hatch`,choices:[{value:`hatch`,label:`Hatch`,description:`Dois volumes, traseira curta e tampa no teto.`,icon:`style-hatch`,weight:3},{value:`sedan`,label:`Sedã`,description:`Três volumes, porta-malas separado.`,icon:`style-sedan`,weight:2.5},{value:`wagon`,label:`Perua`,description:`Teto longo até a traseira, tampa quase vertical.`,icon:`style-wagon`,weight:1},{value:`suv`,label:`SUV`,description:`Alto, vão livre grande, proteções plásticas.`,icon:`style-suv`,weight:2},{value:`pickup`,label:`Picape`,description:`Cabine e caçamba aberta com tampa basculante.`,icon:`style-pickup`,weight:1.2}],previewTags:[`body`],previewView:`side`,group:`body`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:style`,randomOrder:-30},{key:`car.era`,type:`part`,owner:Ut,label:`Época de design`,description:`Vocabulário de estilo: muda os pesos do sorteio de faróis, rodas, para-choques e pintura. Não altera nada diretamente.`,defaultValue:`nineties`,choices:[{value:`eighties`,label:`Anos 80`,description:`Linhas retas, cromados, faróis retangulares.`,icon:`era-80s`},{value:`nineties`,label:`Anos 90`,description:`Cantos arredondados, para-choques na cor.`,icon:`era-90s`},{value:`two-thousands`,label:`Anos 2000`,description:`Faróis alongados, rodas de liga.`,icon:`era-00s`},{value:`modern`,label:`Atual`,description:`LED fino, vincos marcados, rodas grandes.`,icon:`era-modern`}],previewTags:[`body`],previewView:`three-quarter`,group:`body`,affects:`metadata`,randomPolicy:`weighted`,subSeedComponent:`ground.car:era`,randomOrder:-29,randomWeightsWhen:It.era},{key:`car.doorCount`,type:`part`,owner:Ut,label:`Portas`,description:`Total de portas. Hatch, perua e SUV contam a tampa traseira (3 ou 5); sedã e picape não (2 ou 4).`,defaultValue:`5`,choices:Ht,previewTags:[`body`,`door`],previewView:`side`,group:`body`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:doors`,randomOrder:-28,randomWeightsWhen:It.doorCount},{key:`car.lengthMeters`,type:`float`,owner:Ut,label:`Comprimento`,unit:`m`,description:`Comprimento total, para-choque a para-choque.`,min:3.3,max:5.2,step:.01,defaultValue:3.85,group:`dimensions`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`ground.car:proportions`,randomOrder:-20,randomRangeWhen:Nt.length},{key:`car.widthMeters`,type:`float`,owner:Ut,label:`Largura`,unit:`m`,description:`Largura da carroceria sem retrovisores.`,min:1.5,max:1.92,step:.01,defaultValue:1.66,group:`dimensions`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`ground.car:proportions`,randomOrder:-19,randomRangeWhen:Nt.width},{key:`car.heightMeters`,type:`float`,owner:Ut,label:`Altura`,unit:`m`,description:`Altura total do chão ao teto, sem racks.`,min:1.32,max:1.85,step:.01,defaultValue:1.46,group:`dimensions`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`ground.car:proportions`,randomOrder:-19,randomRangeWhen:Nt.height},{key:`car.wheelbaseMeters`,type:`float`,owner:Ut,label:`Entre-eixos`,unit:`m`,description:`Distância entre os centros das rodas dianteiras e traseiras.`,min:2.2,max:3.2,step:.01,defaultValue:2.48,group:`dimensions`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`ground.car:proportions`,randomOrder:-18,randomRangeWhen:Nt.wheelbase},{key:`car.frontOverhangRatio`,type:`float`,owner:Ut,label:`Balanço dianteiro`,unit:`fração`,description:`Parte do balanço total (comprimento − entre-eixos) que fica à frente do eixo dianteiro.`,min:.4,max:.65,step:.01,defaultValue:.56,group:`dimensions`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`ground.car:proportions`,randomOrder:-18,randomRangeWhen:Nt.frontOverhang},{key:`car.groundClearanceMeters`,type:`float`,owner:Ut,label:`Vão livre`,unit:`m`,description:`Altura do assoalho em relação ao chão.`,min:.1,max:.27,step:.005,defaultValue:.15,group:`dimensions`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`ground.car:stance`,randomOrder:-18,randomRangeWhen:Nt.clearance},{key:`car.dashToAxleMeters`,type:`float`,owner:Ut,label:`Painel ao eixo (dash-to-axle)`,unit:`m`,description:`Distância da base do para-brisa até o eixo dianteiro. Valores altos dão capô longo e ar esportivo; tração dianteira costuma ter valores baixos.`,min:0,max:.5,step:.01,defaultValue:.1,group:`body`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`ground.car:greenhouse`},{key:`car.beltLineRatio`,type:`float`,owner:Ut,label:`Linha de cintura`,unit:`fração`,description:`Altura da base dos vidros em fração da altura total.`,min:.52,max:.72,step:.01,defaultValue:.61,group:`body`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`ground.car:greenhouse`,randomRangeWhen:Nt.belt},{key:`car.windshieldRakeDegrees`,type:`float`,owner:Ut,label:`Inclinação do para-brisa`,unit:`°`,description:`Ângulo do para-brisa medido a partir da vertical.`,min:40,max:68,step:1,defaultValue:56,group:`body`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`ground.car:greenhouse`,randomRangeWhen:Nt.rake},{key:`car.tumblehomeRatio`,type:`float`,owner:Ut,label:`Afinamento da cabine`,unit:`fração`,description:`Quanto o teto é mais estreito que a base dos vidros.`,min:0,max:.25,step:.01,defaultValue:.11,group:`body`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`ground.car:greenhouse`,randomRangeWhen:Nt.tumblehome},{key:`car.rearShape`,type:`part`,owner:Ut,label:`Traseira`,description:`Inclinação da traseira. No sedã define o vidro traseiro (três volumes ou fastback).`,defaultValue:`upright`,choices:[{value:`upright`,label:`Vertical`,description:`Tampa em pé (no sedã: três volumes clássico).`,icon:`rear-upright`},{value:`sloped`,label:`Inclinada`,description:`Vidro deitado, perfil fastback.`,icon:`rear-sloped`},{value:`kammback`,label:`Kammback`,description:`Inclinada em cima e cortada reta embaixo.`,icon:`rear-kamm`,availableWhen:Rt(`hatch`,`suv`),unavailableHint:`Kammback existe só para hatch e SUV.`}],previewTags:[`body`],previewView:`side`,visibleWhen:e=>e[`car.bodyStyle`]!==`pickup`,group:`body`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:rear`,randomWeightsWhen:It.rearShape},{key:`car.deckLengthMeters`,type:`float`,owner:Ut,label:`Tampa do porta-malas`,unit:`m`,description:`Comprimento horizontal da tampa do porta-malas do sedã.`,min:.3,max:.95,step:.01,defaultValue:.6,visibleWhen:Rt(`sedan`),group:`body`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`ground.car:rear`},{key:`car.noseShape`,type:`part`,owner:Ut,label:`Frente`,description:`Formato do capô, do arredondado da ponta e dos cantos dianteiros.`,defaultValue:`rounded`,choices:[{value:`rounded`,label:`Arredondada`,description:`Capô curvo e cantos largos.`,icon:`body-rounded`},{value:`wedge`,label:`Cunha`,description:`Capô baixo e inclinado.`,icon:`body-wedge`},{value:`boxy`,label:`Quadrada`,description:`Capô alto e plano, cantos vivos.`,icon:`body-boxy`}],previewTags:[`body`],previewView:`three-quarter`,group:`body`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:nose`,randomWeightsWhen:It.nose},{key:`car.characterLine`,type:`part`,owner:Ut,label:`Linha de caráter`,description:`Vinco lateral abaixo da cintura.`,defaultValue:`smooth`,choices:[{value:`smooth`,label:`Lisa`,description:`Lateral sem vinco.`,icon:`line-smooth`},{value:`crease`,label:`Vincada`,description:`Vinco marcado ao longo das portas.`,icon:`line-crease`}],previewTags:[`body`,`door`],previewView:`side`,group:`body`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:surface`,randomWeightsWhen:It.characterLine},{key:`car.grilleStyle`,type:`part`,owner:Ut,label:`Grade`,description:`Grade dianteira entre os faróis.`,defaultValue:`slot`,choices:[{value:`slot`,label:`Frisos`,description:`Frisos horizontais.`,icon:`grille-slot`},{value:`mesh`,label:`Colmeia`,description:`Tela hexagonal escura.`,icon:`grille-mesh`},{value:`closed`,label:`Fechada`,description:`Painel liso, típico de elétricos.`,icon:`grille-closed`},{value:`bar`,label:`Barra`,description:`Uma barra cromada atravessando a frente.`,icon:`grille-bar`}],previewTags:[`grille`],previewView:`front`,group:`body`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:grille`,randomWeightsWhen:It.grille},{key:`car.bumperStyle`,type:`part`,owner:Ut,label:`Para-choques`,description:`Material dos para-choques envolventes.`,defaultValue:`body-color`,choices:[{value:`body-color`,label:`Cor do carro`,description:`Pintados na cor principal.`,icon:`bumper-body`},{value:`black-plastic`,label:`Plástico preto`,description:`Plástico texturizado sem pintura.`,icon:`bumper-black`},{value:`chrome`,label:`Cromado`,description:`Lâmina cromada clássica.`,icon:`bumper-chrome`}],previewTags:[`bumper`],previewView:`front`,group:`body`,affects:`both`,randomPolicy:`weighted`,subSeedComponent:`ground.car:bumper`,randomWeightsWhen:It.bumper},{key:`car.cladding`,type:`part`,owner:Ut,label:`Proteções laterais`,description:`Molduras plásticas nas caixas de roda e soleiras.`,defaultValue:`none`,choices:[{value:`none`,label:`Nenhuma`,description:`Lateral lisa.`,icon:`cladding-none`},{value:`rocker`,label:`Soleiras`,description:`Proteção preta na soleira.`,icon:`cladding-rocker`},{value:`full`,label:`Completa`,description:`Soleiras e molduras nos arcos.`,icon:`cladding-full`}],previewTags:[`cladding`,`body`],previewView:`side`,group:`details`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:cladding`,randomWeightsWhen:It.cladding},{key:`car.spoiler`,type:`part`,owner:Ut,label:`Aerofólio`,description:`Aerofólio traseiro.`,defaultValue:`none`,choices:[{value:`none`,label:`Nenhum`,description:`Teto limpo.`,icon:`spoiler-none`,weight:4},{value:`roof-lip`,label:`Defletor`,description:`Aba curta na borda do teto ou da tampa.`,icon:`spoiler-lip`},{value:`wing`,label:`Asa`,description:`Asa sobre suportes.`,icon:`spoiler-wing`,weight:.4}],previewTags:[`spoiler`,`body`],previewView:`rear`,visibleWhen:e=>e[`car.bodyStyle`]!==`pickup`,group:`details`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:spoiler`},{key:`car.sunroof`,type:`part`,owner:Ut,label:`Teto solar`,description:`Teto solar deslizante (animável) ou panorâmico fixo.`,defaultValue:`none`,choices:[{value:`none`,label:`Sem teto solar`,description:`Teto inteiro.`,icon:`sunroof-none`},{value:`sliding`,label:`Deslizante`,description:`Painel de vidro que corre para trás.`,icon:`sunroof-sliding`},{value:`panoramic`,label:`Panorâmico`,description:`Vidro fixo cobrindo quase todo o teto.`,icon:`sunroof-panoramic`}],previewTags:[`sunroof`,`body`],previewView:`three-quarter`,group:`details`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:roof`,randomWeightsWhen:It.sunroof},{key:`car.archFlareMeters`,type:`float`,owner:Ut,label:`Alargador de para-lama`,unit:`m`,description:`Quanto a carroceria cresce para fora sobre cada roda.`,min:0,max:.05,step:.005,defaultValue:0,group:`body`,affects:`geometry`,randomPolicy:`triangular`,subSeedComponent:`ground.car:stance`},{key:`car.twoToneRoof`,type:`bool`,owner:Ut,label:`Teto em dois tons`,description:`Pinta o teto com a cor secundária da paleta.`,defaultValue:!1,trueWeight:.25,group:`details`,affects:`both`,randomPolicy:`weighted`,subSeedComponent:`ground.car:roof`},{key:`car.roofRails`,type:`bool`,owner:Ut,label:`Rack de teto`,description:`Barras longitudinais sobre o teto.`,defaultValue:!1,trueWeight:.25,group:`details`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:roof`},{key:`car.mirrors`,type:`bool`,owner:Ut,label:`Retrovisores`,description:`Retrovisores externos nas portas dianteiras.`,defaultValue:!0,trueWeight:.97,group:`details`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:mirrors`},{key:`car.mirrorStyle`,type:`part`,owner:Ut,label:`Retrovisor`,description:`Desenho da carcaça do retrovisor.`,defaultValue:`aero`,choices:[{value:`classic`,label:`Clássico`,description:`Carcaça retangular em haste.`,icon:`mirror-classic`},{value:`aero`,label:`Aerodinâmico`,description:`Carcaça em gota presa na porta.`,icon:`mirror-aero`}],previewTags:[`mirror`],previewView:`front`,visibleWhen:e=>e[`car.mirrors`]===!0,group:`details`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:mirrors`,randomWeightsWhen:It.mirrorStyle},{key:`car.handleStyle`,type:`part`,owner:Ut,label:`Maçanetas`,description:`Maçanetas externas das portas.`,defaultValue:`pull`,choices:[{value:`pull`,label:`Alça`,description:`Alça saliente sobre a porta.`,icon:`handle-pull`},{value:`flush`,label:`Embutida`,description:`Maçaneta rente à porta.`,icon:`handle-flush`}],previewTags:[`door`],previewView:`side`,group:`details`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:handles`,randomWeightsWhen:It.handleStyle},{key:`car.licensePlates`,type:`bool`,owner:Ut,label:`Placas`,description:`Placas dianteira e traseira no formato Mercosul (400 × 130 mm).`,defaultValue:!0,trueWeight:.8,group:`details`,affects:`geometry`,randomPolicy:`weighted`,subSeedComponent:`ground.car:plates`}],Gt={rounded:.3,wedge:.2,boxy:.1},Kt={rounded:.11,wedge:.19,boxy:.04},qt={rounded:.11,wedge:.08,boxy:.045},Jt={rounded:.09,wedge:.07,boxy:.04},Yt={hatch:{upright:[12,0],sloped:[50,0],kammback:[38,.3]},wagon:{upright:[7,0],sloped:[24,0],kammback:[7,0]},suv:{upright:[10,0],sloped:[34,0],kammback:[28,.25]},sedan:{upright:[58,0],sloped:[68,0],kammback:[58,0]},pickup:{upright:[4,0],sloped:[4,0],kammback:[4,0]}},Xt=.035,Zt=.005;function Qt(e){let t=wt(e),n=H(e,`car.bodyStyle`),r=Ge(e,`car.lengthMeters`),i=Ge(e,`car.widthMeters`),a=Ge(e,`car.heightMeters`),o=Ge(e,`car.wheelbaseMeters`),s=Ge(e,`car.frontOverhangRatio`),c=H(e,`car.noseShape`),l=n===`pickup`?`upright`:H(e,`car.rearShape`),u=Ge(e,`car.windshieldRakeDegrees`)*Math.PI/180,[d,f]=Yt[n][l],p=d*Math.PI/180,m=Number(H(e,`car.doorCount`))>=4?4:2,h=r-o,g=o/2,_=-o/2,v=g+h*s,y=_-h*(1-s),b=Ge(e,`car.groundClearanceMeters`),x=a*Ge(e,`car.beltLineRatio`),S=a-x,C=g-Ge(e,`car.dashToAxleMeters`),w=C-S*Math.tan(u),T=t.tireRadius+Xt,E=i/2,D=Math.min(C-.04,g-T-.04),O=_+T+.04,k=D-(m===2?Math.min(1.3,Math.max(.95,.42*o+.12)):Math.min(1.12,Math.max(.85,.38*o+.05))),A=m===4?O:k,j=[];for(let[e,t]of[[1,`left`],[-1,`right`]])j.push({id:`door.front.${t}`,row:`front`,side:e,zFront:D,zRear:k}),m===4&&j.push({id:`door.rear.${t}`,row:`rear`,side:e,zFront:k,zRear:O});let M=n===`sedan`?`trunk`:n===`pickup`?`tailgate`:`hatch`,N=y+.06,P=null;n===`sedan`?N=y+Ge(e,`car.deckLengthMeters`):n===`pickup`&&(N=m===4?A-.12:k-.32,P={zFront:N-.05,yFloor:b+.34,yRail:x-.03,wall:.11});let ee=N+S*(1-f)*Math.tan(p),F=qt[c];return{bodyStyle:n,wheel:t,halfWidth:E,halfTrack:E-t.tireWidth/2-.02,archRadius:T,zNose:v,zTail:y,zFrontAxle:g,zRearAxle:_,zCowl:C,zRoofFront:w,zRoofRear:ee,zCabinRearBase:N,zHoodEnd:v-F,yFloor:b,yBelt:x,yRoof:a,yHoodFront:x-Kt[c],noseRoll:F,chinRoll:Jt[c],tailRoll:n===`pickup`?.03:.07,noseCornerRadius:Gt[c],tailCornerRadius:n===`pickup`?.08:.15,greenhouseInset:.06,roofCornerRadius:.08,windshieldRakeRadians:u,rearAngleRadians:p,rearVerticalFraction:f,noseShape:c,rearShape:l,rearOpening:M,sideDoorCount:m,doors:j,zBPillar:k,zDoorsRear:A,bed:P,creaseDepth:H(e,`car.characterLine`)===`crease`?.012:0}}function $t(e,t){if(t<=e.zCowl)return e.yBelt;let n=Math.min(1,(t-e.zCowl)/Math.max(1e-6,e.zNose-e.zCowl)),r=e.noseShape===`wedge`?n:e.noseShape===`boxy`?n*n*n:n*n;return e.yBelt-(e.yBelt-e.yHoodFront)*r}function en(e,t){if(t<=0||e>=t)return 0;let n=t-Math.max(0,e);return t-Math.sqrt(Math.max(0,t*t-n*n))}var tn=ot({module:dt,overrides:{"base.paintFinish":{randomWeightsWhen:It.finish}}},[{module:Tt,overrides:{"wheels.rimStyle":{randomWeightsWhen:It.rimStyle},"wheels.rimDiameterInches":{min:12,max:20,defaultValue:14,randomRangeWhen:Nt.rim,randomOrder:-10},"wheels.tireWidthMm":{min:135,max:275,defaultValue:175,randomRangeWhen:Nt.tireWidth,randomOrder:-9},"wheels.tireAspectPercent":{min:30,max:80,defaultValue:65,randomRangeWhen:Nt.aspect,randomOrder:-8},"wheels.boltCount":{min:3,max:6,defaultValue:4}}},{module:gt,overrides:{"lights.headlampShape":{randomWeightsWhen:It.headlamp},"lights.taillampShape":{randomWeightsWhen:It.taillamp},"lights.drlStyle":{randomWeightsWhen:It.drl}}},{module:mt},{module:yt},{module:xt}],{id:Lt,namespace:`car`,schema:Wt}),nn=tn.schema,rn=tn.modules,an=Object.fromEntries(nn.map(e=>[e.key,e.defaultValue]));function on(e=0,t=Je){return{schemaVersion:1,generatorId:Lt,generatorVersion:2,seed:t,style:`realistic-pbr`,lod:e,lockedParameters:[],parameters:an}}function sn(e){let t={...e},n=t[`car.doorCount`];zt(t)?(n===`2`&&(t[`car.doorCount`]=`3`),n===`4`&&(t[`car.doorCount`]=`5`)):(n===`3`&&(t[`car.doorCount`]=`2`),n===`5`&&(t[`car.doorCount`]=`4`));let r=t[`car.bodyStyle`];return t[`car.rearShape`]===`kammback`&&r!==`hatch`&&r!==`suv`&&(t[`car.rearShape`]=`upright`),t}function cn(e,t,n,r,i){return{code:e,severity:`error`,path:t,message:n,hint:r,relatedPaths:i}}var ln=e=>e.toFixed(2).replace(`.`,`,`);function un(e){let t=[],n=Qt(e),r=[`wheels.rimDiameterInches`,`wheels.tireAspectPercent`,`wheels.tireWidthMm`],i=n.wheel.tireRadius*2+Xt,a=$t(n,n.zFrontAxle);i>Math.min(n.yBelt,a)-.12&&t.push(cn(`CAR_WHEEL_TOO_TALL`,`parameters.wheels.rimDiameterInches`,`A roda tem ${ln(n.wheel.tireRadius*2)} m de diâmetro e não cabe sob o capô e a linha de cintura (topo da caixa de roda em ${ln(i)} m).`,`Diminua o aro ou o perfil do pneu, ou aumente a altura do carro ou a linha de cintura.`,[...r,`car.heightMeters`,`car.beltLineRatio`,`car.noseShape`]));let o=n.zNose-n.zFrontAxle,s=n.zRearAxle-n.zTail;(o<n.archRadius+.15||s<n.archRadius+.12)&&t.push(cn(`CAR_OVERHANG_TOO_SHORT`,`parameters.car.wheelbaseMeters`,`O balanço dianteiro (${ln(o)} m) ou traseiro (${ln(s)} m) é curto demais para envolver rodas de ${ln(n.archRadius)} m de raio de caixa.`,`Reduza o entre-eixos, aumente o comprimento ou ajuste o balanço dianteiro.`,[`car.lengthMeters`,`car.wheelbaseMeters`,`car.frontOverhangRatio`,...r]));let c=n.halfTrack-n.wheel.tireWidth/2-.04;c<.45&&t.push(cn(`CAR_TIRES_TOO_WIDE`,`parameters.wheels.tireWidthMm`,`Os pneus de ${Math.round(n.wheel.tireWidth*1e3)} mm deixam só ${ln(c*2)} m de assoalho entre as caixas de roda (mínimo 0,90 m).`,`Use pneus mais estreitos ou aumente a largura do carro.`,[`wheels.tireWidthMm`,`car.widthMeters`]));let l=n.zRoofFront-n.zRoofRear,u=n.bodyStyle===`pickup`?.45:.6;l<u&&t.push(cn(`CAR_CABIN_TOO_SHORT`,`parameters.car.windshieldRakeDegrees`,`Com essas proporções o teto fica com só ${ln(l)} m (mínimo ${ln(u)} m).`,`Deixe o para-brisa mais em pé, diminua o painel ao eixo, encurte a tampa do porta-malas ou aumente o comprimento.`,[`car.windshieldRakeDegrees`,`car.rearShape`,`car.lengthMeters`,`car.dashToAxleMeters`,`car.deckLengthMeters`,`car.doorCount`])),n.yFloor>=n.wheel.tireRadius*1.6&&t.push(cn(`CAR_FLOOR_ABOVE_WHEELS`,`parameters.car.groundClearanceMeters`,`O assoalho (${ln(n.yFloor)} m) fica alto demais para rodas de ${ln(n.wheel.tireRadius)} m de raio.`,`Reduza o vão livre ou use rodas maiores.`,[`car.groundClearanceMeters`,...r])),n.sideDoorCount===4&&n.zBPillar-n.zDoorsRear<.55&&t.push(cn(`CAR_REAR_DOOR_TOO_SHORT`,`parameters.car.doorCount`,`Entre a coluna B e a caixa de roda traseira sobram só ${ln(n.zBPillar-n.zDoorsRear)} m para a porta traseira (mínimo 0,55 m).`,`Aumente o entre-eixos ou escolha uma versão com menos portas.`,[`car.doorCount`,`car.wheelbaseMeters`,...r])),n.zDoorsRear<n.zCabinRearBase+.05&&n.rearOpening!==`hatch`&&t.push(cn(`CAR_DOORS_PAST_CABIN`,`parameters.car.doorCount`,`As portas terminam atrás da cabine: não sobra coluna traseira.`,`Encurte a tampa do porta-malas, aumente o entre-eixos ou use menos portas.`,[`car.doorCount`,`car.deckLengthMeters`,`car.wheelbaseMeters`])),n.bed&&n.bed.zFront-n.zTail<.9&&t.push(cn(`CAR_BED_TOO_SHORT`,`parameters.car.lengthMeters`,`A caçamba ficou com ${ln(n.bed.zFront-n.zTail)} m (mínimo 0,90 m).`,`Aumente o comprimento ou o balanço traseiro, ou use cabine simples (2 portas).`,[`car.lengthMeters`,`car.doorCount`,`car.frontOverhangRatio`]));let d=vt(e),f=H(e,`car.grilleStyle`);return d.needsCoolingIntake||f!==`slot`&&f!==`mesh`||t.push({code:`CAR_ELECTRIC_OPEN_GRILLE`,severity:`info`,path:`parameters.car.grilleStyle`,message:`Carros elétricos quase não precisam de entrada de ar frontal; a grade aberta é só estética.`,hint:`Se quiser um visual típico de elétrico, escolha a grade "Fechada".`,relatedPaths:[`powertrain.type`]}),t}function dn(){return{positions:[],normals:[],uvs:[],indices:[]}}function fn(e,t,n,r,i,a,o,s,c){let l=e.positions.length/3,u=Math.hypot(i,a,o),d=u>1e-5?1/u:1;return e.positions.push(t,n,r),e.normals.push(i*d,a*d,o*d),e.uvs.push(s,c),l}function pn(e,t,n,r){let i=e.positions[t*3]??0,a=e.positions[t*3+1]??0,o=e.positions[t*3+2]??0,s=e.positions[n*3]??0,c=e.positions[n*3+1]??0,l=e.positions[n*3+2]??0,u=e.positions[r*3]??0,d=e.positions[r*3+1]??0,f=e.positions[r*3+2]??0,p=s-i,m=c-a,h=l-o,g=u-i,_=d-a,v=f-o,y=m*v-h*_,b=h*g-p*v,x=p*_-m*g;Math.hypot(y,b,x)<=1e-10||e.indices.push(t,n,r)}function mn(e,t,n,r,i){pn(e,t,n,r),pn(e,t,r,i)}function hn(e){return{positions:new Float32Array(e.positions),normals:new Float32Array(e.normals),uvs:new Float32Array(e.uvs),indices:new Uint32Array(e.indices)}}function gn(e){let t=0,n=0;for(let r of e)t+=r.positions.length/3,n+=r.indices.length;let r=new Float32Array(t*3),i=new Float32Array(t*3),a=new Float32Array(t*2),o=new Uint32Array(n),s=0,c=0;for(let t of e){r.set(t.positions,s*3),i.set(t.normals,s*3),a.set(t.uvs,s*2);for(let e=0;e<t.indices.length;e+=1)o[c+e]=(t.indices[e]??0)+s;s+=t.positions.length/3,c+=t.indices.length}return{positions:r,normals:i,uvs:a,indices:o}}function _n(e,t,n,r){let i=new Float32Array(e.positions.length);for(let a=0;a<e.positions.length;a+=3)i[a]=(e.positions[a]??0)+t,i[a+1]=(e.positions[a+1]??0)+n,i[a+2]=(e.positions[a+2]??0)+r;return{positions:i,normals:new Float32Array(e.normals),uvs:new Float32Array(e.uvs),indices:new Uint32Array(e.indices)}}function vn(e,t,n,r){let i=Math.cos(t),a=Math.sin(t),o=Math.cos(n),s=Math.sin(n),c=Math.cos(r),l=Math.sin(r),u=(e,t,n)=>{let r=t*i-n*a,u=t*a+n*i,d=e,f=d*o+u*s,p=-d*s+u*o,m=r;return[f*c-m*l,f*l+m*c,p]},d=new Float32Array(e.positions.length),f=new Float32Array(e.normals.length);for(let t=0;t<e.positions.length;t+=3){let[n,r,i]=u(e.positions[t]??0,e.positions[t+1]??0,e.positions[t+2]??0);d[t]=n,d[t+1]=r,d[t+2]=i;let[a,o,s]=u(e.normals[t]??0,e.normals[t+1]??1,e.normals[t+2]??0),c=Math.hypot(a,o,s)||1;f[t]=a/c,f[t+1]=o/c,f[t+2]=s/c}return{positions:d,normals:f,uvs:new Float32Array(e.uvs),indices:new Uint32Array(e.indices)}}function yn(e){if(e.positions.length===0)return{min:[0,0,0],max:[0,0,0]};let t=1/0,n=1/0,r=1/0,i=-1/0,a=-1/0,o=-1/0;for(let s=0;s<e.positions.length;s+=3){let c=e.positions[s]??0,l=e.positions[s+1]??0,u=e.positions[s+2]??0;c<t&&(t=c),l<n&&(n=l),u<r&&(r=u),c>i&&(i=c),l>a&&(a=l),u>o&&(o=u)}return{min:[t,n,r],max:[i,a,o]}}function bn(e){if(e.length===0)return{min:[0,0,0],max:[0,0,0]};let t=1/0,n=1/0,r=1/0,i=-1/0,a=-1/0,o=-1/0;for(let s of e)s.min[0]<t&&(t=s.min[0]),s.min[1]<n&&(n=s.min[1]),s.min[2]<r&&(r=s.min[2]),s.max[0]>i&&(i=s.max[0]),s.max[1]>a&&(a=s.max[1]),s.max[2]>o&&(o=s.max[2]);return{min:[t,n,r],max:[i,a,o]}}function xn(e){return[Math.max(0,e.max[0]-e.min[0]),Math.max(0,e.max[1]-e.min[1]),Math.max(0,e.max[2]-e.min[2])]}function Sn(e,t){if(t<=0)return e;let n=Math.max(0,Math.ceil(-Math.log10(t))),r=10**Math.min(n,6);return Math.round(Math.round(e/t)*t*r)/r}function Cn(e){let t=new Float64Array(e.positions.length),n=e.positions;for(let r=0;r<e.indices.length;r+=3){let i=(e.indices[r]??0)*3,a=(e.indices[r+1]??0)*3,o=(e.indices[r+2]??0)*3,s=(n[a]??0)-(n[i]??0),c=(n[a+1]??0)-(n[i+1]??0),l=(n[a+2]??0)-(n[i+2]??0),u=(n[o]??0)-(n[i]??0),d=(n[o+1]??0)-(n[i+1]??0),f=(n[o+2]??0)-(n[i+2]??0),p=c*f-l*d,m=l*u-s*f,h=s*d-c*u;for(let e of[i,a,o])t[e]=(t[e]??0)+p,t[e+1]=(t[e+1]??0)+m,t[e+2]=(t[e+2]??0)+h}for(let n=0;n<t.length;n+=3){let r=t[n]??0,i=t[n+1]??0,a=t[n+2]??0,o=Math.hypot(r,i,a);o>1e-12&&(e.normals[n]=r/o,e.normals[n+1]=i/o,e.normals[n+2]=a/o)}}function wn(e,t,n){let r=Math.cos(t),i=Math.sin(t),a=new Float32Array(e.positions.length),o=new Float32Array(e.normals.length);for(let t=0;t<e.positions.length;t+=3){let s=e.positions[t]??0,c=e.positions[t+2]??0;a[t]=(s*r+c*i)*n,a[t+1]=(e.positions[t+1]??0)*n,a[t+2]=(-s*i+c*r)*n;let l=e.normals[t]??0,u=e.normals[t+2]??0;o[t]=l*r+u*i,o[t+1]=e.normals[t+1]??0,o[t+2]=-l*i+u*r}return{positions:a,normals:o,uvs:new Float32Array(e.uvs),indices:new Uint32Array(e.indices)}}function Tn(e){let t=new Float32Array(e.positions),n=new Float32Array(e.normals);for(let e=0;e<t.length;e+=3)t[e]=-(t[e]??0),n[e]=-(n[e]??0);let r=new Uint32Array(e.indices.length);for(let t=0;t<e.indices.length;t+=3)r[t]=e.indices[t]??0,r[t+1]=e.indices[t+2]??0,r[t+2]=e.indices[t+1]??0;return{positions:t,normals:n,uvs:new Float32Array(e.uvs),indices:r}}function En(e,t){let n=new Float32Array(e.positions.length),r=new Float32Array(e.normals.length);for(let i=0;i<n.length;i+=1)n[i]=(e.positions[i]??0)-(e.normals[i]??0)*t,r[i]=-(e.normals[i]??0);let i=[];for(let t=0;t<e.indices.length;t+=3){let a=e.indices[t]??0,o=e.indices[t+2]??0,s=e.indices[t+1]??0,c=(e,t)=>n[e*3+t]??0,l=c(o,0)-c(a,0),u=c(o,1)-c(a,1),d=c(o,2)-c(a,2),f=c(s,0)-c(a,0),p=c(s,1)-c(a,1),m=c(s,2)-c(a,2),h=u*m-d*p,g=d*f-l*m,_=l*p-u*f,v=0;for(let e of[a,o,s])v+=h*(r[e*3]??0)+g*(r[e*3+1]??0)+_*(r[e*3+2]??0);v>1e-10&&i.push(a,o,s)}return{positions:n,normals:r,uvs:new Float32Array(e.uvs),indices:Uint32Array.from(i)}}function Dn(e,t){return _n(e,-t[0],-t[1],-t[2])}function On(e){let t=yn(e);return[(t.min[0]+t.max[0])/2,(t.min[1]+t.max[1])/2,(t.min[2]+t.max[2])/2]}function kn(e){let t=e.parameters;return{seed:e.seed,lod:e.lod,style:O(e.style),parameters:t,palette:ft(t),paintFinish:H(t,`base.paintFinish`),wrapPattern:H(t,`base.wrapPattern`),wear:Ge(t,`base.wear`),dirt:Ge(t,`base.dirt`),rust:Ge(t,`base.rust`)}}function An(e,t,n=3){let r=e.lod===0?1:e.lod===1?.5:.25;return Math.max(n,Math.round(t*r*e.style.segmentMultiplier))}function jn(e,t,n,r){return a(e.seed,t,n,r)}function W(e,t){let n=M(t.preset),r=t.agingScale??1,i=e=>Math.min(1,Math.max(0,e));return{preset:n.id,baseColor:t.color??n.defaultColor,roughness:i(n.roughness+e.style.roughnessBias),metalness:n.metalness,clearcoat:n.clearcoat,texture:n.texture,textureVariant:t.variant??``,textureScaleMeters:t.textureScaleMeters??1,wear:i(e.wear*r),dirt:i(e.dirt*r),rust:i(e.rust*r),textureSeed:t.textureSeed,opacity:t.opacity??1,emissiveColor:t.emissiveColor??`#000000`,emissiveIntensity:t.emissiveIntensity??0,paint:null}}function Mn(e,t){let n=j(e.paintFinish);return{...W(e,{preset:n.metalness>.3?`paint-metallic`:`paint-solid`,textureSeed:t.textureSeed,color:t.color,variant:n.id,textureScaleMeters:t.textureScaleMeters??2}),roughness:Math.min(1,Math.max(0,n.roughness+e.style.roughnessBias)),metalness:n.metalness,clearcoat:n.clearcoat,paint:{finish:n.id,wrap:t.applyWrap===!1?`none`:e.wrapPattern,secondaryColor:e.palette.secondary,clearcoatRoughness:n.clearcoatRoughness,iridescence:n.iridescence,flake:n.flake,zone:t.zone??`detail`}}}function Nn(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function Pn(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function Fn(e,t,n){return[e[0]+t[0]*n,e[1]+t[1]*n,e[2]+t[2]*n]}function In(e,t,n){let r=Pn(t),i=Pn(Nn(n,r));return{origin:e,right:i,up:Nn(r,i),normal:r}}function Ln(e,t,n,r){return[e.origin[0]+e.right[0]*t+e.up[0]*n+e.normal[0]*r,e.origin[1]+e.right[1]*t+e.up[1]*n+e.normal[1]*r,e.origin[2]+e.right[2]*t+e.up[2]*n+e.normal[2]*r]}function Rn(e,t,n,r){let[i,a,o,s]=t;if(!i||!a||!o||!s)return;let c=fn(e,...i,...n,0,0),l=fn(e,...a,...n,Math.hypot(a[0]-i[0],a[1]-i[1],a[2]-i[2])/r,0),u=fn(e,...o,...n,Math.hypot(o[0]-i[0],o[1]-i[1],o[2]-i[2])/r,1),d=fn(e,...s,...n,0,1);pn(e,c,l,u),pn(e,c,u,d)}function zn(e){let t=dn(),{frame:n,outline:r}=e,i=e.backOffset??0,a=i+e.depth,o=1/0,s=1/0,c=0,l=0;for(let[e,t]of r)o=Math.min(o,e),s=Math.min(s,t);for(let[e,t]of r)c=Math.max(c,e-o),l=Math.max(l,t-s);let u=(e,t)=>[(e-o)/(c||1),(t-s)/(l||1)],d=(e,i)=>{let a=[n.normal[0]*i,n.normal[1]*i,n.normal[2]*i],o=0,s=0;for(let[e,t]of r)o+=e,s+=t;o/=r.length,s/=r.length;let c=u(o,s),l=fn(t,...Ln(n,o,s,e),...a,c[0],c[1]),d=r.map(([r,i])=>{let o=u(r,i);return fn(t,...Ln(n,r,i,e),...a,o[0],o[1])});for(let e=0;e<d.length;e+=1){let n=d[e]??l,r=d[(e+1)%d.length]??l;i===1?pn(t,l,n,r):pn(t,l,r,n)}};if(d(a,1),e.includeBack&&d(i,-1),e.depth>0)for(let o=0;o<r.length;o+=1){let[s,c]=r[o]??[0,0],[l,u]=r[(o+1)%r.length]??[0,0],d=l-s,f=u-c,p=Pn(Fn(Fn([0,0,0],n.right,f),n.up,-d));Rn(t,[Ln(n,s,c,i),Ln(n,l,u,i),Ln(n,l,u,a),Ln(n,s,c,a)],p,Math.max(1e-6,e.depth))}return hn(t)}function Bn(e,t,n=1){let r=dn(),[i,a,o]=e,s=t[0]/2,c=t[1]/2,l=t[2]/2,u=(e,t,n)=>[i+e*s,a+t*c,o+n*l];return Rn(r,[u(1,-1,1),u(1,-1,-1),u(1,1,-1),u(1,1,1)],[1,0,0],n),Rn(r,[u(-1,-1,-1),u(-1,-1,1),u(-1,1,1),u(-1,1,-1)],[-1,0,0],n),Rn(r,[u(-1,1,1),u(1,1,1),u(1,1,-1),u(-1,1,-1)],[0,1,0],n),Rn(r,[u(-1,-1,-1),u(1,-1,-1),u(1,-1,1),u(-1,-1,1)],[0,-1,0],n),Rn(r,[u(-1,-1,1),u(1,-1,1),u(1,1,1),u(-1,1,1)],[0,0,1],n),Rn(r,[u(1,-1,-1),u(-1,-1,-1),u(-1,1,-1),u(1,1,-1)],[0,0,-1],n),hn(r)}function Vn(e,t,n,r){let i=Math.max(0,Math.min(n,e/2,t/2)),a=e/2-i,o=t/2-i,s=[],c=[[a,-o,-Math.PI/2],[a,o,0],[-a,o,Math.PI/2],[-a,-o,Math.PI]],l=i>0?Math.max(1,r):0;for(let[e,t,n]of c)for(let r=0;r<=l;r+=1){let a=n+Math.PI/2*(l===0?0:r/l);s.push([e+i*Math.cos(a),t+i*Math.sin(a)])}return s}function Hn(e,t,n){let r=Math.max(6,Math.round(n));return Array.from({length:r},(n,i)=>{let a=i/r*Math.PI*2;return[e/2*Math.cos(a),t/2*Math.sin(a)]})}function Un(e){let t=e.corners.length,n=n=>e.corners.reduce((e,t)=>e+t[n],0)/t,r=[n(0),n(1),n(2)],i=Pn(e.normal),a=e.corners[0],o=e.corners[1],s=Pn(Nn(Nn(i,Pn([o[0]-a[0],o[1]-a[1],o[2]-a[2]])),i)),c=Nn(i,s),l={origin:r,right:s,up:c,normal:i},u=e.corners.map(e=>{let t=[e[0]-r[0],e[1]-r[1],e[2]-r[2]];return[t[0]*s[0]+t[1]*s[1]+t[2]*s[2],t[0]*c[0]+t[1]*c[1]+t[2]*c[2]]}),d=0;for(let e=0;e<u.length;e+=1){let[t,n]=u[e]??[0,0],[r,i]=u[(e+1)%u.length]??[0,0];d+=t*i-r*n}return{frame:l,outline:d<0?u.reverse():u}}function Wn(e,t){return e.every(([n,r],i)=>{let[a,o]=e[(i+1)%e.length]??[n,r],[s,c]=t[i]??[n,r],[l,u]=t[(i+1)%t.length]??[a,o];return(a-n)*(l-s)+(o-r)*(u-c)>0})}function Gn(e,t){let n=Kn(e,t);return Wn(e,n)?{outline:n,fitted:!0}:{outline:Kn(e,.002),fitted:!1}}function Kn(e,t){let n=e.length;return e.map(([r,i],a)=>{let[o,s]=e[(a-1+n)%n]??[r,i],[c,l]=e[(a+1)%n]??[r,i],u=Pn([r-o,i-s,0]),d=Pn([c-r,l-i,0]),f=[-u[1],u[0]],p=[-d[1],d[0]],m=Pn([f[0]+p[0],f[1]+p[1],0]),h=Math.max(.2,m[0]*f[0]+m[1]*f[1]);return[r+m[0]*t/h,i+m[1]*t/h]})}var qn={"rubber-black":.022,"chrome-trim":.012,"body-color":.03,flush:0};function Jn(e,t){let n=H(e.parameters,`glazing.frameStyle`),r=qn[n]??0,i=t=>jn(e,pt,2,t),a=new Map;for(let e of t){let t=e.attachGroup??`fixed`,n=a.get(t)??{origin:e.attachOrigin??[0,0,0],glass:[],backing:[],frames:[]};a.set(t,n);let{frame:i,outline:o}=Un(e);e.darkBacking&&n.backing.push(zn({outline:o,frame:i,depth:0,backOffset:.0015}));let s=Gn(o,r>0?r*.6:.004);n.glass.push(zn({outline:s.outline,frame:i,depth:.004,backOffset:.002}));let c=Gn(o,r);if(r>0&&c.fitted){let e=c.outline;for(let t=0;t<o.length;t+=1){let r=(t+1)%o.length,a=[o[t],o[r],e[r],e[t]].filter(e=>e!==void 0);n.frames.push(zn({outline:a,frame:i,depth:.005,backOffset:.0015}))}}}let o=W(e,{preset:`glass-tinted`,textureSeed:i(`glass`),color:H(e.parameters,`glazing.tintColor`),opacity:Ge(e.parameters,`glazing.opacity`),agingScale:.5}),s=n===`chrome-trim`?W(e,{preset:`chrome`,textureSeed:i(`frame`)}):n===`body-color`?Mn(e,{color:e.palette.primary,textureSeed:i(`frame`),applyWrap:!1}):W(e,{preset:`plastic-trim`,textureSeed:i(`frame`),color:`#141518`}),c=W(e,{preset:`interior-dark`,textureSeed:i(`backing`),agingScale:0}),l=[];for(let[e,t]of a){let n=e===`fixed`?{}:{attachGroup:e},r=(r,i,a,o,s)=>{s.length!==0&&l.push({partId:`glazing.${e}.${r}`,label:i,ownerModule:pt,tags:[`glazing`],materialSlot:a,material:o,mesh:Dn(gn(s),t.origin),position:t.origin,...n})};r(`backing`,`Fundo dos vidros`,`glass-backing`,c,t.backing),r(`glass`,`Vidros (${e})`,`glass`,o,t.glass),r(`frame`,`Molduras (${e})`,`glass-frame`,s,t.frames)}return{parts:l,pivots:[],lightChannels:[],occupiedSocketIds:t.map(e=>e.id),groundContacts:[]}}var Yn={"low-beam":{label:`Farol baixo`,color:`#fff4dc`,defaultOn:!0,blinks:!1},"high-beam":{label:`Farol alto`,color:`#f4f8ff`,defaultOn:!1,blinks:!1},drl:{label:`Luz diurna`,color:`#f2f7ff`,defaultOn:!0,blinks:!1},"indicator-left":{label:`Seta esquerda`,color:`#ffa31a`,defaultOn:!1,blinks:!0},"indicator-right":{label:`Seta direita`,color:`#ffa31a`,defaultOn:!1,blinks:!0},tail:{label:`Lanterna`,color:`#ff2414`,defaultOn:!0,blinks:!1},brake:{label:`Freio`,color:`#ff1a0a`,defaultOn:!1,blinks:!1},reverse:{label:`Ré`,color:`#f6f7ff`,defaultOn:!1,blinks:!1},fog:{label:`Neblina`,color:`#ffe2a0`,defaultOn:!1,blinks:!1}},Xn={headlamp:`#eef3f7`,taillamp:`#b81512`,fog:`#f3ead0`};function Zn(e,t,n){return e.map(([e,r])=>[e+t,r+n])}function Qn(e,t,n=0){return e.map(([e,r])=>{let i=Math.hypot(e,r)||1;return[e*t+e/i*n,r*t+r/i*n]})}function $n(e,t,n){return Zn(Vn(e.w,e.h,t,n),e.cu,e.cv)}function er(e,t,n,r){let i=t.maxWidth,a=t.maxHeight,o=Math.max(1,Math.round(n/8));switch(e){case`round`:{let e=Math.min(i,a)*.92;return[Hn(e,e,n)]}case`twin-round`:{let e=Math.min(a*.9,i/2.3),t=Hn(e,e,n);return[Zn(t,-e*.6,0),Zn(t,e*.6,0)]}case`rectangular`:case`wraparound`:{let t=i*(e===`wraparound`?1:.9),n=e===`wraparound`?a*.9:Math.min(a,t*.5);return[Vn(t,n,n*.2,o)]}case`swept`:{let e=i*.95,t=Math.min(a*.85,e*.38),n=t*.9*r;return[[[-e/2,-t/2],[e/2,-t/2],[e/2+(n>0?0:n),t/2],[-e/2+(n>0?n:0),t/2]]]}case`slim-led`:case`horizontal-bar`:{let t=i*.95,n=e===`slim-led`?Math.min(a*.45,.08):Math.min(a*.55,.13);return[Vn(t,n,n*.4,o)]}case`vertical-strip`:{let e=Math.min(i*.45,.14);return[Vn(e,a*.95,e*.25,o)]}default:throw Error(`Unknown lamp shape "${e}".`)}}function tr(e){let t=e.map(([e])=>e),n=e.map(([,e])=>e),r=Math.min(...t),i=Math.max(...t),a=Math.min(...n),o=Math.max(...n);return{cu:(r+i)/2,cv:(a+o)/2,w:i-r,h:o-a}}function nr(e){if(e.side===`center`)return 1;let t=e.normal[2]>=0;return e.side===`left`===t?1:-1}function rr(e,t,n,r,i){let a=[],o=e.length===2;e.forEach((e,n)=>{let s=tr(e),c=Math.min(s.h*.62,s.w*(o?.62:.3)),l=o?s.cu:s.cu+r*s.w*.2,u=o?s.cu:s.cu-r*s.w*.08,d=o?n===+(r>0)?`low-beam`:`high-beam`:`low-beam`;if(a.push({channel:d,outline:Zn(Hn(c,c,i),l,s.cv)}),o||a.push({channel:`high-beam`,outline:Zn(Hn(c*.8,c*.8,i),u,s.cv)}),t===`strip`&&n===0&&a.push({channel:`drl`,outline:$n({cu:s.cu,cv:s.cv+s.h*.36,w:s.w*.82,h:Math.max(.008,s.h*.1)},.004,1)}),t===`ring`){let e=c*.68,t=Math.max(8,i);for(let n=0;n<t;n+=1){let r=n/t*Math.PI*2,i=(n+1)/t*Math.PI*2,o=e*.82;a.push({channel:`drl`,outline:[[l+Math.cos(r)*o,s.cv+Math.sin(r)*o],[l+Math.cos(r)*e,s.cv+Math.sin(r)*e],[l+Math.cos(i)*e,s.cv+Math.sin(i)*e],[l+Math.cos(i)*o,s.cv+Math.sin(i)*o]]})}}});let s=tr(e[e.length-1]??[]),c=s.cu-r*s.w*.38;return a.push({channel:n,outline:$n({cu:c,cv:s.cv-s.h*.18,w:s.w*.14,h:s.h*.36},.004,1)}),a}function ir(e,t,n){let r=[];for(let t of e)r.push({channel:`tail`,outline:Qn(t,.8)});let i=tr(e.flat()),a=i.h>i.w*1.4;r.push({channel:`brake`,outline:$n({cu:i.cu,cv:i.cv+i.h*(a?.22:.12),w:i.w*.62,h:i.h*(a?.3:.32)},.006,1)});let o=i.cv-i.h*(a?.3:.2),s={w:i.w*(a?.5:.18),h:i.h*(a?.16:.3)};return r.push({channel:`reverse`,outline:$n({cu:i.cu-n*i.w*(a?0:.28),cv:a?o-i.h*.08:o,...s},.004,1)}),r.push({channel:t,outline:$n({cu:i.cu+n*i.w*(a?0:.28),cv:a?o+i.h*.1:o,...s},.004,1)}),r}function ar(e){return In(e.position,e.normal,e.up)}function or(e,t){let n=An(e,24,6),r=Ke(e.parameters,`lights.fogLamps`),i=Ge(e.parameters,`lights.emissiveIntensity`),a=H(e.parameters,`lights.bezelFinish`),o=H(e.parameters,`lights.drlStyle`),s=t=>jn(e,ht,2,t),c={headlamp:H(e.parameters,`lights.headlampShape`),taillamp:H(e.parameters,`lights.taillampShape`),fog:`round`},l=new Map,u=new Map,d=new Map,f=new Map,p=(e,t,n)=>{e.set(t,[...e.get(t)??[],n])},m=[];for(let e of t){if(e.role===`fog`&&!r)continue;let t=ar(e),i=nr(e),a=er(c[e.role],e,n,i),s=e.side===`right`?`indicator-right`:`indicator-left`;for(let n of a)p(l,e.role,zn({outline:Qn(n,1,.012),frame:t,depth:.016})),p(u,e.role,zn({outline:Qn(n,.94),frame:t,depth:.002,backOffset:.016})),p(d,e.role,zn({outline:n,frame:t,depth:.008,backOffset:.024}));let h=e.role===`headlamp`?rr(a,o,s,i,n):e.role===`taillamp`?ir(a,s,i):a.map(e=>({channel:`fog`,outline:Qn(e,.7)}));for(let e of h)p(f,e.channel,zn({outline:e.outline,frame:t,depth:.003,backOffset:.019}));m.push(e.id)}let h=[];for(let[t,n]of l)h.push({partId:`lights.${t}.bezel`,label:`Carcaça ${t}`,ownerModule:ht,tags:[t,`lamp`],materialSlot:`lamp-bezel`,material:a===`chrome`?W(e,{preset:`chrome`,textureSeed:s(`bezel`)}):W(e,{preset:`plastic-trim`,textureSeed:s(`bezel`),color:`#141518`}),mesh:gn(n)}),h.push({partId:`lights.${t}.reflector`,label:`Refletor ${t}`,ownerModule:ht,tags:[t,`lamp`],materialSlot:`lamp-reflector`,material:W(e,{preset:`chrome`,textureSeed:s(`reflector`),agingScale:.2}),mesh:gn(u.get(t)??[])}),h.push({partId:`lights.${t}.lens`,label:`Lente ${t}`,ownerModule:ht,tags:[t,`lamp`],materialSlot:`lamp-lens-${t}`,material:W(e,{preset:`lamp-lens`,textureSeed:s(`lens-${t}`),color:Xn[t],opacity:t===`taillamp`?.62:.35,agingScale:.5}),mesh:gn(d.get(t)??[])});let g=[];for(let[t,n]of f){let r=Yn[t],a=gn(n),o=On(a),c=`lights.emitter.${t}`;h.push({partId:c,label:r.label,ownerModule:ht,tags:[`lamp`,`emitter`,t],materialSlot:`lamp-emitter-${t}`,material:W(e,{preset:`lamp-emitter`,textureSeed:s(`emitter-${t}`),color:r.color,agingScale:0,emissiveColor:r.color,emissiveIntensity:i}),mesh:Dn(a,o),position:o}),g.push({id:t,label:r.label,ownerModule:ht,partIds:[c],color:r.color,defaultOn:r.defaultOn,blinks:r.blinks})}return{parts:h,pivots:[],lightChannels:g,occupiedSocketIds:m,groundContacts:[]}}function sr(e){let t=dn(),n=Math.max(3,Math.round(e.segments)),r=e.startAngle??0,i=e.endAngle??Math.PI*2,a=e.profile,o=[0];for(let e=1;e<a.length;e+=1){let t=a[e-1]??[0,0],n=a[e]??[0,0];o.push((o[e-1]??0)+Math.hypot(n[0]-t[0],n[1]-t[1]))}let s=Math.max(1e-9,o[o.length-1]??1);for(let e=0;e<a.length;e+=1){let[c,l]=a[e]??[0,0];for(let a=0;a<=n;a+=1){let u=a/n,d=r+(i-r)*u;fn(t,c,l*Math.cos(d),l*Math.sin(d),0,0,0,u,(o[e]??0)/s)}}let c=n+1;for(let e=0;e<a.length-1;e+=1)for(let r=0;r<n;r+=1){let n=e*c+r;mn(t,n,n+1,n+c+1,n+c)}return Cn(t),hn(t)}var cr={single:[`right`],"dual-side":[`left`,`right`],"center-twin":[`center`]};function lr(e,t,n,r){let i=t/2,a=i*.82,o=.09;return _n(vn(sr({profile:[[0,i],[o,i],[o,a],[o*.2,a]],segments:r}),0,Math.atan2(-e.direction[2],e.direction[0]),0),e.position[0]+n,e.position[1],e.position[2]-o*.5*Math.sign(e.direction[2]))}function ur(e,t){let[n,r,i]=e.origin,a=[],o=[],s=[],c=e.width,l=e.length,u=e.height;if(t!==`electric`){let e=Math.min(.55,c*.5),t=Math.min(.38,u*.7),s=i-l*.05;a.push(Bn([n,r+t/2,s],[e,t,Math.min(.42,l*.55)])),a.push(Bn([n,r+t+.04,s],[e*.92,.08,Math.min(.38,l*.5)])),o.push(Bn([n,r+t+.11,s],[e*.7,.06,Math.min(.3,l*.4)])),o.push(Bn([n-c*.32,r+t*.6,i+l*.2],[.2,.18,.22])),o.push(Bn([n+c*.32,r+t*.45,i-l*.25],[.24,.17,.16]))}if(t!==`combustion`){let e=t===`electric`?i:i+l*.28;a.push(Bn([n,r+.12,e],[Math.min(.5,c*.45),.24,.26])),o.push(Bn([n,r+.3,e-.05],[Math.min(.42,c*.4),.1,.3])),s.push(Bn([n+.18,r+.22,e-.18],[.04,.04,.3])),s.push(Bn([n-.18,r+.22,e-.18],[.04,.04,.3]))}return{metal:gn(a),plastic:gn(o),orange:s.length>0?gn(s):null}}function dr(e,t){let n=t.exhausts,r=t.chargePort,i=vt(e.parameters),a=t=>jn(e,_t,2,t),o=[],s=[];if(i.hasExhaust){let t=H(e.parameters,`powertrain.exhaustLayout`),r=Ge(e.parameters,`powertrain.exhaustTipDiameterMm`)/1e3,i=An(e,20,6),c=[];for(let e of cr[t]??[]){let t=n.find(t=>t.slot===e);t&&(e===`center`?c.push(lr(t,r,-r*.7,i),lr(t,r,r*.7,i)):c.push(lr(t,r,0,i)),s.push(t.id))}c.length>0&&o.push({partId:`powertrain.exhaust`,label:`Ponteiras de escapamento`,ownerModule:_t,tags:[`exhaust`],materialSlot:`exhaust`,material:W(e,{preset:t===`single`?`metal-dark`:`chrome`,textureSeed:a(`exhaust`)}),mesh:gn(c)})}if(i.hasChargePort&&r){let t=In(r.position,r.normal,r.up);o.push({partId:`powertrain.charge-port.seam`,label:`Fresta da tampa de recarga`,ownerModule:_t,tags:[`charge-port`],materialSlot:`trim`,material:W(e,{preset:`interior-dark`,textureSeed:a(`charge-seam`),agingScale:0}),mesh:zn({outline:Vn(.13,.1,.02,3),frame:t,depth:.001,backOffset:5e-4})}),o.push({partId:`powertrain.charge-port.door`,label:`Tampa de recarga`,ownerModule:_t,tags:[`charge-port`],materialSlot:`paint`,material:Mn(e,{color:e.palette.primary,textureSeed:a(`charge-door`),applyWrap:!1}),mesh:zn({outline:Vn(.12,.09,.016,3),frame:t,depth:.003,backOffset:5e-4})}),s.push(r.id)}if(i.hasExhaust&&t.fuelPort){let n=In(t.fuelPort.position,t.fuelPort.normal,t.fuelPort.up);o.push({partId:`powertrain.fuel-door.seam`,label:`Fresta da tampa de combustível`,ownerModule:_t,tags:[`fuel-port`],materialSlot:`trim`,material:W(e,{preset:`interior-dark`,textureSeed:a(`fuel-seam`),agingScale:0}),mesh:zn({outline:Hn(.135,.135,16),frame:n,depth:.001,backOffset:5e-4})}),o.push({partId:`powertrain.fuel-door`,label:`Tampa de combustível`,ownerModule:_t,tags:[`fuel-port`],materialSlot:`paint`,material:Mn(e,{color:e.palette.primary,textureSeed:a(`fuel-door`),applyWrap:!1}),mesh:zn({outline:Hn(.125,.125,16),frame:n,depth:.003,backOffset:5e-4})}),s.push(t.fuelPort.id)}if(t.engineBay){let n=ur(t.engineBay,H(e.parameters,`powertrain.type`));o.push({partId:`powertrain.motor`,label:`Motor`,ownerModule:_t,tags:[`engine`],materialSlot:`engine-metal`,material:W(e,{preset:`aluminum-machined`,textureSeed:a(`motor`),color:`#8c9196`,agingScale:1}),mesh:n.metal}),o.push({partId:`powertrain.motor-covers`,label:`Tampas do motor`,ownerModule:_t,tags:[`engine`],materialSlot:`engine-plastic`,material:W(e,{preset:`plastic-trim`,textureSeed:a(`motor-cover`),color:`#16171a`}),mesh:n.plastic}),n.orange&&o.push({partId:`powertrain.hv-cables`,label:`Cabos de alta tensão`,ownerModule:_t,tags:[`engine`],materialSlot:`hv-cable`,material:W(e,{preset:`plastic-trim`,textureSeed:a(`hv`),color:`#e8641a`}),mesh:n.orange}),s.push(t.engineBay.id)}return{parts:o,pivots:[],lightChannels:[],occupiedSocketIds:s,groundContacts:[]}}function fr(e,t,n,r){let[,i,a]=e.origin;return zn({outline:r,frame:In([t-n/2,i,a],[1,0,0],[0,1,0]),depth:n,includeBack:!0})}function pr(e,t,n,r,i){return[[e,t],[e+i,t],[n+i,r],[n,r]]}function mr(e,t){let n=Math.min(e.depth,.55),r=Math.min(.32,e.maxHeight*.32),i=Math.min(e.maxHeight*.92,.78),a=t===`bench`||e.row===`rear`,o=e.width,s=e.origin[0],c=-n/2,l=[fr(e,s,o,Vn(n,r*.45,.04,2).map(([e,t])=>[e,t+r*.78])),fr(e,s,o*.86,[[c+.06,0],[-c-.06,0],[-c-.06,r*.56],[c+.06,r*.56]]),fr(e,s,o,pr(-c-.06,r,-c+.1,i,.11))];if(a||l.push(fr(e,s,o*.42,pr(-c+.11,i+.02,-c+.14,i+.2,.09))),t===`sport`&&!a)for(let t of[-1,1])l.push(fr(e,s+t*o*.42,o*.16,pr(-c-.08,r+.02,-c+.07,i*.8,.16)));return gn(l)}function hr(e,t){let n=H(e.parameters,`seating.frontStyle`),r=H(e.parameters,`seating.upholstery`),i=H(e.parameters,`seating.color`),a=jn(e,bt,1,`upholstery`),o=t.map(e=>mr(e,e.row===`front`?n:`bench`));return o.length===0?{parts:[],pivots:[],lightChannels:[],occupiedSocketIds:[],groundContacts:[]}:{parts:[{partId:`seating.seats`,label:`Bancos`,ownerModule:bt,tags:[`seat`,`interior`],materialSlot:`upholstery`,material:r===`fabric`?W(e,{preset:`seat-fabric`,textureSeed:a,color:i,textureScaleMeters:.4,agingScale:.3}):W(e,{preset:`seat-leather`,textureSeed:a,color:i,textureScaleMeters:.4,agingScale:.3,variant:r}),mesh:gn(o)}],pivots:[],lightChannels:[],occupiedSocketIds:t.map(e=>e.id),groundContacts:[]}}function gr(e,t,n){let r=e.tireWidth/2,i=e.sidewallHeight,a=e.rimRadius,o=e.tireRadius;return sr({profile:n?[[-r*.86,a],[-r*.98,a+i*.35],[-r,a+i*.62],[-r*.95,o-i*.12],[-r*.82,o-i*.015],[-r*.7,o],[r*.7,o],[r*.82,o-i*.015],[r*.95,o-i*.12],[r,a+i*.62],[r*.98,a+i*.35],[r*.86,a]]:[[-r*.86,a],[-r,a+i*.55],[-r*.8,o],[r*.8,o],[r,a+i*.55],[r*.86,a]],segments:t})}function _r(e,t,n,r,i){return[[-n/2,e],[n/2,e],[r/2+i,t],[-r/2+i,t]]}function vr(e,t,n,r,i,a,o){let s=[];for(let c=0;c<n;c+=1){let l=c/n*Math.PI*2,u=In([e-o,0,0],[1,0,0],[0,Math.cos(l),Math.sin(l)]);s.push(zn({outline:_r(t.rimRadius*.26,t.rimRadius*.92,r,i,a),frame:u,depth:o}))}return s}function yr(e,t,n){let r=Math.max(.014,t.rimRadius*.09),i=[];for(let a=0;a<n;a+=1){let o=a/n*Math.PI*2+Math.PI/n,s=t.rimRadius*.17,c=In([e,s*Math.cos(o),s*Math.sin(o)],[1,0,0],[0,1,0]);i.push(zn({outline:Hn(r,r,6),frame:c,depth:.012}))}return i}function br(e,t,n){let r=e.rimRadius,i=t-.05,a=i-.024;return sr({profile:[[a,r*.28],[a,r*.8],[i,r*.8],[i,r*.36],[i+.03,r*.3],[i+.03,0]],segments:n})}function xr(e,t){let n=e.rimRadius,r=t-.05+.014,i=r-.052;return sr({profile:[[i,n*.66],[i,n*.9],[r,n*.9],[r,n*.66],[i,n*.66]],segments:6,startAngle:-Math.PI*.62,endAngle:-Math.PI*.32})}function Sr(e,t,n){let r=H(e.parameters,`wheels.rimStyle`),i=t.rimRadius,a=t.tireWidth/2,o=a*.5,s=o-Ge(e.parameters,`wheels.rimDepth`)*.045,c=[];c.push(sr({profile:[[s,i*.98],[-a*.82,i*.98]],segments:n})),c.push(sr({profile:[[o,i*1.05],[o+.01,+i],[o+.01,i*.93],[o,i*.9],[s,i*.86]],segments:n}));let l=e=>sr({profile:[[s,i*.88],[s-.02,i*.62],[s-e,i*.36],[s-e+.012,i*.24],[s-e+.016,0]],segments:n}),u=.028;switch(r){case`steel-plain`:c.push(l(.04));break;case`steel-hubcap`:c.push(sr({profile:[[s+.006,i*.9],[s+.02,i*.7],[s+.016,i*.55],[s+.028,i*.42],[s+.034,i*.12],[s+.036,0]],segments:n}));break;case`five-spoke`:c.push(...vr(s,t,5,i*.32,i*.42,0,u));break;case`multi-spoke`:c.push(...vr(s,t,Ge(e.parameters,`wheels.spokeCount`),i*.12,i*.16,0,u));break;case`mesh`:{let n=Ge(e.parameters,`wheels.spokeCount`);c.push(...vr(s,t,n,i*.08,i*.08,i*.22,u)),c.push(...vr(s-.004,t,n,i*.08,i*.08,-i*.22,u));break}default:throw Error(`Unknown rim style "${r}".`)}if(r!==`steel-plain`&&r!==`steel-hubcap`&&c.push(sr({profile:[[s-u,i*.3],[s-.004,i*.27],[s+.004,i*.1],[s+.006,0]],segments:n})),e.lod===0&&r!==`steel-hubcap`){let n=r===`steel-plain`?s-.04+.014:s+.002;c.push(...yr(n,t,Ge(e.parameters,`wheels.boltCount`)))}return gn(c)}function Cr(e,t){let n=H(e.parameters,`wheels.rimFinish`);return n===`chrome`?W(e,{preset:`chrome`,textureSeed:t,agingScale:.4}):n===`machined`?W(e,{preset:`aluminum-machined`,textureSeed:t,agingScale:.4}):W(e,{preset:`steel-painted`,textureSeed:t,color:H(e.parameters,`wheels.rimColor`),agingScale:.6})}function wr(e,t){let n=wt(e.parameters),r=An(e,48,8),i=n.tireWidth/4-Ge(e.parameters,`wheels.rimDepth`)*.045,a=gr(n,r,e.lod<2),o=Sr(e,n,r),s=br(n,i,An(e,32,8)),c=xr(n,i),l=Tn(a),u=Tn(o),d=Tn(s),f=Tn(c),p=e.lod<2,m=t=>jn(e,St,2,t),h=W(e,{preset:`rubber-tire`,textureSeed:m(`tire`),variant:`${H(e.parameters,`wheels.treadPattern`)}${Ke(e.parameters,`wheels.whitewall`)?`|whitewall`:``}`,agingScale:.8}),g=Cr(e,m(`rim`)),_=W(e,{preset:`metal-dark`,textureSeed:m(`disc`),agingScale:1}),v=W(e,{preset:`steel-painted`,textureSeed:m(`caliper`),color:H(e.parameters,`wheels.caliperColor`),agingScale:.5}),y=[],b=[],x=[];for(let e of t){let t=e.halfTrack>0?[`left`,`right`]:[`center`];for(let r of t){let t=r===`left`?e.halfTrack:r===`right`?-e.halfTrack:0,i=[t,n.tireRadius,e.positionZ],m=`wheel.${e.id}.${r}`,S=r===`right`,C=r===`left`?`esquerda`:r===`right`?`direita`:`central`,w=e.id===`front`?`dianteira`:e.id===`rear`?`traseira`:e.id;y.push({partId:`${m}.tire`,label:`Pneu ${w} ${C}`,ownerModule:St,tags:[`wheel`,`tire`],materialSlot:`tire`,material:h,mesh:S?l:a,position:i}),y.push({partId:`${m}.rim`,label:`Aro ${w} ${C}`,ownerModule:St,tags:[`wheel`,`rim`],materialSlot:`rim`,material:g,mesh:S?u:o,position:i});let T=[`${m}.tire`,`${m}.rim`],E=[...T];p&&(y.push({partId:`${m}.disc`,label:`Disco de freio ${w} ${C}`,ownerModule:St,tags:[`wheel`,`brake`],materialSlot:`brake-disc`,material:_,mesh:S?d:s,position:i}),y.push({partId:`${m}.caliper`,label:`Pinça ${w} ${C}`,ownerModule:St,tags:[`wheel`,`brake`],materialSlot:`caliper`,material:v,mesh:S?f:c,position:i}),T.push(`${m}.disc`),E.push(`${m}.disc`,`${m}.caliper`));let D=e.steerable?`${m}.steer`:null;D&&b.push({id:D,label:`Esterço ${w} ${C}`,parentPivotId:null,kind:`rotation`,role:`wheel-steer`,ownerModule:St,origin:i,axis:[0,1,0],limits:[-e.maxSteerDegrees,e.maxSteerDegrees],partIds:E}),b.push({id:`${m}.spin`,label:`Giro ${w} ${C}`,parentPivotId:D,kind:`rotation`,role:`wheel-spin`,ownerModule:St,origin:i,axis:[1,0,0],limits:[-360,360],partIds:T}),x.push([t,0,e.positionZ])}}return{parts:y,pivots:b,lightChannels:[],occupiedSocketIds:t.map(e=>e.id),groundContacts:x}}function Tr(e){return e.label.trim().length>0?`${e.label} (${e.partId})`:e.partId}function Er(e){let t=[],n=new Set;for(let r of e){let e=Tr(r);n.has(r.partId)&&t.push({code:`GEOM_DUPLICATE_PART_ID`,severity:`error`,path:`parts.${r.partId}`,message:`A peça "${e}" foi gerada em duplicidade na cena 3D.`,hint:`Tente desfazer o último ajuste ou alternar o preset para recriar a estrutura limpa.`}),n.add(r.partId);let{positions:i,normals:a,uvs:o,indices:s}=r.mesh,c=i.length/3;if(c===0||s.length===0){t.push({code:`GEOM_EMPTY_MESH`,severity:`error`,path:`parts.${r.partId}`,message:`A peça "${e}" ficou sem volume visível com a combinação atual de medidas.`,hint:`Aumente a espessura, altura ou dimensões principais para que a peça possa ser modelada.`});continue}a.length!==i.length&&t.push({code:`GEOM_NORMAL_LENGTH_MISMATCH`,severity:`error`,path:`parts.${r.partId}`,message:`Os dados de iluminação (normais) da peça "${e}" ficaram inconsistentes com os vértices.`,hint:`Ajuste levemente o último parâmetro modificado ou restaure o campo para o valor padrão.`}),o.length!==c*2&&t.push({code:`GEOM_UV_LENGTH_MISMATCH`,severity:`error`,path:`parts.${r.partId}`,message:`O mapeamento de textura (UV) da peça "${e}" não corresponde à quantidade de vértices gerados.`,hint:`Tente ajustar o último parâmetro alterado para gerar uma superfície válida.`});let l=!1;for(let e=0;e<i.length;e+=1)if(!Number.isFinite(i[e])){l=!0;break}if(!l){for(let e=0;e<a.length;e+=1)if(!Number.isFinite(a[e])){l=!0;break}}if(!l){for(let e=0;e<o.length;e+=1)if(!Number.isFinite(o[e])){l=!0;break}}if(l&&t.push({code:`GEOM_NON_FINITE_ATTRIBUTE`,severity:`error`,path:`parts.${r.partId}`,message:`O cálculo da peça "${e}" gerou uma medida inválida (divisão extrema ou valor fora de escala).`,hint:`Revise o último campo editado e use um valor menos extremo dentro da faixa permitida.`}),s.length%3!=0){t.push({code:`GEOM_INDICES_NOT_TRIANGLES`,severity:`error`,path:`parts.${r.partId}`,message:`A malha da peça "${e}" ficou incompleta (triângulos mal formados).`,hint:`Altere o último ajuste realizado ou restaure o parâmetro para o valor padrão.`});continue}let u=!1,d=0,f=0;for(let e=0;e<s.length;e+=3){let t=s[e]??-1,n=s[e+1]??-1,r=s[e+2]??-1;if(t<0||n<0||r<0||t>=c||n>=c||r>=c){u=!0;break}let o=i[t*3]??0,l=i[t*3+1]??0,p=i[t*3+2]??0,m=i[n*3]??0,h=i[n*3+1]??0,g=i[n*3+2]??0,_=i[r*3]??0,v=i[r*3+1]??0,y=i[r*3+2]??0,b=m-o,x=h-l,S=g-p,C=_-o,w=v-l,T=y-p,E=x*T-S*w,D=S*C-b*T,O=b*w-x*C;if(Math.hypot(E,D,O)<=1e-10){d+=1;continue}let k=((a[t*3]??0)+(a[n*3]??0)+(a[r*3]??0))/3,A=((a[t*3+1]??0)+(a[n*3+1]??0)+(a[r*3+1]??0))/3,j=((a[t*3+2]??0)+(a[n*3+2]??0)+(a[r*3+2]??0))/3;E*k+D*A+O*j<-1e-5&&(f+=1)}u&&t.push({code:`GEOM_INDEX_OUT_OF_RANGE`,severity:`error`,path:`parts.${r.partId}`,message:`A peça "${e}" tentou conectar vértices inexistentes durante a construção da malha.`,hint:`Tente desfazer o último ajuste ou escolher uma combinação diferente de estrutura.`}),d>0&&t.push({code:`GEOM_DEGENERATE_TRIANGLES`,severity:`error`,path:`parts.${r.partId}`,message:`A peça "${e}" ficou esmagada em ${d} triângulo(s) com área zerada nessa combinação de medidas.`,hint:`Aumente a espessura, altura ou espaçamento entre os elementos envolvidos para evitar sobreposição.`}),f>0&&t.push({code:`GEOM_WINDING_MISMATCH`,severity:`error`,path:`parts.${r.partId}`,message:`A peça "${e}" dobrou sobre si mesma (${f} face(s) ficaram voltadas para dentro) com essa combinação de medidas ou ângulos.`,hint:`Suavize o ângulo, altura ou proporção alterada por último para que a superfície 3D feche corretamente.`})}return t}var Dr=[{name:`doors_open`,label:`Abrir portas`,roles:[`door-hinge`]},{name:`hood_open`,label:`Abrir capô`,roles:[`hood-hinge`]},{name:`rear_open`,label:`Abrir porta-malas`,roles:[`trunk-hinge`,`hatch-hinge`,`tailgate-hinge`]},{name:`sunroof_open`,label:`Abrir teto solar`,roles:[`sunroof-slide`]}];function Or(e){return{target:{kind:`pivot`,id:e.id},times:[0,1.2],values:[0,e.limits[1]],interpolation:`LINEAR`}}function kr(e,t){return{target:{kind:`light`,id:e.id},times:[0],values:[+!!t],interpolation:`STEP`}}function Ar(e){return{target:{kind:`light`,id:e.id},times:[0,.4,.8],values:[1,0,1],interpolation:`STEP`}}function jr(e,t){let n=[];for(let t of Dr){let r=e.filter(e=>t.roles.includes(e.role)).map(Or);r.length>0&&n.push({name:t.name,label:t.label,loop:!1,tracks:r})}let r=e.filter(e=>e.role===`wheel-spin`);r.length>0&&n.push({name:`wheels_spin`,label:`Girar rodas`,loop:!0,tracks:r.map(e=>({target:{kind:`pivot`,id:e.id},times:[0,.25,.5,.75,1],values:[0,90,180,270,360],interpolation:`LINEAR`}))});let i=e.filter(e=>e.role===`wheel-steer`);i.length>0&&n.push({name:`steer_sweep`,label:`Esterçar`,loop:!0,tracks:i.map(e=>({target:{kind:`pivot`,id:e.id},times:[0,1,3,4],values:[0,e.limits[1],e.limits[0],0],interpolation:`LINEAR`}))});let a=e=>t.find(t=>t.id===e);for(let[e,r,i]of[[`lights_low`,`Farol baixo`,[`low-beam`,`tail`]],[`lights_high`,`Farol alto`,[`high-beam`,`low-beam`,`tail`]],[`lights_brake`,`Freio`,[`brake`,`tail`]],[`lights_reverse`,`Ré`,[`reverse`]],[`lights_fog`,`Neblina`,[`fog`]]]){let o=i.map(a).filter(e=>e!==void 0);if(o.length===0)continue;let s=t.filter(e=>!i.includes(e.id));n.push({name:e,label:r,loop:!1,tracks:[...o.map(e=>kr(e,!0)),...s.map(e=>kr(e,!1))]})}for(let[e,t,r]of[[`indicator_left`,`Seta esquerda`,[`indicator-left`]],[`indicator_right`,`Seta direita`,[`indicator-right`]],[`hazard`,`Pisca-alerta`,[`indicator-left`,`indicator-right`]]]){let i=r.map(a).filter(e=>e!==void 0);i.length>0&&n.push({name:e,label:t,loop:!0,tracks:i.map(Ar)})}return n}var Mr={"+z":0,"-z":Math.PI,"+x":Math.PI/2,"-x":-Math.PI/2};function Nr(){let e=[],t=[],n=[],r=[],i=[];return{addPart:t=>e.push(t),addPivot:(e,n=[])=>t.push({pivot:e,groups:n}),addLightChannel:e=>n.push(e),addSocket:e=>r.push(e),addGroundContact:e=>i.push(e),finalize(a){let o=a.recipe.parameters,s=Ge(o,`base.scaleMultiplier`),c=H(o,`base.forwardAxis`),l=H(o,`base.pivotMode`),u=Mr[c]??0,d=Math.cos(u),f=Math.sin(u),p=bn(e.map(e=>{let t=yn(e.mesh),n=e.position??[0,0,0];return{min:[t.min[0]+n[0],t.min[1]+n[1],t.min[2]+n[2]],max:[t.max[0]+n[0],t.max[1]+n[1],t.max[2]+n[2]]}})),m=l===`bounds-center`?[(p.min[0]+p.max[0])/2,(p.min[1]+p.max[1])/2,(p.min[2]+p.max[2])/2]:a.pivotAnchors[l]??[0,0,0],h=e=>{let t=(e[0]-m[0])*s,n=(e[1]-m[1])*s,r=(e[2]-m[2])*s;return[t*d+r*f,n,-t*f+r*d]},g=e=>[e[0]*d+e[2]*f,e[1],-e[0]*f+e[2]*d],_=e.map(e=>{let t=u===0&&s===1?e.mesh:wn(e.mesh,u,s),n=h(e.position??[0,0,0]),r=yn(t);return{partId:e.partId,parentId:null,label:e.label,ownerModule:e.ownerModule,tags:e.tags,materialSlot:e.materialSlot,material:e.material,transform:{position:n,rotation:[0,0,0],scale:[1,1,1]},bounds:{min:[r.min[0]+n[0],r.min[1]+n[1],r.min[2]+n[2]],max:[r.max[0]+n[0],r.max[1]+n[1],r.max[2]+n[2]]},mesh:t}}),v=bn(_.map(e=>e.bounds)),y=0,b=0;for(let e of _)y+=e.mesh.indices.length/3,b+=e.mesh.positions.length/3;let x=new Set(_.map(e=>JSON.stringify(e.material))),S=[...a.diagnostics,...Er(_)];y>a.triangleBudget&&S.push({code:`BUDGET_TRIANGLES_EXCEEDED`,severity:`warning`,path:`lod`,message:`O modelo tem ${y} triângulos, acima do orçamento de ${a.triangleBudget} para o LOD ${a.recipe.lod}.`,hint:`Escolha um LOD mais baixo ou simplifique aros e luzes.`});let C=t.map(({pivot:t,groups:n})=>{let r=e.filter(e=>e.attachGroup!==void 0&&n.includes(e.attachGroup)).map(e=>e.partId);return{...t,origin:h(t.origin),axis:g(t.axis),limits:t.kind===`translation`?[t.limits[0]*s,t.limits[1]*s]:t.limits,partIds:Array.from(new Set([...t.partIds,...r]))}}),w={dimensions:xn(v),bounds:v,pivotMode:l,axes:{up:`+y`,forward:c,handedness:`right`,unit:`meter`},pivots:C,lightChannels:n,animations:jr(C,n),sockets:r.map(e=>({...e,position:h(e.position),normal:g(e.normal)})),groundContacts:i.map(h),collisionBounds:[v],materialSlots:Array.from(new Set(_.map(e=>e.materialSlot))),modules:a.modules,lod:a.recipe.lod,triangleBudget:a.triangleBudget,styleTags:[a.recipe.style]};return{recipe:a.recipe,parts:_,metadata:w,diagnostics:S,metrics:{triangleCount:y,vertexCount:b,partCount:_.length,materialCount:x.size,estimatedDrawCalls:_.length}}}}}function Pr(e){let t=[0];for(let n=1;n<e.length;n+=1){let r=e[n-1]??[0,0],i=e[n]??[0,0];t.push((t[n-1]??0)+Math.hypot(i[0]-r[0],i[1]-r[1]))}return t}function Fr(e,t,n){let r=Pr(e),i=t=>{for(let n=1;n<e.length;n+=1){let i=r[n]??0;if(t<=i||n===e.length-1){let a=r[n-1]??0,o=i-a>1e-9?Math.min(1,Math.max(0,(t-a)/(i-a))):0,s=e[n-1]??[0,0],c=e[n]??[0,0];return[s[0]+(c[0]-s[0])*o,s[1]+(c[1]-s[1])*o]}}return e[e.length-1]??[0,0]},a=e.filter((e,i)=>(r[i]??0)>t+1e-6&&(r[i]??0)<n-1e-6);return[i(t),...a,i(n)]}function Ir(e,t=e.length-1){return Pr(e)[t]??0}function Lr(e,t,n){let r=t.stations,i=r[0];if(!i)return;let a=i.points.length,o=new Map,s=t=>{let n=e.get(t);n||(n=dn(),e.set(t,n));let i=o.get(t);return i||(i=Array(3*r.length*a).fill(-1),o.set(t,i)),{builder:n,indices:i}},c=r.map(e=>{if(e.points.length!==a)throw RangeError(`Every loft station must have the same number of profile points.`);let t=Pr(e.points),n=Math.max(1e-9,t[t.length-1]??1),r=e.vStart??0,i=e.vPerMeter??1/n;return t.map(e=>r+e*i)}),l=(e,i,o,l)=>{let{builder:u,indices:d}=s(e),f=(l*r.length+i)*a+o,p=d[f]??-1;if(p>=0)return p;let m=r[i],h=m.points[o]??[0,0],g=fn(u,h[0]*n,h[1],m.z,0,0,0,m.z/t.uScaleMeters,c[i]?.[o]??0);return d[f]=g,g};for(let e=0;e<r.length-1;e+=1)for(let i=0;i<a-1;i+=1){let a=t.classify?t.classify(e,i,n):`main`;if(a===null)continue;let o=Math.abs((r[e+1]?.z??0)-(r[e]?.z??0))<1e-6,c=+!!o,u=o?2:0,d=l(a,e,i,c),f=l(a,e,i+1,c),p=l(a,e+1,i+1,u),m=l(a,e+1,i,u),{builder:h}=s(a);n===1?mn(h,d,f,p,m):mn(h,d,m,p,f)}}function Rr(e){let t=new Map,n=e.sides??`both`;n!==`negative`&&Lr(t,e,1),n!==`positive`&&Lr(t,e,-1);let r=new Map;for(let[e,n]of t)n.indices.length!==0&&(Cn(n),r.set(e,hn(n)));return r}function zr(e,t,n,r){let i=[],a=e=>t*e[0]+n*e[1]+r;for(let t=0;t<e.length;t+=1){let n=e[t],r=e[(t+1)%e.length],o=a(n),s=a(r);if(o>=0&&i.push(n),o>=0!=s>=0){let e=o/(o-s);i.push([n[0]+(r[0]-n[0])*e,n[1]+(r[1]-n[1])*e])}}return i}function Br(e){let t=0;for(let n=0;n<e.length;n+=1){let[r,i]=e[n],[a,o]=e[(n+1)%e.length];t+=r*o-a*i}return t/2}function Vr(e){let t=e.filter((t,n)=>{let r=e[(n-1+e.length)%e.length];return Math.hypot(t[0]-r[0],t[1]-r[1])>1e-5});return Br(t)<0?t.reverse():t}var Hr=.04,Ur=.045,Wr=.018;function Gr(e){let t=4+e,n=t+3+e;return{doorBottom:t,shoulderEnd:n,greenhouseBase:n+1,last:n+4}}function Kr(e,t,n){let r=e.halfWidth,i=e.noseCornerRadius,a=e.tailCornerRadius;if(t>e.zNose-i){let n=t-(e.zNose-i);r=e.halfWidth-i+Math.sqrt(Math.max(0,i*i-n*n))}else if(t<e.zTail+a){let n=e.zTail+a-t;r=e.halfWidth-a+Math.sqrt(Math.max(0,a*a-n*n))}for(let i of[e.zFrontAxle,e.zRearAxle]){let a=e.archRadius*1.3,o=Math.abs(t-i);o<a&&(r+=n*(.5+.5*Math.cos(Math.PI*o/a)))}return r}function qr(e,t,n){let r=Math.min(Math.abs(t-n),e.archRadius-1e-6);return Math.max(e.yFloor,e.wheel.tireRadius+Math.sqrt(e.archRadius**2-r*r))}function Jr(e,t){return(t<e.zCabinRearBase?e.yBelt:$t(e,t))-en(e.zNose-t,e.noseRoll)-en(t-e.zTail,e.tailRoll)}function Yr(e,t){return e.yFloor+en(e.zNose-t,e.chinRoll)+en(t-e.zTail,.06)}function Xr(e,t,n,r,i,a){return Array.from({length:a+1},(o,s)=>{let c=r+(i-r)*s/a;return[e+n*Math.cos(c),t+n*Math.sin(c)]})}function Zr(e,t,n,r){let i=[],a=t;return e.forEach((t,o)=>{let s=n-r*(e.length-o),c=Math.min(Math.max(t,a+r),Math.max(a+r*.25,s));i.push(c),a=c}),i}function Qr(e,t,n){let r=Kr(e,t,n.flare),i=n.bed&&e.bed?e.bed:null,a=i?i.yRail:Jr(e,t),o=Yr(e,t),s=a-(i?0:Wr),c=Math.min(e.halfTrack-e.wheel.tireWidth/2-.04,r-Hr-.01),l=Math.max(n.sideBottom,o),u=l+Hr,d=Math.max(u+.02,s-Ur),f=e.yBelt-.17,[p,m,h]=Zr([e.yFloor+.12,f,f+.06],u,d,.004),g=Xr(r-Ur,d,Ur,0,Math.PI/2,n.arcSegments).map(([e,t])=>[e,Math.min(t,s)]),_=r-Ur,v;if(i){let e=r-i.wall,t=n.bedTubTop===null?i.yFloor:Math.max(i.yFloor,n.bedTubTop),o=Math.min(e*.5,c-.02);v=[[e,a],[e,t],[o,n.bedTubTop===null?i.yFloor:t],[0,i.yFloor]]}else{let t=Math.min(e.halfWidth-e.greenhouseInset,_-.012);v=[[t,a-Wr*.6],[t*.6,a-Wr*.22],[t*.3,a-Wr*.05],[0,a]]}return[[0,o],[c,o],[c,l],...Xr(r-Hr,u,Hr,-Math.PI/2,0,n.arcSegments),[r,p],[r+e.creaseDepth,m],[r,h],...g,...v]}function $r(e,t,n){let r=e.halfWidth-e.greenhouseInset;return r+(r*(1-t)-r)*(n-e.yBelt)/(e.yRoof-e.yBelt)}function ei(e,t){let n=e.yBelt+e.rearVerticalFraction*(e.yRoof-e.yBelt);return t<=n?e.zCabinRearBase:e.zCabinRearBase+(t-n)*Math.tan(e.rearAngleRadians)}function ti(e,t){let n=e.yBelt+(e.zCowl-t)/Math.tan(e.windshieldRakeRadians),r=e.yBelt+e.rearVerticalFraction*(e.yRoof-e.yBelt)+(t-e.zCabinRearBase)/Math.tan(e.rearAngleRadians);return Math.max(e.yBelt,Math.min(e.yRoof,n,r))}function ni(e,t,n,r){let i=Math.min(e.roofCornerRadius,(n-e.yBelt)*.5),a=n-i,o=$r(e,t,a)-i;return[[$r(e,t,e.yBelt),e.yBelt],...Xr(o,a,i,0,Math.PI/2,r),[0,n]]}var ri=`ground.car`,ii=.028;function ai(e,t){for(let n of[e.zRearAxle,e.zFrontAxle])if(Math.abs(t-n)<e.archRadius)return n;return null}function oi(e,t){let n=[e.zRearAxle,e.zFrontAxle],r=t=>n.some(n=>Math.abs(t-n)<e.archRadius+.02),i=[],a=e.zNose-e.zTail;for(let n=0;n<=t.lengthStations;n+=1){let o=e.zTail+a*n/t.lengthStations;n!==0&&n!==t.lengthStations&&r(o)||i.push({z:o,kind:`regular`,order:1})}for(let n=1;n<t.cornerStations;n+=1){let a=n/t.cornerStations;for(let t of[e.zNose-Math.max(e.noseCornerRadius,e.noseRoll)*(1-a),e.zTail+Math.max(e.tailCornerRadius,e.tailRoll)*(1-a)])r(t)||i.push({z:t,kind:`regular`,order:1})}for(let r of n){let n=r-e.archRadius,a=r+e.archRadius;i.push({z:n,kind:`outside`,order:0},{z:n,kind:`inside`,order:1});for(let e=1;e<t.archStations;e+=1)i.push({z:n+(a-n)*e/t.archStations,kind:`inside`,order:1});i.push({z:a,kind:`inside`,order:0},{z:a,kind:`outside`,order:1})}let o=[e.zCowl,e.zHoodEnd,...e.doors.flatMap(e=>[e.zFront,e.zRear])];e.rearOpening===`trunk`&&o.push(e.zCabinRearBase,e.zTail+e.tailRoll);for(let e of o)r(e)||i.push({z:e,kind:`key`,order:1});e.bed&&i.push({z:e.bed.zFront,kind:`bed-start`,order:0},{z:e.bed.zFront,kind:`cab-start`,order:1}),i.sort((e,t)=>e.z-t.z||e.order-t.order);let s=e=>e.kind!==`regular`,c=[];for(let e of i)!s(e)&&i.some(t=>t!==e&&s(t)&&Math.abs(t.z-e.z)<.012)||!s(e)&&c.some(t=>Math.abs(t.z-e.z)<.012)||c.push(e);return c}function si(e,t,n,r,i){let a=ai(e,t),o=Math.abs(t-e.zFrontAxle)<Math.abs(t-e.zRearAxle)?e.zFrontAxle:e.zRearAxle,s=n===`inside`||n!==`outside`&&a!==null,c=s?qr(e,t,a??o):e.yFloor,l=e.bed!==null&&(t<e.bed.zFront-1e-6||n===`bed-start`);return Qr(e,t,{sideBottom:c,flare:r,arcSegments:i,bed:l,bedTubTop:l&&s?c+.04:null})}function ci(e,t,n){return e>Math.min(t,n)+1e-6&&e<Math.max(t,n)-1e-6}function li(e,t,n){return Array.from({length:n+1},(r,i)=>e+(t-e)*i/n)}function ui(e,t,n,r,i,a){return e.map(e=>{let o=t(e),s=Ir(o),c=Ir(o,n)+(i?Zt:0);return{z:e,points:Fr(o,c,Ir(o,r)-(a?Zt:0)),vStart:c/s,vPerMeter:1/s}})}var di=e=>[-1,0,e],fi=e=>[1,0,-e];function pi(e,t){let n=Math.tan(e.windshieldRakeRadians);return[-1,-n,e.zCowl+e.yBelt*n-t]}function mi(e,t){let n=Math.tan(e.rearAngleRadians),r=e.yBelt+e.rearVerticalFraction*(e.yRoof-e.yBelt);return[1,-n,-(e.zCabinRearBase-r*n+t)]}function hi(e,t,n,r,i,a){let o=[[t.zTail-1,i],[t.zNose+1,i],[t.zNose+1,a],[t.zTail-1,a]];for(let[e,t,n]of r)o=zr(o,e,t,n);let s=Vr(o);for(;;){let e=s.findIndex((e,t)=>{let n=s[(t+1)%s.length];return Math.hypot(n[0]-e[0],n[1]-e[1])<.05});if(e<0||s.length<=3)break;s.splice((e+1)%s.length,1)}if(s.length<3)return null;let c=s.map(([e])=>e);return Math.max(...c)-Math.min(...c)<.12?null:s.map(([r,i])=>[e*$r(t,n,i),i,r])}function gi(e,t){return[t.side*(e.halfWidth-.01),(e.yFloor+e.yBelt)/2,t.zFront-Zt]}function _i(e,t,n,r,i,a,o){let s=Gr(r.arcSegments),c=[],l=[],u=new Map,d=t=>si(e,t,`regular`,n,r.arcSegments),f=oi(e,r).map(t=>({z:t.z,points:si(e,t.z,t.kind,n,r.arcSegments)})),p=e.rearOpening===`trunk`,m=e.zTail+e.tailRoll,h=Rr({stations:f,uScaleMeters:2,classify:(t,n,r)=>{let i=((f[t]?.z??0)+(f[t+1]?.z??0))/2;for(let t of e.doors)if(t.side===r&&ci(i,t.zRear,t.zFront)&&n>=s.doorBottom&&n<s.greenhouseBase)return null;return ci(i,e.zCowl,e.zHoodEnd)&&n>=s.greenhouseBase||p&&ci(i,m,e.zCabinRearBase)&&n>=s.greenhouseBase?null:`body`}}).get(`body`);h&&c.push({partId:`body.lower`,label:`Carroceria`,ownerModule:ri,tags:[`body`],materialSlot:`paint`,material:i.lower,mesh:h});let g=r.cabinStations,_=e.yBelt+e.rearVerticalFraction*(e.yRoof-e.yBelt),v=[e.zCabinRearBase];for(let[t,n]of[[e.zCabinRearBase,e.zRoofRear],[e.zRoofRear,e.zRoofFront],[e.zRoofFront,e.zCowl]])for(let e=1;e<=g;e+=1)v.push(t+(n-t)*e/g);for(let t of e.doors)for(let n of[t.zRear,Math.min(t.zFront,e.zCowl)])n>e.zCabinRearBase&&n<e.zCowl&&v.push(n);let y=Array.from(new Set(v.map(e=>Math.round(e*1e5)/1e5))).sort((e,t)=>e-t),b=[];e.rearVerticalFraction>0&&b.push({z:e.zCabinRearBase,points:ni(e,t,e.yBelt,r.arcSegments)});for(let n of y){let i=n<=e.zCabinRearBase+1e-6?e.rearVerticalFraction>0?_:e.yBelt:ti(e,n);b.push({z:n,points:ni(e,t,i,r.arcSegments)})}let x=e.rearOpening===`hatch`,S=r.arcSegments+1,C=t=>t>e.zRoofFront-1e-6&&t<e.zCowl+1e-6,w=Rr({stations:b,uScaleMeters:2,classify:(t,n,r)=>{let i=((b[t]?.z??0)+(b[t+1]?.z??0))/2;if(x&&i<e.zRoofRear-1e-6||n===S&&C(i))return null;for(let t of e.doors)if(t.side===r&&ci(i,t.zRear,Math.min(t.zFront,e.zCowl))&&n===0)return null;return`body`}}).get(`body`);w&&(c.push({partId:`body.greenhouse`,label:`Cabine`,ownerModule:ri,tags:[`body`],materialSlot:`paint-upper`,material:i.upper,mesh:w}),c.push({partId:`interior.headliner`,label:`Forro interno`,ownerModule:ri,tags:[`interior`],materialSlot:`interior`,material:i.inner,mesh:En(w,ii)}));let T=n=>ni(e,t,ti(e,n),r.arcSegments),E=(e,t,n,r,a)=>{u.set(e,r),n.forEach((n,i)=>{c.push({partId:`${e}.skin${i===0?``:`-${i}`}`,label:t,ownerModule:ri,tags:[`body`,...a],materialSlot:n.slot,material:n.material,mesh:Dn(n.mesh,r),position:r,attachGroup:e})});let o=gn(n.map(e=>En(e.mesh,ii)));c.push({partId:`${e}.inner`,label:`${t} (lado interno)`,ownerModule:ri,tags:[`interior`,...a],materialSlot:`interior`,material:i.inner,mesh:Dn(o,r),position:r,attachGroup:e})};for(let t of e.doors){let n=t.side===1?`positive`:`negative`,a=Rr({stations:ui(li(t.zRear+Zt,t.zFront-Zt,r.panelStations),d,s.doorBottom,s.greenhouseBase,!0,!1),uScaleMeters:2,sides:n}).get(`main`),o=Math.min(t.zFront,e.zCowl),u=Rr({stations:ui(li(t.zRear+Zt,o-Zt,Math.max(2,Math.round(r.panelStations/2))),T,0,1,!1,!0),uScaleMeters:2,sides:n}).get(`main`),f=[...a?[{mesh:a,material:i.lower,slot:`paint`}]:[],...u?[{mesh:u,material:i.upper,slot:`paint-upper`}]:[]],p=gi(e,t);E(t.id,t.row===`front`?`Porta dianteira`:`Porta traseira`,f,p,[`door`]),l.push({pivot:{id:t.id,label:`${t.row===`front`?`Porta dianteira`:`Porta traseira`} ${t.side===1?`esquerda`:`direita`}`,parentPivotId:null,kind:`rotation`,role:`door-hinge`,ownerModule:ri,origin:p,axis:[0,-t.side,0],limits:[0,68],partIds:[]},groups:[t.id]});let m=In([t.side*(e.halfWidth-.07),(e.yFloor+e.yBelt)/2+.04,(t.zFront+t.zRear)/2],[t.side,0,0],[0,1,0]),h=Math.abs(t.zFront-t.zRear),g=e.yBelt-e.yFloor-.04;c.push({partId:`interior.jamb.${t.id}`,label:`Batente`,ownerModule:ri,tags:[`interior`],materialSlot:`jamb`,material:i.jamb,mesh:zn({outline:[[-h/2,-g/2],[h/2,-g/2],[h/2,g/2],[-h/2,g/2]],frame:m,depth:0})})}let D=Rr({stations:ui(li(e.zCowl+Zt,e.zHoodEnd-Zt,r.panelStations),d,s.greenhouseBase,s.last,!0,!1),uScaleMeters:2}).get(`main`);if(D){let t=[0,Jr(e,e.zCowl),e.zCowl+Zt];E(`hood`,`Capô`,[{mesh:D,material:i.lower,slot:`paint`}],t,[`hood`]),l.push({pivot:{id:`hood`,label:`Capô`,parentPivotId:null,kind:`rotation`,role:`hood-hinge`,ownerModule:ri,origin:t,axis:[-1,0,0],limits:[0,58],partIds:[]},groups:[`hood`]})}if(p){let t=Rr({stations:ui(li(m+Zt,e.zCabinRearBase-Zt,Math.max(3,Math.round(r.panelStations*.6))),d,s.greenhouseBase,s.last,!0,!1),uScaleMeters:2}).get(`main`);if(t){let n=[0,e.yBelt,e.zCabinRearBase-Zt];E(`trunk`,`Tampa do porta-malas`,[{mesh:t,material:i.lower,slot:`paint`}],n,[`trunk`]),l.push({pivot:{id:`trunk`,label:`Porta-malas`,parentPivotId:null,kind:`rotation`,role:`trunk-hinge`,ownerModule:ri,origin:n,axis:[1,0,0],limits:[0,72],partIds:[]},groups:[`trunk`]})}}let O=e=>Vr([...e,...e.slice(1,-1).reverse().map(([e,t])=>[-e,t])]),k=(e,t,n)=>{let r=In([0,0,t],[0,0,n],[0,1,0]);return zn({outline:Vr(e.map(([e,t])=>[e*n,t])),frame:r,depth:0})},A=si(e,e.zNose,`regular`,n,r.arcSegments);c.push({partId:`body.front-face`,label:`Frente`,ownerModule:ri,tags:[`body`],materialSlot:`paint`,material:i.lower,mesh:k(O(A),e.zNose,1)});let j=O(si(e,e.zTail,e.bed?`bed-start`:`regular`,n,r.arcSegments)),M=Kr(e,e.zTail,0),N=e.yFloor+.08+.2,P=Math.min(.32,M*.5),ee=Math.max(.2,M-P-.05),F=e.bed?e.bed.yFloor:N+.02,I=[k(Vr(zr(j,0,-1,F)),e.zTail,-1)],te=zr(j,0,1,-F);if(e.bed)for(let t of[1,-1]){let n=Vr(zr(te,t,0,-(M-e.bed.wall+.001)));n.length>=3&&I.push(k(n,e.zTail,-1))}else if(x)for(let t of[1,-1]){let n=Vr(zr(te,t,0,-(ee+Zt)));n.length>=3&&I.push(k(n,e.zTail,-1))}else te.length>=3&&I.push(k(Vr(te),e.zTail,-1));if(c.push({partId:`body.rear-face`,label:`Traseira`,ownerModule:ri,tags:[`body`],materialSlot:`paint`,material:i.lower,mesh:gn(I)}),x){let t=b.filter(t=>t.z<=e.zRoofRear+1e-6),n=t[t.length-1];n&&(t[t.length-1]={z:n.z-Zt,points:T(n.z-Zt)});let r=t.length>=2?Rr({stations:t,uScaleMeters:2}).get(`main`):void 0,a=Vr(zr(zr(te,1,0,ee),-1,0,ee)),o=a.length>=3?k(a.map(([e,t])=>[e,Math.max(t,F+Zt)]),e.zTail,-1):null,s=[0,e.yRoof,e.zRoofRear];E(`hatch`,`Tampa traseira`,[...r?[{mesh:r,material:i.upper,slot:`paint-upper`}]:[],...o?[{mesh:o,material:i.lower,slot:`paint`}]:[]],s,[`hatch`]),l.push({pivot:{id:`hatch`,label:`Tampa traseira`,parentPivotId:null,kind:`rotation`,role:`hatch-hinge`,ownerModule:ri,origin:s,axis:[1,0,0],limits:[0,85],partIds:[]},groups:[`hatch`]})}if(e.bed){let t=M-e.bed.wall,n=In([0,0,e.zTail],[0,0,-1],[0,1,0]),r=zn({outline:[[-t+Zt,e.bed.yFloor+Zt],[t-Zt,e.bed.yFloor+Zt],[t-Zt,e.bed.yRail-Zt],[-t+Zt,e.bed.yRail-Zt]],frame:n,depth:.05,backOffset:-.05,includeBack:!0}),a=[0,e.bed.yFloor,e.zTail+.025];u.set(`tailgate`,a),c.push({partId:`tailgate.skin`,label:`Tampa da caçamba`,ownerModule:ri,tags:[`body`,`tailgate`],materialSlot:`paint`,material:i.lower,mesh:Dn(r,a),position:a,attachGroup:`tailgate`}),l.push({pivot:{id:`tailgate`,label:`Tampa da caçamba`,parentPivotId:null,kind:`rotation`,role:`tailgate-hinge`,ownerModule:ri,origin:a,axis:[-1,0,0],limits:[0,90],partIds:[]},groups:[`tailgate`]})}let ne=[],re=e.yBelt+.04,ie=e.yRoof-e.roofCornerRadius-.025,ae=pi(e,.08),oe=mi(e,.1),se=fi(e.zCabinRearBase+.1),ce=.045;for(let n of[1,-1]){let r=n===1?`left`:`right`,i=[n,-($r(e,t,e.yRoof)-$r(e,t,e.yBelt))/(e.yRoof-e.yBelt),0];for(let r of e.doors.filter(e=>e.side===n)){let a=hi(n,e,t,[fi(r.zRear+ce),di(r.zFront-ce),ae,oe,se],re,ie);a&&ne.push({id:`window.${r.id}`,role:`side`,corners:a,normal:i,attachGroup:r.id,attachOrigin:gi(e,r),darkBacking:!1})}let a=hi(n,e,t,[di(e.zDoorsRear-ce),oe,se,ae],re,ie);a&&ne.push({id:`window.quarter.${r}`,role:`side`,corners:a,normal:i,darkBacking:!1});let o=hi(n,e,t,[fi((e.doors.find(e=>e.side===n&&e.row===`front`)?.zFront??e.zCowl)+ce),ae],re,ie);o&&ne.push({id:`window.front-quarter.${r}`,role:`side`,corners:o,normal:i,darkBacking:!1})}let le=(n,r)=>$r(e,t,n)-e.roofCornerRadius-r,ue=b.filter(e=>C(e.z)).sort((e,t)=>t.z-e.z).map(e=>{let[t,n]=e.points[S]??[0,0];return[t,n,e.z]});ne.push({id:`window.windshield`,role:`windshield`,darkBacking:!1,corners:[...ue,...ue.map(([e,t,n])=>[-e,t,n]).reverse()],normal:[0,1,1/Math.tan(e.windshieldRakeRadians)]});let de=_+.06,fe=e.yRoof-.05;if(fe-de>.12&&ne.push({id:`window.rear`,role:`rear`,darkBacking:!1,corners:[[le(de,.08),de,ei(e,de)],[-le(de,.08),de,ei(e,de)],[-le(fe,.08),fe,ei(e,fe)],[le(fe,.08),fe,ei(e,fe)]],normal:[0,1,-1/Math.tan(e.rearAngleRadians)],...x?{attachGroup:`hatch`,attachOrigin:u.get(`hatch`)??[0,0,0]}:{}}),a!==`none`){let n=e.zRoofFront-e.zRoofRear,r=e.zRoofFront-.14,i=a===`sliding`?Math.min(.72,n*.45):Math.max(.3,n-.3),s=$r(e,t,e.yRoof)-e.roofCornerRadius-(a===`sliding`?.12:.06),c=o,d=[0,c,r];ne.push({id:`window.sunroof`,role:`canopy`,darkBacking:a===`sliding`,normal:[0,1,0],corners:[[s,c,r-i],[-s,c,r-i],[-s,c,r],[s,c,r]],...a===`sliding`?{attachGroup:`sunroof`,attachOrigin:d}:{}}),a===`sliding`&&(u.set(`sunroof`,d),l.push({pivot:{id:`sunroof`,label:`Teto solar`,parentPivotId:null,kind:`translation`,role:`sunroof-slide`,ownerModule:ri,origin:d,axis:[0,0,-1],limits:[0,Math.max(.1,i*.75)],partIds:[]},groups:[`sunroof`]}))}return{parts:c,pivots:l,apertures:ne,groupOrigins:u,hatchInnerHalfWidth:ee}}function vi(e,t,n){return[e.point[0]+e.outward[0]*t+e.up[0]*n,e.point[1]+e.outward[1]*t+e.up[1]*n,e.point[2]+e.outward[2]*t+e.up[2]*n]}function yi(e){let{frames:t,profile:n}=e,r=dn(),i=e.uScaleMeters??1,a=n.length,o=0,s=[];t.forEach((e,c)=>{let l=t[c-1];l&&(o+=Math.hypot(e.point[0]-l.point[0],e.point[1]-l.point[1],e.point[2]-l.point[2])),s.push(n.map(([t,n],s)=>fn(r,...vi(e,t,n),0,0,0,o/i,s/a)))});let c=0,l=0;for(let[e,t]of n)c+=e/a,l+=t/a;let u=t[0],d=t[1],f=!1;if(u&&d&&a>1){let e=vi(u,...n[0]??[0,0]),t=vi(u,...n[1]??[0,0]),r=vi(d,...n[1]??[0,0]),i=[(t[1]-e[1])*(r[2]-e[2])-(t[2]-e[2])*(r[1]-e[1]),(t[2]-e[2])*(r[0]-e[0])-(t[0]-e[0])*(r[2]-e[2]),(t[0]-e[0])*(r[1]-e[1])-(t[1]-e[1])*(r[0]-e[0])],a=vi(u,((n[0]?.[0]??0)+(n[1]?.[0]??0))/2,((n[0]?.[1]??0)+(n[1]?.[1]??0))/2),o=vi(u,c,l),s=[a[0]-o[0],a[1]-o[1],a[2]-o[2]];f=(i[0]??0)*(s[0]??0)+(i[1]??0)*(s[1]??0)+(i[2]??0)*(s[2]??0)<0}for(let e=0;e<s.length-1;e+=1){let t=s[e]??[],n=s[e+1]??[];for(let e=0;e<a;e+=1){let i=t[e]??0,o=t[(e+1)%a]??0,s=n[(e+1)%a]??0,c=n[e]??0;f?mn(r,i,c,s,o):mn(r,i,o,s,c)}}if(Cn(r),e.capEnds&&t.length>1){let e=dn(),i=[[t[0],t[1]],[t[t.length-1],t[t.length-2]]];for(let[t,r]of i){let i=[t.point[0]-r.point[0],t.point[1]-r.point[1],t.point[2]-r.point[2]],o=n.map(([n,r])=>fn(e,...vi(t,n,r),0,0,0,n,r)),s=fn(e,...vi(t,c,l),0,0,0,c,l),u=vi(t,...n[0]??[0,0]),d=vi(t,...n[1]??[0,0]),f=vi(t,c,l),p=[(u[1]-f[1])*(d[2]-f[2])-(u[2]-f[2])*(d[1]-f[1]),(u[2]-f[2])*(d[0]-f[0])-(u[0]-f[0])*(d[2]-f[2]),(u[0]-f[0])*(d[1]-f[1])-(u[1]-f[1])*(d[0]-f[0])],m=(p[0]??0)*i[0]+(p[1]??0)*i[1]+(p[2]??0)*i[2]>=0;for(let t=0;t<a;t+=1){let n=o[t]??s,r=o[(t+1)%a]??s;m?pn(e,s,n,r):pn(e,s,r,n)}}Cn(e);let o=r.positions.length/3;r.positions.push(...e.positions),r.normals.push(...e.normals),r.uvs.push(...e.uvs),r.indices.push(...e.indices.map(e=>e+o))}return hn(r)}var bi=.2,xi=.08,Si=.065;function Ci(e){let t=Kr(e,e.zNose,0),n=e.yFloor+xi+bi,r=Jr(e,e.zNose),i=Math.max(.06,Math.min(.2,r-n-.05)),a=Math.min(.36,t*.5);return{halfWidth:t,lampCenterY:r-i/2-.025,lampMaxWidth:a,lampMaxHeight:i,lampCenterX:t-a/2-.03,grilleHalfWidth:Math.max(.08,t-a-.06)}}var wi=[[-.05,0],[0,0],[.022,.018],[.03,.07],[.028,.15],[.012,.19],[-.05,bi]];function Ti(e,t,n){let r=t===1?e.noseCornerRadius:e.tailCornerRadius,i=t===1?e.zNose:e.zTail,a=t===1?e.zFrontAxle+e.archRadius+.04:e.zRearAxle-e.archRadius-.04,o=i-t*r,s=t===1?Math.min(Math.max(i-r-.18,a),o-.02):Math.max(Math.min(i+r+.18,a),o+.02),c=e.yFloor+xi,l=e.halfWidth,u=[],d=(e,t,n,r)=>{u.push({point:[e,c,t],outward:[n,0,r],up:[0,1,0]})};d(l,s,1,0);for(let e=0;e<=n;e+=1){let i=e/n*(Math.PI/2);d(l-r+r*Math.cos(i),o+t*r*Math.sin(i),Math.cos(i),t*Math.sin(i))}d(0,i,0,t);for(let e=n;e>=0;--e){let i=e/n*(Math.PI/2);d(-(l-r+r*Math.cos(i)),o+t*r*Math.sin(i),-Math.cos(i),t*Math.sin(i))}return d(-l,s,-1,0),u}function Ei(e,t){let n=yi({frames:Ti(e,1,t),profile:wi,capEnds:!0}),r=yi({frames:Ti(e,-1,t),profile:wi,capEnds:!0}),i=Ci(e),a=In([0,e.yFloor+xi+.06,e.zNose+.03],[0,0,1],[0,1,0]),o=zn({outline:Vn(i.grilleHalfWidth*2.2,.05,.02,2),frame:a,depth:.004});return{shells:gn([n,r]),intakes:o}}function Di(e,t,n){let r=t.grilleHalfWidth*2,i=t.lampMaxHeight*.85,a=In([0,t.lampCenterY,e.zNose],[0,0,1],[0,1,0]),o=Vn(r,i,Math.min(.03,i*.3),3),s=Vn(r-.03,i-.03,Math.min(.02,i*.25),3),c=zn({outline:o,frame:a,depth:.012}),l=zn({outline:s,frame:a,depth:n===`closed`?.006:.004,backOffset:.012});return n===`slot`?{frame:c,insert:l,bar:gn([.3,0,-.3].map(n=>Bn([0,t.lampCenterY+n*i,e.zNose+.02],[r-.05,.014,.012])))}:n===`bar`?{frame:c,insert:l,bar:Bn([0,t.lampCenterY,e.zNose+.024],[r+t.lampMaxWidth*.6,.03,.014])}:{frame:c,insert:l,bar:null}}function Oi(e,t){let n=.4,r=.13,i=Vn(n,r,.01,2),a=Vn(n,.03,0,0).map(([e,t])=>[e,t+r/2-.015]),o=(e,t)=>{let n=In(e,t,[0,1,0]);return{plate:zn({outline:i,frame:n,depth:.004}),band:zn({outline:a,frame:n,depth:.001,backOffset:.004})}};return{front:o([0,e.yFloor+xi+.105,e.zNose+Si-.002],[0,0,1]),rear:o(t,[0,0,-1])}}function ki(e,t,n,r){let i=n.side,a=$r(e,t,e.yBelt),o=e.yBelt+.07,s=n.zFront-.11,c=r===`classic`,l=c?.13:.17,u=c?.09:.1,d=c?.06:.09,f=c?.11:.06,p=i*(a+f+l/2),m=zn({outline:c?Vn(d,u,.015,2):[[-d/2,-u/2+.01],[d/2,-u/2],[d/2,u/2],[-d/2+.01,u/2],[-d/2-.015,0]],frame:In([p-l/2,o,s],[1,0,0],[0,1,0]),depth:l,includeBack:!0}),h=In([p,o,s-d/2-.001],[0,0,-1],[0,1,0]),g=zn({outline:Vn(l-.02,u-.02,.012,2),frame:h,depth:.002}),_=f+.01;return{housing:m,glass:g,stalk:Bn([i*(a+_/2),o-u*.25,s+.01],[_,.025,.04])}}function Ai(e,t,n){let r=In([t.side*(e.halfWidth+.002),e.yBelt-.09,t.zRear+.15],[t.side,0,0],[0,1,0]),i=zn({outline:Vn(.15,.045,.02,2),frame:r,depth:.001});return{handle:zn(n===`flush`?{outline:Vn(.13,.022,.011,2),frame:r,depth:.003,backOffset:.001}:{outline:Vn(.13,.026,.012,2),frame:r,depth:.022,backOffset:.001}),recess:i}}function ji(e,t,n,r){if(n===`none`)return null;let i=[];for(let a of[1,-1]){let o=[],s=e.zRearAxle+e.archRadius+.01,c=e.zFrontAxle-e.archRadius-.01;for(let n=0;n<=4;n+=1){let r=s+(c-s)*n/4;o.push({point:[a*(Kr(e,r,t)-.004),e.yFloor+.065,r],outward:[a,0,0],up:[0,1,0]})}if(i.push(yi({frames:o,profile:[[0,-.05],[.022,-.045],[.022,.04],[0,.048]],capEnds:!0})),n===`full`)for(let n of[e.zFrontAxle,e.zRearAxle]){let o=e.archRadius+.004,s=[];for(let i=0;i<=r;i+=1){let c=-Math.PI/2+i/r*Math.PI,l=n+o*Math.sin(c),u=e.wheel.tireRadius+o*Math.cos(c);s.push({point:[a*(Kr(e,l,t)-.004),u,l],outward:[a,0,0],up:[0,Math.cos(c),Math.sin(c)]})}i.push(yi({frames:s,profile:[[0,-.004],[.024,0],[.02,.055],[0,.06]],capEnds:!0}))}}return gn(i)}function Mi(e,t){let n=e.halfTrack-e.wheel.tireWidth/2-.04,r=e.halfWidth-.012,i=e.archRadius-.004,a=sr({profile:[[r,i],[n,i]],segments:t,startAngle:-Math.PI/2,endAngle:Math.PI/2}),o=gn([a,Tn(a)]),s=e.wheel.tireRadius;return gn([_n(o,0,s,e.zFrontAxle),_n(o,0,s,e.zRearAxle)])}function Ni(e,t){let n=($r(e,t,e.yRoof)-e.roofCornerRadius)*2,r=e.zRoofFront-e.zRoofRear-.08;return Bn([0,e.yRoof+.002,(e.zRoofFront+e.zRoofRear)/2],[n,.004,r],2)}function Pi(e,t){let n=$r(e,t,e.yRoof)-e.roofCornerRadius-.04,r=e.zRoofFront-.12,i=e.zRoofRear+.12,a=gn([yi({frames:[i,(i+r)/2,r].map(t=>({point:[n,e.yRoof+.045,t],outward:[1,0,0],up:[0,1,0]})),profile:Vn(.03,.022,.009,2),capEnds:!0}),...[r-.03,i+.03].map(t=>Bn([n,e.yRoof+.022,t],[.032,.044,.06]))]);return gn([a,Tn(a)])}function Fi(e,t,n){if(n===`none`||e.rearOpening===`tailgate`)return null;let r=$r(e,t,e.yRoof)-.02;if(e.rearOpening===`trunk`){let t=e.halfWidth-.12,r=e.zTail+e.tailRoll+.07;if(n===`roof-lip`)return{mesh:Bn([0,e.yBelt+.012,r],[t*2,.022,.12]),attach:`trunk`};let i=Bn([0,e.yBelt+.13,r+.02],[t*1.9,.024,.18]),a=Bn([t*.6,e.yBelt+.065,r+.02],[.02,.12,.06]);return{mesh:gn([i,a,Tn(a)]),attach:`trunk`}}if(n===`roof-lip`)return{mesh:Bn([0,e.yRoof-.012,e.zRoofRear-.05],[r*2,.02,.14]),attach:`hatch`};let i=e.zRoofRear+.06,a=Bn([0,e.yRoof+.085,i],[r*1.9,.025,.2]),o=Bn([r*.55,e.yRoof+.04,i],[.02,.075,.06]);return{mesh:gn([a,o,Tn(o)]),attach:null}}function Ii(e,t){return En(Bn(e,t),0)}function Li(e,t,n){return sr({profile:Array.from({length:9},(n,r)=>{let i=r/8*Math.PI*2;return[t*Math.sin(i),e+t*Math.cos(i)]}),segments:n})}function Ri(e,t,n){let r=e.yFloor+.1,i=e.halfWidth-.08,a=e.bed?e.zCabinRearBase+.03:e.rearOpening===`trunk`?e.zCabinRearBase:e.zTail+.08,o=Bn([0,r,(a+e.zCowl)/2],[i*2,.02,e.zCowl-a-.02]),s=Bn([0,(r+e.yBelt)/2,e.zCowl-.03],[i*2,e.yBelt-r,.02]),c=e.bed?Bn([0,(r+e.yBelt)/2,e.zCabinRearBase+.02],[i*2,e.yBelt-r,.02]):null,l=$r(e,t,e.yBelt)-.03,u=zn({outline:Vr([[e.zCowl-.03,e.yBelt+.02],[e.zCowl-.36,e.yBelt+.05],[e.zCowl-.42,e.yBelt-.2],[e.zCowl-.06,e.yBelt-.3]].map(([e,t])=>[-(e??0),t??0])),frame:In([-l,0,0],[1,0,0],[0,1,0]),depth:l*2,includeBack:!0}),d=l*.5,f=e.zCowl-.5,p=e.yBelt+.02,m=vn(Li(.18,.017,n),0,65*Math.PI/180,Math.PI/2),h=vn(sr({profile:[[-.03,.05],[.02,.05],[.025,0]],segments:12}),0,65*Math.PI/180,Math.PI/2),g=Bn([0,-.08,0],[.03,.16,.02]),_=Bn([d,p-.09,f+.16],[.05,.05,.3]),v=gn([_n(m,d,p,f),_n(h,d,p,f),_n(vn(g,-25*Math.PI/180,0,0),d,p,f),_]),y=e.yFloor+.16,b=Jr(e,e.zCowl)-.03,x=Kr(e,(e.zCowl+e.zHoodEnd)/2,0)-.09,S=[Ii([0,(y+b)/2,(e.zCowl+e.zHoodEnd)/2],[x*2,b-y,e.zHoodEnd-e.zCowl-.03])];if(e.rearOpening===`trunk`){let t=e.yBelt-.02,n=e.yFloor+.2;S.push(Ii([0,(t+n)/2,(e.zTail+.08+e.zCabinRearBase)/2],[i*2,t-n,e.zCabinRearBase-e.zTail-.1]))}return{carpet:o,trim:gn([s,...c?[c]:[]]),dashboard:u,steeringWheel:v,bays:gn(S)}}var zi={0:36e3,1:18e3,2:9e3},Bi=Lt;function Vi(e){return{lengthStations:An(e,44,10),archStations:An(e,14,4),cornerStations:An(e,6,2),arcSegments:An(e,4,1),cabinStations:An(e,8,2),panelStations:An(e,10,3)}}function Hi(e,t){let n=Ci(e),r=Kr(e,e.zTail,0),i=e.yFloor+xi+bi,a=e.yFloor+xi+bi*.45,o=[];for(let[t,s]of[[`left`,1],[`right`,-1]]){if(o.push({id:`lamp.head.${t}`,role:`headlamp`,side:t,position:[s*n.lampCenterX,n.lampCenterY,e.zNose],normal:[0,0,1],up:[0,1,0],maxWidth:n.lampMaxWidth,maxHeight:n.lampMaxHeight}),e.bed){let n=e.bed.wall;o.push({id:`lamp.tail.${t}`,role:`taillamp`,side:t,position:[s*(r-n/2),(e.bed.yFloor+e.bed.yRail)/2+.03,e.zTail],normal:[0,0,-1],up:[0,1,0],maxWidth:n-.025,maxHeight:Math.max(.08,e.bed.yRail-e.bed.yFloor-.08)})}else{let n=Math.min(.32,r*.5);o.push({id:`lamp.tail.${t}`,role:`taillamp`,side:t,position:[s*(r-n/2-.03),(i+.04+Jr(e,e.zTail))/2,e.zTail],normal:[0,0,-1],up:[0,1,0],maxWidth:n,maxHeight:Math.max(.08,Jr(e,e.zTail)-i-.1)})}o.push({id:`lamp.fog.${t}`,role:`fog`,side:t,position:[s*(n.halfWidth-.16),a,e.zNose+Si-.006],normal:[0,0,1],up:[0,1,0],maxWidth:.09,maxHeight:.07})}let s=e.yFloor+.05,c=e.zTail-.02,l=e.zRearAxle+.02,u=e.yBelt-.13,d=e.yFloor+.16,f=Jr(e,e.zCowl)-.06,p=(e.zCowl+e.zHoodEnd)/2,m=e.yFloor+.11,h=Math.min(.52,(e.halfWidth-.12)*.9),g=e.yRoof-m-.06,_=e.zBPillar+.32,v=[-1,1].map(e=>({id:`seat.front.${e===1?`left`:`right`}`,row:`front`,origin:[e*(h/2+.06),m,_],forward:[0,0,1],width:h,depth:.52,maxHeight:g})),y=e.zBPillar-.42,b=e.rearOpening===`hatch`?e.zTail+.25:e.zCabinRearBase;return y-.3>b&&!(e.bed&&e.sideDoorCount===2)&&v.push({id:`seat.rear`,row:`rear`,origin:[0,m,y],forward:[0,0,1],width:($r(e,t,e.yBelt)-.1)*2,depth:.5,maxHeight:g-.03}),{axles:[{id:`front`,positionZ:e.zFrontAxle,halfTrack:e.halfTrack,steerable:!0,maxSteerDegrees:35},{id:`rear`,positionZ:e.zRearAxle,halfTrack:e.halfTrack,steerable:!1,maxSteerDegrees:0}],lamps:o,exhausts:[{id:`exhaust.left`,slot:`left`,position:[r*.55,s,c],direction:[0,0,-1]},{id:`exhaust.center`,slot:`center`,position:[0,s,c],direction:[0,0,-1]},{id:`exhaust.right`,slot:`right`,position:[-r*.55,s,c],direction:[0,0,-1]}],chargePort:{id:`charge-port`,position:[Kr(e,l,0)+.001,u,l],normal:[1,0,0],up:[0,1,0]},fuelPort:{id:`fuel-port`,position:[-(Kr(e,l,0)+.001),u,l],normal:[-1,0,0],up:[0,1,0]},engineBay:{id:`engine-bay`,origin:[0,d,p],width:(Kr(e,p,0)-.15)*2,length:e.zHoodEnd-e.zCowl-.1,height:Math.max(.2,f-d)},seats:v}}function Ui(e,t,n,r){return n.map(n=>({id:n.id,kind:e,provider:Bi,consumer:t,position:n.position,normal:n.normal,occupied:r.occupiedSocketIds.includes(n.id)}))}function Wi(e,t,n){return t===`body-color`?Mn(e,{color:e.palette.primary,textureSeed:n,zone:`lower`}):t===`chrome`?W(e,{preset:`chrome`,textureSeed:n}):W(e,{preset:`plastic-trim`,textureSeed:n,color:e.palette.trim})}function Gi(e){let t=e.reduce((e,t)=>[e[0]+t[0],e[1]+t[1],e[2]+t[2]],[0,0,0]);return[t[0]/e.length,t[1]/e.length,t[2]/e.length]}function Ki(e,t=[]){let n=kn(e),r=e.parameters,i=Qt(r),a=Ge(r,`car.tumblehomeRatio`),o=Ge(r,`car.archFlareMeters`),s=Ke(r,`car.twoToneRoof`),c=e=>jn(n,Bi,2,e),l=c(`paint`),u=W(n,{preset:`plastic-trim`,textureSeed:c(`trim`),color:n.palette.trim}),d=Nr(),f=e=>d.addPart(e),p=_i(i,a,o,Vi(n),{lower:Mn(n,{color:n.palette.primary,textureSeed:l,zone:`lower`}),upper:Mn(n,{color:n.palette.primary,textureSeed:l,zone:`upper`}),inner:W(n,{preset:`interior-plastic`,textureSeed:c(`inner`),color:`#2b2d31`,agingScale:.2}),jamb:W(n,{preset:`interior-dark`,textureSeed:c(`jamb`),agingScale:0})},H(r,`car.sunroof`),i.yRoof+(s?.006:.002));p.parts.forEach(f);for(let{pivot:e,groups:t}of p.pivots)d.addPivot(e,t);let m=(e,t)=>{let n=p.groupOrigins.get(e)??[0,0,0];return{...t,mesh:Dn(t.mesh,n),position:n,attachGroup:e}},h=Ei(i,An(n,6,2));f({partId:`body.bumpers`,label:`Para-choques`,ownerModule:Bi,tags:[`bumper`],materialSlot:`bumper`,material:Wi(n,H(r,`car.bumperStyle`),c(`bumper`)),mesh:h.shells}),f({partId:`body.bumper-intakes`,label:`Entradas de ar`,ownerModule:Bi,tags:[`bumper`],materialSlot:`trim`,material:u,mesh:h.intakes});let g=H(r,`car.grilleStyle`),_=Di(i,Ci(i),g);f({partId:`grille.frame`,label:`Moldura da grade`,ownerModule:Bi,tags:[`grille`],materialSlot:`trim`,material:u,mesh:_.frame}),f({partId:`grille.insert`,label:`Grade`,ownerModule:Bi,tags:[`grille`],materialSlot:`grille`,material:g===`closed`?Mn(n,{color:n.palette.primary,textureSeed:l,zone:`detail`,applyWrap:!1}):g===`mesh`?W(n,{preset:`grille-mesh`,textureSeed:c(`grille`),textureScaleMeters:.25}):W(n,{preset:`interior-dark`,textureSeed:c(`grille`)}),mesh:_.insert}),_.bar&&f({partId:`grille.bars`,label:`Frisos da grade`,ownerModule:Bi,tags:[`grille`],materialSlot:`grille-bars`,material:g===`bar`?W(n,{preset:`chrome`,textureSeed:c(`grille-bar`)}):u,mesh:_.bar}),f({partId:`body.wheel-liners`,label:`Caixas de roda`,ownerModule:Bi,tags:[`body`,`liner`],materialSlot:`liner`,material:W(n,{preset:`plastic-trim`,textureSeed:c(`liner`),color:`#121314`}),mesh:Mi(i,An(n,24,4))});let v=ji(i,o,H(r,`car.cladding`),An(n,14,4));v&&f({partId:`body.cladding`,label:`Proteções laterais`,ownerModule:Bi,tags:[`cladding`],materialSlot:`trim`,material:u,mesh:v});let y=H(r,`car.handleStyle`),b=Ke(r,`car.mirrors`),x=Mn(n,{color:n.palette.primary,textureSeed:l,zone:`detail`,applyWrap:!1});for(let e of i.doors){let t=Ai(i,e,y);if(f(m(e.id,{partId:`${e.id}.handle`,label:`Maçaneta`,ownerModule:Bi,tags:[`door`,`handle`],materialSlot:`handle`,material:y===`flush`?u:x,mesh:t.handle})),f(m(e.id,{partId:`${e.id}.handle-recess`,label:`Concha da maçaneta`,ownerModule:Bi,tags:[`door`],materialSlot:`trim`,material:u,mesh:t.recess})),b&&e.row===`front`){let t=ki(i,a,e,H(r,`car.mirrorStyle`));f(m(e.id,{partId:`${e.id}.mirror`,label:`Retrovisor`,ownerModule:Bi,tags:[`mirror`],materialSlot:`paint`,material:x,mesh:t.housing})),f(m(e.id,{partId:`${e.id}.mirror-glass`,label:`Espelho`,ownerModule:Bi,tags:[`mirror`],materialSlot:`mirror-glass`,material:W(n,{preset:`chrome`,textureSeed:c(`mirror-glass`),agingScale:.2}),mesh:t.glass})),f(m(e.id,{partId:`${e.id}.mirror-stalk`,label:`Haste do retrovisor`,ownerModule:Bi,tags:[`mirror`],materialSlot:`trim`,material:u,mesh:t.stalk}))}}s&&f({partId:`body.roof-cap`,label:`Teto`,ownerModule:Bi,tags:[`body`,`roof`],materialSlot:`paint-secondary`,material:Mn(n,{color:n.palette.secondary,textureSeed:l,zone:`detail`,applyWrap:!1}),mesh:Ni(i,a)}),Ke(r,`car.roofRails`)&&f({partId:`body.roof-rails`,label:`Rack de teto`,ownerModule:Bi,tags:[`roof-rails`],materialSlot:`trim`,material:u,mesh:Pi(i,a)});let S=Fi(i,a,H(r,`car.spoiler`));if(S){let e={partId:`body.spoiler`,label:`Aerofólio`,ownerModule:Bi,tags:[`spoiler`],materialSlot:`paint`,material:x,mesh:S.mesh};f(S.attach&&p.groupOrigins.has(S.attach)?m(S.attach,e):e)}if(Ke(r,`car.licensePlates`)){let e=i.yFloor+xi+bi,t=Oi(i,i.bed?[0,i.yFloor+xi+.105,i.zTail-Si+.002]:[0,e+.105,i.zTail-.001]),r=W(n,{preset:`plastic-trim`,textureSeed:c(`plate`),color:`#f1f1ec`}),a=W(n,{preset:`plastic-trim`,textureSeed:c(`plate-band`),color:`#1c3f94`});f({partId:`body.plate-front`,label:`Placa dianteira`,ownerModule:Bi,tags:[`plate`],materialSlot:`plate`,material:r,mesh:t.front.plate}),f({partId:`body.plate-front-band`,label:`Faixa da placa`,ownerModule:Bi,tags:[`plate`],materialSlot:`plate-band`,material:a,mesh:t.front.band});let o={partId:`body.plate-rear`,label:`Placa traseira`,ownerModule:Bi,tags:[`plate`],materialSlot:`plate`,material:r,mesh:t.rear.plate},s={partId:`body.plate-rear-band`,label:`Faixa da placa`,ownerModule:Bi,tags:[`plate`],materialSlot:`plate-band`,material:a,mesh:t.rear.band},l=i.rearOpening===`hatch`&&p.groupOrigins.has(`hatch`);f(l?m(`hatch`,o):o),f(l?m(`hatch`,s):s)}let C=Ri(i,a,An(n,24,8)),w=W(n,{preset:`interior-plastic`,textureSeed:c(`cabin`),color:`#232528`,agingScale:.2});f({partId:`interior.carpet`,label:`Carpete`,ownerModule:Bi,tags:[`interior`],materialSlot:`carpet`,material:W(n,{preset:`seat-fabric`,textureSeed:c(`carpet`),color:`#1c1d20`,agingScale:.4}),mesh:C.carpet}),f({partId:`interior.trim`,label:`Acabamento interno`,ownerModule:Bi,tags:[`interior`],materialSlot:`interior`,material:w,mesh:C.trim}),f({partId:`interior.dashboard`,label:`Painel`,ownerModule:Bi,tags:[`interior`,`dashboard`],materialSlot:`dashboard`,material:w,mesh:C.dashboard}),f({partId:`interior.steering-wheel`,label:`Volante`,ownerModule:Bi,tags:[`interior`,`steering`],materialSlot:`steering`,material:W(n,{preset:`seat-leather`,textureSeed:c(`steering`),color:`#141416`,variant:`leather`}),mesh:C.steeringWheel}),f({partId:`interior.bays`,label:`Cofre e porta-malas`,ownerModule:Bi,tags:[`interior`,`bay`],materialSlot:`jamb`,material:W(n,{preset:`interior-dark`,textureSeed:c(`bay`),agingScale:.6}),mesh:C.bays});let T=Hi(i,a),E=wr(n,T.axles),D=or(n,T.lamps),O=Jn(n,p.apertures),k=dr(n,{exhausts:T.exhausts,chargePort:T.chargePort,fuelPort:T.fuelPort,engineBay:T.engineBay}),A=hr(n,T.seats);for(let e of[E,D,O,k,A]){e.parts.forEach(f);for(let t of e.pivots)d.addPivot(t);for(let t of e.lightChannels)d.addLightChannel(t);for(let t of e.groundContacts)d.addGroundContact(t)}let j=[...Ui(`axle`,`wheel-set`,T.axles.map(e=>({id:e.id,position:[0,i.wheel.tireRadius,e.positionZ],normal:[0,-1,0]})),E),...Ui(`lamp`,`lights`,T.lamps,D),...Ui(`aperture`,`glazing`,p.apertures.map(e=>({id:e.id,position:Gi(e.corners),normal:e.normal})),O),...Ui(`exhaust`,`powertrain`,T.exhausts.map(e=>({id:e.id,position:e.position,normal:e.direction})),k),...Ui(`charge-port`,`powertrain`,[T.chargePort],k),...Ui(`fuel-port`,`powertrain`,[T.fuelPort],k),...Ui(`seat`,`seating`,T.seats.map(e=>({id:e.id,position:e.origin,normal:e.forward})),A)];for(let e of j)d.addSocket(e);return d.finalize({recipe:e,diagnostics:t,modules:rn.map(e=>({id:e.id,version:e.version})).concat({id:Lt,version:2}),triangleBudget:zi[e.lod],pivotAnchors:{"ground-center":[0,0,0],"rear-axle":[0,0,i.zRearAxle]}})}function qi(e,t,n,r,i){let a=t?.(n),o=e.filter(e=>qe(e,n)).map(e=>({value:e.value,weight:a?.[e.value]??e.weight??1})).filter(e=>e.weight>0);return o.length>0?r.pickWeighted(o):i}function Ji(e,t,n){let r=t[e.key]??e.defaultValue;if(e.randomPolicy===`fixed`)return r;switch(e.type){case`float`:case`int`:{let i=e.randomRangeWhen?.(t),a=Math.max(e.min,i?.min??e.min),o=Math.min(e.max,i?.max??e.max),s=Math.min(o,Math.max(a,i?.mode??(typeof r==`number`?r:e.defaultValue))),c=e.randomPolicy===`uniform`&&!i?n.nextRange(a,o):n.nextTriangular(a,o,s),l=e.type===`int`?Math.round(c/e.step)*e.step:Sn(c,e.step);return Math.max(e.min,Math.min(e.max,l))}case`enum`:case`part`:return qi(e.choices,e.randomWeightsWhen,t,n,r);case`bool`:return n.nextBoolean(e.trueWeight??.5);case`color`:return n.pickOne(e.palette)}}function Yi(e,t,n,r,i){let a=new Set(i.lockedParameters),s=t.map((e,t)=>({def:e,index:t})).sort((e,t)=>(e.def.randomOrder??0)-(t.def.randomOrder??0)||e.index-t.index);for(let t=0;t<16;t+=1){let c={...e.parameters};for(let{def:n}of s){if(a.has(n.key)||i.group&&n.group!==i.group||i.owner&&n.owner!==i.owner||!Ue(n,c))continue;let r=t===0?n.subSeedComponent:`${n.subSeedComponent}#${t}`,s=o(i.seed,e.generatorId,e.generatorVersion,`${r}:${n.key}`);c[n.key]=Ji(n,c,s)}let l=r(c);if(i.lockedParameters.some(t=>l[t]!==e.parameters[t]))continue;let u=n(l);if(!u.some(e=>e.severity===`error`))return{ok:!0,parameters:l,diagnostics:u}}return{ok:!1,parameters:e.parameters,diagnostics:[{code:`RANDOMIZE_CONSTRAINTS_UNSATISFIABLE`,severity:`error`,path:`parameters`,message:`Não foi possível sortear uma combinação válida em 16 tentativas respeitando os parâmetros travados.`,hint:`Destrave alguns parâmetros (principalmente medidas e rodas) ou randomize um grupo por vez.`}]}}var Xi={id:Lt,version:2,label:`Carro`,schema:nn,modules:rn,createDefaultRecipe:on,validateRecipe:e=>tt(e,1,Lt,2,nn,un),validateSemantics:un,normalizeParameters:sn,randomize:(e,t)=>Yi(e,nn,un,sn,{seed:t.seed,lockedParameters:e.lockedParameters,...t.group===void 0?{}:{group:t.group},...t.owner===void 0?{}:{owner:t.owner}}),generate:Ki};function Zi(){let e=new Map([[Xi.id,Xi]]);return{listFamilies:()=>Array.from(e.values()),getFamily:t=>e.get(t)}}var Qi=[{id:`ground`,label:`Terrestres`},{id:`water`,label:`Aquáticos`},{id:`air`,label:`Aéreos`},{id:`space`,label:`Espaciais e ficção`}],$i=e=>`docs/vehicles/families/${e}.md`,ea=[{id:`ground.car`,category:`ground`,label:`Carro`,priority:`P0`,implemented:!0,modules:[`wheel-set`,`lights`,`glazing`,`powertrain`],specPath:$i(`ground.car`)},{id:`ground.motorcycle`,category:`ground`,label:`Moto`,priority:`P1`,implemented:!1,modules:[`wheel-set`,`lights`,`powertrain`,`seating`],specPath:$i(`ground.motorcycle`)},{id:`ground.bicycle`,category:`ground`,label:`Bicicleta`,priority:`P1`,implemented:!1,modules:[`wheel-set`,`seating`],specPath:$i(`ground.bicycle`)},{id:`ground.truck`,category:`ground`,label:`Caminhão`,priority:`P2`,implemented:!1,modules:[`wheel-set`,`lights`,`glazing`,`powertrain`,`seating`],specPath:$i(`ground.truck`)},{id:`ground.bus`,category:`ground`,label:`Ônibus`,priority:`P2`,implemented:!1,modules:[`wheel-set`,`lights`,`glazing`,`powertrain`,`seating`],specPath:$i(`ground.bus`)},{id:`ground.animal-cart`,category:`ground`,label:`Carroça e tração animal`,priority:`P2`,implemented:!1,modules:[`wheel-set`,`seating`],specPath:$i(`ground.animal-cart`)},{id:`ground.hovercraft`,category:`ground`,label:`Hovercraft`,priority:`P3`,implemented:!1,modules:[`hull`,`propulsion`,`lights`,`glazing`],specPath:$i(`ground.hovercraft`)},{id:`water.boat`,category:`water`,label:`Barco`,priority:`P1`,implemented:!1,modules:[`hull`,`propulsion`,`seating`],specPath:$i(`water.boat`)},{id:`water.speedboat`,category:`water`,label:`Lancha`,priority:`P2`,implemented:!1,modules:[`hull`,`propulsion`,`glazing`,`lights`,`seating`],specPath:$i(`water.speedboat`)},{id:`water.sailboat`,category:`water`,label:`Veleiro`,priority:`P2`,implemented:!1,modules:[`hull`,`rigging`,`seating`],specPath:$i(`water.sailboat`)},{id:`water.ship`,category:`water`,label:`Navio`,priority:`P3`,implemented:!1,modules:[`hull`,`propulsion`,`lights`,`glazing`],specPath:$i(`water.ship`)},{id:`air.plane`,category:`air`,label:`Avião (hélice e jato)`,priority:`P2`,implemented:!1,modules:[`wing-set`,`propulsion`,`wheel-set`,`glazing`,`lights`],specPath:$i(`air.plane`)},{id:`air.helicopter`,category:`air`,label:`Helicóptero`,priority:`P2`,implemented:!1,modules:[`rotor-set`,`glazing`,`lights`,`wheel-set`],specPath:$i(`air.helicopter`)},{id:`space.starship`,category:`space`,label:`Nave espacial`,priority:`P3`,implemented:!1,modules:[`wing-set`,`propulsion`,`glazing`,`lights`],specPath:$i(`space.starship`)}],ta={pivots:{},lights:{},wheelsSpinning:!1},na=e=>e!==`wheel-spin`;function ra(e,t,n){return{code:`POSE_INVALID`,severity:`error`,path:e,message:t,hint:n}}function ia(e,t){let n=new Set(t.pivots.filter(e=>na(e.role)).map(e=>e.id)),r=new Set(t.lightChannels.map(e=>e.id));return{pivots:Object.fromEntries(Object.entries(e.pivots).filter(([e])=>n.has(e))),lights:Object.fromEntries(Object.entries(e.lights).filter(([e])=>r.has(e))),wheelsSpinning:e.wheelsSpinning}}function aa(e,t,n){if(!Ze(t))return{pose:e,errors:[ra(`pose`,`Envie a pose como objeto.`,`Ex.: { "pivots": { "door.front.left": 60 }, "lights": { "low-beam": true } }.`)]};let r=[],i={...e.pivots},a={...e.lights},o=e.wheelsSpinning,s=t.pivots;s!==void 0&&!Ze(s)&&r.push(ra(`pose.pivots`,`"pivots" precisa ser um objeto.`,`Use { "id-do-pivô": valor }.`));for(let[e,t]of Object.entries(Ze(s)?s:{})){let a=n.pivots.find(t=>t.id===e&&na(t.role));if(!a)r.push(ra(`pose.pivots.${e}`,`O pivô "${e}" não existe neste veículo ou não é posável.`,`Use pose.get para ver os pivôs disponíveis.`));else if(typeof t!=`number`||!Number.isFinite(t)||t<a.limits[0]-1e-9||t>a.limits[1]+1e-9){let t=a.kind===`rotation`?`°`:` m`;r.push(ra(`pose.pivots.${e}`,`"${a.label}" aceita de ${a.limits[0]}${t} a ${a.limits[1]}${t}.`,`Envie um número dentro desse intervalo.`))}else i[e]=t}let c=t.lights;c!==void 0&&!Ze(c)&&r.push(ra(`pose.lights`,`"lights" precisa ser um objeto.`,`Use { "low-beam": true }.`));for(let[e,t]of Object.entries(Ze(c)?c:{}))n.lightChannels.some(t=>t.id===e)?typeof t==`boolean`?a[e]=t:r.push(ra(`pose.lights.${e}`,`Cada luz aceita apenas true (acesa) ou false (apagada).`,`Ex.: { "hazard": … } não existe; use "indicator-left" e "indicator-right".`)):r.push(ra(`pose.lights.${e}`,`O canal de luz "${e}" não existe neste veículo.`,`Use pose.get para ver os canais disponíveis.`));let l=t.wheelsSpinning;return l!==void 0&&(typeof l==`boolean`?o=l:r.push(ra(`pose.wheelsSpinning`,`"wheelsSpinning" aceita apenas true ou false.`,`Ex.: { "wheelsSpinning": true }.`))),r.length>0?{pose:e,errors:r}:{pose:{pivots:i,lights:a,wheelsSpinning:o},errors:r}}function oa(e,t){return e.lights[t.id]??t.defaultOn}var sa=(e,t,n,r,i)=>({id:`car.${e}`,familyId:Lt,label:t,description:n,seed:e,style:r,parameters:i}),ca=[sa(`popular-classico`,`Popular clássico`,`Hatch quadrado dos anos 80, 3 portas, calotas e aro 13 (proporções do Fiat Uno).`,`realistic-pbr`,{"car.bodyStyle":`hatch`,"car.era":`eighties`,"car.doorCount":`3`,"car.lengthMeters":3.65,"car.widthMeters":1.55,"car.heightMeters":1.42,"car.wheelbaseMeters":2.36,"car.noseShape":`boxy`,"car.rearShape":`upright`,"car.windshieldRakeDegrees":52,"car.tumblehomeRatio":.06,"car.beltLineRatio":.6,"car.grilleStyle":`slot`,"car.bumperStyle":`black-plastic`,"car.mirrorStyle":`classic`,"wheels.rimStyle":`steel-hubcap`,"wheels.rimDiameterInches":13,"wheels.tireWidthMm":155,"wheels.tireAspectPercent":70,"lights.headlampShape":`rectangular`,"lights.taillampShape":`vertical-strip`,"base.palette":`factory-classic`,"base.paintFinish":`gloss`,"base.wear":.2}),sa(`compacto-moderno`,`Compacto moderno`,`Hatch 5 portas atual: traseira inclinada, LED e liga de 5 raios (proporções do Golf).`,`realistic-pbr`,{"car.bodyStyle":`hatch`,"car.era":`modern`,"car.doorCount":`5`,"car.lengthMeters":4.26,"car.widthMeters":1.79,"car.heightMeters":1.47,"car.wheelbaseMeters":2.63,"car.noseShape":`rounded`,"car.rearShape":`sloped`,"car.windshieldRakeDegrees":61,"car.characterLine":`crease`,"car.grilleStyle":`mesh`,"car.bumperStyle":`body-color`,"car.beltLineRatio":.65,"car.handleStyle":`pull`,"wheels.rimStyle":`five-spoke`,"wheels.rimFinish":`machined`,"wheels.rimDiameterInches":17,"wheels.tireWidthMm":225,"wheels.tireAspectPercent":45,"lights.headlampShape":`swept`,"lights.taillampShape":`wraparound`,"lights.drlStyle":`strip`,"base.palette":`midnight`,"base.paintFinish":`metallic`,"base.wear":0,"base.dirt":.05}),sa(`hot-hatch`,`Hot hatch`,`Esportivo de 3 portas, frente em cunha, asa traseira, escape central duplo e perfil baixo.`,`realistic-pbr`,{"car.bodyStyle":`hatch`,"car.era":`two-thousands`,"car.doorCount":`3`,"car.lengthMeters":4,"car.widthMeters":1.8,"car.heightMeters":1.42,"car.wheelbaseMeters":2.55,"car.groundClearanceMeters":.12,"car.noseShape":`wedge`,"car.rearShape":`sloped`,"car.windshieldRakeDegrees":62,"car.spoiler":`wing`,"car.archFlareMeters":.03,"car.grilleStyle":`mesh`,"car.bumperStyle":`body-color`,"car.twoToneRoof":!0,"wheels.rimStyle":`multi-spoke`,"wheels.spokeCount":10,"wheels.rimFinish":`painted`,"wheels.rimColor":`#2b2d30`,"wheels.caliperColor":`#c8102e`,"wheels.rimDiameterInches":18,"wheels.tireWidthMm":225,"wheels.tireAspectPercent":40,"wheels.boltCount":5,"wheels.rimDepth":.7,"lights.headlampShape":`slim-led`,"lights.taillampShape":`horizontal-bar`,"lights.fogLamps":!0,"lights.drlStyle":`ring`,"powertrain.exhaustLayout":`center-twin`,"powertrain.exhaustTipDiameterMm":80,"seating.frontStyle":`sport`,"base.palette":`racing`,"base.wrapPattern":`racing-stripes`,"base.wear":.05}),sa(`eletrico-urbano`,`Elétrico urbano`,`Hatch elétrico com grade fechada, kammback, LED fino, teto panorâmico e vidros faceados.`,`stylized-hq`,{"car.bodyStyle":`hatch`,"car.era":`modern`,"car.doorCount":`5`,"car.lengthMeters":3.95,"car.widthMeters":1.76,"car.heightMeters":1.55,"car.wheelbaseMeters":2.6,"car.noseShape":`rounded`,"car.rearShape":`kammback`,"car.grilleStyle":`closed`,"car.bumperStyle":`body-color`,"car.twoToneRoof":!0,"car.beltLineRatio":.6,"car.sunroof":`panoramic`,"car.handleStyle":`flush`,"car.dashToAxleMeters":.05,"wheels.rimStyle":`mesh`,"wheels.spokeCount":7,"wheels.rimFinish":`painted`,"wheels.rimColor":`#f2f2ee`,"wheels.rimDiameterInches":17,"wheels.tireWidthMm":205,"wheels.tireAspectPercent":55,"wheels.boltCount":5,"lights.headlampShape":`slim-led`,"lights.taillampShape":`horizontal-bar`,"lights.drlStyle":`strip`,"lights.emissiveIntensity":.6,"glazing.frameStyle":`flush`,"glazing.opacity":.75,"powertrain.type":`electric`,"seating.color":`#d8d2c6`,"base.palette":`urban-pastel`,"base.paintFinish":`pearl`,"base.dirt":0}),sa(`aventureiro`,`Aventureiro rural`,`Hatch elevado com pneus de uso misto, rack, molduras plásticas e muita sujeira.`,`realistic-pbr`,{"car.bodyStyle":`hatch`,"car.era":`nineties`,"car.doorCount":`5`,"car.lengthMeters":3.9,"car.widthMeters":1.72,"car.heightMeters":1.6,"car.wheelbaseMeters":2.5,"car.groundClearanceMeters":.21,"car.noseShape":`boxy`,"car.rearShape":`upright`,"car.archFlareMeters":.03,"car.cladding":`full`,"car.roofRails":!0,"car.bumperStyle":`black-plastic`,"car.grilleStyle":`bar`,"wheels.rimStyle":`steel-plain`,"wheels.rimFinish":`painted`,"wheels.rimColor":`#2b2d30`,"wheels.rimDiameterInches":15,"wheels.tireWidthMm":205,"wheels.tireAspectPercent":70,"wheels.treadPattern":`all-terrain`,"lights.headlampShape":`twin-round`,"lights.fogLamps":!0,"base.palette":`utility`,"base.dirt":.7,"base.wear":.35}),sa(`sedan-familiar`,`Sedã familiar`,`Três volumes, 4 portas, porta-malas longo e acabamento sóbrio.`,`realistic-pbr`,{"car.bodyStyle":`sedan`,"car.era":`two-thousands`,"car.doorCount":`4`,"car.lengthMeters":4.45,"car.widthMeters":1.74,"car.heightMeters":1.47,"car.wheelbaseMeters":2.62,"car.frontOverhangRatio":.48,"car.deckLengthMeters":.66,"car.noseShape":`rounded`,"car.rearShape":`upright`,"car.grilleStyle":`bar`,"car.bumperStyle":`body-color`,"car.windshieldRakeDegrees":58,"wheels.rimStyle":`multi-spoke`,"wheels.spokeCount":6,"wheels.rimFinish":`machined`,"wheels.rimDiameterInches":16,"wheels.tireWidthMm":205,"wheels.tireAspectPercent":55,"wheels.boltCount":5,"lights.headlampShape":`swept`,"lights.taillampShape":`wraparound`,"seating.upholstery":`leather`,"seating.color":`#c9b79a`,"base.palette":`custom`,"base.primaryColor":`#5d6b78`,"base.secondaryColor":`#f2f2ee`,"base.paintFinish":`metallic`,"base.wear":.05}),sa(`cupe-classico`,`Cupê clássico`,`Sedã de 2 portas dos anos 80 com cromados, faixa branca nos pneus e vinil.`,`realistic-pbr`,{"car.bodyStyle":`sedan`,"car.era":`eighties`,"car.doorCount":`2`,"car.lengthMeters":4.5,"car.widthMeters":1.72,"car.heightMeters":1.38,"car.wheelbaseMeters":2.6,"car.frontOverhangRatio":.47,"car.deckLengthMeters":.62,"car.noseShape":`boxy`,"car.rearShape":`upright`,"car.windshieldRakeDegrees":54,"car.grilleStyle":`bar`,"car.bumperStyle":`chrome`,"car.mirrorStyle":`classic`,"car.dashToAxleMeters":.2,"wheels.rimStyle":`steel-hubcap`,"wheels.rimFinish":`chrome`,"wheels.whitewall":!0,"wheels.rimDiameterInches":14,"wheels.tireWidthMm":185,"wheels.tireAspectPercent":70,"lights.headlampShape":`twin-round`,"lights.bezelFinish":`chrome`,"lights.taillampShape":`horizontal-bar`,"glazing.frameStyle":`chrome-trim`,"seating.frontStyle":`bench`,"seating.upholstery":`vinyl`,"seating.color":`#7a1f1f`,"base.palette":`custom`,"base.primaryColor":`#1f2a44`,"base.secondaryColor":`#f2f2ee`,"base.wrapPattern":`two-tone`}),sa(`perua`,`Perua`,`Teto longo até a traseira, rack, tampa quase vertical e muito espaço.`,`realistic-pbr`,{"car.bodyStyle":`wagon`,"car.era":`nineties`,"car.doorCount":`5`,"car.lengthMeters":4.45,"car.widthMeters":1.72,"car.heightMeters":1.5,"car.wheelbaseMeters":2.6,"car.frontOverhangRatio":.48,"car.noseShape":`rounded`,"car.rearShape":`upright`,"car.roofRails":!0,"car.grilleStyle":`slot`,"car.bumperStyle":`body-color`,"wheels.rimStyle":`steel-hubcap`,"wheels.rimDiameterInches":15,"wheels.tireWidthMm":185,"wheels.tireAspectPercent":65,"lights.headlampShape":`rectangular`,"lights.taillampShape":`vertical-strip`,"base.palette":`custom`,"base.primaryColor":`#2f4a3a`,"base.secondaryColor":`#d8d2c6`,"base.paintFinish":`metallic`,"base.wear":.15}),sa(`suv-urbano`,`SUV urbano`,`Crossover alto, molduras pretas, teto solar deslizante e rodas aro 18.`,`realistic-pbr`,{"car.bodyStyle":`suv`,"car.era":`modern`,"car.doorCount":`5`,"car.lengthMeters":4.4,"car.widthMeters":1.82,"car.heightMeters":1.66,"car.wheelbaseMeters":2.65,"car.groundClearanceMeters":.2,"car.noseShape":`wedge`,"car.rearShape":`sloped`,"car.cladding":`full`,"car.roofRails":!0,"car.sunroof":`sliding`,"car.characterLine":`crease`,"car.grilleStyle":`mesh`,"car.bumperStyle":`body-color`,"car.twoToneRoof":!0,"wheels.rimStyle":`five-spoke`,"wheels.rimFinish":`machined`,"wheels.rimDiameterInches":18,"wheels.tireWidthMm":235,"wheels.tireAspectPercent":55,"wheels.boltCount":5,"lights.headlampShape":`slim-led`,"lights.taillampShape":`horizontal-bar`,"lights.drlStyle":`strip`,"base.palette":`custom`,"base.primaryColor":`#c8c9c4`,"base.secondaryColor":`#111214`,"base.paintFinish":`pearl`}),sa(`picape-cabine-dupla`,`Picape cabine dupla`,`Picape média de 4 portas, caçamba com tampa basculante e pneus de uso misto.`,`realistic-pbr`,{"car.bodyStyle":`pickup`,"car.era":`modern`,"car.doorCount":`4`,"car.lengthMeters":5.1,"car.widthMeters":1.85,"car.heightMeters":1.78,"car.wheelbaseMeters":3.05,"car.groundClearanceMeters":.23,"car.frontOverhangRatio":.45,"car.noseShape":`boxy`,"car.cladding":`full`,"car.dashToAxleMeters":.2,"car.grilleStyle":`bar`,"car.bumperStyle":`black-plastic`,"wheels.rimStyle":`five-spoke`,"wheels.rimDiameterInches":17,"wheels.tireWidthMm":265,"wheels.tireAspectPercent":65,"wheels.treadPattern":`all-terrain`,"wheels.boltCount":6,"lights.headlampShape":`swept`,"lights.taillampShape":`vertical-strip`,"lights.fogLamps":!0,"base.palette":`custom`,"base.primaryColor":`#7a1f1f`,"base.secondaryColor":`#111214`,"base.paintFinish":`metallic`,"base.dirt":.35}),sa(`picape-trabalho`,`Picape de trabalho`,`Picape compacta de cabine simples, rodas de aço e caçamba longa (proporções da Strada).`,`realistic-pbr`,{"car.bodyStyle":`pickup`,"car.era":`nineties`,"car.doorCount":`2`,"car.lengthMeters":4.45,"car.widthMeters":1.7,"car.heightMeters":1.6,"car.wheelbaseMeters":2.7,"car.groundClearanceMeters":.2,"car.frontOverhangRatio":.47,"car.noseShape":`boxy`,"car.grilleStyle":`slot`,"car.bumperStyle":`black-plastic`,"car.mirrorStyle":`classic`,"wheels.rimStyle":`steel-plain`,"wheels.rimDiameterInches":15,"wheels.tireWidthMm":195,"wheels.tireAspectPercent":65,"lights.headlampShape":`rectangular`,"lights.taillampShape":`vertical-strip`,"base.palette":`utility`,"base.wear":.45,"base.dirt":.45}),sa(`envelopado`,`Esportivo envelopado`,`Hatch de 3 portas envelopado em fibra de carbono, rodas colmeia e pinças amarelas.`,`realistic-pbr`,{"car.bodyStyle":`hatch`,"car.era":`modern`,"car.doorCount":`3`,"car.lengthMeters":4.05,"car.widthMeters":1.8,"car.heightMeters":1.43,"car.wheelbaseMeters":2.56,"car.groundClearanceMeters":.11,"car.noseShape":`wedge`,"car.rearShape":`sloped`,"car.spoiler":`roof-lip`,"car.archFlareMeters":.025,"car.grilleStyle":`mesh`,"car.bumperStyle":`black-plastic`,"car.handleStyle":`flush`,"wheels.rimStyle":`mesh`,"wheels.spokeCount":10,"wheels.rimFinish":`painted`,"wheels.rimColor":`#111214`,"wheels.caliperColor":`#f2c200`,"wheels.rimDiameterInches":18,"wheels.tireWidthMm":235,"wheels.tireAspectPercent":40,"wheels.boltCount":5,"wheels.rimDepth":.8,"lights.headlampShape":`slim-led`,"lights.taillampShape":`horizontal-bar`,"lights.drlStyle":`ring`,"powertrain.exhaustLayout":`dual-side`,"powertrain.exhaustTipDiameterMm":90,"seating.frontStyle":`sport`,"base.palette":`racing`,"base.wrapPattern":`carbon`,"base.paintFinish":`satin`}),sa(`retro-ps1`,`Hatch retrô PS1`,`Popular facetado em estilo PlayStation 1, texturas de 64 px em RGB555.`,`retro-ps1`,{"car.bodyStyle":`hatch`,"car.era":`nineties`,"car.doorCount":`3`,"car.noseShape":`boxy`,"car.rearShape":`upright`,"wheels.rimStyle":`steel-plain`,"wheels.rimDiameterInches":13,"wheels.tireWidthMm":155,"wheels.tireAspectPercent":70,"lights.headlampShape":`round`,"lights.taillampShape":`round`,"base.palette":`urban-pastel`,"base.wear":.3,"base.dirt":.3}),sa(`abandonado`,`Popular abandonado`,`Hatch antigo com ferrugem avançada, pintura fosca gasta, cromados e luzes apagadas.`,`realistic-pbr`,{"car.bodyStyle":`hatch`,"car.era":`eighties`,"car.doorCount":`3`,"car.noseShape":`boxy`,"car.rearShape":`upright`,"car.bumperStyle":`chrome`,"car.grilleStyle":`bar`,"car.licensePlates":!1,"car.mirrorStyle":`classic`,"wheels.rimStyle":`steel-plain`,"wheels.rimDiameterInches":13,"wheels.tireWidthMm":145,"wheels.tireAspectPercent":80,"lights.headlampShape":`round`,"lights.bezelFinish":`chrome`,"lights.emissiveIntensity":0,"glazing.frameStyle":`chrome-trim`,"base.palette":`factory-classic`,"base.paintFinish":`matte`,"base.wear":.85,"base.dirt":.8,"base.rust":.75})];function la(e){return ca.filter(t=>t.familyId===e)}function ua(e){return ca.find(t=>t.id===e)}var da={showPreviewPane:!0,showGrid:!0,showWireframe:!1,showBounds:!1,showPivots:!1,showSockets:!1,autoRotate:!1,background:`light-cyclorama`},fa=[{id:`light-cyclorama`,label:`Estúdio Claro`,hexColor:`#edf2f7`,floorColor:`#e7eef5`,gridMajorColor:`#cfd9e5`,gridMinorColor:`#dde6f0`,isLight:!0},{id:`studio-dark`,label:`Estúdio Escuro`,hexColor:`#131720`,floorColor:`#171c26`,gridMajorColor:`#2d3648`,gridMinorColor:`#1f2634`,isLight:!1},{id:`slate-neutral`,label:`Ardósia Neutra`,hexColor:`#232934`,floorColor:`#282f3c`,gridMajorColor:`#414b5d`,gridMinorColor:`#313948`,isLight:!1},{id:`warm-atelier`,label:`Ateliê Quente`,hexColor:`#211d1a`,floorColor:`#27221e`,gridMajorColor:`#463c34`,gridMinorColor:`#332c26`,isLight:!1}],pa=[{id:`three-quarter`,label:`3/4`,direction:[.62,.32,.72]},{id:`front`,label:`Frente`,direction:[0,.12,1]},{id:`side`,label:`Lado`,direction:[1,.1,0]},{id:`back`,label:`Trás`,direction:[0,.15,-1]},{id:`top`,label:`Topo`,direction:[0,1,.001]}],ma=[`showPreviewPane`,`showGrid`,`showWireframe`,`showBounds`,`showPivots`,`showSockets`,`autoRotate`];function ha(e,t){let n={...e};for(let[e,r]of Object.entries(t)){if(ma.includes(e)){if(typeof r!=`boolean`)return`"${e}" precisa ser verdadeiro ou falso.`}else if(e===`background`){if(!fa.some(e=>e.id===r))return`Fundo "${String(r)}" não existe.`}else return`A configuração "${e}" não existe.`;n[e]=r}return n}var ga=60;function _a(e,t,n=[]){return{ok:!0,command:e,data:t,diagnostics:n}}function va(e,t){return{ok:!1,command:e,data:null,diagnostics:t}}function ya(e,t,n){return{code:`COMMAND_INVALID_INPUT`,severity:`error`,path:e,message:t,hint:n}}function ba(e,t){if(e.type===`enum`||e.type===`part`)return e.choices.map(e=>{let{availableWhen:n,...r}=e;return{...r,available:!t||qe(e,t)}})}function xa(e,t){let{visibleWhen:n,...r}=e,{randomRangeWhen:i,randomWeightsWhen:a,...o}=r,s=ba(e,t?.parameters??null);return{...o,...s?{choices:s}:{},visible:!t||Ue(e,t.parameters),locked:t?t.lockedParameters.includes(e.key):!1}}function Sa(e){let t=0x811c9dc5;for(let n=0;n<e.length;n+=1)t=Math.imul(t^e.charCodeAt(n),16777619);return(t>>>0).toString(16).padStart(8,`0`)}function Ca(t=Zi(),n=Lt){let r=t.getFamily(n);if(!r)throw Error(`Family "${n}" is not registered.`);let i=r.createDefaultRecipe(0),a=r.generate(i),o=a.diagnostics,c=1,l=da,u=ta,d=1,f=[],p=[],m=new Set,h=()=>({revision:c,recipe:i,asset:a,diagnostics:o,canUndo:f.length>0,canRedo:p.length>0,viewport:l,pose:u}),g=()=>{let e=h();for(let t of m)t(e)},_=e=>typeof e==`string`?t.getFamily(e):void 0,v=(e,t)=>{if(!Ze(e))return[ya(`$`,`A receita enviada não é um objeto.`,`Envie uma receita completa com família, semente e parâmetros.`)];let n=_(e.generatorId);if(!n)return[{code:`FAMILY_NOT_FOUND`,severity:`error`,path:`generatorId`,message:`A família "${String(e.generatorId)}" ainda não está implementada.`,hint:`Use catalog.list para ver as famílias com implemented = true.`}];let r=e.parameters,s=Ze(r)?{...e,parameters:n.normalizeParameters(r)}:e,l=n.validateRecipe(s);if(!l.normalizedRecipe)return l.diagnostics;let d=n.generate(l.normalizedRecipe,l.diagnostics);return d.diagnostics.some(e=>e.severity===`error`)?d.diagnostics:(u=ia(u,d.metadata),t&&(f.push(i),f.length>ga&&f.shift(),p.length=0),i=d.recipe,a=d,o=d.diagnostics,c+=1,g(),null)},y=(e,t)=>{let n=v(t,!0);return n?va(e,n):_a(e,h(),o)},b=()=>{let e=t.getFamily(i.generatorId);if(!e)throw Error(`Active family "${i.generatorId}" vanished from the registry.`);return e},x=e=>typeof e==`string`?b().schema.find(t=>t.key===e):void 0,S=e(),C=e=>Ze(e)?e:{};S.register({name:`catalog.list`,summary:`Lista todas as famílias catalogadas, com prioridade e se já estão implementadas.`,inputSchema:{description:`Sem entrada.`,fields:[]},execute:()=>_a(`catalog.list`,{families:ea,styles:D})}),S.register({name:`family.describe`,summary:`Descreve o schema composto (base + módulos + família) de uma família implementada.`,inputSchema:{description:`Família.`,fields:[{name:`familyId`,type:`string`,required:!0,description:`Ex.: ground.car.`}]},execute:e=>{let t=_(C(e).familyId);if(!t)return va(`family.describe`,[ya(`familyId`,`Família desconhecida ou não implementada.`,`Use catalog.list para ver os IDs.`)]);let n=t.id===i.generatorId?i:null;return _a(`family.describe`,{id:t.id,version:t.version,label:t.label,modules:t.modules.map(({id:e,version:t,namespace:n,label:r})=>({id:e,version:t,namespace:n,label:r})),groups:Ve,parameters:t.schema.map(e=>xa(e,n)),presets:la(t.id)})}}),S.register({name:`recipe.create`,summary:`Cria e ativa a receita padrão de uma família.`,inputSchema:{description:`Família, semente e LOD opcionais.`,fields:[{name:`familyId`,type:`string`,required:!0,description:`Ex.: ground.car.`},{name:`seed`,type:`string`,required:!1,description:`Semente inicial.`},{name:`lod`,type:`number`,required:!1,description:`0, 1 ou 2.`}]},execute:e=>{let t=C(e),n=_(t.familyId);if(!n)return va(`recipe.create`,[ya(`familyId`,`Família desconhecida ou não implementada.`,`Use catalog.list para ver os IDs.`)]);let r=t.lod===void 0?0:t.lod;if(r!==0&&r!==1&&r!==2)return va(`recipe.create`,[ya(`lod`,`O LOD precisa ser 0, 1 ou 2.`,`Use 0 (alto), 1 (médio) ou 2 (baixo).`)]);let i=typeof t.seed==`string`?t.seed:void 0;return y(`recipe.create`,n.createDefaultRecipe(r,i))}}),S.register({name:`recipe.validate`,summary:`Valida uma receita sem gerar nem ativar.`,inputSchema:{description:`Receita candidata.`,fields:[{name:`recipe`,type:`object`,required:!0,description:`AssetRecipe.`}]},execute:e=>{let t=C(e).recipe,n=Ze(t)?_(t.generatorId):void 0;if(!n)return va(`recipe.validate`,[ya(`recipe.generatorId`,`A receita não indica uma família implementada.`,`Preencha generatorId, ex.: "ground.car".`)]);let r=n.validateRecipe(t);return r.isValid?_a(`recipe.validate`,{valid:!0},r.diagnostics):va(`recipe.validate`,r.diagnostics)}}),S.register({name:`recipe.patch`,summary:`Altera semente, estilo, LOD, travas ou parâmetros da receita ativa (transacional, com undo).`,inputSchema:{description:`Campos parciais.`,fields:[{name:`seed`,type:`string`,required:!1,description:`Nova semente.`},{name:`style`,type:`string`,required:!1,description:`ID de estilo implementado.`},{name:`lod`,type:`number`,required:!1,description:`0, 1 ou 2.`},{name:`lockedParameters`,type:`array`,required:!1,description:`Chaves travadas para randomização.`},{name:`parameters`,type:`object`,required:!1,description:`Valores parciais por chave com namespace.`}]},execute:e=>{let t=C(e),n=t.parameters;return n!==void 0&&!Ze(n)?va(`recipe.patch`,[ya(`parameters`,`"parameters" precisa ser um objeto chave → valor.`,`Ex.: { "car.lengthMeters": 3.9 }.`)]):y(`recipe.patch`,{...i,...t.seed===void 0?{}:{seed:t.seed},...t.style===void 0?{}:{style:t.style},...t.lod===void 0?{}:{lod:t.lod},...t.lockedParameters===void 0?{}:{lockedParameters:t.lockedParameters},parameters:{...i.parameters,...n??{}}})}}),S.register({name:`part.listChoices`,summary:`Lista os cards de uma escolha de parte (valor, rótulo, descrição, ícone e se está selecionado).`,inputSchema:{description:`Chave do parâmetro de parte.`,fields:[{name:`key`,type:`string`,required:!0,description:`Ex.: wheels.rimStyle.`}]},execute:e=>{let t=x(C(e).key);if(!t||t.type!==`part`)return va(`part.listChoices`,[ya(`key`,`A chave informada não é uma escolha de parte desta família.`,`Use family.describe e filtre type = "part".`)]);let n=i.parameters[t.key];return _a(`part.listChoices`,{key:t.key,label:t.label,previewTags:t.previewTags,previewView:t.previewView,choices:(ba(t,i.parameters)??[]).map(e=>({...e,selected:e.value===n}))})}}),S.register({name:`part.select`,summary:`Seleciona um card de parte (mesmo efeito do clique na UI).`,inputSchema:{description:`Chave e valor.`,fields:[{name:`key`,type:`string`,required:!0,description:`Chave do parâmetro de parte.`},{name:`value`,type:`string`,required:!0,description:`Valor de um dos cards.`}]},execute:e=>{let t=C(e),n=x(t.key);return!n||n.type!==`part`?va(`part.select`,[ya(`key`,`A chave informada não é uma escolha de parte desta família.`,`Use family.describe e filtre type = "part".`)]):n.choices.some(e=>e.value===t.value)?y(`part.select`,{...i,parameters:{...i.parameters,[n.key]:t.value}}):va(`part.select`,[{code:`PART_CHOICE_UNKNOWN`,severity:`error`,path:`parameters.${n.key}`,message:`"${String(t.value)}" não é um card de "${n.label}".`,hint:`Escolha um de: ${n.choices.map(e=>e.value).join(`, `)}.`}])}});let w=(e,t)=>{let n=b(),r=`${e.key.split(`.`)[0]??``}.`,a=Object.entries(i.parameters).filter(([e])=>e.startsWith(r)||e.startsWith(`base.`));return Sa(JSON.stringify([n.id,n.version,i.style,e.key,t,a]))};S.register({name:`part.previewKey`,summary:`Chave de cache da miniatura de um card, sem gerar geometria.`,inputSchema:{description:`Chave e valor do card.`,fields:[{name:`key`,type:`string`,required:!0,description:`Chave do parâmetro de parte.`},{name:`value`,type:`string`,required:!0,description:`Valor do card.`}]},execute:e=>{let t=C(e),n=x(t.key);return!n||n.type!==`part`||!n.choices.some(e=>e.value===t.value)?va(`part.previewKey`,[ya(`key`,`Chave ou valor de card inválido.`,`Use part.listChoices para obter os valores.`)]):_a(`part.previewKey`,{cacheKey:w(n,t.value)})}}),S.register({name:`part.preview`,summary:`Gera (sem ativar) as peças de um card para miniatura: receita atual com key = value, LOD 1.`,inputSchema:{description:`Chave e valor do card.`,fields:[{name:`key`,type:`string`,required:!0,description:`Chave do parâmetro de parte.`},{name:`value`,type:`string`,required:!0,description:`Valor do card.`}]},execute:e=>{let t=C(e),n=x(t.key);if(!n||n.type!==`part`||!n.choices.some(e=>e.value===t.value))return va(`part.preview`,[ya(`key`,`Chave ou valor de card inválido.`,`Use part.listChoices para obter os valores.`)]);let r=b(),a={...i,lod:1,parameters:{...i.parameters,[n.key]:t.value}},o=r.validateRecipe(a);if(!o.normalizedRecipe)return va(`part.preview`,o.diagnostics);let s=r.generate(o.normalizedRecipe).parts.filter(e=>e.tags.some(e=>n.previewTags.includes(e))),c=w(n,t.value);return _a(`part.preview`,{key:n.key,value:t.value,cacheKey:c,view:n.previewView,parts:s})}}),S.register({name:`recipe.randomize`,summary:`Sorteia parâmetros respeitando travas; opcionalmente só um grupo ou só uma camada (owner).`,inputSchema:{description:`Opções de randomização.`,fields:[{name:`seed`,type:`string`,required:!1,description:`Semente explícita; se omitida, deriva a próxima.`},{name:`group`,type:`string`,required:!1,description:`Grupo de parâmetros.`},{name:`owner`,type:`string`,required:!1,description:`Camada: base, wheel-set, lights, glazing, powertrain ou a família.`}]},execute:e=>{let t=C(e),n=t.group;if(n!==void 0&&!Ve.some(e=>e.id===n))return va(`recipe.randomize`,[ya(`group`,`Grupo "${String(n)}" não existe.`,`Use um id de family.describe → groups.`)]);let r=t.owner;if(r!==void 0&&!b().schema.some(e=>e.owner===r))return va(`recipe.randomize`,[ya(`owner`,`Camada "${String(r)}" não existe nesta família.`,`Use base, um módulo de family.describe → modules ou o id da família.`)]);let a=typeof t.seed==`string`?t.seed:s(i.seed,d++),o=b().randomize(i,{seed:a,...n===void 0?{}:{group:n},...typeof r==`string`?{owner:r}:{}});return o.ok?y(`recipe.randomize`,{...i,seed:a,parameters:o.parameters}):va(`recipe.randomize`,o.diagnostics)}}),S.register({name:`recipe.import`,summary:`Importa uma receita JSON (até 1 MiB) e a ativa.`,inputSchema:{description:`Texto JSON.`,fields:[{name:`json`,type:`string`,required:!0,description:`Receita exportada.`}]},execute:e=>{let t=C(e).json;if(typeof t!=`string`)return va(`recipe.import`,[ya(`json`,`Envie o conteúdo do arquivo como texto.`,`Leia o arquivo .json e passe a string em "json".`)]);let n=Be(t);return n.ok?y(`recipe.import`,n.value):va(`recipe.import`,n.diagnostics)}}),S.register({name:`preset.list`,summary:`Lista presets oficiais de uma família.`,inputSchema:{description:`Família opcional.`,fields:[{name:`familyId`,type:`string`,required:!1,description:`Padrão: família ativa.`}]},execute:e=>{let t=C(e).familyId??i.generatorId;return typeof t!=`string`||!_(t)?va(`preset.list`,[ya(`familyId`,`Família desconhecida ou não implementada.`,`Use catalog.list para ver os IDs.`)]):_a(`preset.list`,{presets:la(t)})}}),S.register({name:`preset.apply`,summary:`Aplica um preset oficial (receita padrão + valores do preset).`,inputSchema:{description:`Preset.`,fields:[{name:`presetId`,type:`string`,required:!0,description:`Ex.: car.hot-hatch.`}]},execute:e=>{let t=typeof C(e).presetId==`string`?ua(C(e).presetId):void 0,n=t?_(t.familyId):void 0;if(!t||!n)return va(`preset.apply`,[ya(`presetId`,`Preset desconhecido.`,`Use preset.list para ver os IDs.`)]);let r=n.createDefaultRecipe(i.lod,t.seed);return y(`preset.apply`,{...r,style:t.style,presetId:t.id,parameters:{...r.parameters,...t.parameters}})}}),S.register({name:`preset.preview`,summary:`Gera (sem ativar) as peças de um preset em LOD1 para miniatura, com chave de cache estável.`,inputSchema:{description:`Preset.`,fields:[{name:`presetId`,type:`string`,required:!0,description:`Ex.: car.hot-hatch.`}]},execute:e=>{let t=typeof C(e).presetId==`string`?ua(C(e).presetId):void 0,n=t?_(t.familyId):void 0;if(!t||!n)return va(`preset.preview`,[ya(`presetId`,`Preset desconhecido.`,`Use preset.list para ver os IDs.`)]);let r=n.createDefaultRecipe(1,t.seed),i=n.validateRecipe({...r,style:t.style,presetId:t.id,parameters:{...r.parameters,...t.parameters}});if(!i.normalizedRecipe)return va(`preset.preview`,i.diagnostics);let a=n.generate(i.normalizedRecipe);return _a(`preset.preview`,{presetId:t.id,style:t.style,cacheKey:Sa(JSON.stringify([n.id,n.version,t.id,t.style])),parts:a.parts})}}),S.register({name:`asset.inspect`,summary:`Métricas, dimensões, bounds, eixos e diagnósticos do asset ativo.`,inputSchema:{description:`Sem entrada.`,fields:[]},execute:()=>_a(`asset.inspect`,{metrics:a.metrics,dimensions:a.metadata.dimensions,bounds:a.metadata.bounds,axes:a.metadata.axes,pivotMode:a.metadata.pivotMode,modules:a.metadata.modules,triangleBudget:a.metadata.triangleBudget,diagnostics:o})}),S.register({name:`asset.getParts`,summary:`Resumo das peças (id, dono, tags, material, bounds, triângulos), com filtro opcional por tag.`,inputSchema:{description:`Filtro.`,fields:[{name:`tag`,type:`string`,required:!1,description:`Ex.: wheel.`}]},execute:e=>{let t=C(e).tag;return t!==void 0&&typeof t!=`string`?va(`asset.getParts`,[ya(`tag`,`A tag precisa ser texto.`,`Ex.: "wheel".`)]):_a(`asset.getParts`,{parts:a.parts.filter(e=>t===void 0||e.tags.includes(t)).map(e=>({partId:e.partId,label:e.label,ownerModule:e.ownerModule,tags:e.tags,materialSlot:e.materialSlot,preset:e.material.preset,origin:e.transform.position,bounds:e.bounds,triangles:e.mesh.indices.length/3}))})}}),S.register({name:`asset.getPivots`,summary:`Pivôs nomeados de partes móveis, com filtro opcional por papel (role).`,inputSchema:{description:`Filtro.`,fields:[{name:`role`,type:`string`,required:!1,description:`Ex.: wheel-spin.`}]},execute:e=>{let t=C(e).role;return t!==void 0&&typeof t!=`string`?va(`asset.getPivots`,[ya(`role`,`O papel precisa ser texto.`,`Ex.: "wheel-steer".`)]):_a(`asset.getPivots`,{pivots:a.metadata.pivots.filter(e=>t===void 0||e.role===t)})}}),S.register({name:`asset.getSockets`,summary:`Sockets oferecidos pela família aos módulos, com ocupação.`,inputSchema:{description:`Filtro.`,fields:[{name:`kind`,type:`string`,required:!1,description:`axle, lamp, aperture, exhaust ou charge-port.`}]},execute:e=>{let t=C(e).kind;return t!==void 0&&typeof t!=`string`?va(`asset.getSockets`,[ya(`kind`,`O tipo precisa ser texto.`,`Ex.: "lamp".`)]):_a(`asset.getSockets`,{sockets:a.metadata.sockets.filter(e=>t===void 0||e.kind===t)})}}),S.register({name:`asset.export`,summary:`Exporta o asset ativo em GLB (com texturas assadas) ou a receita em JSON.`,inputSchema:{description:`Formato e nome.`,fields:[{name:`format`,type:`string`,required:!0,description:`glb ou json.`},{name:`baseName`,type:`string`,required:!1,description:`Nome do arquivo sem extensão.`}]},execute:e=>{let t=C(e),n=typeof t.baseName==`string`&&/^[\w.-]{1,64}$/.test(t.baseName)?t.baseName:`${i.generatorId}-${i.seed}`.replace(/[^\w.-]/g,`_`);return t.format===`glb`?_a(`asset.export`,{filename:`${n}.glb`,mimeType:`model/gltf-binary`,bytes:Ie(a),text:null}):t.format===`json`?_a(`asset.export`,{filename:`${n}.json`,mimeType:`application/json`,bytes:null,text:ze(i)}):va(`asset.export`,[ya(`format`,`Formato "${String(t.format)}" não suportado.`,`Use "glb" ou "json".`)])}}),S.register({name:`session.setViewport`,summary:`Altera configurações de exibição (grade, wireframe, giro automático, overlays, fundo, painel 3D). Não entra no histórico nem na receita.`,inputSchema:{description:`Objeto parcial em "viewport".`,fields:[{name:`viewport`,type:`object`,required:!0,description:`Ex.: { showGrid: false, background: "studio-dark" }.`}]},execute:e=>{let t=C(e).viewport;if(!Ze(t))return va(`session.setViewport`,[ya(`viewport`,`Envie "viewport" como objeto com as configurações a mudar.`,`Ex.: { "viewport": { "showGrid": false } }.`)]);let n=ha(l,t);return typeof n==`string`?va(`session.setViewport`,[ya(`viewport`,n,`Use session.getState para ver as configurações válidas.`)]):(l=n,g(),_a(`session.setViewport`,{viewport:l}))}});let T=()=>({pose:u,pivots:a.metadata.pivots.filter(e=>e.role!==`wheel-spin`).map(({id:e,label:t,role:n,kind:r,limits:i})=>({id:e,label:t,role:n,kind:r,limits:i,value:u.pivots[e]??0})),lights:a.metadata.lightChannels.map(({id:e,label:t,blinks:n,defaultOn:r})=>({id:e,label:t,blinks:n,on:u.lights[e]??r})),animations:a.metadata.animations.map(({name:e,label:t,loop:n})=>({name:e,label:t,loop:n}))});S.register({name:`pose.get`,summary:`Pose atual (aberturas, esterço, luzes, giro das rodas) com os pivôs, canais de luz e clipes disponíveis.`,inputSchema:{description:`Sem entrada.`,fields:[]},execute:()=>_a(`pose.get`,T())}),S.register({name:`pose.set`,summary:`Altera parte da pose: graus/metros por pivô, luzes acesas e giro das rodas. Não muda a receita nem o histórico.`,inputSchema:{description:`Objeto parcial em "pose".`,fields:[{name:`pose`,type:`object`,required:!0,description:`Ex.: { pivots: { "door.front.left": 60 }, lights: { "low-beam": true }, wheelsSpinning: true }.`}]},execute:e=>{let t=aa(u,C(e).pose,a.metadata);return t.errors.length>0?va(`pose.set`,t.errors):(u=t.pose,g(),_a(`pose.set`,T()))}}),S.register({name:`pose.reset`,summary:`Fecha tudo, centraliza a direção, volta as luzes ao padrão e para as rodas.`,inputSchema:{description:`Sem entrada.`,fields:[]},execute:()=>(u=ta,g(),_a(`pose.reset`,T()))}),S.register({name:`session.resetParameters`,summary:`Restaura os parâmetros destravados para o padrão da família, mantendo semente, estilo e LOD.`,inputSchema:{description:`Sem entrada.`,fields:[]},execute:()=>{let e=b(),t=e.createDefaultRecipe(i.lod,i.seed).parameters,n=Object.fromEntries(e.schema.map(e=>[e.key,i.lockedParameters.includes(e.key)?i.parameters[e.key]:t[e.key]]));return y(`session.resetParameters`,{...i,presetId:void 0,parameters:n})}}),S.register({name:`session.getState`,summary:`Receita ativa, revisão e disponibilidade de undo/redo.`,inputSchema:{description:`Sem entrada.`,fields:[]},execute:()=>_a(`session.getState`,{revision:c,recipe:i,viewport:l,canUndo:f.length>0,canRedo:p.length>0})});let E=(e,t,n)=>{let r=t.pop();if(!r)return va(e,[{code:`HISTORY_EMPTY`,severity:`error`,path:`history`,message:e===`session.undo`?`Não há alteração para desfazer.`:`Não há alteração para refazer.`,hint:`Faça uma alteração antes de usar o histórico.`}]);n.push(i);let a=v(r,!1);return a?va(e,a):_a(e,h())};S.register({name:`session.undo`,summary:`Desfaz a última alteração de receita.`,inputSchema:{description:`Sem entrada.`,fields:[]},execute:()=>E(`session.undo`,f,p)}),S.register({name:`session.redo`,summary:`Refaz a última alteração desfeita.`,inputSchema:{description:`Sem entrada.`,fields:[]},execute:()=>E(`session.redo`,p,f)});let O=new Set;return{registry:{register:e=>S.register(e),list:()=>S.list(),has:e=>S.has(e),dispatch(e,t){let n=S.dispatch(e,t);for(let e of O)e(n);return n}},generators:t,getSnapshot:h,onCommandResult(e){return O.add(e),()=>O.delete(e)},subscribe(e){return m.add(e),()=>m.delete(e)}}}var wa={xmlns:`http://www.w3.org/2000/svg`,width:24,height:24,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":2,"stroke-linecap":`round`,"stroke-linejoin":`round`},Ta=([e,t,n])=>{let r=document.createElementNS(`http://www.w3.org/2000/svg`,e);return Object.keys(t).forEach(e=>{r.setAttribute(e,String(t[e]))}),n?.length&&n.forEach(e=>{let t=Ta(e);r.appendChild(t)}),r},Ea=(e,t={})=>Ta([`svg`,{...wa,...t},e]),Da=[[`path`,{d:`M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z`}],[`path`,{d:`m3.3 7 8.7 5 8.7-5`}],[`path`,{d:`M12 22V12`}]],Oa=[[`path`,{d:`M20 6 9 17l-5-5`}]],ka=[[`path`,{d:`m6 9 6 6 6-6`}]],Aa=[[`path`,{d:`m9 18 6-6-6-6`}]],ja=[[`circle`,{cx:`12`,cy:`12`,r:`10`}],[`path`,{d:`M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5`}],[`path`,{d:`M12 17h.01`}]],Ma=[[`rect`,{width:`14`,height:`14`,x:`8`,y:`8`,rx:`2`,ry:`2`}],[`path`,{d:`M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2`}]],Na=[[`path`,{d:`M12 15V3`}],[`path`,{d:`M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4`}],[`path`,{d:`m7 10 5 5 5-5`}]],Pa=[[`path`,{d:`M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49`}],[`path`,{d:`M14.084 14.158a3 3 0 0 1-4.242-4.242`}],[`path`,{d:`M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143`}],[`path`,{d:`m2 2 20 20`}]],Fa=[[`path`,{d:`M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0`}],[`circle`,{cx:`12`,cy:`12`,r:`3`}]],Ia=[[`path`,{d:`M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z`}],[`path`,{d:`M14 2v5a1 1 0 0 0 1 1h5`}],[`path`,{d:`M10 12.5 8 15l2 2.5`}],[`path`,{d:`m14 12.5 2 2.5-2 2.5`}]],La=[[`circle`,{cx:`12`,cy:`12`,r:`3`}],[`path`,{d:`M3 7V5a2 2 0 0 1 2-2h2`}],[`path`,{d:`M17 3h2a2 2 0 0 1 2 2v2`}],[`path`,{d:`M21 17v2a2 2 0 0 1-2 2h-2`}],[`path`,{d:`M7 21H5a2 2 0 0 1-2-2v-2`}]],Ra=[[`path`,{d:`m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2`}]],za=[[`rect`,{width:`18`,height:`18`,x:`3`,y:`3`,rx:`2`}],[`path`,{d:`M3 9h18`}],[`path`,{d:`M3 15h18`}],[`path`,{d:`M9 3v18`}],[`path`,{d:`M15 3v18`}]],Ba=[[`path`,{d:`M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z`}],[`path`,{d:`M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12`}],[`path`,{d:`M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17`}]],Va=[[`rect`,{width:`18`,height:`11`,x:`3`,y:`11`,rx:`2`,ry:`2`}],[`path`,{d:`M7 11V7a5 5 0 0 1 9.9-1`}]],Ha=[[`rect`,{width:`18`,height:`11`,x:`3`,y:`11`,rx:`2`,ry:`2`}],[`path`,{d:`M7 11V7a5 5 0 0 1 10 0v4`}]],Ua=[[`path`,{d:`M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401`}]],Wa=[[`path`,{d:`M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z`}],[`circle`,{cx:`13.5`,cy:`6.5`,r:`.5`,fill:`currentColor`}],[`circle`,{cx:`17.5`,cy:`10.5`,r:`.5`,fill:`currentColor`}],[`circle`,{cx:`6.5`,cy:`12.5`,r:`.5`,fill:`currentColor`}],[`circle`,{cx:`8.5`,cy:`7.5`,r:`.5`,fill:`currentColor`}]],Ga=[[`path`,{d:`M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z`}]],Ka=[[`path`,{d:`m15 14 5-5-5-5`}],[`path`,{d:`M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13`}]],qa=[[`path`,{d:`M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8`}],[`path`,{d:`M3 3v5h5`}]],Ja=[[`path`,{d:`M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8`}],[`path`,{d:`M21 3v5h-5`}]],Ya=[[`path`,{d:`M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z`}],[`path`,{d:`m14.5 12.5 2-2`}],[`path`,{d:`m11.5 9.5 2-2`}],[`path`,{d:`m8.5 6.5 2-2`}],[`path`,{d:`m17.5 15.5 2-2`}]],Xa=[[`path`,{d:`m18 14 4 4-4 4`}],[`path`,{d:`m18 2 4 4-4 4`}],[`path`,{d:`M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22`}],[`path`,{d:`M2 6h1.972a4 4 0 0 1 3.6 2.2`}],[`path`,{d:`M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45`}]],Za=[[`path`,{d:`M10 5H3`}],[`path`,{d:`M12 19H3`}],[`path`,{d:`M14 3v4`}],[`path`,{d:`M16 17v4`}],[`path`,{d:`M21 12h-9`}],[`path`,{d:`M21 19h-5`}],[`path`,{d:`M21 5h-7`}],[`path`,{d:`M8 10v4`}],[`path`,{d:`M8 12H3`}]],Qa=[[`path`,{d:`M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z`}],[`path`,{d:`M20 2v4`}],[`path`,{d:`M22 4h-4`}],[`circle`,{cx:`4`,cy:`20`,r:`2`}]],$a=[[`circle`,{cx:`12`,cy:`12`,r:`4`}],[`path`,{d:`M12 2v2`}],[`path`,{d:`M12 20v2`}],[`path`,{d:`m4.93 4.93 1.41 1.41`}],[`path`,{d:`m17.66 17.66 1.41 1.41`}],[`path`,{d:`M2 12h2`}],[`path`,{d:`M20 12h2`}],[`path`,{d:`m6.34 17.66-1.41 1.41`}],[`path`,{d:`m19.07 4.93-1.41 1.41`}]],eo=[[`path`,{d:`m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3`}],[`path`,{d:`M12 9v4`}],[`path`,{d:`M12 17h.01`}]],to=[[`path`,{d:`M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z`}]],no=[[`path`,{d:`M9 14 4 9l5-5`}],[`path`,{d:`M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11`}]],ro=[[`path`,{d:`M12 3v12`}],[`path`,{d:`m17 8-5-5-5 5`}],[`path`,{d:`M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4`}]],io=[[`path`,{d:`M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z`}]],ao=[[`path`,{d:`M18 6 6 18`}],[`path`,{d:`m6 6 12 12`}]],oo=[[`circle`,{cx:`11`,cy:`11`,r:`8`}],[`line`,{x1:`21`,x2:`16.65`,y1:`21`,y2:`16.65`}],[`line`,{x1:`11`,x2:`11`,y1:`8`,y2:`14`}],[`line`,{x1:`8`,x2:`14`,y1:`11`,y2:`11`}]],so=[[`circle`,{cx:`11`,cy:`11`,r:`8`}],[`line`,{x1:`21`,x2:`16.65`,y1:`21`,y2:`16.65`}],[`line`,{x1:`8`,x2:`14`,y1:`11`,y2:`11`}]],co={LEFT:0,MIDDLE:1,RIGHT:2,ROTATE:0,DOLLY:1,PAN:2},lo={ROTATE:0,PAN:1,DOLLY_PAN:2,DOLLY_ROTATE:3},uo=1e3,fo=1001,po=1002,mo=1003,ho=1004,go=1005,_o=1006,vo=1007,yo=1008,bo=1009,xo=1010,So=1011,Co=1012,wo=1013,To=1014,Eo=1015,Do=1016,Oo=1017,ko=1018,Ao=1020,jo=35902,Mo=35899,No=1021,Po=1022,Fo=1023,Io=1026,Lo=1027,Ro=1028,zo=1029,Bo=1030,Vo=1031,Ho=1033,Uo=33776,Wo=33777,Go=33778,Ko=33779,qo=35840,Jo=35841,Yo=35842,Xo=35843,Zo=36196,Qo=37492,$o=37496,es=37488,ts=37489,ns=37490,rs=37491,is=37808,as=37809,os=37810,ss=37811,cs=37812,ls=37813,us=37814,ds=37815,fs=37816,ps=37817,ms=37818,hs=37819,gs=37820,_s=37821,vs=36492,ys=36494,bs=36495,xs=36283,Ss=36284,Cs=36285,ws=36286,Ts=2300,Es=2301,Ds=2302,Os=2303,ks=2400,As=2401,js=2402,Ms=3200,Ns=`srgb`,Ps=`srgb-linear`,Fs=`linear`,Is=`srgb`,Ls=7680,Rs=35044,zs=2e3;function Bs(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function Vs(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function Hs(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function Us(){let e=Hs(`canvas`);return e.style.display=`block`,e}var Ws={};function Gs(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function Ks(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function G(...e){e=Ks(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function K(...e){e=Ks(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function qs(...e){let t=e.join(` `);t in Ws||(Ws[t]=!0,G(...e))}function Js(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var Ys={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},Xs=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},Zs=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),Qs=1234567,$s=Math.PI/180,ec=180/Math.PI;function tc(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(Zs[e&255]+Zs[e>>8&255]+Zs[e>>16&255]+Zs[e>>24&255]+`-`+Zs[t&255]+Zs[t>>8&255]+`-`+Zs[t>>16&15|64]+Zs[t>>24&255]+`-`+Zs[n&63|128]+Zs[n>>8&255]+`-`+Zs[n>>16&255]+Zs[n>>24&255]+Zs[r&255]+Zs[r>>8&255]+Zs[r>>16&255]+Zs[r>>24&255]).toLowerCase()}function nc(e,t,n){return Math.max(t,Math.min(n,e))}function rc(e,t){return(e%t+t)%t}function ic(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)}function ac(e,t,n){return e===t?0:(n-e)/(t-e)}function oc(e,t,n){return(1-n)*e+n*t}function sc(e,t,n,r){return oc(e,t,1-Math.exp(-n*r))}function cc(e,t=1){return t-Math.abs(rc(e,t*2)-t)}function lc(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*(3-2*e))}function uc(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*e*(e*(e*6-15)+10))}function dc(e,t){return e+Math.floor(Math.random()*(t-e+1))}function fc(e,t){return e+Math.random()*(t-e)}function pc(e){return e*(.5-Math.random())}function mc(e){e!==void 0&&(Qs=e);let t=Qs+=0x6d2b79f5;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function hc(e){return e*$s}function gc(e){return e*ec}function _c(e){return e>0&&Number.isInteger(e)&&2**Math.round(Math.log2(e))===e}function vc(e){return 2**Math.ceil(Math.log(e)/Math.LN2)}function yc(e){return 2**Math.floor(Math.log(e)/Math.LN2)}function bc(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:G(`MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}}function xc(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Sc(e,t){if(t.constructor===Float32Array)return e;let n=xc(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function Cc(e,t){if(t.constructor===Float32Array)return e;let n=xc(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var wc={DEG2RAD:$s,RAD2DEG:ec,generateUUID:tc,clamp:nc,euclideanModulo:rc,mapLinear:ic,inverseLerp:ac,lerp:oc,damp:sc,pingpong:cc,smoothstep:lc,smootherstep:uc,randInt:dc,randFloat:fc,randFloatSpread:pc,seededRandom:mc,degToRad:hc,radToDeg:gc,isPowerOfTwo:_c,ceilPowerOfTwo:vc,floorPowerOfTwo:yc,setQuaternionFromProperEuler:bc,normalize:Cc,denormalize:Sc},q=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=nc(this.x,e.x,t.x),this.y=nc(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=nc(this.x,e,t),this.y=nc(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(nc(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(nc(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Tc=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:G(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(nc(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},J=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Dc.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Dc.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=nc(this.x,e.x,t.x),this.y=nc(this.y,e.y,t.y),this.z=nc(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=nc(this.x,e,t),this.y=nc(this.y,e,t),this.z=nc(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(nc(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Ec.copy(this).projectOnVector(e),this.sub(Ec)}reflect(e){return this.sub(Ec.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(nc(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Ec=new J,Dc=new Tc,Y=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return qs(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(Oc.makeScale(e,t)),this}rotate(e){return qs(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(Oc.makeRotation(-e)),this}translate(e,t){return qs(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(Oc.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Oc=new Y,kc=new Y().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Ac=new Y().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function jc(){let e={enabled:!0,workingColorSpace:Ps,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=Nc(e.r),e.g=Nc(e.g),e.b=Nc(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=Pc(e.r),e.g=Pc(e.g),e.b=Pc(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?Fs:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[Ps]:{primaries:t,whitePoint:r,transfer:Fs,toXYZ:kc,fromXYZ:Ac,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:Ns},outputColorSpaceConfig:{drawingBufferColorSpace:Ns}},[Ns]:{primaries:t,whitePoint:r,transfer:Is,toXYZ:kc,fromXYZ:Ac,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:Ns}}}),e}var Mc=jc();function Nc(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function Pc(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var Fc,Ic=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Fc===void 0&&(Fc=Hs(`canvas`)),Fc.width=e.width,Fc.height=e.height;let t=Fc.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=Fc}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=Hs(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=Nc(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(Nc(t[e]/255)*255):t[e]=Nc(t[e]);return{data:t,width:e.width,height:e.height}}return G(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},Lc=0,Rc=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Lc++}),this.uuid=tc(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(zc(r[t].image)):e.push(zc(r[t]))}else e=zc(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function zc(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?Ic.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(G(`Texture: Unable to serialize Texture.`),{})}var Bc=0,Vc=new J,Hc=class e extends Xs{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=fo,i=fo,a=_o,o=yo,s=Fo,c=bo,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Bc++}),this.uuid=tc(),this.name=``,this.source=new Rc(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new q(0,0),this.repeat=new q(1,1),this.center=new q(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Y,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Vc).x}get height(){return this.source.getSize(Vc).y}get depth(){return this.source.getSize(Vc).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){G(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?G(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case uo:e.x-=Math.floor(e.x);break;case fo:e.x=e.x<0?0:1;break;case po:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case uo:e.y-=Math.floor(e.y);break;case fo:e.y=e.y<0?0:1;break;case po:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Hc.DEFAULT_IMAGE=null,Hc.DEFAULT_MAPPING=300,Hc.DEFAULT_ANISOTROPY=1;var Uc=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,r=.707106781,i=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(n=.707106781,r=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=nc(this.x,e.x,t.x),this.y=nc(this.y,e.y,t.y),this.z=nc(this.z,e.z,t.z),this.w=nc(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=nc(this.x,e,t),this.y=nc(this.y,e,t),this.z=nc(this.z,e,t),this.w=nc(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(nc(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Wc=class extends Xs{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:_o,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Uc(0,0,e,t),this.scissorTest=!1,this.viewport=new Uc(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new Hc({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:_o,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=n,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new Rc(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},Gc=class extends Wc{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},Kc=class extends Hc{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=mo,this.minFilter=mo,this.wrapR=fo,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},qc=class extends Hc{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=mo,this.minFilter=mo,this.wrapR=fo,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},Jc=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/Yc.setFromMatrixColumn(e,0).length(),i=1/Yc.setFromMatrixColumn(e,1).length(),a=1/Yc.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Zc,e,Qc)}lookAt(e,t,n){let r=this.elements;return tl.subVectors(e,t),tl.lengthSq()===0&&(tl.z=1),tl.normalize(),$c.crossVectors(n,tl),$c.lengthSq()===0&&(Math.abs(n.z)===1?tl.x+=1e-4:tl.z+=1e-4,tl.normalize(),$c.crossVectors(n,tl)),$c.normalize(),el.crossVectors(tl,$c),r[0]=$c.x,r[4]=el.x,r[8]=tl.x,r[1]=$c.y,r[5]=el.y,r[9]=tl.y,r[2]=$c.z,r[6]=el.z,r[10]=tl.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],M=r[14],N=r[3],P=r[7],ee=r[11],F=r[15];return i[0]=a*x+o*T+s*k+c*N,i[4]=a*S+o*E+s*A+c*P,i[8]=a*C+o*D+s*j+c*ee,i[12]=a*w+o*O+s*M+c*F,i[1]=l*x+u*T+d*k+f*N,i[5]=l*S+u*E+d*A+f*P,i[9]=l*C+u*D+d*j+f*ee,i[13]=l*w+u*O+d*M+f*F,i[2]=p*x+m*T+h*k+g*N,i[6]=p*S+m*E+h*A+g*P,i[10]=p*C+m*D+h*j+g*ee,i[14]=p*w+m*O+h*M+g*F,i[3]=_*x+v*T+y*k+b*N,i[7]=_*S+v*E+y*A+b*P,i[11]=_*C+v*D+y*j+b*ee,i[15]=_*w+v*O+y*M+b*F,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=Yc.set(r[0],r[1],r[2]).length(),o=Yc.set(r[4],r[5],r[6]).length(),s=Yc.set(r[8],r[9],r[10]).length();i<0&&(a=-a),Xc.copy(this);let c=1/a,l=1/o,u=1/s;return Xc.elements[0]*=c,Xc.elements[1]*=c,Xc.elements[2]*=c,Xc.elements[4]*=l,Xc.elements[5]*=l,Xc.elements[6]*=l,Xc.elements[8]*=u,Xc.elements[9]*=u,Xc.elements[10]*=u,t.setFromRotationMatrix(Xc),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=zs,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=zs,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Yc=new J,Xc=new Jc,Zc=new J(0,0,0),Qc=new J(1,1,1),$c=new J,el=new J,tl=new J,nl=new Jc,rl=new Tc,il=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(nc(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-nc(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(nc(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-nc(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(nc(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-nc(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:G(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return nl.makeRotationFromQuaternion(e),this.setFromRotationMatrix(nl,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return rl.setFromEuler(this),this.setFromQuaternion(rl,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};il.DEFAULT_ORDER=`XYZ`;var al=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},ol=0,sl=new J,cl=new Tc,ll=new Jc,ul=new J,dl=new J,fl=new J,pl=new Tc,ml=new J(1,0,0),hl=new J(0,1,0),gl=new J(0,0,1),_l={type:`added`},vl={type:`removed`},yl={type:`childadded`,child:null},bl={type:`childremoved`,child:null},xl=class e extends Xs{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ol++}),this.uuid=tc(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new J,n=new il,r=new Tc,i=new J(1,1,1);function a(){r.setFromEuler(n,!1)}function o(){n.setFromQuaternion(r,void 0,!1)}n._onChange(a),r._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new Jc},normalMatrix:{value:new Y}}),this.matrix=new Jc,this.matrixWorld=new Jc,this.matrixAutoUpdate=e.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new al,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return cl.setFromAxisAngle(e,t),this.quaternion.multiply(cl),this}rotateOnWorldAxis(e,t){return cl.setFromAxisAngle(e,t),this.quaternion.premultiply(cl),this}rotateX(e){return this.rotateOnAxis(ml,e)}rotateY(e){return this.rotateOnAxis(hl,e)}rotateZ(e){return this.rotateOnAxis(gl,e)}translateOnAxis(e,t){return sl.copy(e).applyQuaternion(this.quaternion),this.position.add(sl.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(ml,e)}translateY(e){return this.translateOnAxis(hl,e)}translateZ(e){return this.translateOnAxis(gl,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(ll.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?ul.copy(e):ul.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),dl.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ll.lookAt(dl,ul,this.up):ll.lookAt(ul,dl,this.up),this.quaternion.setFromRotationMatrix(ll),r&&(ll.extractRotation(r.matrixWorld),cl.setFromRotationMatrix(ll),this.quaternion.premultiply(cl.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(K(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(_l),yl.child=e,this.dispatchEvent(yl),yl.child=null):K(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(vl),bl.child=e,this.dispatchEvent(bl),bl.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),ll.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),ll.multiply(e.parent.matrixWorld)),e.applyMatrix4(ll),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(_l),yl.child=e,this.dispatchEvent(yl),yl.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(dl,e,fl),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(dl,pl,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}};xl.DEFAULT_UP=new J(0,1,0),xl.DEFAULT_MATRIX_AUTO_UPDATE=!0,xl.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Sl=class extends xl{constructor(){super(),this.isGroup=!0,this.type=`Group`}},Cl={type:`move`},wl=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Sl,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Sl,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new J,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new J),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Sl,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new J,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new J,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n),i!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,n),r===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Cl)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new Sl;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},Tl={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},El={h:0,s:0,l:0},Dl={h:0,s:0,l:0};function Ol(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var X=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Ns){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Mc.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=Mc.workingColorSpace){return this.r=e,this.g=t,this.b=n,Mc.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=Mc.workingColorSpace){if(e=rc(e,1),t=nc(t,0,1),n=nc(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=Ol(i,r,e+1/3),this.g=Ol(i,r,e),this.b=Ol(i,r,e-1/3)}return Mc.colorSpaceToWorking(this,r),this}setStyle(e,t=Ns){function n(t){t!==void 0&&parseFloat(t)<1&&G(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:G(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);G(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Ns){let n=Tl[e.toLowerCase()];return n===void 0?G(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Nc(e.r),this.g=Nc(e.g),this.b=Nc(e.b),this}copyLinearToSRGB(e){return this.r=Pc(e.r),this.g=Pc(e.g),this.b=Pc(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Ns){return Mc.workingToColorSpace(kl.copy(this),e),Math.round(nc(kl.r*255,0,255))*65536+Math.round(nc(kl.g*255,0,255))*256+Math.round(nc(kl.b*255,0,255))}getHexString(e=Ns){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Mc.workingColorSpace){Mc.workingToColorSpace(kl.copy(this),t);let n=kl.r,r=kl.g,i=kl.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)s=0,c=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=Mc.workingColorSpace){return Mc.workingToColorSpace(kl.copy(this),t),e.r=kl.r,e.g=kl.g,e.b=kl.b,e}getStyle(e=Ns){Mc.workingToColorSpace(kl.copy(this),e);let t=kl.r,n=kl.g,r=kl.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(El),this.setHSL(El.h+e,El.s+t,El.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(El),e.getHSL(Dl);let n=oc(El.h,Dl.h,t),r=oc(El.s,Dl.s,t),i=oc(El.l,Dl.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},kl=new X;X.NAMES=Tl;var Al=class e{constructor(e,t=1,n=1e3){this.isFog=!0,this.name=``,this.color=new X(e),this.near=t,this.far=n}clone(){return new e(this.color,this.near,this.far)}toJSON(){return{type:`Fog`,name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},jl=class extends xl{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new il,this.environmentIntensity=1,this.environmentRotation=new il,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Ml=new J,Nl=new J,Pl=new J,Fl=new J,Il=new J,Ll=new J,Rl=new J,zl=new J,Bl=new J,Vl=new J,Hl=new Uc,Ul=new Uc,Wl=new Uc,Gl=class e{constructor(e=new J,t=new J,n=new J){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),Ml.subVectors(e,t),r.cross(Ml);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){Ml.subVectors(r,t),Nl.subVectors(n,t),Pl.subVectors(e,t);let a=Ml.dot(Ml),o=Ml.dot(Nl),s=Ml.dot(Pl),c=Nl.dot(Nl),l=Nl.dot(Pl),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,Fl)!==null&&Fl.x>=0&&Fl.y>=0&&Fl.x+Fl.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,Fl)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,Fl.x),s.addScaledVector(a,Fl.y),s.addScaledVector(o,Fl.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return Hl.setScalar(0),Ul.setScalar(0),Wl.setScalar(0),Hl.fromBufferAttribute(e,t),Ul.fromBufferAttribute(e,n),Wl.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(Hl,i.x),a.addScaledVector(Ul,i.y),a.addScaledVector(Wl,i.z),a}static isFrontFacing(e,t,n,r){return Ml.subVectors(n,t),Nl.subVectors(e,t),Ml.cross(Nl).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Ml.subVectors(this.c,this.b),Nl.subVectors(this.a,this.b),Ml.cross(Nl).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;Il.subVectors(r,n),Ll.subVectors(i,n),zl.subVectors(e,n);let s=Il.dot(zl),c=Ll.dot(zl);if(s<=0&&c<=0)return t.copy(n);Bl.subVectors(e,r);let l=Il.dot(Bl),u=Ll.dot(Bl);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(Il,a);Vl.subVectors(e,i);let f=Il.dot(Vl),p=Ll.dot(Vl);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(Ll,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return Rl.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(Rl,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(Il,a).addScaledVector(Ll,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Kl=class{constructor(e=new J(1/0,1/0,1/0),t=new J(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Jl.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Jl.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=Jl.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,Jl):Jl.fromBufferAttribute(r,t),Jl.applyMatrix4(e.matrixWorld),this.expandByPoint(Jl);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),Yl.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),Yl.copy(e.boundingBox)),Yl.applyMatrix4(e.matrixWorld),this.union(Yl)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Jl),Jl.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(nu),ru.subVectors(this.max,nu),Xl.subVectors(e.a,nu),Zl.subVectors(e.b,nu),Ql.subVectors(e.c,nu),$l.subVectors(Zl,Xl),eu.subVectors(Ql,Zl),tu.subVectors(Xl,Ql);let t=[0,-$l.z,$l.y,0,-eu.z,eu.y,0,-tu.z,tu.y,$l.z,0,-$l.x,eu.z,0,-eu.x,tu.z,0,-tu.x,-$l.y,$l.x,0,-eu.y,eu.x,0,-tu.y,tu.x,0];return!ou(t,Xl,Zl,Ql,ru)||(t=[1,0,0,0,1,0,0,0,1],!ou(t,Xl,Zl,Ql,ru))?!1:(iu.crossVectors($l,eu),t=[iu.x,iu.y,iu.z],ou(t,Xl,Zl,Ql,ru))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Jl).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Jl).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(ql[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ql[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ql[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ql[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ql[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ql[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ql[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ql[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ql)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},ql=[new J,new J,new J,new J,new J,new J,new J,new J],Jl=new J,Yl=new Kl,Xl=new J,Zl=new J,Ql=new J,$l=new J,eu=new J,tu=new J,nu=new J,ru=new J,iu=new J,au=new J;function ou(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){au.fromArray(e,a);let o=i.x*Math.abs(au.x)+i.y*Math.abs(au.y)+i.z*Math.abs(au.z),s=t.dot(au),c=n.dot(au),l=r.dot(au);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var su=new J,cu=new q,lu=0,uu=class extends Xs{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:lu++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=Rs,this.updateRanges=[],this.gpuType=Eo,this.version=0,this._normalizationScale=e===void 0?void 0:xc(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)cu.fromBufferAttribute(this,t),cu.applyMatrix3(e),this.setXY(t,cu.x,cu.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)su.fromBufferAttribute(this,t),su.applyMatrix3(e),this.setXYZ(t,su.x,su.y,su.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)su.fromBufferAttribute(this,t),su.applyMatrix4(e),this.setXYZ(t,su.x,su.y,su.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)su.fromBufferAttribute(this,t),su.applyNormalMatrix(e),this.setXYZ(t,su.x,su.y,su.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)su.fromBufferAttribute(this,t),su.transformDirection(e),this.setXYZ(t,su.x,su.y,su.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?Sc(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?Cc(e,this.array):Math.round(e*t)}},du=class extends uu{constructor(e,t,n){super(new Uint16Array(e),t,n)}},fu=class extends uu{constructor(e,t,n){super(new Uint32Array(e),t,n)}},pu=class extends uu{constructor(e,t,n){super(new Float32Array(e),t,n)}},mu=new Kl,hu=new J,gu=new J,_u=class{constructor(e=new J,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?mu.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;hu.subVectors(e,this.center);let t=hu.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(hu,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(gu.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(hu.copy(e.center).add(gu)),this.expandByPoint(hu.copy(e.center).sub(gu))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},vu=0,yu=new Jc,bu=new xl,xu=new J,Su=new Kl,Cu=new Kl,wu=new J,Tu=class e extends Xs{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:vu++}),this.uuid=tc(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(Bs(e)?fu:du)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new Y().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return yu.makeRotationFromQuaternion(e),this.applyMatrix4(yu),this}rotateX(e){return yu.makeRotationX(e),this.applyMatrix4(yu),this}rotateY(e){return yu.makeRotationY(e),this.applyMatrix4(yu),this}rotateZ(e){return yu.makeRotationZ(e),this.applyMatrix4(yu),this}translate(e,t,n){return yu.makeTranslation(e,t,n),this.applyMatrix4(yu),this}scale(e,t,n){return yu.makeScale(e,t,n),this.applyMatrix4(yu),this}lookAt(e){return bu.lookAt(e),bu.updateMatrix(),this.applyMatrix4(bu.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(xu).negate(),this.translate(xu.x,xu.y,xu.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new pu(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&G(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Kl);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)K(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new J(-1/0,-1/0,-1/0),new J(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];Su.setFromBufferAttribute(n),this.morphTargetsRelative?(wu.addVectors(this.boundingBox.min,Su.min),this.boundingBox.expandByPoint(wu),wu.addVectors(this.boundingBox.max,Su.max),this.boundingBox.expandByPoint(wu)):(this.boundingBox.expandByPoint(Su.min),this.boundingBox.expandByPoint(Su.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&K(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new _u);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)K(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new J,1/0);else if(e){let n=this.boundingSphere.center;if(Su.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];Cu.setFromBufferAttribute(n),this.morphTargetsRelative?(wu.addVectors(Su.min,Cu.min),Su.expandByPoint(wu),wu.addVectors(Su.max,Cu.max),Su.expandByPoint(wu)):(Su.expandByPoint(Cu.min),Su.expandByPoint(Cu.max))}Su.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)wu.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(wu));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)wu.fromBufferAttribute(a,t),o&&(xu.fromBufferAttribute(e,t),wu.add(xu)),r=Math.max(r,n.distanceToSquared(wu))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&K(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){K(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new uu(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new J,s[e]=new J;let l=new J,u=new J,d=new J,f=new q,p=new q,m=new q,h=new J,g=new J;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new J,b=new J,x=new J,S=new J;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new uu(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new J,i=new J,a=new J,o=new J,s=new J,c=new J,l=new J,u=new J;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)wu.fromBufferAttribute(e,t),wu.normalize(),e.setXYZ(t,wu.x,wu.y,wu.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new uu(a,r,i)}if(this.index===null)return G(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},Eu=new J,Du=new J,Ou=new Y,ku=class{constructor(e=new J(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=Eu.subVectors(n,t).cross(Du.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(Eu),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||Ou.getNormalMatrix(e),r=this.coplanarPoint(Eu).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},Au=0,ju=class extends Xs{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Au++}),this.uuid=tc(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new X(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ls,this.stencilZFail=Ls,this.stencilZPass=Ls,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){G(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?G(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new X().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new ku().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new q().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new q().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},Mu=new J,Nu=new J,Pu=new J,Fu=new J,Iu=class{constructor(e=new J,t=new J(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Mu)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=Mu.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Mu.copy(this.origin).addScaledVector(this.direction,t),Mu.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){Nu.copy(e).add(t).multiplyScalar(.5),Pu.copy(t).sub(e).normalize(),Fu.copy(this.origin).sub(Nu);let i=e.distanceTo(t)*.5,a=-this.direction.dot(Pu),o=Fu.dot(this.direction),s=-Fu.dot(Pu),c=Fu.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(Nu).addScaledVector(Pu,d),f}intersectSphere(e,t){if(e.radius<0)return null;Mu.subVectors(e.center,this.origin);let n=Mu.dot(this.direction),r=Mu.dot(Mu)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,Mu)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,j,M,N;if(y>=b&&y>=x?(w=s,D=u,A=p,N=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,j=_,M=v):(S=l,C=c,T=f,E=d,O=h,k=m,j=v,M=_)):b>=x?(w=c,D=d,A=m,N=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,j=v,M=g):(S=s,C=l,T=u,E=f,O=p,k=h,j=g,M=v)):(w=l,D=f,A=h,N=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,j=g,M=_):(S=c,C=s,T=d,E=u,O=m,k=p,j=_,M=g)),w===0)return null;let P=S/w,ee=C/w,F=1/w,I=T-P*D,te=E-ee*D,ne=O-P*A,re=k-ee*A,ie=j-P*N,ae=M-ee*N,oe=ie*re-ae*ne,se=I*ae-te*ie,ce=ne*te-re*I;if(r){if(oe<0||se<0||ce<0)return null}else if((oe<0||se<0||ce<0)&&(oe>0||se>0||ce>0))return null;let le=oe+se+ce;if(le===0)return null;let ue=F*(oe*D+se*A+ce*N);return(le>0?ue<0:ue>0)?null:this.at(ue/le,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Lu=class extends ju{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new X(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new il,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},Ru=new Jc,zu=new Iu,Bu=new _u,Vu=new J,Hu=new J,Uu=new J,Wu=new J,Gu=new J,Ku=new J,qu=new J,Ju=new J,Yu=class extends xl{constructor(e=new Tu,t=new Lu){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){let n=this.geometry,r=n.attributes.position,i=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(i&&o){Ku.set(0,0,0);for(let n=0,r=i.length;n<r;n++){let r=o[n],s=i[n];r!==0&&(Gu.fromBufferAttribute(s,e),a?Ku.addScaledVector(Gu,r):Ku.addScaledVector(Gu.sub(t),r))}t.add(Ku)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Bu.copy(n.boundingSphere),Bu.applyMatrix4(i),zu.copy(e.ray).recast(e.near),Bu.containsPoint(zu.origin)===!1&&(zu.intersectSphere(Bu,Vu)===null||zu.origin.distanceToSquared(Vu)>(e.far-e.near)**2)||(Ru.copy(i).invert(),zu.copy(e.ray).applyMatrix4(Ru),(n.boundingBox===null||zu.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,zu)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);r=Zu(this,p,e,n,c,l,u,a,d,f),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);r=Zu(this,a,e,n,c,l,u,i,s,f),r&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;r=Zu(this,p,e,n,c,l,u,a,s,d),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;r=Zu(this,a,e,n,c,l,u,i,o,d),r&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function Xu(e,t,n,r,i,a,o,s){let c;if(c=t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s),c===null)return null;Ju.copy(s),Ju.applyMatrix4(e.matrixWorld);let l=n.ray.origin.distanceTo(Ju);return l<n.near||l>n.far?null:{distance:l,point:Ju.clone(),object:e}}function Zu(e,t,n,r,i,a,o,s,c,l){e.getVertexPosition(s,Hu),e.getVertexPosition(c,Uu),e.getVertexPosition(l,Wu);let u=Xu(e,t,n,r,Hu,Uu,Wu,qu);if(u){let e=new J;Gl.getBarycoord(qu,Hu,Uu,Wu,e),i&&(u.uv=Gl.getInterpolatedAttribute(i,s,c,l,e,new q)),a&&(u.uv1=Gl.getInterpolatedAttribute(a,s,c,l,e,new q)),o&&(u.normal=Gl.getInterpolatedAttribute(o,s,c,l,e,new J),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let t={a:s,b:c,c:l,normal:new J,materialIndex:0};Gl.getNormal(Hu,Uu,Wu,t.normal),u.face=t,u.barycoord=e}return u}var Qu=class extends Hc{constructor(e=null,t=1,n=1,r,i,a,o,s,c=mo,l=mo,u,d){super(null,a,o,s,c,l,r,i,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},$u=class extends uu{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},ed=new Jc,td=new Jc,nd=[],rd=new Kl,id=new Jc,ad=new Yu,od=new _u,sd=class extends Yu{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new $u(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,id)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Kl),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,ed),rd.copy(e.boundingBox).applyMatrix4(ed),this.boundingBox.union(rd)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new _u),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,ed),od.copy(e.boundingSphere).applyMatrix4(ed),this.boundingSphere.union(od)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(ad.geometry=this.geometry,ad.material=this.material,ad.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),od.copy(this.boundingSphere),od.applyMatrix4(n),e.ray.intersectsSphere(od)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,ed),td.multiplyMatrices(n,ed),ad.matrixWorld=td,ad.raycast(e,nd);for(let e=0,n=nd.length;e<n;e++){let n=nd[e];n.instanceId=i,n.object=this,t.push(n)}nd.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new $u(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new Qu(new Float32Array(r*this.count),r,this.count,Ro,Eo));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},cd=new _u,ld=new q(.5,.5),ud=new J,dd=class{constructor(e=new ku,t=new ku,n=new ku,r=new ku,i=new ku,a=new ku){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=zs,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),cd.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),cd.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(cd)}intersectsSprite(e){return cd.center.set(0,0,0),cd.radius=.7071067811865476+ld.distanceTo(e.center),cd.applyMatrix4(e.matrixWorld),this.intersectsSphere(cd)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(ud.x=r.normal.x>0?e.max.x:e.min.x,ud.y=r.normal.y>0?e.max.y:e.min.y,ud.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(ud)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},fd=new Jc,pd=class e{constructor(){this.coordinateSystem=zs,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];fd.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new dd),n[e].setFromProjectionMatrix(fd,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new dd),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},md=class extends ju{constructor(e){super(),this.isLineBasicMaterial=!0,this.type=`LineBasicMaterial`,this.color=new X(0xffffff),this.map=null,this.linewidth=1,this.linecap=`round`,this.linejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},hd=new J,gd=new J,_d=new Jc,vd=new Iu,yd=new _u,bd=new J,xd=new J,Sd=class extends xl{constructor(e=new Tu,t=new md){super(),this.isLine=!0,this.type=`Line`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let e=1,r=t.count;e<r;e++)hd.fromBufferAttribute(t,e-1),gd.fromBufferAttribute(t,e),n[e]=n[e-1],n[e]+=hd.distanceTo(gd);e.setAttribute(`lineDistance`,new pu(n,1))}else G(`Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),yd.copy(n.boundingSphere),yd.applyMatrix4(r),yd.radius+=i,e.ray.intersectsSphere(yd)===!1)return;_d.copy(r).invert(),vd.copy(e.ray).applyMatrix4(_d);let o=i/((this.scale.x+this.scale.y+this.scale.z)/3),s=o*o,c=this.isLineSegments?2:1,l=n.index,u=n.attributes.position;if(l!==null){let n=Math.max(0,a.start),r=Math.min(l.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=l.getX(i),r=l.getX(i+1),a=Cd(this,e,vd,s,n,r,i);a&&t.push(a)}if(this.isLineLoop){let i=l.getX(r-1),a=l.getX(n),o=Cd(this,e,vd,s,i,a,r-1);o&&t.push(o)}}else{let n=Math.max(0,a.start),r=Math.min(u.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=Cd(this,e,vd,s,i,i+1,i);n&&t.push(n)}if(this.isLineLoop){let i=Cd(this,e,vd,s,r-1,n,r-1);i&&t.push(i)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function Cd(e,t,n,r,i,a,o){let s=e.geometry.attributes.position;if(hd.fromBufferAttribute(s,i),gd.fromBufferAttribute(s,a),n.distanceSqToSegment(hd,gd,bd,xd)>r)return;bd.applyMatrix4(e.matrixWorld);let c=t.ray.origin.distanceTo(bd);if(!(c<t.near||c>t.far))return{distance:c,point:xd.clone().applyMatrix4(e.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:e}}var wd=new J,Td=new J,Ed=class extends Sd{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type=`LineSegments`}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let e=0,r=t.count;e<r;e+=2)wd.fromBufferAttribute(t,e),Td.fromBufferAttribute(t,e+1),n[e]=e===0?0:n[e-1],n[e+1]=n[e]+wd.distanceTo(Td);e.setAttribute(`lineDistance`,new pu(n,1))}else G(`LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}},Dd=class extends Hc{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},Od=class extends Hc{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},kd=class extends Hc{constructor(e,t,n=To,r,i,a,o=mo,s=mo,c,l=Io,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Rc(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},Ad=class extends kd{constructor(e,t=To,n=301,r,i,a=mo,o=mo,s,c=Io){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},jd=class extends Hc{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Md=class e extends Tu{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new pu(c,3)),this.setAttribute(`normal`,new pu(l,3)),this.setAttribute(`uv`,new pu(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new J;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Nd=class e extends Tu{constructor(e=1,t=32,n=0,r=Math.PI*2){super(),this.type=`CircleGeometry`,this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:r},t=Math.max(3,t);let i=[],a=[],o=[],s=[],c=new J,l=new q;a.push(0,0,0),o.push(0,0,1),s.push(.5,.5);for(let i=0,u=3;i<=t;i++,u+=3){let d=n+i/t*r;c.x=e*Math.cos(d),c.y=e*Math.sin(d),a.push(c.x,c.y,c.z),o.push(0,0,1),l.x=(a[u]/e+1)/2,l.y=(a[u+1]/e+1)/2,s.push(l.x,l.y)}for(let e=1;e<=t;e++)i.push(e,e+1,0);this.setIndex(i),this.setAttribute(`position`,new pu(a,3)),this.setAttribute(`normal`,new pu(o,3)),this.setAttribute(`uv`,new pu(s,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.segments,t.thetaStart,t.thetaLength)}},Pd=class e extends Tu{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new pu(p,3)),this.setAttribute(`normal`,new pu(m,3)),this.setAttribute(`uv`,new pu(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},Fd=class e extends Tu{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new J,d=new J,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new pu(p,3)),this.setAttribute(`normal`,new pu(m,3)),this.setAttribute(`uv`,new pu(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};function Id(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(Rd(i))i.isRenderTargetTexture?(G(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(Rd(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function Ld(e){let t={};for(let n=0;n<e.length;n++){let r=Id(e[n]);for(let e in r)t[e]=r[e]}return t}function Rd(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function zd(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function Bd(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Mc.workingColorSpace}var Vd={clone:Id,merge:Ld},Hd=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Ud=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Wd=class extends ju{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Hd,this.fragmentShader=Ud,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Id(e.uniforms),this.uniformsGroups=zd(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new X().setHex(r.value);break;case`v2`:this.uniforms[n].value=new q().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new J().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new Uc().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new Y().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new Jc().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},Gd=class extends Wd{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},Kd=class extends ju{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new X(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new X(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new q(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new il,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},qd=class extends Kd{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:``,PHYSICAL:``},this.type=`MeshPhysicalMaterial`,this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new q(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return nc(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(e){this.ior=(1+.4*e)/(1-.4*e)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new X(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new X(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new X(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return qs(`MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".`),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){qs(`MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".`),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:``,PHYSICAL:``},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}},Jd=class extends ju{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type=`MeshLambertMaterial`,this.color=new X(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new X(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new q(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new il,this.combine=0,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},Yd=class extends ju{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=Ms,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Xd=class extends ju{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function Zd(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function Qd(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var $d=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],i=t[n-1],i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},ef=class extends $d{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ks,endingEnd:ks}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case As:i=e,o=2*t-n;break;case js:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case As:a=e,s=2*n-t;break;case js:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},tf=class extends $d{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},nf=class extends $d{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},rf=class extends $d{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=sf(n,t,g,y,r);i[p]=af(x,o,_,b,m)}return i}};function af(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function of(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function sf(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=af(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=of(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var cf=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=Zd(t,this.TimeBufferType),this.values=Zd(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:Zd(e.times,Array),values:Zd(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),Qd(e.settings)&&(n.settings={inTangents:Zd(e.settings.inTangents,Array),outTangents:Zd(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new nf(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new tf(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new ef(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new rf(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case Ts:t=this.InterpolantFactoryMethodDiscrete;break;case Es:t=this.InterpolantFactoryMethodLinear;break;case Ds:t=this.InterpolantFactoryMethodSmooth;break;case Os:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return G(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Ts;case this.InterpolantFactoryMethodLinear:return Es;case this.InterpolantFactoryMethodSmooth:return Ds;case this.InterpolantFactoryMethodBezier:return Os}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;Qd(this.settings)&&(lf(this.settings.inTangents,e),lf(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;Qd(this.settings)&&(uf(this.settings.inTangents,e),uf(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(K(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(K(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){K(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){K(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&Vs(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){K(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===Ds,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,Qd(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function lf(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function uf(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}cf.prototype.ValueTypeName=``,cf.prototype.TimeBufferType=Float32Array,cf.prototype.ValueBufferType=Float32Array,cf.prototype.DefaultInterpolation=Es;var df=class extends cf{constructor(e,t,n){super(e,t,n)}};df.prototype.ValueTypeName=`bool`,df.prototype.ValueBufferType=Array,df.prototype.DefaultInterpolation=Ts,df.prototype.InterpolantFactoryMethodLinear=void 0,df.prototype.InterpolantFactoryMethodSmooth=void 0;var ff=class extends cf{constructor(e,t,n,r){super(e,t,n,r)}};ff.prototype.ValueTypeName=`color`;var pf=class extends cf{constructor(e,t,n,r){super(e,t,n,r)}};pf.prototype.ValueTypeName=`number`;var mf=class extends $d{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)Tc.slerpFlat(i,0,a,c-o,a,c,s);return i}},hf=class extends cf{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new mf(this.times,this.values,this.getValueSize(),e)}};hf.prototype.ValueTypeName=`quaternion`,hf.prototype.InterpolantFactoryMethodSmooth=void 0;var gf=class extends cf{constructor(e,t,n){super(e,t,n)}};gf.prototype.ValueTypeName=`string`,gf.prototype.ValueBufferType=Array,gf.prototype.DefaultInterpolation=Ts,gf.prototype.InterpolantFactoryMethodLinear=void 0,gf.prototype.InterpolantFactoryMethodSmooth=void 0;var _f=class extends cf{constructor(e,t,n,r){super(e,t,n,r)}};_f.prototype.ValueTypeName=`vector`;var vf=class extends xl{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new X(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},yf=class extends vf{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(xl.DEFAULT_UP),this.updateMatrix(),this.groundColor=new X(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},bf=new Jc,xf=new J,Sf=new J,Cf=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new q(512,512),this.mapType=bo,this.map=null,this.mapPass=null,this.matrix=new Jc,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new dd,this._frameExtents=new q(1,1),this._viewportCount=1,this._viewports=[new Uc(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;xf.setFromMatrixPosition(e.matrixWorld),t.position.copy(xf),Sf.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Sf),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){bf.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(bf,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(bf)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},wf=new J,Tf=new Tc,Ef=new J,Df=class extends xl{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new Jc,this.projectionMatrix=new Jc,this.projectionMatrixInverse=new Jc,this.coordinateSystem=zs,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(wf,Tf,Ef),Ef.x===1&&Ef.y===1&&Ef.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(wf,Tf,Ef.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(wf,Tf,Ef),Ef.x===1&&Ef.y===1&&Ef.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(wf,Tf,Ef.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},Of=new J,kf=new q,Af=new q,jf=class extends Df{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=ec*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan($s*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return ec*2*Math.atan(Math.tan($s*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Of.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Of.x,Of.y).multiplyScalar(-e/Of.z),Of.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Of.x,Of.y).multiplyScalar(-e/Of.z)}getViewSize(e,t){return this.getViewBounds(e,kf,Af),t.subVectors(Af,kf)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan($s*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},Mf=class extends Cf{constructor(){super(new jf(90,1,.5,500)),this.isPointLightShadow=!0}},Nf=class extends vf{constructor(e,t,n=0,r=2){super(e,t),this.isPointLight=!0,this.type=`PointLight`,this.distance=n,this.decay=r,this.shadow=new Mf}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},Pf=class extends Df{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Ff=class extends Cf{constructor(){super(new Pf(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},If=class extends vf{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(xl.DEFAULT_UP),this.updateMatrix(),this.target=new xl,this.shadow=new Ff}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},Lf=-90,Rf=1,zf=class extends xl{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new jf(Lf,Rf,e,t);r.layers=this.layers,this.add(r);let i=new jf(Lf,Rf,e,t);i.layers=this.layers,this.add(i);let a=new jf(Lf,Rf,e,t);a.layers=this.layers,this.add(a);let o=new jf(Lf,Rf,e,t);o.layers=this.layers,this.add(o);let s=new jf(Lf,Rf,e,t);s.layers=this.layers,this.add(s);let c=new jf(Lf,Rf,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},Bf=class extends jf{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},Vf=`\\[\\]\\.:\\/`,Hf=RegExp(`[\\[\\]\\.:\\/]`,`g`),Uf=`[^\\[\\]\\.:\\/]`,Wf=`[^`+Vf.replace(`\\.`,``)+`]`,Gf=`((?:WC+[\\/:])*)`.replace(`WC`,Uf),Kf=`(WCOD+)?`.replace(`WCOD`,Wf),qf=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,Uf),Jf=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,Uf),Yf=RegExp(`^`+Gf+Kf+qf+Jf+`$`),Xf=[`material`,`materials`,`bones`,`map`],Zf=class{constructor(e,t,n){let r=n||Qf.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},Qf=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(Hf,``)}static parseTrackName(e){let t=Yf.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);Xf.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){G(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){K(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){K(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){K(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){K(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){K(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){K(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){K(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){K(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){K(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){K(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Qf.Composite=Zf,Qf.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},Qf.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},Qf.prototype.GetterByBindingType=[Qf.prototype._getValue_direct,Qf.prototype._getValue_array,Qf.prototype._getValue_arrayElement,Qf.prototype._getValue_toArray],Qf.prototype.SetterByBindingTypeAndVersioning=[[Qf.prototype._setValue_direct,Qf.prototype._setValue_direct_setNeedsUpdate,Qf.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Qf.prototype._setValue_array,Qf.prototype._setValue_array_setNeedsUpdate,Qf.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Qf.prototype._setValue_arrayElement,Qf.prototype._setValue_arrayElement_setNeedsUpdate,Qf.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Qf.prototype._setValue_fromArray,Qf.prototype._setValue_fromArray_setNeedsUpdate,Qf.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var $f=class{constructor(e=1,t=0,n=0){this.radius=e,this.phi=t,this.theta=n}set(e,t,n){return this.radius=e,this.phi=t,this.theta=n,this}copy(e){return this.radius=e.radius,this.phi=e.phi,this.theta=e.theta,this}makeSafe(){let e=1e-6;return this.phi=nc(this.phi,e,Math.PI-e),this}setFromVector3(e){return this.setFromCartesianCoords(e.x,e.y,e.z)}setFromCartesianCoords(e,t,n){return this.radius=Math.sqrt(e*e+t*t+n*n),this.radius===0?(this.theta=0,this.phi=0):(this.theta=Math.atan2(e,n),this.phi=Math.acos(nc(t/this.radius,-1,1))),this}clone(){return new this.constructor().copy(this)}};(class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}});var ep=class extends Ed{constructor(e=10,t=10,n=4473924,r=8947848){n=new X(n),r=new X(r);let i=t/2,a=e/t,o=e/2,s=[],c=[];for(let e=0,l=0,u=-o;e<=t;e++,u+=a){s.push(-o,0,u,o,0,u),s.push(u,0,-o,u,0,o);let t=e===i?n:r;t.toArray(c,l),l+=3,t.toArray(c,l),l+=3,t.toArray(c,l),l+=3,t.toArray(c,l),l+=3}let l=new Tu;l.setAttribute(`position`,new pu(s,3)),l.setAttribute(`color`,new pu(c,3));let u=new md({vertexColors:!0,toneMapped:!1});super(l,u),this.type=`GridHelper`}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}},tp=class extends Ed{constructor(e,t=0xffff00){let n=new Uint16Array([0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7]),r=[1,1,1,-1,1,1,-1,-1,1,1,-1,1,1,1,-1,-1,1,-1,-1,-1,-1,1,-1,-1],i=new Tu;i.setIndex(new uu(n,1)),i.setAttribute(`position`,new pu(r,3)),super(i,new md({color:t,toneMapped:!1})),this.box=e,this.type=`Box3Helper`,this.geometry.computeBoundingSphere()}updateMatrixWorld(e){let t=this.box;t.isEmpty()||(t.getCenter(this.position),t.getSize(this.scale),this.scale.multiplyScalar(.5),super.updateMatrixWorld(e))}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}},np=class extends Xs{constructor(e,t=null){super(),this.object=e,this.domElement=t,this.enabled=!0,this.state=-1,this.keys={},this.mouseButtons={LEFT:null,MIDDLE:null,RIGHT:null},this.touches={ONE:null,TWO:null}}connect(e){this.domElement!==null&&this.disconnect(),this.domElement=e}disconnect(){}dispose(){}update(){}};function rp(e,t,n,r){let i=ip(r);switch(n){case No:return e*t;case Ro:case zo:return e*t/i.components*i.byteLength;case Bo:case Vo:return e*t*2/i.components*i.byteLength;case Po:return e*t*3/i.components*i.byteLength;case Fo:case Ho:return e*t*4/i.components*i.byteLength;case Uo:case Wo:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case Go:case Ko:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case Jo:case Xo:return Math.max(e,16)*Math.max(t,8)/4;case qo:case Yo:return Math.max(e,8)*Math.max(t,8)/2;case Zo:case Qo:case es:case ts:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case $o:case ns:case rs:case is:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case as:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case os:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case ss:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case cs:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case ls:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case us:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case ds:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case fs:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case ps:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case ms:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case hs:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case gs:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case _s:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case vs:case ys:case bs:return Math.ceil(e/4)*Math.ceil(t/4)*16;case xs:case Ss:return Math.ceil(e/4)*Math.ceil(t/4)*8;case Cs:case ws:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function ip(e){switch(e){case bo:case xo:return{byteLength:1,components:1};case Co:case So:case Do:return{byteLength:2,components:1};case Oo:case ko:return{byteLength:2,components:4};case To:case wo:case Eo:return{byteLength:4,components:1};case jo:case Mo:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`187`}})),typeof window<`u`&&(window.__THREE__?G(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`187`);function ap(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function op(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var Z={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},Q={common:{diffuse:{value:new X(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new Y},alphaMap:{value:null},alphaMapTransform:{value:new Y},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Y}},envmap:{envMap:{value:null},envMapRotation:{value:new Y},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Y}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Y}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Y},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Y},normalScale:{value:new q(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Y},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Y}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Y}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Y}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new X(0xffffff)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new X(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Y},alphaTest:{value:0},uvTransform:{value:new Y}},sprite:{diffuse:{value:new X(0xffffff)},opacity:{value:1},center:{value:new q(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Y},alphaMap:{value:null},alphaMapTransform:{value:new Y},alphaTest:{value:0}}},sp={basic:{uniforms:Ld([Q.common,Q.specularmap,Q.envmap,Q.aomap,Q.lightmap,Q.fog]),vertexShader:Z.meshbasic_vert,fragmentShader:Z.meshbasic_frag},lambert:{uniforms:Ld([Q.common,Q.specularmap,Q.envmap,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.fog,Q.lights,{emissive:{value:new X(0)},envMapIntensity:{value:1}}]),vertexShader:Z.meshlambert_vert,fragmentShader:Z.meshlambert_frag},phong:{uniforms:Ld([Q.common,Q.specularmap,Q.envmap,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.fog,Q.lights,{emissive:{value:new X(0)},specular:{value:new X(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Z.meshphong_vert,fragmentShader:Z.meshphong_frag},standard:{uniforms:Ld([Q.common,Q.envmap,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.roughnessmap,Q.metalnessmap,Q.fog,Q.lights,{emissive:{value:new X(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Z.meshphysical_vert,fragmentShader:Z.meshphysical_frag},toon:{uniforms:Ld([Q.common,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.gradientmap,Q.fog,Q.lights,{emissive:{value:new X(0)}}]),vertexShader:Z.meshtoon_vert,fragmentShader:Z.meshtoon_frag},matcap:{uniforms:Ld([Q.common,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.fog,{matcap:{value:null}}]),vertexShader:Z.meshmatcap_vert,fragmentShader:Z.meshmatcap_frag},points:{uniforms:Ld([Q.points,Q.fog]),vertexShader:Z.points_vert,fragmentShader:Z.points_frag},dashed:{uniforms:Ld([Q.common,Q.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Z.linedashed_vert,fragmentShader:Z.linedashed_frag},depth:{uniforms:Ld([Q.common,Q.displacementmap]),vertexShader:Z.depth_vert,fragmentShader:Z.depth_frag},normal:{uniforms:Ld([Q.common,Q.bumpmap,Q.normalmap,Q.displacementmap,{opacity:{value:1}}]),vertexShader:Z.meshnormal_vert,fragmentShader:Z.meshnormal_frag},sprite:{uniforms:Ld([Q.sprite,Q.fog]),vertexShader:Z.sprite_vert,fragmentShader:Z.sprite_frag},background:{uniforms:{uvTransform:{value:new Y},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Z.background_vert,fragmentShader:Z.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Y}},vertexShader:Z.backgroundCube_vert,fragmentShader:Z.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Z.cube_vert,fragmentShader:Z.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Z.equirect_vert,fragmentShader:Z.equirect_frag},distance:{uniforms:Ld([Q.common,Q.displacementmap,{referencePosition:{value:new J},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Z.distance_vert,fragmentShader:Z.distance_frag},shadow:{uniforms:Ld([Q.lights,Q.fog,{color:{value:new X(0)},opacity:{value:1}}]),vertexShader:Z.shadow_vert,fragmentShader:Z.shadow_frag}};sp.physical={uniforms:Ld([sp.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Y},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Y},clearcoatNormalScale:{value:new q(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Y},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Y},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Y},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Y},sheen:{value:0},sheenColor:{value:new X(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Y},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Y},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Y},transmissionSamplerSize:{value:new q},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Y},attenuationDistance:{value:0},attenuationColor:{value:new X(0)},specularColor:{value:new X(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Y},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Y},anisotropyVector:{value:new q},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Y}}]),vertexShader:Z.meshphysical_vert,fragmentShader:Z.meshphysical_frag};var cp={r:0,b:0,g:0},lp=new Jc,up=new Y;up.set(-1,0,0,0,1,0,0,0,1);function dp(e,t,n,r,i,a){let o=new X(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new Yu(new Md(1,1,1),new Wd({name:`BackgroundCubeMaterial`,uniforms:Id(sp.backgroundCube.uniforms),vertexShader:sp.backgroundCube.vertexShader,fragmentShader:sp.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(lp.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(up),l.material.toneMapped=Mc.getTransfer(i.colorSpace)!==Is,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new Yu(new Pd(2,2),new Wd({name:`BackgroundMaterial`,uniforms:Id(sp.background.uniforms),vertexShader:sp.background.vertexShader,fragmentShader:sp.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=Mc.getTransfer(i.colorSpace)!==Is,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(cp,Bd(e)),n.buffers.color.setClear(cp.r,cp.g,cp.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function fp(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function pp(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function mp(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(G(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),f=n.logarithmicDepthBuffer===!0&&d===!1;n.reversedDepthBuffer===!0&&d===!1&&G(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&d===!0&&G(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:f,reversedDepthBuffer:d,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function hp(e){let t=this,n=null,r=0,i=!1,a=!1,o=new ku,s=new Y,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var gp=class extends Gc{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new Dd(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new Md(5,5,5),i=new Wd({name:`CubemapFromEquirect`,uniforms:Id(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new Yu(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=_o),new zf(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},_p=256,vp=3,yp=20,bp=256,xp=16,Sp=3,Cp=new J,wp=new X,Tp=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new zf(1,10,null),this._boxMesh=new Yu(new Md(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=Cp}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(wp));let h=new zf(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Mp(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=jp(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(_p,yc(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?_p:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=Ep(e,!1,!1),n=Math.log2(e)-vp;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Ep(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=Mp()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=jp()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=Op(),this._integrationMaterial=kp());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/xp);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-Sp)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(bp*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Ap());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function Ep(e,t,n){return new gp(e,{minFilter:yo,generateMipmaps:t,type:Do,colorSpace:Ps,depthBuffer:n})}function Dp(e,t,n){return new Wd({name:e,uniforms:t,vertexShader:Z.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function Op(){return Dp(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${bp}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function kp(){return Dp(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:xp}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Ap(){return Dp(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${yp}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function jp(){return Dp(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function Mp(){return Dp(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function Np(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return s(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new gp(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new Tp(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new Tp(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function Pp(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&qs(`WebGLRenderer: `+e+` extension not supported.`),t}}}function Fp(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t}function u(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function d(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?fu:du)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}function f(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&d(e)}else d(e);return a.get(e)}function p(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}return{get:l,update:u,getWireframeAttribute:f,dispose:p}}function Ip(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function Lp(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:K(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function Rp(e,t,n){let r=new WeakMap,i=new Uc;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new Kc(h,p,m,u);g.type=Eo,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new q(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function zp(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var Bp={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function Vp(e,t,n,r,i,a){let o=new Gc(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new Tu;u.setAttribute(`position`,new pu([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new pu([0,2,0,0,2,0],2));let d=new Gd({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new Yu(u,d),p=new Pf(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new Gc(t,n,{type:Do,depthBuffer:!1,stencilBuffer:!1}),c=new Gc(t,n,{type:Do,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new kd(t,n),a===!0&&(l.format=Lo,l.type=Ao)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e,t){e.toneMapping=_,g=!0;let n=o,r=s;for(let i=0;i<y.length;i++){let a=y[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},Mc.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=Bp[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),u.dispose(),d.dispose()}}var Hp=new Hc,Up=new kd(1,1),Wp=new Ad(1),Gp=new Kc,Kp=new qc,qp=new Dd,Jp=[],Yp=[],Xp=new Float32Array(16),Zp=new Float32Array(9),Qp=new Float32Array(4);function $p(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=Jp[i];if(a===void 0&&(a=new Float32Array(i),Jp[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function em(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function tm(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function nm(e,t){let n=Yp[t];n===void 0&&(n=new Int32Array(t),Yp[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function rm(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function im(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(em(n,t))return;e.uniform2fv(this.addr,t),tm(n,t)}}function am(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(em(n,t))return;e.uniform3fv(this.addr,t),tm(n,t)}}function om(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(em(n,t))return;e.uniform4fv(this.addr,t),tm(n,t)}}function sm(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(em(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),tm(n,t)}else{if(em(n,r))return;Qp.set(r),e.uniformMatrix2fv(this.addr,!1,Qp),tm(n,r)}}function cm(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(em(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),tm(n,t)}else{if(em(n,r))return;Zp.set(r),e.uniformMatrix3fv(this.addr,!1,Zp),tm(n,r)}}function lm(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(em(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),tm(n,t)}else{if(em(n,r))return;Xp.set(r),e.uniformMatrix4fv(this.addr,!1,Xp),tm(n,r)}}function um(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function dm(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(em(n,t))return;e.uniform2iv(this.addr,t),tm(n,t)}}function fm(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(em(n,t))return;e.uniform3iv(this.addr,t),tm(n,t)}}function pm(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(em(n,t))return;e.uniform4iv(this.addr,t),tm(n,t)}}function mm(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function hm(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(em(n,t))return;e.uniform2uiv(this.addr,t),tm(n,t)}}function gm(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(em(n,t))return;e.uniform3uiv(this.addr,t),tm(n,t)}}function _m(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(em(n,t))return;e.uniform4uiv(this.addr,t),tm(n,t)}}function vm(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function ym(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_2D_SHADOW?vm(Up):Hp,n.setTexture2D(t||a,i)}function bm(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||Kp,i)}function xm(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_CUBE_SHADOW?vm(Wp):qp,n.setTextureCube(t||a,i)}function Sm(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||Gp,i)}function Cm(e){switch(e){case 5126:return rm;case 35664:return im;case 35665:return am;case 35666:return om;case 35674:return sm;case 35675:return cm;case 35676:return lm;case 5124:case 35670:return um;case 35667:case 35671:return dm;case 35668:case 35672:return fm;case 35669:case 35673:return pm;case 5125:return mm;case 36294:return hm;case 36295:return gm;case 36296:return _m;case 35678:case 36198:case 36298:case 36306:case 35682:return ym;case 35679:case 36299:case 36307:return bm;case 35680:case 36300:case 36308:case 36293:return xm;case 36289:case 36303:case 36311:case 36292:return Sm}}function wm(e,t){e.uniform1fv(this.addr,t)}function Tm(e,t){let n=$p(t,this.size,2);e.uniform2fv(this.addr,n)}function Em(e,t){let n=$p(t,this.size,3);e.uniform3fv(this.addr,n)}function Dm(e,t){let n=$p(t,this.size,4);e.uniform4fv(this.addr,n)}function Om(e,t){let n=$p(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function km(e,t){let n=$p(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function Am(e,t){let n=$p(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function jm(e,t){e.uniform1iv(this.addr,t)}function Mm(e,t){e.uniform2iv(this.addr,t)}function Nm(e,t){e.uniform3iv(this.addr,t)}function Pm(e,t){e.uniform4iv(this.addr,t)}function Fm(e,t){e.uniform1uiv(this.addr,t)}function Im(e,t){e.uniform2uiv(this.addr,t)}function Lm(e,t){e.uniform3uiv(this.addr,t)}function Rm(e,t){e.uniform4uiv(this.addr,t)}function zm(e,t,n){let r=this.cache,i=t.length,a=nm(n,i);em(r,a)||(e.uniform1iv(this.addr,a),tm(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?vm(Up):Hp;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function Bm(e,t,n){let r=this.cache,i=t.length,a=nm(n,i);em(r,a)||(e.uniform1iv(this.addr,a),tm(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||Kp,a[e])}function Vm(e,t,n){let r=this.cache,i=t.length,a=nm(n,i);em(r,a)||(e.uniform1iv(this.addr,a),tm(r,a));let o;o=this.type===e.SAMPLER_CUBE_SHADOW?vm(Wp):qp;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function Hm(e,t,n){let r=this.cache,i=t.length,a=nm(n,i);em(r,a)||(e.uniform1iv(this.addr,a),tm(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||Gp,a[e])}function Um(e){switch(e){case 5126:return wm;case 35664:return Tm;case 35665:return Em;case 35666:return Dm;case 35674:return Om;case 35675:return km;case 35676:return Am;case 5124:case 35670:return jm;case 35667:case 35671:return Mm;case 35668:case 35672:return Nm;case 35669:case 35673:return Pm;case 5125:return Fm;case 36294:return Im;case 36295:return Lm;case 36296:return Rm;case 35678:case 36198:case 36298:case 36306:case 35682:return zm;case 35679:case 36299:case 36307:return Bm;case 35680:case 36300:case 36308:case 36293:return Vm;case 36289:case 36303:case 36311:case 36292:return Hm}}var Wm=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Cm(t.type)}},Gm=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Um(t.type)}},Km=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},qm=/(\w+)(\])?(\[|\.)?/g;function Jm(e,t){e.seq.push(t),e.map[t.id]=t}function Ym(e,t,n){let r=e.name,i=r.length;for(qm.lastIndex=0;;){let a=qm.exec(r),o=qm.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){Jm(n,l===void 0?new Wm(s,e,t):new Gm(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new Km(s),Jm(n,e)),n=e}}}var Xm=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);Ym(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function Zm(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var Qm=37297,$m=0;function eh(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var th=new Y;function nh(e){Mc._getMatrix(th,Mc.workingColorSpace,e);let t=`mat3( ${th.elements.map(e=>e.toFixed(4))} )`;switch(Mc.getTransfer(e)){case Fs:return[t,`LinearTransferOETF`];case Is:return[t,`sRGBTransferOETF`];default:return G(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function rh(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+eh(e.getShaderSource(t),r)}return i}function ih(e,t){let n=nh(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}var ah={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function oh(e,t){let n=ah[t];return n===void 0?(G(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var sh=new J;function ch(){return Mc.getLuminanceCoefficients(sh),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${sh.x.toFixed(4)}, ${sh.y.toFixed(4)}, ${sh.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function lh(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(fh).join(`
`)}function uh(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function dh(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function fh(e){return e!==``}function ph(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function mh(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var hh=/^[ \t]*#include +<([\w\d./]+)>/gm;function gh(e){return e.replace(hh,_h)}function _h(e,t){let n=Z[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return gh(n)}var vh=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function yh(e){return e.replace(vh,bh)}function bh(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function xh(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var Sh={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function Ch(e){return Sh[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var wh={302:`ENVMAP_MODE_REFRACTION`};function Th(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:wh[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var Eh={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function Dh(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:Eh[e.combine]||`ENVMAP_BLENDING_NONE`}function Oh(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=Ch(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=Th(n),d=Dh(n),f=lh(n),p=uh(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(fh).join(`
`),h.length>0&&(h+=`
`),g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(fh).join(`
`),g.length>0&&(g+=`
`)):(h=[xh(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(fh).join(`
`),g=[xh(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:Z.tonemapping_pars_fragment,n.toneMapping===0?``:oh(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,Z.colorspace_pars_fragment,ih(`linearToOutputTexel`,n.outputColorSpace),ch(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(fh).join(`
`)),o=gh(o),o=ph(o,n),o=mh(o,n),s=gh(s),s=ph(s,n),s=mh(s,n),o=yh(o),s=yh(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=Zm(i,i.VERTEX_SHADER,v),x=Zm(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=rh(i,b,`vertex`),n=rh(i,x,`fragment`);K(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):G(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new Xm(i,m),w=dh(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,Qm)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=$m++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var kh=0,Ah=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new jh(e),t.set(e,n)),n}},jh=class{constructor(e){this.id=kh++,this.code=e,this.usedTimes=0}};function Mh(e){return e===1030||e===37490||e===36285}function Nh(e,t,n,r,i,a){let o=new al,s=new Ah,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(i,o,l,u,m,h){let g=u.fog,_=m.geometry,v=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,b=t.get(i.envMap||v,y),x=f[i.type],S=r.precision;i.precision!==null&&(S=r.getMaxPrecision(i.precision),S!==i.precision&&G(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,S,`instead.`));let C=_.morphAttributes.position||_.morphAttributes.normal||_.morphAttributes.color,w=C===void 0?0:C.length,T=0;_.morphAttributes.position!==void 0&&(T=1),_.morphAttributes.normal!==void 0&&(T=2),_.morphAttributes.color!==void 0&&(T=3);let E,D,O,k;if(x){let e=sp[x];E=e.vertexShader,D=e.fragmentShader}else{E=i.vertexShader,D=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),O=e.id,k=t.id}let A=e.getRenderTarget(),j=e.state.buffers.depth.getReversed(),M=m.isInstancedMesh===!0,N=m.isBatchedMesh===!0,P=!!i.map,ee=!!i.matcap,F=!!b,I=F&&b.isPMREMTexture===!0,te=!!i.aoMap,ne=!!i.lightMap,re=!!i.bumpMap&&i.wireframe===!1,ie=!!i.normalMap,ae=!!i.displacementMap,oe=!!i.emissiveMap,se=!!i.metalnessMap,ce=!!i.roughnessMap,le=i.anisotropy>0,ue=i.clearcoat>0,de=i.diffuseRoughness>0,fe=i.dispersion>0,pe=i.retroreflectivity>0,L=i.iridescence>0,me=i.sheen>0,he=i.transmission>0,ge=le&&!!i.anisotropyMap,_e=ue&&!!i.clearcoatMap,ve=ue&&!!i.clearcoatNormalMap,ye=ue&&!!i.clearcoatRoughnessMap,be=de&&!!i.diffuseRoughnessMap,R=L&&!!i.iridescenceMap,xe=L&&!!i.iridescenceThicknessMap,Se=me&&!!i.sheenColorMap,Ce=me&&!!i.sheenRoughnessMap,z=!!i.specularMap,we=!!i.specularColorMap,B=!!i.specularIntensityMap,V=he&&!!i.transmissionMap,Te=he&&!!i.thicknessMap,Ee=!!i.gradientMap,De=!!i.alphaMap,Oe=i.alphaTest>0,ke=!!i.alphaHash,Ae=!!i.extensions,je=0;i.toneMapped&&(A===null||A.isXRRenderTarget===!0)&&(je=e.toneMapping);let Me=I?b.isCompressedCubeTexture?b.image[0].mipmaps:b.mipmaps:null,Ne={shaderID:x,shaderType:i.type,shaderName:i.name,vertexShader:E,fragmentShader:D,defines:i.defines,customVertexShaderID:O,customFragmentShaderID:k,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:S,batching:N,batchingColor:N&&m._colorsTexture!==null,instancing:M,instancingColor:M&&m.instanceColor!==null,instancingMorph:M&&m.morphTexture!==null,outputColorSpace:A===null?e.outputColorSpace:A.isXRRenderTarget===!0?A.texture.colorSpace:Mc.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:P,matcap:ee,envMap:F,envMapMode:F&&b.mapping,envMapPMREM:I,envMapMaxLod:I?Me.length-1:null,envMapSize:I?Me[0].width:null,aoMap:te,lightMap:ne,bumpMap:re,normalMap:ie,displacementMap:ae,emissiveMap:oe,normalMapObjectSpace:ie&&i.normalMapType===1,normalMapTangentSpace:ie&&i.normalMapType===0,packedNormalMap:ie&&i.normalMapType===0&&Mh(i.normalMap.format),metalnessMap:se,roughnessMap:ce,anisotropy:le,anisotropyMap:ge,clearcoat:ue,clearcoatMap:_e,clearcoatNormalMap:ve,clearcoatRoughnessMap:ye,diffuseRoughness:de,diffuseRoughnessMap:be,dispersion:fe,retroreflection:pe,iridescence:L,iridescenceMap:R,iridescenceThicknessMap:xe,sheen:me,sheenColorMap:Se,sheenRoughnessMap:Ce,specularMap:z,specularColorMap:we,specularIntensityMap:B,transmission:he,transmissionMap:V,thicknessMap:Te,gradientMap:Ee,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:De,alphaTest:Oe,alphaHash:ke,combine:i.combine,mapUv:P&&p(i.map.channel),aoMapUv:te&&p(i.aoMap.channel),lightMapUv:ne&&p(i.lightMap.channel),bumpMapUv:re&&p(i.bumpMap.channel),normalMapUv:ie&&p(i.normalMap.channel),displacementMapUv:ae&&p(i.displacementMap.channel),emissiveMapUv:oe&&p(i.emissiveMap.channel),metalnessMapUv:se&&p(i.metalnessMap.channel),roughnessMapUv:ce&&p(i.roughnessMap.channel),anisotropyMapUv:ge&&p(i.anisotropyMap.channel),clearcoatMapUv:_e&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:ve&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:ye&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:be&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:R&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:xe&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:Se&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:Ce&&p(i.sheenRoughnessMap.channel),specularMapUv:z&&p(i.specularMap.channel),specularColorMapUv:we&&p(i.specularColorMap.channel),specularIntensityMapUv:B&&p(i.specularIntensityMap.channel),transmissionMapUv:V&&p(i.transmissionMap.channel),thicknessMapUv:Te&&p(i.thicknessMap.channel),alphaMapUv:De&&p(i.alphaMap.channel),vertexTangents:!!_.attributes.tangent&&(ie||le),vertexNormals:!!_.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!_.attributes.color&&_.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!_.attributes.uv&&(P||De),fog:!!g,useFog:i.fog===!0,fogExp2:!!g&&g.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||_.attributes.normal===void 0&&ie===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:j,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:_.attributes.position!==void 0,morphTargets:_.morphAttributes.position!==void 0,morphNormals:_.morphAttributes.normal!==void 0,morphColors:_.morphAttributes.color!==void 0,morphTargetsCount:w,morphTextureStride:T,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:je,decodeVideoTexture:P&&i.map.isVideoTexture===!0&&Mc.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:oe&&i.emissiveMap.isVideoTexture===!0&&Mc.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:Ae&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Ae&&i.extensions.multiDraw===!0||N)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return Ne.vertexUv1s=c.has(1),Ne.vertexUv2s=c.has(2),Ne.vertexUv3s=c.has(3),c.clear(),Ne}function h(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(g(n,t),_(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function g(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function _(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function v(e){let t=f[e.type],n;if(t){let e=sp[t];n=Vd.clone(e.uniforms)}else n=e.uniforms;return n}function y(t,n){let r=u.get(n);return r===void 0?(r=new Oh(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function b(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function x(e){s.remove(e)}function S(){s.dispose()}return{getParameters:m,getProgramCacheKey:h,getUniforms:v,acquireProgram:y,releaseProgram:b,releaseShaderCache:x,programs:l,dispose:S}}function Ph(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function Fh(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Ih(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Lh(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||Fh),r.length>1&&r.sort(t||Ih),i.length>1&&i.sort(t||Ih)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function Rh(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new Lh,e.set(t,[i])):n>=r.length?(i=new Lh,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function zh(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new J,color:new X};break;case`SpotLight`:n={position:new J,direction:new J,color:new X,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new J,color:new X,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new J,skyColor:new X,groundColor:new X};break;case`RectAreaLight`:n={color:new X,position:new J,halfWidth:new J,halfHeight:new J}}return e[t.id]=n,n}}}function Bh(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new q};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new q,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var Vh=0;function Hh(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function Uh(e){let t=new zh,n=Bh(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new J);let i=new J,a=new Jc,o=new Jc;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(Hh);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=Q.LTC_FLOAT_1,r.rectAreaLTC2=Q.LTC_FLOAT_2):(r.rectAreaLTC1=Q.LTC_HALF_1,r.rectAreaLTC2=Q.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=Vh++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function Wh(e){let t=new Uh(e),n=[],r=[],i=[];function a(e){u.camera=e,n.length=0,r.length=0,i.length=0}function o(e){e.isLightProbeGrid?i.push(e):n.push(e)}function s(e){r.push(e)}function c(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)}function l(e){t.setupView(n,e)}let u={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:u,setupLights:c,setupLightsView:l,pushLight:o,pushShadow:s}}function Gh(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new Wh(e),t.set(n,[a])):r>=i.length?(a=new Wh(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var Kh=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,qh=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,Jh=[new J(1,0,0),new J(-1,0,0),new J(0,1,0),new J(0,-1,0),new J(0,0,1),new J(0,0,-1)],Yh=[new J(0,-1,0),new J(0,-1,0),new J(0,0,1),new J(0,0,-1),new J(0,-1,0),new J(0,-1,0)],Xh=new Jc,Zh=new J,Qh=new J;function $h(e,t,n){let r=new dd,i=new q,a=new q,o=new Uc,s=new Yd,c=new Xd,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new Wd({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new q},radius:{value:4}},vertexShader:Kh,fragmentShader:qh}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new Tu;m.setAttribute(`position`,new uu(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new Yu(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(G(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){G(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){G(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new Gc(i.x,i.y,{format:Bo,type:Do,minFilter:_o,magFilter:_o,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new kd(i.x,i.y,Eo),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=Io,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=mo,d.map.depthTexture.magFilter=mo}else l.isPointLight?(d.map=new gp(i.x),d.map.depthTexture=new Ad(i.x,To)):(d.map=new Gc(i.x,i.y),d.map.depthTexture=new kd(i.x,i.y,To)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=Io,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=_o,d.map.depthTexture.magFilter=_o):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=mo,d.map.depthTexture.magFilter=mo);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let g=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);let _=d.camera.layers.mask&0xfffffffe?d.camera.layers:s.layers;for(let t=0;t<g;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),Zh.setFromMatrixPosition(l.matrixWorld),e.position.copy(Zh),Qh.copy(e.position),Qh.add(Jh[t]),e.up.copy(Yh[t]),e.lookAt(Qh),e.updateMatrixWorld(),n.makeTranslation(-Zh.x,-Zh.y,-Zh.z),Xh.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(Xh,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),b(n,s,i,l,_,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new Gc(i.x,i.y,{format:Bo,type:Do}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=y(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)b(l[e],i,a,o,s,c)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function eg(e,t){function n(){let t=!1,n=new Uc,r=null,i=new Uc(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?se(e.DEPTH_TEST):ce(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=Ys[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?se(e.STENCIL_TEST):ce(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c={},l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new X(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,M=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),N=!1,P=0,ee=e.getParameter(e.VERSION);ee.indexOf(`WebGL`)===-1?ee.indexOf(`OpenGL ES`)!==-1&&(P=parseFloat(/^OpenGL ES (\d)/.exec(ee)[1]),N=P>=2):(P=parseFloat(/^WebGL (\d)/.exec(ee)[1]),N=P>=1);let F=null,I={},te=e.getParameter(e.SCISSOR_BOX),ne=e.getParameter(e.VIEWPORT),re=new Uc().fromArray(te),ie=new Uc().fromArray(ne);function ae(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let oe={};oe[e.TEXTURE_2D]=ae(e.TEXTURE_2D,e.TEXTURE_2D,1),oe[e.TEXTURE_CUBE_MAP]=ae(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),oe[e.TEXTURE_2D_ARRAY]=ae(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),oe[e.TEXTURE_3D]=ae(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),se(e.DEPTH_TEST),o.setFunc(3),he(!1),ge(1),se(e.CULL_FACE),L(0);function se(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function ce(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function le(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function ue(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function de(t){return h!==t&&(e.useProgram(t),h=t,!0)}let fe={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};fe[103]=e.MIN,fe[104]=e.MAX;let pe={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function L(t,n,r,i,a,o,s,c,l,u){if(t===0)g===!0&&(ce(e.BLEND),g=!1);else if(g===!1&&(se(e.BLEND),g=!0),t!==5){if(t!==_||u!==E){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:K(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:K(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:K(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:K(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,w.set(0,0,0),T=0,_=t,E=u}}else a||=n,o||=r,s||=i,(n!==v||a!==x)&&(e.blendEquationSeparate(fe[n],fe[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(pe[r],pe[i],pe[o],pe[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),_=t,E=!1}function me(t,n){t.side===2?ce(e.CULL_FACE):se(e.CULL_FACE);let r=t.side===1;n&&(r=!r),he(r),t.blending===1&&t.transparent===!1?L(0):L(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),ve(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?se(e.SAMPLE_ALPHA_TO_COVERAGE):ce(e.SAMPLE_ALPHA_TO_COVERAGE)}function he(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function ge(t){t===0?ce(e.CULL_FACE):(se(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function _e(t){t!==k&&(N&&e.lineWidth(t),k=t)}function ve(t,n,r){t?(se(e.POLYGON_OFFSET_FILL),(A!==n||j!==r)&&(A=n,j=r,o.getReversed()&&(n=-n,r=-r),e.polygonOffset(n,r))):ce(e.POLYGON_OFFSET_FILL)}function ye(t){t?se(e.SCISSOR_TEST):ce(e.SCISSOR_TEST)}function be(t){t===void 0&&(t=e.TEXTURE0+M-1),F!==t&&(e.activeTexture(t),F=t)}function R(t,n,r){r===void 0&&(r=F===null?e.TEXTURE0+M-1:F);let i=I[r];i===void 0&&(i={type:void 0,texture:void 0},I[r]=i),(i.type!==t||i.texture!==n)&&(F!==r&&(e.activeTexture(r),F=r),e.bindTexture(t,n||oe[t]),i.type=t,i.texture=n)}function xe(){let t=I[F];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function Se(){try{e.compressedTexImage2D(...arguments)}catch(e){K(`WebGLState:`,e)}}function Ce(){try{e.compressedTexImage3D(...arguments)}catch(e){K(`WebGLState:`,e)}}function z(){try{e.texSubImage2D(...arguments)}catch(e){K(`WebGLState:`,e)}}function we(){try{e.texSubImage3D(...arguments)}catch(e){K(`WebGLState:`,e)}}function B(){try{e.compressedTexSubImage2D(...arguments)}catch(e){K(`WebGLState:`,e)}}function V(){try{e.compressedTexSubImage3D(...arguments)}catch(e){K(`WebGLState:`,e)}}function Te(){try{e.texStorage2D(...arguments)}catch(e){K(`WebGLState:`,e)}}function Ee(){try{e.texStorage3D(...arguments)}catch(e){K(`WebGLState:`,e)}}function De(){try{e.texImage2D(...arguments)}catch(e){K(`WebGLState:`,e)}}function Oe(){try{e.texImage3D(...arguments)}catch(e){K(`WebGLState:`,e)}}function ke(t){return d[t]===void 0?e.getParameter(t):d[t]}function Ae(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function je(t){re.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),re.copy(t))}function Me(t){ie.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ie.copy(t))}function Ne(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))}function Pe(t,n,r){let i=l.get(n).get(t);c[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),c[i]=r)}function Fe(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},F=null,I={},f={},c={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new X(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,re.set(0,0,e.canvas.width,e.canvas.height),ie.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:se,disable:ce,bindFramebuffer:le,drawBuffers:ue,useProgram:de,setBlending:L,setMaterial:me,setFlipSided:he,setCullFace:ge,setLineWidth:_e,setPolygonOffset:ve,setScissorTest:ye,activeTexture:be,bindTexture:R,unbindTexture:xe,compressedTexImage2D:Se,compressedTexImage3D:Ce,texImage2D:De,texImage3D:Oe,pixelStorei:Ae,getParameter:ke,updateUBOMapping:Ne,uniformBlockBinding:Pe,texStorage2D:Te,texStorage3D:Ee,texSubImage2D:z,texSubImage3D:we,compressedTexSubImage2D:B,compressedTexSubImage3D:V,scissor:je,viewport:Me,reset:Fe}}function tg(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new q,u=new WeakMap,d=new Set,f,p=new WeakMap,m=new Set,h=new FinalizationRegistry(e=>m.delete(e)),g=!1;try{g=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function _(e,t){return g?new OffscreenCanvas(e,t):Hs(`canvas`)}function v(e,t,n){let r=1,i=ve(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=_(n,a));let o=t?_(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),G(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&G(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function y(e){return e.generateMipmaps}function b(t){e.generateMipmap(t)}function x(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function S(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];G(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||G(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?Fs:Mc.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function C(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,G(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function w(e,t){return y(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function T(e){let t=new WeakRef(e);r.get(e).__ref=t,m.add(t),h.register(e,t,t)}function E(e){let t=r.get(e).__ref;t!==void 0&&(m.delete(t),h.unregister(t))}function D(e){k(e.target)}function O(e){A(e.target)}function k(e){e.removeEventListener(`dispose`,D),E(e),j(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function A(e){e.removeEventListener(`dispose`,O),E(e),N(e)}function j(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&M(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function M(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function N(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&k(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let P=0;function ee(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function F(t,i){let a=r.get(t);if(t.isVideoTexture&&ge(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)G(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)G(`WebGLRenderer: Texture marked for update but image is incomplete`);else{ce(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function I(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?le(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let te={[uo]:e.REPEAT,[fo]:e.CLAMP_TO_EDGE,[po]:e.MIRRORED_REPEAT},ne={[mo]:e.NEAREST,[ho]:e.NEAREST_MIPMAP_NEAREST,[go]:e.NEAREST_MIPMAP_LINEAR,[_o]:e.LINEAR,[vo]:e.LINEAR_MIPMAP_NEAREST,[yo]:e.LINEAR_MIPMAP_LINEAR},re={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ie(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&G(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,te[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,te[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,te[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,ne[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,ne[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,re[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function ae(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,D),T(n));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=ee(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&M(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function oe(e,t,n){return Math.floor(Math.floor(e/n)/t)}function se(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=oe(n.start,r.width,4),c=oe(t.start,r.width,4);n.start<=i+1&&a===c&&oe(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function ce(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=ae(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=Mc.getPrimaries(Mc.workingColorSpace),r=o.colorSpace===``?null:Mc.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=v(o.image,!1,i.maxTextureSize);t=_e(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=S(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);ie(c,o);let h,g=o.mipmaps,_=o.isVideoTexture!==!0,x=f.__version===void 0||l===!0,T=u.dataReady,E=w(o,t);if(o.isDepthTexture)m=C(o.format===Lo,o.type),x&&(_?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture){if(g.length>0){_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else _?(x&&n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height),T&&se(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){_&&x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,g[0].width,g[0].height,t.depth);for(let i=0,a=g.length;i<a;i++)if(h=g[i],o.format!==1023){if(r!==null){if(_){if(T){if(o.layerUpdates.size>0){let t=rp(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else G(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?T&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],o.format===1023?_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?G(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?T&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(_){if(x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,t.width,t.height,t.depth),T){if(o.layerUpdates.size>0){let i=rp(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data)}else if(o.isData3DTexture)_?(x&&n.texStorage3D(e.TEXTURE_3D,E,m,t.width,t.height,t.depth),T&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(x){if(_)n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<E;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&x){let t=ve(g[0]);n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height)}for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(_){if(x){let r=ve(t);n.texStorage2D(e.TEXTURE_2D,E,m,r.width,r.height)}T&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);y(o)&&o.mipmapsAutoUpdate===!0&&b(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function le(t,o,s){if(o.image.length!==6)return;let c=ae(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=Mc.getPrimaries(Mc.workingColorSpace),r=o.colorSpace===``?null:Mc.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=v(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=_e(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),x=S(o.internalFormat,g,_,o.normalized,o.colorSpace),T=o.isVideoTexture!==!0,E=u.__version===void 0||c===!0,D=l.dataReady,O=w(o,h);ie(e.TEXTURE_CUBE_MAP,o);let k;if(o.isDepthTexture){if(x=C(o.format===Lo,o.type),E){if(T)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,x,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,h.width,h.height,0,g,_,null)}}else if(f){T&&E&&n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,h.width,h.height);for(let t=0;t<6;t++){k=m[t].mipmaps;for(let r=0;r<k.length;r++){let i=k[r];o.format===1023?T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,g,_,i.data):g===null?G(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):T?D&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,i.data)}}}else{if(k=o.mipmaps,T&&E){k.length>0&&O++;let t=ve(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,t.width,t.height)}for(let t=0;t<6;t++)if(p){T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<k.length;r++){let i=k[r].image[t].image;T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,i.width,i.height,0,g,_,i.data)}}else{T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,g,_,m[t]);for(let r=0;r<k.length;r++){let i=k[r];T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,g,_,i.image[t])}}}y(o)&&o.mipmapsAutoUpdate===!0&&b(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function ue(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=S(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),he(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,me(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function de(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=C(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;he(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,me(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,me(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=S(o.internalFormat,c,l,o.normalized,o.colorSpace);he(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,me(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,me(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function fe(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?I(i.depthTexture,0):F(i.depthTexture,0);let u=c.__webglTexture,d=me(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)he(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)he(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function pe(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)fe(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?fe(i.__webglFramebuffer[0],t,0):fe(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),de(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),de(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let L=[];function me(e){return Math.min(i.maxSamples,e.samples)}function he(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function ge(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}function _e(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(Mc.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&G(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):K(`WebGLTextures: Unsupported texture color space:`,n)),t}function ve(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=function(){let e=P;return e>=i.maxTextures&&G(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),P+=1,e},this.resetTextureUnits=function(){P=0},this.getTextureUnits=function(){return P},this.setTextureUnits=function(e){P=e},this.setTexture2D=F,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ce(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ce(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=I,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&ue(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&pe(t)},this.setupRenderTarget=function(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,O),T(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&he(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=S(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=me(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),de(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),ie(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)ue(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else ue(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);y(i)?b(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),ie(c,a),ue(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),y(a)&&b(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),ie(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)ue(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else ue(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);y(i)?b(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&pe(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(y(a)&&a.mipmapsAutoUpdate===!0){let t=x(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),b(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(he(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(L.length=0,L.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&L.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,L))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=pe,this.setupFrameBufferTexture=ue,this.useMultisampledRTT=he,this.dispose=function(){for(let e of m){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?A(t):k(t))}m.clear(),d.clear()}}function ng(e,t){function n(n,r=``){let i,a=Mc.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var rg=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,ig=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,ag=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new jd(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new Wd({vertexShader:rg,fragmentShader:ig,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Yu(new Pd(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},og=class extends Xs{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new ag,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new q,C=null,w=null,T=new jf;T.viewport=new Uc;let E=new jf;E.viewport=new Uc;let D=[T,E],O=new Bf,k=null,A=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new wl,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new wl,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new wl,b[e]=t),t.getHandSpace()};function j(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function M(){r.removeEventListener(`select`,j),r.removeEventListener(`selectstart`,j),r.removeEventListener(`selectend`,j),r.removeEventListener(`squeeze`,j),r.removeEventListener(`squeezestart`,j),r.removeEventListener(`squeezeend`,j),r.removeEventListener(`end`,M),r.removeEventListener(`inputsourceschange`,N);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}k=null,A=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,te.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),w!==null){let e=w.camera;e.fov=w.fov,e.zoom=w.zoom,e.updateProjectionMatrix(),w=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&G(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&G(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,j),r.addEventListener(`selectstart`,j),r.addEventListener(`selectend`,j),r.addEventListener(`squeeze`,j),r.addEventListener(`squeezestart`,j),r.addEventListener(`squeezeend`,j),r.addEventListener(`end`,M),r.addEventListener(`inputsourceschange`,N),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?Lo:Io,a=_.stencil?Ao:To);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new Gc(d.textureWidth,d.textureHeight,{format:Fo,type:bo,depthTexture:new kd(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new Gc(f.framebufferWidth,f.framebufferHeight,{format:Fo,type:bo,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),te.setContext(r),te.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function N(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}function P(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),O.near=E.near=T.near=t,O.far=E.far=T.far=n,(k!==O.near||A!==O.far)&&(r.updateRenderState({depthNear:O.near,depthFar:O.far}),k=O.near,A=O.far),O.layers.mask=e.layers.mask|6,T.layers.mask=O.layers.mask&-5,E.layers.mask=O.layers.mask&-3;let i=e.parent,a=O.cameras;P(O,i);for(let e=0;e<a.length;e++)P(a[e],i);O.projectionMatrix.copy(T.projectionMatrix),O.projectionMatrixInverse.copy(T.projectionMatrixInverse),w===null&&e.isPerspectiveCamera&&(w={camera:e,fov:e.fov,zoom:e.zoom}),ee(e,O,i)};function ee(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=ec*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return O},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(O)},this.getCameraTexture=function(e){return g[e]};let F=null;function I(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==O.cameras.length&&(O.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=D[n];o===void 0&&(o=new jf,o.layers.enable(n),o.viewport=new Uc,D[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(O.matrix.copy(o.matrix),O.matrix.decompose(O.position,O.quaternion,O.scale)),i===!0&&O.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new jd,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}F&&F(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}let te=new ap;te.setAnimationLoop(I),this.setAnimationLoop=function(e){F=e},this.dispose=function(){}}},sg=new Jc,cg=new Y;cg.set(-1,0,0,0,1,0,0,0,1);function lg(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,Bd(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(sg.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(cg),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function ug(e,t,n,r){let i={},a={};function o(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])}function s(e,n){let o=i[e.id];o===void 0&&(m(e),o=c(e),i[e.id]=o,e.addEventListener(`dispose`,g));let s=n.program;r.updateUBOMapping(e,s);let u=t.render.frame;a[e.id]!==u&&(l(e),a[e.id]=u)}function c(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}function l(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)u(t[n],e,n,a);else u(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function u(t,n,r,i){if(f(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=h(i,!0);d(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else d(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function d(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function f(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)p(i[n],e,n)===!0&&(t=!0);return t}return p(i,r,a)}function p(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function m(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=h(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function h(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?G(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):G(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function g(t){let n=t.target;n.removeEventListener(`dispose`,g),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function _(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}return{bind:o,update:s,dispose:_}}var dg=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),fg=null;function pg(){return fg===null&&(fg=new Qu(dg,16,16,Bo,Do),fg.name=`DFG_LUT`,fg.minFilter=_o,fg.magFilter=_o,fg.wrapS=fo,fg.wrapT=fo,fg.generateMipmaps=!1,fg.needsUpdate=!0),fg}var mg=class{constructor(e={}){let{canvas:t=Us(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=bo}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([Ho,Vo,zo]),g=new Set([bo,To,Co,Ao,Oo,ko]),_=new Uint32Array(4),v=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[]},b=null,x=null,S=[],C=[],w=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,E=!1,D=null,O=null,k=null,A=null;this._outputColorSpace=Ns;let j=0,M=0,N=null,P=-1,ee=null,F=new Uc,I=new Uc,te=null,ne=new X(0),re=0,ie=t.width,ae=t.height,oe=1,se=null,ce=null,le=new Uc(0,0,ie,ae),ue=new Uc(0,0,ie,ae),de=!1,fe=new dd,pe=new pd,L=!1,me=!1,he=new Jc,ge=new J,_e=new Uc,ve={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ye=!1;function be(){return N===null?oe:1}let R=n;function xe(e,n){return t.getContext(e,n)}let Se,Ce,z,we,B,V,Te,Ee,De,Oe,ke,Ae,je,Me,Ne,Pe,Fe,Ie,Le,Re,ze,Be,Ve;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,We,!1),t.addEventListener(`webglcontextrestored`,Ge,!1),t.addEventListener(`webglcontextcreationerror`,H,!1),R===null){let t=`webgl2`;if(R=xe(t,e),R===null)throw xe(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}He()}catch(e){throw t.removeEventListener(`webglcontextlost`,We,!1),t.removeEventListener(`webglcontextrestored`,Ge,!1),t.removeEventListener(`webglcontextcreationerror`,H,!1),K(`WebGLRenderer: `+e.message),e}function He(){Se=new Pp(R),Se.init(),ze=new ng(R,Se),Ce=new mp(R,Se,e,ze),z=new eg(R,Se),Ce.reversedDepthBuffer&&d&&z.buffers.depth.setReversed(!0),O=R.createFramebuffer(),k=R.createFramebuffer(),A=R.createFramebuffer(),we=new Lp(R),B=new Ph,V=new tg(R,Se,z,B,Ce,ze,we),Te=new Np(T),Ee=new op(R),Be=new fp(R,Ee),De=new Fp(R,Ee,we,Be),Oe=new zp(R,De,Ee,Be,we),Ie=new Rp(R,Ce,V),Ne=new hp(B),ke=new Nh(T,Te,Se,Ce,Be,Ne),Ae=new lg(T,B),je=new Rh,Me=new Gh(Se),Fe=new dp(T,Te,z,Oe,p,s),Pe=new $h(T,Oe,Ce),Ve=new ug(R,we,Ce,z),Le=new pp(R,Se,we),Re=new Ip(R,Se,we),we.programs=ke.programs,T.capabilities=Ce,T.extensions=Se,T.properties=B,T.renderLists=je,T.shadowMap=Pe,T.state=z,T.info=we}m!==1009&&(w=new Vp(m,t.width,t.height,o,r,i));let Ue=new og(T,R);this.xr=Ue,this.getContext=function(){return R},this.getContextAttributes=function(){return R.getContextAttributes()},this.forceContextLoss=function(){let e=Se.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Se.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return oe},this.setPixelRatio=function(e){e!==void 0&&(oe=e,this.setSize(ie,ae,!1))},this.getSize=function(e){return e.set(ie,ae)},this.setSize=function(e,n,r=!0){Ue.isPresenting?G(`WebGLRenderer: Can't change size while VR device is presenting.`):(ie=e,ae=n,t.width=Math.floor(e*oe),t.height=Math.floor(n*oe),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(ie*oe,ae*oe).floor()},this.setDrawingBufferSize=function(e,n,r){ie=e,ae=n,oe=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009)K(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){G(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}w.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(F)},this.getViewport=function(e){return e.copy(le)},this.setViewport=function(e,t,n,r){e.isVector4?le.set(e.x,e.y,e.z,e.w):le.set(e,t,n,r),z.viewport(F.copy(le).multiplyScalar(be()).round())},this.getScissor=function(e){return e.copy(ue)},this.setScissor=function(e,t,n,r){e.isVector4?ue.set(e.x,e.y,e.z,e.w):ue.set(e,t,n,r),z.scissor(I.copy(ue).multiplyScalar(be()).round())},this.getScissorTest=function(){return de},this.setScissorTest=function(e){z.setScissorTest(de=e)},this.setOpaqueSort=function(e){se=e},this.setTransparentSort=function(e){ce=e},this.getClearColor=function(e){return e.copy(Fe.getClearColor())},this.setClearColor=function(){Fe.setClearColor(...arguments)},this.getClearAlpha=function(){return Fe.getClearAlpha()},this.setClearAlpha=function(){Fe.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(N!==null){let t=N.texture.format;e=h.has(t)}if(e){let e=N.texture.type,t=g.has(e),n=Fe.getClearColor(),r=Fe.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,R.clearBufferuiv(R.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,R.clearBufferiv(R.COLOR,0,v))}else r|=R.COLOR_BUFFER_BIT}t&&(r|=R.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=R.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&R.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),D=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,We,!1),t.removeEventListener(`webglcontextrestored`,Ge,!1),t.removeEventListener(`webglcontextcreationerror`,H,!1),Fe.dispose(),je.dispose(),Me.dispose(),V.dispose(),B.dispose(),Te.dispose(),Oe.dispose(),De.dispose(),Be.dispose(),Ve.dispose(),ke.dispose(),Ue.dispose(),Ue.removeEventListener(`sessionstart`,Qe),Ue.removeEventListener(`sessionend`,$e),et.stop()};function We(e){e.preventDefault(),Gs(`WebGLRenderer: Context Lost.`),E=!0}function Ge(){Gs(`WebGLRenderer: Context Restored.`),E=!1;let e=we.autoReset,t=Pe.enabled,n=Pe.autoUpdate,r=Pe.needsUpdate,i=Pe.type;He(),we.autoReset=e,Pe.enabled=t,Pe.autoUpdate=n,Pe.needsUpdate=r,Pe.type=i}function H(e){K(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function Ke(e){let t=e.target;t.removeEventListener(`dispose`,Ke),qe(t)}function qe(e){Je(e),B.remove(e)}function Je(e){let t=B.get(e).programs;t!==void 0&&(t.forEach(function(e){ke.releaseProgram(e)}),e.isShaderMaterial&&ke.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=ve);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=dt(e,t,n,r,i);z.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=De.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;Be.setup(i,r,s,n,c);let h,g=Le;if(c!==null&&(h=Ee.get(c),g=Re,g.setIndex(h)),i.isMesh)r.wireframe===!0?(z.setLineWidth(r.wireframeLinewidth*be()),g.setMode(R.LINES)):g.setMode(R.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),z.setLineWidth(e*be()),i.isLineSegments?g.setMode(R.LINES):i.isLineLoop?g.setMode(R.LINE_LOOP):g.setMode(R.LINE_STRIP)}else i.isPoints?g.setMode(R.POINTS):i.isSprite&&g.setMode(R.TRIANGLES);if(i.isBatchedMesh){if(Se.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?Ee.get(c).bytesPerElement:1,o=B.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(R,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function Ye(e,t,n,r){D!==null&&e.isNodeMaterial&&D.setObject(r,e),L===!0&&Ne.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,st(e,t,r),e.side=0,e.needsUpdate=!0,st(e,t,r),e.side=2):st(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),D!==null&&D.renderStart(e,t,n),x=Me.get(n),x.init(t),C.push(x),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),x.setupLights(),D!==null&&D.updateLights(x.state.lightsArray),me=this.localClippingEnabled,L=Ne.init(this.clippingPlanes,me),L===!0&&Ne.setGlobalState(this.clippingPlanes,t),D!==null&&Pe.render(x.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];Ye(o,n,t,e),r.add(o)}else Ye(i,n,t,e),r.add(i)}}),x=C.pop(),D!==null&&D.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=B.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Se.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let Xe=null;function Ze(e){Xe&&Xe(e)}function Qe(){et.stop()}function $e(){et.start()}let et=new ap;et.setAnimationLoop(Ze),typeof self<`u`&&et.setContext(self),this.setAnimationLoop=function(e){Xe=e,Ue.setAnimationLoop(e),e===null?et.stop():et.start()},Ue.addEventListener(`sessionstart`,Qe),Ue.addEventListener(`sessionend`,$e),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){K(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(E===!0)return;D!==null&&D.renderStart(e,t);let n=Ue.enabled===!0&&Ue.isPresenting===!0,r=w!==null&&(N===null||n)&&w.begin(T,N);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),Ue.enabled===!0&&Ue.isPresenting===!0&&(w===null||w.isCompositing()===!1)&&(Ue.cameraAutoUpdate===!0&&Ue.updateCamera(t),t=Ue.getCamera()),e.isScene===!0&&e.onBeforeRender(T,e,t,N),x=Me.get(e,C.length),x.init(t),x.state.textureUnits=V.getTextureUnits(),C.push(x),he.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?pe.setFromArrayCamera(t):fe.setFromProjectionMatrix(he,zs,t.reversedDepth),me=this.localClippingEnabled,L=Ne.init(this.clippingPlanes,me),b=je.get(e,S.length),b.init(),S.push(b),this.info.render.frame++,Ue.enabled===!0&&Ue.isPresenting===!0){let e=T.xr.getDepthSensingMesh();e!==null&&tt(e,t,-1/0,T.sortObjects)}tt(e,t,0,T.sortObjects),b.finish(),D!==null&&D.updateLights(x.state.lightsArray),T.sortObjects===!0&&b.sort(se,ce),ye=Ue.enabled===!1||Ue.isPresenting===!1||Ue.hasDepthSensing()===!1,ye&&Fe.addToRenderList(b,e),this.info.autoReset===!0&&this.info.reset(),L===!0&&Ne.beginShadows();let i=x.state.shadowsArray;if(Pe.render(i,e,t),L===!0&&Ne.endShadows(),(r&&w.hasRenderPass())===!1){let n=b.opaque,r=b.transmissive;if(x.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)rt(n,r,e,i[t]);ye&&Fe.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];nt(b,e,n,n.viewport)}}else r.length>0&&rt(n,r,e,t),ye&&Fe.render(e),nt(b,e,t)}N!==null&&M===0&&(V.updateMultisampleRenderTarget(N),V.updateRenderTargetMipmap(N)),r&&w.end(T),e.isScene===!0&&e.onAfterRender(T,e,t),Be.resetDefaultState(),P=-1,ee=null,C.pop(),C.length>0?(x=C[C.length-1],V.setTextureUnits(x.state.textureUnits),L===!0&&Ne.setGlobalState(T.clippingPlanes,x.state.camera)):x=null,S.pop(),b=S.length>0?S[S.length-1]:null,D!==null&&D.renderEnd()};function tt(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)x.pushLight(e),e.castShadow&&x.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?pe:fe;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&_e.setFromMatrixPosition(e.matrixWorld).applyMatrix4(he);let i=Oe.update(e),a=e.material;a.visible&&b.push(e,i,a,n,_e.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?pe:fe;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=Oe.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),_e.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),_e.copy(e.boundingSphere.center)),_e.applyMatrix4(e.matrixWorld).applyMatrix4(he)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&b.push(e,i,c,n,_e.z,s,t)}}else a.visible&&b.push(e,i,a,n,_e.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)tt(i[e],t,n,r)}function nt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;x.setupLightsView(n),L===!0&&Ne.setGlobalState(T.clippingPlanes,n),r&&z.viewport(F.copy(r)),i.length>0&&it(i,t,n),a.length>0&&it(a,t,n),o.length>0&&it(o,t,n),z.buffers.depth.setTest(!0),z.buffers.depth.setMask(!0),z.buffers.color.setMask(!0),z.setPolygonOffset(!1)}function rt(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[r.id]===void 0){let e=Se.has(`EXT_color_buffer_half_float`)||Se.has(`EXT_color_buffer_float`);x.state.transmissionRenderTarget[r.id]=new Gc(1,1,{generateMipmaps:!0,type:e?Do:bo,minFilter:yo,samples:Math.max(4,Ce.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:Mc.workingColorSpace})}let a=x.state.transmissionRenderTarget[r.id],o=r.viewport||F;a.setSize(o.z*T.transmissionResolutionScale,o.w*T.transmissionResolutionScale);let s=T.getRenderTarget(),c=T.getActiveCubeFace(),l=T.getActiveMipmapLevel();T.setRenderTarget(a),T.getClearColor(ne),re=T.getClearAlpha(),re<1&&T.setClearColor(0xffffff,.5),T.clear(),ye&&Fe.render(n);let u=T.toneMapping;T.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),x.setupLightsView(r),L===!0&&Ne.setGlobalState(T.clippingPlanes,r),it(e,n,r),V.updateMultisampleRenderTarget(a),V.updateRenderTargetMipmap(a),Se.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,at(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(V.updateMultisampleRenderTarget(a),V.updateRenderTargetMipmap(a))}T.setRenderTarget(s,c,l),T.setClearColor(ne,re),d!==void 0&&(r.viewport=d),T.toneMapping=u}function it(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&at(o,t,n,s,l,c)}}function at(e,t,n,r,i,a){D!==null&&i.isNodeMaterial&&D.setObject(e,i),e.onBeforeRender(T,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(T,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=2):T.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(T,t,n,r,i,a)}function ot(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function st(e,t,n){t.isScene!==!0&&(t=ve);let r=B.get(e),i=x.state.lights,a=x.state.shadowsArray,o=i.state.version,s=ke.getParameters(e,i.state,a,t,n,x.state.lightProbeGridArray),c=ke.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Te.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,Ke),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return ut(e,s),d}else s.uniforms=ke.getUniforms(e),D!==null&&e.isNodeMaterial&&D.build(e,n,s),e.onBeforeCompile(s,T),d=ke.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Ne.uniform),ut(e,s),r.needsLights=pt(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=ot(x.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function ct(e,t,n,r,i){let a=B.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=st(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function lt(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=Xm.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function ut(e,t){let n=B.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function dt(e,t,n,r,i){t.isScene!==!0&&(t=ve),V.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=N===null?T.outputColorSpace:N.isXRRenderTarget===!0?N.texture.colorSpace:Mc.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Te.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(N===null||N.isXRRenderTarget===!0)&&(h=T.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=B.get(r),b=x.state.lights;if(L===!0&&(me===!0||e!==ee)){let t=e===ee&&r.id===P;Ne.setState(r,e,t)}let S=!1,C=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==b.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?S=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==Ne.numPlanes||v.numIntersection!==Ne.numIntersection)?S=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===ot(x.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(C=!0):S=!0:S=!0:(S=!0,v.__version=r.version);let w=v.currentProgram;(S===!0||C===!0)&&(w=C===!0?ct(r,t,i,s,h):st(r,t,i),D&&r.isNodeMaterial&&D.onUpdateProgram(r,w,v));let E=!1,O=!1,k=!1,A=w.getUniforms(),j=v.uniforms;if(z.useProgram(w.program)&&(E=!0,O=!0,k=!0),r.id!==P&&(P=r.id,O=!0),E||ee!==e){z.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),A.setValue(R,`projectionMatrix`,e.projectionMatrix),A.setValue(R,`viewMatrix`,e.matrixWorldInverse);let t=A.map.cameraPosition;t!==void 0&&t.setValue(R,ge.setFromMatrixPosition(e.matrixWorld)),Ce.logarithmicDepthBuffer&&A.setValue(R,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&A.setValue(R,`isOrthographic`,e.isOrthographicCamera===!0),ee!==e&&(ee=e,O=!0,k=!0)}if(v.needsLights&&(b.state.sunShadowMap.length>0&&A.setValue(R,`sunShadowMap`,b.state.sunShadowMap,V),b.state.directionalShadowMap.length>0&&A.setValue(R,`directionalShadowMap`,b.state.directionalShadowMap,V),b.state.spotShadowMap.length>0&&A.setValue(R,`spotShadowMap`,b.state.spotShadowMap,V),b.state.pointShadowMap.length>0&&A.setValue(R,`pointShadowMap`,b.state.pointShadowMap,V)),i.isSkinnedMesh){A.setOptional(R,i,`bindMatrix`),A.setOptional(R,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),A.setValue(R,`boneTexture`,e.boneTexture,V))}i.isBatchedMesh&&(A.setOptional(R,i,`batchingTexture`),A.setValue(R,`batchingTexture`,i._matricesTexture,V),A.setOptional(R,i,`batchingIdTexture`),A.setValue(R,`batchingIdTexture`,i._indirectTexture,V),A.setOptional(R,i,`batchingColorTexture`),i._colorsTexture!==null&&A.setValue(R,`batchingColorTexture`,i._colorsTexture,V));let M=n.morphAttributes;if((M.position!==void 0||M.normal!==void 0||M.color!==void 0)&&Ie.update(i,n,w),(O||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,A.setValue(R,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(j.envMapIntensity.value=t.environmentIntensity),j.dfgLUT!==void 0&&(j.dfgLUT.value=pg()),O){if(A.setValue(R,`toneMappingExposure`,T.toneMappingExposure),v.needsLights&&ft(j,k),a&&r.fog===!0&&Ae.refreshFogUniforms(j,a),Ae.refreshMaterialUniforms(j,r,oe,ae,x.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=y,t=0;for(let n of x.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;j.probesSH.value=e.textures,j.probesMin.value=e.min,j.probesMax.value=e.max,j.probesResolution.value=e.resolution}Xm.upload(R,lt(v),j,V)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(Xm.upload(R,lt(v),j,V),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&A.setValue(R,`center`,i.center),A.setValue(R,`modelViewMatrix`,i.modelViewMatrix),A.setValue(R,`normalMatrix`,i.normalMatrix),A.setValue(R,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];Ve.update(n,w),Ve.bind(n,w)}}return w}function ft(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function pt(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return M},this.getRenderTarget=function(){return N},this.setRenderTargetTextures=function(e,t,n){let r=B.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),B.get(e.texture).__webglTexture=t,B.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=B.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){N=e,j=t,M=n;let r=null,i=!1,a=!1;if(e){let o=B.get(e);if(o.__useDefaultFramebuffer!==void 0){z.bindFramebuffer(R.FRAMEBUFFER,o.__webglFramebuffer),F.copy(e.viewport),I.copy(e.scissor),te=e.scissorTest,z.viewport(F),z.scissor(I),z.setScissorTest(te),P=-1;return}if(o.__webglFramebuffer===void 0)V.setupRenderTarget(e);else if(o.__hasExternalTextures)V.rebindTextures(e,B.get(e.texture).__webglTexture,B.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&B.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);V.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=B.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&V.useMultisampledRTT(e)===!1?B.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,F.copy(e.viewport),I.copy(e.scissor),te=e.scissorTest}else F.copy(le).multiplyScalar(oe).floor(),I.copy(ue).multiplyScalar(oe).floor(),te=de;if(n!==0&&(r=O),z.bindFramebuffer(R.FRAMEBUFFER,r)&&z.drawBuffers(e,r),z.viewport(F),z.scissor(I),z.setScissorTest(te),i){let r=B.get(e.texture);R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=B.get(e.textures[t]);R.framebufferTextureLayer(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=B.get(e.texture);R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,t.__webglTexture,n)}P=-1};function mt(e){let t=B.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=Ce.textureFormatReadable(e.format),t.__typeReadable=Ce.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){K(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=B.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){z.bindFramebuffer(R.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&R.readBuffer(R.COLOR_ATTACHMENT0+s);let u=mt(o);if(u.__formatReadable===!1){K(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){K(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&R.readPixels(t,n,r,i,ze.convert(c),ze.convert(l),a)}finally{let e=N===null?null:B.get(N).__webglFramebuffer;z.bindFramebuffer(R.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=B.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){z.bindFramebuffer(R.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&R.readBuffer(R.COLOR_ATTACHMENT0+s);let d=mt(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=R.createBuffer();R.bindBuffer(R.PIXEL_PACK_BUFFER,f),R.bufferData(R.PIXEL_PACK_BUFFER,a.byteLength,R.STREAM_READ),R.readPixels(t,n,r,i,ze.convert(l),ze.convert(u),0),R.bindBuffer(R.PIXEL_PACK_BUFFER,null);let p=N===null?null:B.get(N).__webglFramebuffer;z.bindFramebuffer(R.FRAMEBUFFER,p);let m=R.fenceSync(R.SYNC_GPU_COMMANDS_COMPLETE,0);return R.flush(),await Js(R,m,4),R.bindBuffer(R.PIXEL_PACK_BUFFER,f),R.getBufferSubData(R.PIXEL_PACK_BUFFER,0,a),R.bindBuffer(R.PIXEL_PACK_BUFFER,null),R.deleteBuffer(f),R.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;V.setTexture2D(e,0),R.copyTexSubImage2D(R.TEXTURE_2D,n,0,0,o,s,i,a),z.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=ze.convert(t.format),_=ze.convert(t.type),v;t.isData3DTexture?(V.setTexture3D(t,0),v=R.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(V.setTexture2DArray(t,0),v=R.TEXTURE_2D_ARRAY):(V.setTexture2D(t,0),v=R.TEXTURE_2D),z.activeTexture(R.TEXTURE0),z.pixelStorei(R.UNPACK_FLIP_Y_WEBGL,t.flipY),z.pixelStorei(R.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),z.pixelStorei(R.UNPACK_ALIGNMENT,t.unpackAlignment);let y=z.getParameter(R.UNPACK_ROW_LENGTH),b=z.getParameter(R.UNPACK_IMAGE_HEIGHT),x=z.getParameter(R.UNPACK_SKIP_PIXELS),S=z.getParameter(R.UNPACK_SKIP_ROWS),C=z.getParameter(R.UNPACK_SKIP_IMAGES);z.pixelStorei(R.UNPACK_ROW_LENGTH,h.width),z.pixelStorei(R.UNPACK_IMAGE_HEIGHT,h.height),z.pixelStorei(R.UNPACK_SKIP_PIXELS,l),z.pixelStorei(R.UNPACK_SKIP_ROWS,u),z.pixelStorei(R.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=B.get(e),r=B.get(t),h=B.get(n.__renderTarget),g=B.get(r.__renderTarget);z.bindFramebuffer(R.READ_FRAMEBUFFER,h.__webglFramebuffer),z.bindFramebuffer(R.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(R.framebufferTextureLayer(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,B.get(e).__webglTexture,i,d+n),R.framebufferTextureLayer(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,B.get(t).__webglTexture,a,m+n)),R.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,R.DEPTH_BUFFER_BIT,R.NEAREST);z.bindFramebuffer(R.READ_FRAMEBUFFER,null),z.bindFramebuffer(R.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||B.has(e)){let n=B.get(e),r=B.get(t);z.bindFramebuffer(R.READ_FRAMEBUFFER,k),z.bindFramebuffer(R.DRAW_FRAMEBUFFER,A);for(let e=0;e<c;e++)w?R.framebufferTextureLayer(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):R.framebufferTexture2D(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,n.__webglTexture,i),T?R.framebufferTextureLayer(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):R.framebufferTexture2D(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,r.__webglTexture,a),i===0?T?R.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):R.copyTexSubImage2D(v,a,f,p,l,u,o,s):R.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,R.COLOR_BUFFER_BIT,R.NEAREST);z.bindFramebuffer(R.READ_FRAMEBUFFER,null),z.bindFramebuffer(R.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?R.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?R.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):R.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?R.texSubImage2D(R.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?R.compressedTexSubImage2D(R.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):R.texSubImage2D(R.TEXTURE_2D,a,f,p,o,s,g,_,h);z.pixelStorei(R.UNPACK_ROW_LENGTH,y),z.pixelStorei(R.UNPACK_IMAGE_HEIGHT,b),z.pixelStorei(R.UNPACK_SKIP_PIXELS,x),z.pixelStorei(R.UNPACK_SKIP_ROWS,S),z.pixelStorei(R.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&R.generateMipmap(v),z.unbindTexture()},this.initRenderTarget=function(e){B.get(e).__webglFramebuffer===void 0&&V.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?V.setTextureCube(e,0):e.isData3DTexture?V.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?V.setTexture2DArray(e,0):V.setTexture2D(e,0),z.unbindTexture()},this.resetState=function(){j=0,M=0,N=null,z.reset(),Be.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return zs}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Mc._getDrawingBufferColorSpace(e),t.unpackColorSpace=Mc._getUnpackColorSpace()}};function hg(e){let t=new Tu;return t.setAttribute(`position`,new uu(e.mesh.positions,3)),t.setAttribute(`normal`,new uu(e.mesh.normals,3)),t.setAttribute(`uv`,new uu(e.mesh.uvs,2)),t.setIndex(new uu(e.mesh.indices,1)),t.computeBoundingSphere(),t}var gg=(e,t)=>e.parentPivotId?1+gg(t.get(e.parentPivotId)??{...e,parentPivotId:null},t):0;function _g(e,t,n,r=[]){let i=new Sl,a=new Map(r.map(e=>[e.id,e])),o=new Map;for(let e of[...r].sort((e,t)=>gg(e,a)-gg(t,a))){let t=e.parentPivotId?a.get(e.parentPivotId):void 0,n=new Sl;n.name=e.id;let r=t?.origin??[0,0,0];n.position.set(e.origin[0]-r[0],e.origin[1]-r[1],e.origin[2]-r[2]),((t?o.get(t.id):void 0)??i).add(n),o.set(e.id,n)}let s=new Map;for(let c of e){let e=r.filter(e=>e.partIds.includes(c.partId)).sort((e,t)=>gg(t,a)-gg(e,a))[0],l=e?.origin??[0,0,0],u=new Yu(hg(c),n.get(c.material,t));u.name=c.partId;let d=c.transform.position;u.position.set(d[0]-l[0],d[1]-l[1],d[2]-l[2]),u.renderOrder=c.material.opacity<.999?2:0,((e?o.get(e.id):void 0)??i).add(u),s.set(c.partId,u)}return{root:i,pivots:o,parts:s}}function vg(e){e.traverse(e=>{(e instanceof Yu||e instanceof Ed)&&e.geometry.dispose()})}function yg(e,t,n){let r=new Qu(e.data,e.width,e.height,Fo);return r.colorSpace=t?Ns:``,r.wrapS=uo,r.wrapT=uo,r.magFilter=n?mo:_o,r.minFilter=n?mo:yo,r.generateMipmaps=!n,r.needsUpdate=!0,r}function bg(){let e=new Map,t=new Map,n=(t,n,r)=>{let i=Te(t,n),a=we(i),o=e.get(a);if(o)return o;let s=V(i),c={map:yg(s.baseColor,!0,r),normalMap:yg(s.normal,!1,r),metalRoughMap:yg(s.metallicRoughness,!1,r)};return e.set(a,c),c};return{get(e,r){let i=JSON.stringify([e,r]),a=t.get(i);if(a)return a;let o=r===`retro-ps1`,s=e.opacity<.999,c=e.texture!==`flat`,l=n(e,r,o),u=e.paint?.iridescence??0,d=new qd({map:l.map,...c?{normalMap:l.normalMap,roughnessMap:l.metalRoughMap,metalnessMap:l.metalRoughMap}:{},roughness:c?1:e.roughness,metalness:c?1:e.metalness,clearcoat:e.clearcoat,clearcoatRoughness:e.paint?.clearcoatRoughness??.05,iridescence:u,iridescenceIOR:1.6,iridescenceThicknessRange:[250,650],transparent:s,opacity:e.opacity,depthWrite:!s,emissive:new X(e.emissiveColor),emissiveIntensity:e.emissiveIntensity*2,flatShading:o});return t.set(i,d),d},dispose(){for(let e of t.values())e.dispose();for(let t of e.values())for(let e of Object.values(t))e.dispose();t.clear(),e.clear()}}}var xg={front:new J(.25,.15,1),rear:new J(-.25,.2,-1),side:new J(1,.12,0),"three-quarter":new J(.75,.35,.8),wheel:new J(1,.1,.15)};function Sg(e,t,n){e.set(t,n)}function Cg(e,t){if(t!==`wheel`)return e;let n=e.filter(e=>e.partId.startsWith(`wheel.front.left`));return n.length>0?n:e}function wg(e=112,t=84){let n=document.createElement(`canvas`),r=new mg({canvas:n,antialias:!0,alpha:!0,preserveDrawingBuffer:!0});r.setPixelRatio(1),r.setSize(e,t,!1),r.outputColorSpace=Ns,r.toneMapping=4;let i=new jl;i.add(new yf(0xffffff,4212824,1.6));let a=new If(0xffffff,1.8);a.position.set(3,5,4),i.add(a);let o=new jf(30,e/t,.01,100),s=bg(),c=new Map;return{getCached:e=>c.get(e),render(a){let l=c.get(a.cacheKey);if(l)return l;let u=a.width??e,d=a.height??t;r.setSize(u,d,!1),o.aspect=u/d,o.updateProjectionMatrix();let f=_g(Cg(a.parts,a.view),a.style,s).root;i.add(f);let p=new Kl().setFromObject(f),m=p.getCenter(new J),h=Math.max(.05,p.getSize(new J).length()/2),g=(xg[a.view]??xg[`three-quarter`]??new J(1,1,1)).clone().normalize();o.position.copy(m).addScaledVector(g,h/Math.sin(wc.degToRad(o.fov/2))*.95),o.lookAt(m),r.setClearColor(0,0),r.clear(),r.render(i,o);let _=n.toDataURL(`image/png`);return i.remove(f),vg(f),Sg(c,a.cacheKey,_),_},dispose(){s.dispose(),r.dispose(),c.clear()}}}var Tg={type:`change`},Eg={type:`start`},Dg={type:`end`},Og=new Iu,kg=new ku,Ag=Math.cos(70*wc.DEG2RAD),jg=new J,Mg=2*Math.PI,Ng={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},Pg=1e-6,Fg=class extends np{constructor(e,t=null){super(e,t),this.state=Ng.NONE,this.target=new J,this.cursor=new J,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:`ArrowLeft`,UP:`ArrowUp`,RIGHT:`ArrowRight`,BOTTOM:`ArrowDown`},this.mouseButtons={LEFT:co.ROTATE,MIDDLE:co.DOLLY,RIGHT:co.PAN},this.touches={ONE:lo.ROTATE,TWO:lo.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._cursorStyle=`auto`,this._domElementKeyEvents=null,this._lastPosition=new J,this._lastQuaternion=new Tc,this._lastTargetPosition=new J,this._quat=new Tc().setFromUnitVectors(e.up,new J(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new $f,this._sphericalDelta=new $f,this._scale=1,this._panOffset=new J,this._rotateStart=new q,this._rotateEnd=new q,this._rotateDelta=new q,this._panStart=new q,this._panEnd=new q,this._panDelta=new q,this._dollyStart=new q,this._dollyEnd=new q,this._dollyDelta=new q,this._dollyDirection=new J,this._mouse=new q,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=Lg.bind(this),this._onPointerDown=Ig.bind(this),this._onPointerUp=Rg.bind(this),this._onContextMenu=Gg.bind(this),this._onMouseWheel=Vg.bind(this),this._onKeyDown=Hg.bind(this),this._onTouchStart=Ug.bind(this),this._onTouchMove=Wg.bind(this),this._onMouseDown=zg.bind(this),this._onMouseMove=Bg.bind(this),this._interceptControlDown=Kg.bind(this),this._interceptControlUp=qg.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}set cursorStyle(e){this._cursorStyle=e,e===`grab`?this.domElement.style.cursor=`grab`:this.domElement.style.cursor=`auto`}get cursorStyle(){return this._cursorStyle}connect(e){super.connect(e),this.domElement.addEventListener(`pointerdown`,this._onPointerDown),this.domElement.addEventListener(`pointercancel`,this._onPointerUp),this.domElement.addEventListener(`contextmenu`,this._onContextMenu),this.domElement.addEventListener(`wheel`,this._onMouseWheel,{passive:!1}),this.domElement.ownerDocument.addEventListener(`keydown`,this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction=`none`}disconnect(){this.state=Ng.NONE,this.domElement.removeEventListener(`pointerdown`,this._onPointerDown),this.domElement.ownerDocument.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.removeEventListener(`pointerup`,this._onPointerUp),this.domElement.removeEventListener(`pointercancel`,this._onPointerUp),this.domElement.removeEventListener(`wheel`,this._onMouseWheel),this.domElement.removeEventListener(`contextmenu`,this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.ownerDocument.removeEventListener(`keydown`,this._interceptControlDown,{capture:!0}),this.domElement.ownerDocument.removeEventListener(`keyup`,this._interceptControlUp,{capture:!0}),this._controlActive=!1,this._pointers.length=0,this._pointerPositions={},this.domElement.style.touchAction=``,this.domElement.style.cursor=`auto`}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(e){e.addEventListener(`keydown`,this._onKeyDown),this._domElementKeyEvents=e}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener(`keydown`,this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(Tg),this.update(),this.state=Ng.NONE}pan(e,t){this._pan(e,t),this.update()}dollyIn(e){this._dollyIn(e),this.update()}dollyOut(e){this._dollyOut(e),this.update()}rotateLeft(e){this._rotateLeft(e),this.update()}rotateUp(e){this._rotateUp(e),this.update()}update(e=null){let t=this.object.position;jg.copy(t).sub(this.target),jg.applyQuaternion(this._quat),this._spherical.setFromVector3(jg),this.autoRotate&&this.state===Ng.NONE&&this._rotateLeft(this._getAutoRotationAngle(e)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let n=this.minAzimuthAngle,r=this.maxAzimuthAngle;isFinite(n)&&isFinite(r)&&(n<-Math.PI?n+=Mg:n>Math.PI&&(n-=Mg),r<-Math.PI?r+=Mg:r>Math.PI&&(r-=Mg),n<=r?this._spherical.theta=Math.max(n,Math.min(r,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(n+r)/2?Math.max(n,this._spherical.theta):Math.min(r,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let i=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{let e=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),i=e!=this._spherical.radius}if(jg.setFromSpherical(this._spherical),jg.applyQuaternion(this._quatInverse),t.copy(this.target).add(jg),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let e=null;if(this.object.isPerspectiveCamera){let t=jg.length();e=this._clampDistance(t*this._scale);let n=t-e;this.object.position.addScaledVector(this._dollyDirection,n),this.object.updateMatrixWorld(),i=!!n}else if(this.object.isOrthographicCamera){let t=new J(this._mouse.x,this._mouse.y,0);t.unproject(this.object);let n=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),i=n!==this.object.zoom;let r=new J(this._mouse.x,this._mouse.y,0);r.unproject(this.object),this.object.position.sub(r).add(t),this.object.updateMatrixWorld(),e=jg.length()}else console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled.`),this.zoomToCursor=!1;e!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(e).add(this.object.position):(Og.origin.copy(this.object.position),Og.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(Og.direction))<Ag?this.object.lookAt(this.target):(kg.setFromNormalAndCoplanarPoint(this.object.up,this.target),Og.intersectPlane(kg,this.target))))}else if(this.object.isOrthographicCamera){let e=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),e!==this.object.zoom&&(this.object.updateProjectionMatrix(),i=!0)}return this._scale=1,this._performCursorZoom=!1,i||this._lastPosition.distanceToSquared(this.object.position)>Pg||8*(1-this._lastQuaternion.dot(this.object.quaternion))>Pg||this._lastTargetPosition.distanceToSquared(this.target)>Pg?(this.dispatchEvent(Tg),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(e){return e===null?Mg/60/60*this.autoRotateSpeed:Mg/60*this.autoRotateSpeed*e}_getZoomScale(e){let t=Math.abs(e*.01);return .95**(this.zoomSpeed*t)}_rotateLeft(e){this._sphericalDelta.theta-=e}_rotateUp(e){this._sphericalDelta.phi-=e}_panLeft(e,t){jg.setFromMatrixColumn(t,0),jg.multiplyScalar(-e),this._panOffset.add(jg)}_panUp(e,t){this.screenSpacePanning===!0?jg.setFromMatrixColumn(t,1):(jg.setFromMatrixColumn(t,0),jg.crossVectors(this.object.up,jg)),jg.multiplyScalar(e),this._panOffset.add(jg)}_pan(e,t){let n=this.domElement;if(this.object.isPerspectiveCamera){let r=this.object.position;jg.copy(r).sub(this.target);let i=jg.length();i*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*e*i/n.clientHeight,this.object.matrix),this._panUp(2*t*i/n.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(e*(this.object.right-this.object.left)/this.object.zoom/n.clientWidth,this.object.matrix),this._panUp(t*(this.object.top-this.object.bottom)/this.object.zoom/n.clientHeight,this.object.matrix)):(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - pan disabled.`),this.enablePan=!1)}_dollyOut(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=e:(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.`),this.enableZoom=!1)}_dollyIn(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=e:(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.`),this.enableZoom=!1)}_updateZoomParameters(e,t){if(!this.zoomToCursor)return;this._performCursorZoom=!0;let n=this.domElement.getBoundingClientRect(),r=e-n.left,i=t-n.top,a=n.width,o=n.height;this._mouse.x=r/a*2-1,this._mouse.y=-(i/o)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(e){return Math.max(this.minDistance,Math.min(this.maxDistance,e))}_handleMouseDownRotate(e){this._rotateStart.set(e.clientX,e.clientY)}_handleMouseDownDolly(e){this._updateZoomParameters(e.clientX,e.clientY),this._dollyStart.set(e.clientX,e.clientY)}_handleMouseDownPan(e){this._panStart.set(e.clientX,e.clientY)}_handleMouseMoveRotate(e){this._rotateEnd.set(e.clientX,e.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let t=this.domElement;this._rotateLeft(Mg*this._rotateDelta.x/t.clientHeight),this._rotateUp(Mg*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(e){this._dollyEnd.set(e.clientX,e.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.zoomToCursor&&(this._performCursorZoom=!0,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()),this.update()}_handleMouseMovePan(e){this._panEnd.set(e.clientX,e.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(e){this._updateZoomParameters(e.clientX,e.clientY),e.deltaY<0?this._dollyIn(this._getZoomScale(e.deltaY)):e.deltaY>0&&this._dollyOut(this._getZoomScale(e.deltaY)),this.update()}_handleKeyDown(e){let t=!1;switch(e.code){case this.keys.UP:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(Mg*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),t=!0;break;case this.keys.BOTTOM:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(-Mg*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),t=!0;break;case this.keys.LEFT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(Mg*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),t=!0;break;case this.keys.RIGHT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(-Mg*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),t=!0}t&&(e.preventDefault(),this.update())}_handleTouchStartRotate(e){if(this._pointers.length===1)this._rotateStart.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._rotateStart.set(n,r)}}_handleTouchStartPan(e){if(this._pointers.length===1)this._panStart.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._panStart.set(n,r)}}_handleTouchStartDolly(e){let t=this._getSecondPointerPosition(e),n=e.pageX-t.x,r=e.pageY-t.y,i=Math.sqrt(n*n+r*r);this._dollyStart.set(0,i)}_handleTouchStartDollyPan(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enablePan&&this._handleTouchStartPan(e)}_handleTouchStartDollyRotate(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enableRotate&&this._handleTouchStartRotate(e)}_handleTouchMoveRotate(e){if(this._pointers.length==1)this._rotateEnd.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._rotateEnd.set(n,r)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let t=this.domElement;this._rotateLeft(Mg*this._rotateDelta.x/t.clientHeight),this._rotateUp(Mg*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(e){if(this._pointers.length===1)this._panEnd.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._panEnd.set(n,r)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(e){let t=this._getSecondPointerPosition(e),n=e.pageX-t.x,r=e.pageY-t.y,i=Math.sqrt(n*n+r*r);this._dollyEnd.set(0,i),this._dollyDelta.set(0,(this._dollyEnd.y/this._dollyStart.y)**+this.zoomSpeed),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);let a=(e.pageX+t.x)*.5,o=(e.pageY+t.y)*.5;this._updateZoomParameters(a,o)}_handleTouchMoveDollyPan(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enablePan&&this._handleTouchMovePan(e)}_handleTouchMoveDollyRotate(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enableRotate&&this._handleTouchMoveRotate(e)}_addPointer(e){this._pointers.push(e.pointerId)}_removePointer(e){delete this._pointerPositions[e.pointerId];for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId){this._pointers.splice(t,1);return}}_isTrackingPointer(e){for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId)return!0;return!1}_trackPointer(e){let t=this._pointerPositions[e.pointerId];t===void 0&&(t=new q,this._pointerPositions[e.pointerId]=t),t.set(e.pageX,e.pageY)}_getSecondPointerPosition(e){let t=e.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[t]}_customWheelEvent(e){let t=e.deltaMode,n={clientX:e.clientX,clientY:e.clientY,deltaY:e.deltaY};switch(t){case 1:n.deltaY*=16;break;case 2:n.deltaY*=100}return e.ctrlKey&&!this._controlActive&&(n.deltaY*=10),n}};function Ig(e){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(e.pointerId),this.domElement.ownerDocument.addEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.addEventListener(`pointerup`,this._onPointerUp)),this._isTrackingPointer(e)||(this._addPointer(e),e.pointerType===`touch`?this._onTouchStart(e):this._onMouseDown(e),this._cursorStyle===`grab`&&(this.domElement.style.cursor=`grabbing`)))}function Lg(e){this.enabled!==!1&&(e.pointerType===`touch`?this._onTouchMove(e):this._onMouseMove(e))}function Rg(e){switch(this._removePointer(e),this._pointers.length){case 0:this.domElement.releasePointerCapture(e.pointerId),this.domElement.ownerDocument.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.removeEventListener(`pointerup`,this._onPointerUp),this.dispatchEvent(Dg),this.state=Ng.NONE,this._cursorStyle===`grab`&&(this.domElement.style.cursor=`grab`);break;case 1:let t=this._pointers[0],n=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:n.x,pageY:n.y})}}function zg(e){let t;switch(e.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case co.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(e),this.state=Ng.DOLLY;break;case co.ROTATE:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=Ng.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=Ng.ROTATE}break;case co.PAN:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=Ng.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=Ng.PAN}break;default:this.state=Ng.NONE}this.state!==Ng.NONE&&this.dispatchEvent(Eg)}function Bg(e){switch(this.state){case Ng.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(e);break;case Ng.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(e);break;case Ng.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(e)}}function Vg(e){this.enabled!==!1&&this.enableZoom!==!1&&this.state===Ng.NONE&&(e.preventDefault(),this.dispatchEvent(Eg),this._handleMouseWheel(this._customWheelEvent(e)),this.dispatchEvent(Dg))}function Hg(e){this.enabled!==!1&&this._handleKeyDown(e)}function Ug(e){switch(this._trackPointer(e),this._pointers.length){case 1:switch(this.touches.ONE){case lo.ROTATE:if(this.enableRotate===!1){this.state=Ng.NONE;break}this._handleTouchStartRotate(e),this.state=Ng.TOUCH_ROTATE;break;case lo.PAN:if(this.enablePan===!1){this.state=Ng.NONE;break}this._handleTouchStartPan(e),this.state=Ng.TOUCH_PAN;break;default:this.state=Ng.NONE}break;case 2:switch(this.touches.TWO){case lo.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(e),this.state=Ng.TOUCH_DOLLY_PAN;break;case lo.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(e),this.state=Ng.TOUCH_DOLLY_ROTATE;break;default:this.state=Ng.NONE}break;default:this.state=Ng.NONE}this.state!==Ng.NONE&&this.dispatchEvent(Eg)}function Wg(e){switch(this._trackPointer(e),this.state){case Ng.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(e),this.update();break;case Ng.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(e),this.update();break;case Ng.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(e),this.update();break;case Ng.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(e),this.update();break;default:this.state=Ng.NONE}}function Gg(e){this.enabled!==!1&&e.preventDefault()}function Kg(e){e.key===`Control`&&(this._controlActive=!0,this.domElement.ownerDocument.addEventListener(`keyup`,this._interceptControlUp,{passive:!0,capture:!0}))}function qg(e){e.key===`Control`&&(this._controlActive=!1,this.domElement.ownerDocument.removeEventListener(`keyup`,this._interceptControlUp,{passive:!0,capture:!0}))}var Jg=class extends jl{constructor(){super(),this.name=`RoomEnvironment`,this.position.y=-3.5;let e=new Md;e.deleteAttribute(`uv`);let t=new Kd({side:1}),n=new Kd,r=new Nf(0xffffff,900,28,2);r.position.set(.418,16.199,.3),this.add(r);let i=new Yu(e,t);i.position.set(-.757,13.219,.717),i.scale.set(31.713,28.305,28.591),this.add(i);let a=new sd(e,n,6),o=new xl;o.position.set(-10.906,2.009,1.846),o.rotation.set(0,-.195,0),o.scale.set(2.328,7.905,4.651),o.updateMatrix(),a.setMatrixAt(0,o.matrix),o.position.set(-5.607,-.754,-.758),o.rotation.set(0,.994,0),o.scale.set(1.97,1.534,3.955),o.updateMatrix(),a.setMatrixAt(1,o.matrix),o.position.set(6.167,.857,7.803),o.rotation.set(0,.561,0),o.scale.set(3.927,6.285,3.687),o.updateMatrix(),a.setMatrixAt(2,o.matrix),o.position.set(-2.017,.018,6.124),o.rotation.set(0,.333,0),o.scale.set(2.002,4.566,2.064),o.updateMatrix(),a.setMatrixAt(3,o.matrix),o.position.set(2.291,-.756,-2.621),o.rotation.set(0,-.286,0),o.scale.set(1.546,1.552,1.496),o.updateMatrix(),a.setMatrixAt(4,o.matrix),o.position.set(-2.193,-.369,-5.547),o.rotation.set(0,.516,0),o.scale.set(3.875,3.487,2.986),o.updateMatrix(),a.setMatrixAt(5,o.matrix),this.add(a);let s=new Yu(e,Yg(50));s.position.set(-16.116,14.37,8.208),s.scale.set(.1,2.428,2.739),this.add(s);let c=new Yu(e,Yg(50));c.position.set(-16.109,18.021,-8.207),c.scale.set(.1,2.425,2.751),this.add(c);let l=new Yu(e,Yg(17));l.position.set(14.904,12.198,-1.832),l.scale.set(.15,4.265,6.331),this.add(l);let u=new Yu(e,Yg(43));u.position.set(-.462,8.89,14.52),u.scale.set(4.38,5.441,.088),this.add(u);let d=new Yu(e,Yg(20));d.position.set(3.235,11.486,-12.541),d.scale.set(2.5,2,.1),this.add(d);let f=new Yu(e,Yg(100));f.position.set(0,20,0),f.scale.set(1,.1,1),this.add(f)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function Yg(e){return new Jd({color:0,emissive:0xffffff,emissiveIntensity:e})}function Xg(){let e=document.createElement(`canvas`);e.width=256,e.height=256;let t=e.getContext(`2d`);if(t){let e=t.createRadialGradient(128,128,20.48,128,128,128);e.addColorStop(0,`rgba(0, 0, 0, 0.56)`),e.addColorStop(.55,`rgba(0, 0, 0, 0.22)`),e.addColorStop(1,`rgba(0, 0, 0, 0)`),t.fillStyle=e,t.fillRect(0,0,256,256)}let n=new Od(e);return n.colorSpace=Ns,n}function Zg(e,t){let n=new Sl;if(t.showBounds){let{min:t,max:r}=e.metadata.bounds,i=new Kl(new J(...t),new J(...r));n.add(new tp(i,0xf6858))}if(t.showPivots){let t={"wheel-spin":0xf97316,"wheel-steer":440020};for(let r of e.metadata.pivots){let e=new J(...r.origin),i=new J(...r.axis).normalize(),a=new Sd(new Tu().setFromPoints([e.clone().addScaledVector(i,-.32),e.clone().addScaledVector(i,.32)]),new md({color:t[r.role]??6583435,depthTest:!1}));a.renderOrder=10,n.add(a)}}if(t.showSockets)for(let t of e.metadata.sockets){let e=new Yu(new Fd(.025,10,8),new Lu({color:t.occupied?0xf6858:9741240,depthTest:!1}));e.position.set(...t.position),e.renderOrder=10,n.add(e)}return n}var Qg=.9,$g=720,e_=800;function t_(e,t,n,r){let i=new J(...t.axis).normalize();t.kind===`rotation`?e.quaternion.setFromAxisAngle(i,wc.degToRad(n)):e.position.copy(r).addScaledVector(i,n)}function n_(e){e.traverse(e=>{(e instanceof Yu||e instanceof Sd)&&(e.geometry.dispose(),e.material.dispose())})}function r_(e){let t=new mg({antialias:!0});t.setPixelRatio(Math.min(window.devicePixelRatio,2)),t.toneMapping=4,t.toneMappingExposure=1.04,t.outputColorSpace=Ns,t.domElement.setAttribute(`role`,`img`),t.domElement.setAttribute(`aria-label`,`Visualização 3D do veículo. Arraste para orbitar, role para aproximar, botão direito para mover.`),t.domElement.className=`block h-full w-full outline-none`,e.appendChild(t.domElement);let n=new jl,r=new Tp(t),i=r.fromScene(new Jg,.04).texture;n.environment=i;let a=new If(0xfff7ec,1.85);a.position.set(3.4,5.2,3.6);let o=new yf(0xf8fbff,0x9aa8bc,1.3),s=new If(0xcbe0ff,.72);s.position.set(-3.2,2.6,-3.4),n.add(a,o,s);let c=new Kd({roughness:.94,metalness:0}),l=new Yu(new Nd(24,64),c);l.rotation.x=-Math.PI/2,l.position.y=-.003,n.add(l);let u=new ep(16,64,0xcfd9e5,0xdde6f0);u.position.y=-.001,n.add(u);let d=Xg(),f=new Yu(new Pd(1,1),new Lu({map:d,transparent:!0,depthWrite:!1,opacity:.22}));f.rotation.x=-Math.PI/2,f.position.y=.0015,n.add(f);let p=new jf(40,1,.05,200);p.position.set(5,2.6,5.5);let m=new Fg(p,t.domElement);m.enableDamping=!0,m.dampingFactor=.08,m.minDistance=1.2,m.maxDistance=30,m.maxPolarAngle=Math.PI*.49,m.target.set(0,.7,0);let h=bg(),g=null,_=ta,v=new Map,y=new Map,b=window.matchMedia(`(prefers-reduced-motion: reduce)`),x=performance.now(),S=null,C=null,w=da,T=``,E=0,D=!1,O=(e,t)=>{if(!g||!C)return!1;let n=!1;for(let t of C.metadata.pivots){let r=g.pivots.get(t.id);if(!r)continue;let i=v.get(t.id)??0,a=i;if(t.role===`wheel-spin`)_.wheelsSpinning&&(a=(i+e*$g)%360),n||=_.wheelsSpinning;else{let r=_.pivots[t.id]??0,o=b.matches?1/0:(t.limits[1]-t.limits[0])*e/Qg;a=Math.abs(r-i)<=o?r:i+Math.sign(r-i)*o,n||=a!==r}v.set(t.id,a),t_(r,t,a,y.get(t.id)??r.position)}let r=t%e_<e_/2;for(let e of C.metadata.lightChannels){let t=oa(_,e);n||=t&&e.blinks;for(let n of e.partIds){let i=g.parts.get(n);i&&(i.visible=t&&(!e.blinks||r))}}return n},k=()=>{if(E=0,D)return;let e=performance.now(),r=Math.min(.05,(e-x)/1e3);x=e;let i=O(r,e),a=m.update();t.render(n,p),(a||i||w.autoRotate)&&A()},A=()=>{E===0&&!D&&(x<performance.now()-100&&(x=performance.now()),E=requestAnimationFrame(k))};m.addEventListener(`change`,A);let j=()=>{let n=Math.max(1,e.clientWidth),r=Math.max(1,e.clientHeight);t.setSize(n,r,!1),p.aspect=n/r,p.updateProjectionMatrix(),A()},M=new ResizeObserver(j);M.observe(e);let N=()=>{if(!C)return{center:new J(0,.7,0),radius:2.5};let{min:e,max:t}=C.metadata.bounds;return{center:new J((e[0]+t[0])/2,(e[1]+t[1])/2,(e[2]+t[2])/2),radius:Math.max(.5,new J(t[0]-e[0],t[1]-e[1],t[2]-e[2]).length()/2)}},P=e=>{let{center:t,radius:n}=N(),r=n/Math.sin(wc.degToRad(p.fov/2))*1.05;p.position.copy(t).add(new J(...e).normalize().multiplyScalar(r)),m.target.copy(t),m.update(),A()},ee=e=>{let t=p.position.clone().sub(m.target).multiplyScalar(e);p.position.copy(m.target).add(t),m.update(),A()},F=()=>{S&&=(n.remove(S),n_(S),null),C&&(w.showBounds||w.showPivots||w.showSockets)&&(S=Zg(C,w),n.add(S))},I=()=>{g?.root.traverse(e=>{e instanceof Yu&&(e.material.wireframe=w.showWireframe)})},te=()=>{if(T===w.background)return;T=w.background;let e=fa.find(e=>e.id===w.background)??fa[0];e&&(n.background=new X(e.hexColor),n.fog=new Al(e.hexColor,14,38),c.color.set(e.floorColor),f.material.opacity=e.isLight?.22:.52,a.intensity=e.isLight?1.85:2.1,o.intensity=e.isLight?1.3:1.05,o.color.set(e.isLight?0xf8fbff:0xd9e6ff),o.groundColor.set(e.isLight?0x9aa8bc:2501172),n.remove(u),u.geometry.dispose(),u.material.dispose(),u=new ep(16,64,new X(e.gridMajorColor),new X(e.gridMinorColor)),u.position.y=-.001,u.visible=w.showGrid,n.add(u))};return j(),te(),{setAsset(e,t){let r=_g(e.parts,e.recipe.style,h,e.metadata.pivots);g&&(n.remove(g.root),vg(g.root)),g=r,n.add(r.root),C=e,y.clear();for(let[e,t]of r.pivots)y.set(e,t.position.clone());for(let e of[...v.keys()])r.pivots.has(e)||v.delete(e);for(let t of e.metadata.pivots)v.has(t.id)||v.set(t.id,_.pivots[t.id]??0);O(0,performance.now());let{min:i,max:a}=e.metadata.bounds;f.scale.set((a[0]-i[0])*1.5,(a[2]-i[2])*1.35,1),f.position.set((i[0]+a[0])/2,.0015,(i[2]+a[2])/2),I(),F(),t&&P(pa[0]?.direction??[.62,.32,.72]),A()},setPose(e){e!==_&&(_=e,A())},applySettings(e){let t=e.showBounds!==w.showBounds||e.showPivots!==w.showPivots||e.showSockets!==w.showSockets;w=e,m.autoRotate=e.autoRotate,m.autoRotateSpeed=1.4,u.visible=e.showGrid,te(),I(),t&&F(),A()},setVisible(t){e.style.visibility=t?`visible`:`hidden`,t&&j()},zoomIn:()=>ee(.8),zoomOut:()=>ee(1.25),reframe:()=>P(pa[0]?.direction??[.62,.32,.72]),setCameraPreset(e){let t=pa.find(t=>t.id===e);t&&P(t.direction)},dispose(){D=!0,cancelAnimationFrame(E),M.disconnect(),m.dispose(),g&&vg(g.root),S&&n_(S),h.dispose(),d.dispose(),i.dispose(),r.dispose(),t.dispose(),t.domElement.remove()}}}function $(e,t,n){let r=document.createElement(e);return t&&(r.className=t),n!==void 0&&(r.textContent=n),r}function i_(e,t=15){let n=Ea(e);return n.setAttribute(`width`,String(t)),n.setAttribute(`height`,String(t)),n.setAttribute(`stroke-width`,`1.85`),n.setAttribute(`aria-hidden`,`true`),n.classList.add(`shrink-0`),n}function a_(e,t,n){let r=typeof n==`string`?new Blob([n],{type:t}):new Blob([n.slice().buffer],{type:t}),i=URL.createObjectURL(r),a=$(`a`);a.href=i,a.download=e,document.body.appendChild(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(i),1e3)}var o_=`bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm`,s_=`h-9 px-2.5 sm:px-3 rounded-xl ${o_} hover:bg-slate-50 dark:hover:bg-slate-800/90 text-[11.5px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0`,c_=`w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer`,l_=`w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#e9f5f2] dark:hover:bg-teal-950/50 hover:text-[#0f6858] dark:hover:text-teal-300 flex items-center justify-between gap-2 transition-colors cursor-pointer`,u_=`M24 4a12 12 0 1 0 0.01 0Z`,d_=`M4 22h40M8 22v-5l6-7h16l8 7h4v5`,f_={"body-rounded":`M4 22h40M6 22c0-6 4-8 10-9l6-6h12c4 0 7 4 9 7 2 1 3 4 3 8`,"body-wedge":`M4 22h40M4 22l2-6 18-7h10l8 6 2 7`,"body-boxy":`M4 22h40M6 22v-8h10l4-6h16l4 6h4v8`,"rear-upright":`${d_}M30 10v12`,"rear-sloped":`M4 22h40M44 22v-5l-10-9H20l-8 7H6v7`,"rear-kamm":`M4 22h40M44 22v-8l-8-6H20l-8 7H6v7M44 14v8`,"doors-3":`${d_}M22 10v12`,"doors-5":`${d_}M18 10v12M28 10v12`,"rim-steel":`${u_}M24 12a4 4 0 1 0 .01 0Z`,"rim-hubcap":`${u_}M24 8a8 8 0 1 0 .01 0ZM24 13a3 3 0 1 0 .01 0Z`,"rim-five":`${u_}M24 16V5M24 16l10 3M24 16l6 9M24 16l-6 9M24 16l-10 3`,"rim-multi":`${u_}M24 5v22M13 16h22M16 8l16 16M32 8 16 24`,"rim-mesh":`${u_}M16 8l16 16M32 8 16 24M20 5l8 22M28 5l-8 22`,"tread-street":`M10 4h28v24H10ZM19 4v24M24 4v24M29 4v24`,"tread-terrain":`M10 4h28v24H10ZM10 10h10v6H10ZM28 10h10v6H28ZM18 20h12v6H18Z`,"tread-slick":`M10 4h28v24H10Z`,"lamp-round":`M24 7a9 9 0 1 0 .01 0Z`,"lamp-rect":`M10 10h28v12H10Z`,"lamp-swept":`M8 22h32l-6-12H12Z`,"lamp-slim":`M6 14h36v4H6Z`,"lamp-twin":`M15 10a6 6 0 1 0 .01 0ZM33 10a6 6 0 1 0 .01 0Z`,"tail-vertical":`M20 4h8v24h-8Z`,"tail-bar":`M6 12h36v8H6Z`,"tail-round":`M24 8a8 8 0 1 0 .01 0Z`,"tail-wrap":`M8 6h28l6 8v12H8Z`,"grille-slot":`M8 8h32v16H8ZM12 13h24M12 19h24`,"grille-mesh":`M8 8h32v16H8ZM14 8l-6 8M22 8l-12 16M30 8 18 24M38 8 26 24M40 16l-6 8`,"grille-closed":`M8 8h32v16H8Z`,"grille-bar":`M8 8h32v16H8ZM4 16h40`,"bumper-body":`M4 12h40v10H4Z`,"bumper-black":`M4 12h40v10H4ZM4 17h40`,"bumper-chrome":`M4 14h40v6H4ZM8 17h32`,"spoiler-none":d_,"spoiler-lip":`${d_}M30 10h10`,"spoiler-wing":`${d_}M30 6h14M36 6v4`,"frame-rubber":`M8 6h32v20H8ZM12 10h24v12H12Z`,"frame-chrome":`M8 6h32v20H8Z`,"frame-body":`M6 4h36v24H6ZM12 10h24v12H12Z`,"frame-flush":`M8 6h32v20H8`,"power-combustion":`M18 6h12v4h4v12h-4v4H18v-4h-4V10h4ZM24 12v8`,"power-hybrid":`M14 8h12v16H14ZM30 12h6v8h-6M20 12v8`,"power-electric":`M26 4 14 18h10l-2 10 12-14H24Z`,"exhaust-single":`M4 12h40v12H4ZM30 20a3 3 0 1 0 .01 0Z`,"exhaust-dual":`M4 12h40v12H4ZM10 20a3 3 0 1 0 .01 0ZM38 20a3 3 0 1 0 .01 0Z`,"exhaust-center":`M4 12h40v12H4ZM20 20a3 3 0 1 0 .01 0ZM28 20a3 3 0 1 0 .01 0Z`,"style-hatch":`M4 22h40M6 22v-6l8-7h18l8 7v6`,"style-sedan":`M4 22h40M4 22v-5h8l6-7h12l6 7h8v5`,"style-wagon":`M4 22h40M6 22v-6l8-7h26v13`,"style-suv":`M4 24h40M6 24v-9l6-8h28v17`,"style-pickup":`M4 22h40M4 22v-6h6l6-8h10v8h18v6`,"doors-2":`${d_}M24 10v12`,"doors-4":`${d_}M20 10v12M30 10v12`,"era-80s":`M4 22h40M6 22v-6h8l4-6h14l4 6h6v6`,"era-90s":`M4 22h40M6 22c0-5 3-7 8-7l6-6h12c3 0 6 3 8 6 2 1 4 3 4 7`,"era-00s":`M4 22h40M6 22l2-6 10-2 6-6h10l7 6 3 8`,"era-modern":`M4 22h40M5 22l3-5 12-3 6-6h10l8 7 1 7`,"finish-gloss":`M24 4a12 12 0 1 0 .01 0ZM17 10l4-3`,"finish-metallic":`M24 4a12 12 0 1 0 .01 0ZM18 12h.01M28 9h.01M30 19h.01M21 22h.01`,"finish-pearl":`M24 4a12 12 0 1 0 .01 0ZM24 9a7 7 0 1 0 .01 0Z`,"finish-satin":`M24 4a12 12 0 1 0 .01 0ZM14 16h20`,"finish-matte":`M24 4a12 12 0 1 0 .01 0Z`,"finish-chrome":`M24 4a12 12 0 1 0 .01 0ZM14 12l20 8M14 18l14 6`,"finish-chameleon":`M24 4a12 12 0 1 0 .01 0ZM12 16c4-4 8 4 12 0s8 4 12 0`,"wrap-none":d_,"wrap-stripes":`${d_}M4 16h40M4 19h40`,"wrap-side":`${d_}M8 18l14-2 20 2`,"wrap-two-tone":`${d_}M4 16h40`,"wrap-fade":`${d_}M30 22l12-8M24 22l12-10M18 22l10-10`,"wrap-carbon":`M8 6h32v20H8ZM8 14l8-8M8 22l16-16M16 26 36 6M28 26l12-12`,"wrap-camo":`M8 6h32v20H8ZM12 10c4 0 4 4 8 4M26 8c2 4 8 2 10 6M14 22c4-4 8 0 12-2`,"sunroof-none":`M6 8h36v16H6Z`,"sunroof-sliding":`M6 8h36v16H6ZM16 11h16v10H16Z`,"sunroof-panoramic":`M6 8h36v16H6ZM10 11h28v10H10Z`,"cladding-none":d_,"cladding-rocker":`${d_}M12 22h24`,"cladding-full":`${d_}M4 19h40M4 22h40`,"mirror-classic":`M12 10h18v12H12ZM30 16h8`,"mirror-aero":`M10 16c2-6 16-8 22-4l-2 8H12ZM32 16h8`,"handle-pull":`M8 6h32v20H8ZM18 14h12v4H18Z`,"handle-flush":`M8 6h32v20H8ZM18 16h12`,"drl-none":`M10 10h28v12H10Z`,"drl-strip":`M10 10h28v12H10ZM12 13h24`,"drl-ring":`M10 10h28v12H10ZM24 12a4 4 0 1 0 .01 0Z`,"line-smooth":`${d_}`,"line-crease":`${d_}M8 17h32`,"seat-bucket":`M16 4h10v16h10v6H16Z`,"seat-bench":`M8 8h32v12H8ZM8 20h32v6H8Z`,"seat-sport":`M16 4h10l-1 6h1v10h10v6H16ZM18 8h6`,"upholstery-fabric":`M8 6h32v20H8ZM8 12h32M8 18h32M16 6v20M24 6v20M32 6v20`,"upholstery-leather":`M8 6h32v20H8ZM14 6v20M34 6v20M14 16h20`,"upholstery-vinyl":`M8 6h32v20H8ZM8 16h32`,palette:`M24 4a12 12 0 1 0 0 24`};function p_(e){let t=document.createElementNS(`http://www.w3.org/2000/svg`,`svg`);t.setAttribute(`viewBox`,`0 0 48 32`),t.setAttribute(`aria-hidden`,`true`),t.setAttribute(`class`,`h-full w-full`);let n=document.createElementNS(`http://www.w3.org/2000/svg`,`path`);return n.setAttribute(`d`,f_[e]),n.setAttribute(`fill`,`none`),n.setAttribute(`stroke`,`currentColor`),n.setAttribute(`stroke-width`,`1.8`),n.setAttribute(`stroke-linejoin`,`round`),n.setAttribute(`stroke-linecap`,`round`),t.appendChild(n),t}var m_=`group text-left rounded-xl border overflow-hidden transition-all duration-150 flex flex-col cursor-pointer `,h_=`border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 ring-1 ring-[#0f6858]/20 dark:ring-teal-400/20`,g_=`border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#1a202c] hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs`,__=`bg-[#dfeee9] dark:bg-[#132927]`,v_=`border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161b25] opacity-50 cursor-not-allowed`,y_=`bg-[#edf2f7] dark:bg-[#141923] group-hover:bg-[#e7eef5] dark:group-hover:bg-[#181f2c]`;function b_(e,t){let n=$(`div`,`grid grid-cols-3 gap-2`);n.setAttribute(`role`,`radiogroup`),n.setAttribute(`aria-labelledby`,t);let r=new Map,i=e.choices.map(e=>e.value),a=new Set(e.choices.filter(e=>e.available===!1).map(e=>e.value)),o=t=>{a.has(t)||e.onSelect(t)},s=(e,t)=>{for(let n=0;n<i.length;n+=1){let s=i[((e+n*t)%i.length+i.length)%i.length];if(!(s===void 0||a.has(s))){r.get(s)?.button.focus(),o(s);return}}};return e.choices.forEach((t,c)=>{let l=$(`button`,m_+g_);l.type=`button`,l.setAttribute(`role`,`radio`),l.setAttribute(`aria-checked`,`false`);let u=a.has(t.value),d=t.unavailableHint??`Indisponível com a configuração atual.`;l.setAttribute(`aria-label`,`${e.label}: ${t.label}. ${u?d:t.description}`),u&&l.setAttribute(`aria-disabled`,`true`),l.title=u?d:t.description,l.tabIndex=-1,l.dataset.value=t.value;let f=$(`div`,`relative w-full aspect-[4/3] overflow-hidden flex items-center justify-center p-1.5 text-slate-400 ${y_}`);f.appendChild(p_(t.icon));let p=$(`span`,`hidden absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#0f6858] dark:bg-teal-500 text-white items-center justify-center shadow-xs`);p.appendChild(i_(Oa,10)),f.appendChild(p);let m=$(`div`,`px-2 py-1.5 text-[11px] font-semibold leading-snug line-clamp-1 text-slate-800 dark:text-slate-100`,t.label);l.append(f,m),l.addEventListener(`click`,()=>o(t.value)),l.addEventListener(`keydown`,e=>{let n={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];n===void 0?e.key===`Home`?(e.preventDefault(),s(0,1)):e.key===`End`?(e.preventDefault(),s(i.length-1,-1)):(e.key===` `||e.key===`Enter`)&&(e.preventDefault(),o(t.value)):(e.preventDefault(),s(c+n,n))}),n.appendChild(l),r.set(t.value,{button:l,stage:f,badge:p,name:m})}),{element:n,values:i,setSelected(e){for(let[t,n]of r){let r=t===e;n.button.setAttribute(`aria-checked`,String(r)),n.button.tabIndex=r?0:-1,n.button.className=m_+(r?h_:a.has(t)?v_:g_),n.stage.className=`relative w-full aspect-[4/3] overflow-hidden flex items-center justify-center p-1.5 text-slate-400 ${r?__:y_}`,n.badge.classList.toggle(`hidden`,!r),n.badge.classList.toggle(`flex`,r),n.name.className=`px-2 py-1.5 text-[11px] font-semibold leading-snug line-clamp-1 ${r?`text-[#0b4f43] dark:text-teal-200`:`text-slate-800 dark:text-slate-100`}`}},setThumbnail(e,t){let n=r.get(e);if(!n)return;let i=$(`img`,`w-full h-full object-contain transition-transform duration-200 group-hover:scale-105`);i.src=t,i.alt=``,i.draggable=!1,n.stage.replaceChildren(i,n.badge)}}}var x_=[{id:`models`,label:`Modelos`,icon:Ba},{id:`geometry`,label:`Geometria`,icon:Ya},{id:`structure`,label:`Estrutura`,icon:io},{id:`appearance`,label:`Aparência`,icon:Wa},{id:`animation`,label:`Animação`,icon:Ga}],S_={geometry:[`dimensions`,`body`],structure:[`wheels`,`lights`,`glazing`,`powertrain`,`details`],appearance:[`materials`,`wear`,`universal`,`export`]},C_=[{lod:0,label:`LOD0`,hint:`Alto`},{lod:1,label:`LOD1`,hint:`Médio`},{lod:2,label:`LOD2`,hint:`Baixo`}],w_=`p-1 rounded-md transition-colors cursor-pointer text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800`,T_=`p-1 rounded-md transition-colors cursor-pointer text-[#0f6858] dark:text-teal-300 bg-[#e6f4f0] dark:bg-teal-950/60`;function E_(e,t,n){let r=$(`button`,`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${t?`bg-[#0f6858] dark:bg-teal-500`:`bg-slate-200 dark:bg-slate-700`}`);return r.type=`button`,r.setAttribute(`role`,`switch`),r.setAttribute(`aria-checked`,String(t)),r.setAttribute(`aria-label`,e),r.appendChild($(`span`,`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${t?`translate-x-4.5`:`translate-x-1`}`)),r.addEventListener(`click`,n),r}function D_(e){return e.replace(/^parameters\./,``)}function O_(e,t){let{registry:n}=e,r=$(`aside`,`flex flex-col h-full bg-white dark:bg-[#151a24] border-l border-slate-200/90 dark:border-slate-800/90 overflow-hidden select-none`);r.setAttribute(`aria-label`,`Personalização do veículo`);let i=`models`,a=null,o=[],s=!1,c=!1,l=new Set,u=new Map,d=new Map,f=$(`div`,`px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 bg-white dark:bg-[#151a24]`),p=$(`div`,`flex items-center gap-3 min-w-0`),m=$(`span`,`w-9 h-9 rounded-xl bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs`);m.appendChild(i_(Za,17));let h=$(`div`,`min-w-0`),g=$(`p`,`text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5`,`Carregando…`);h.append($(`h2`,`text-[14.5px] font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight`,`Personalização`),g),p.append(m,h);let _=$(`div`,`flex items-center gap-1 shrink-0`),v=$(`button`,`px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0f6858] dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center gap-1.5 transition-colors cursor-pointer`);if(v.type=`button`,v.title=`Restaurar parâmetros destravados para o padrão`,v.append(i_(qa,13),$(`span`,``,`Restaurar`)),v.addEventListener(`click`,()=>{n.dispatch(`session.resetParameters`).ok&&t.onFeedback(`Parâmetros restaurados`)}),_.appendChild(v),t.onClosePanel){let e=$(`button`,`lg:hidden p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer`);e.type=`button`,e.setAttribute(`aria-label`,`Fechar painel de personalização`),e.appendChild(i_(ao,16)),e.addEventListener(`click`,t.onClosePanel),_.appendChild(e)}f.append(p,_);let y=$(`div`,`grid grid-cols-5 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151a24] px-2 shrink-0`);y.setAttribute(`role`,`tablist`),y.setAttribute(`aria-label`,`Seções de personalização`);let b=$(`div`,`flex-1 overflow-y-auto studio-scroll px-4 py-4 space-y-4 bg-white dark:bg-[#151a24]`);r.append(f,y,b);let x=()=>{if(!a)return null;let e=n.dispatch(`family.describe`,{familyId:a.recipe.generatorId});return e.ok&&e.data?e.data:null},S=(e,t)=>{n.dispatch(`recipe.patch`,{parameters:{[e]:t}})},C=e=>{n.dispatch(`recipe.patch`,{lockedParameters:e})},w=()=>{let e=new Set,t=new Set;for(let n of o)if(n.severity===`error`){e.add(D_(n.path));for(let e of n.relatedPaths??[])t.add(D_(e))}return{primary:e,related:t}},T=(e,r,i)=>{let a=r.recipe.parameters[e.key],o=r.recipe.lockedParameters.includes(e.key),s=i.primary.has(e.key),c=!s&&i.related.has(e.key),l=$(`div`,`space-y-1.5 transition-all ${s?`my-1.5 -mx-2 px-2.5 py-2.5 rounded-xl border-2 border-red-500 dark:border-red-400 bg-red-50/85 dark:bg-red-950/35`:c?`my-1.5 -mx-2 px-2.5 py-2 rounded-xl border border-dashed border-red-400 bg-red-50/45 dark:bg-red-950/20`:`py-2.5 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0`}`);l.dataset.paramRow=e.key;let u=`param-${e.key}`,f=$(`div`,`flex items-center justify-between gap-2`),p=$(e.type===`part`||e.type===`enum`?`span`:`label`,`text-xs truncate ${s?`font-semibold text-red-800 dark:text-red-200`:c?`font-semibold text-red-700 dark:text-red-300`:`font-medium text-slate-700 dark:text-slate-200`}`,e.unit?`${e.label} (${e.unit})`:e.label);p.title=e.description,p.id=`${u}-label`,p instanceof HTMLLabelElement&&(p.htmlFor=u);let m=$(`div`,`flex items-center gap-0.5 shrink-0`),h=$(`button`,o?T_:w_);h.type=`button`,h.setAttribute(`aria-label`,`${o?`Destravar`:`Travar`} ${e.label}`),h.setAttribute(`aria-pressed`,String(o)),h.title=o?`Travado durante randomização`:`Travar parâmetro`,h.appendChild(i_(o?Ha:Va,12)),h.addEventListener(`click`,()=>{let t=r.recipe.lockedParameters;C(o?t.filter(t=>t!==e.key):[...t,e.key])});let g=$(`button`,w_);switch(g.type=`button`,g.setAttribute(`aria-label`,`Restaurar ${e.label}`),g.title=`Restaurar para ${String(e.defaultValue)}`,g.appendChild(i_(qa,12)),g.addEventListener(`click`,()=>S(e.key,e.defaultValue)),m.append(h,g),f.append(p,m),l.appendChild(f),e.type){case`part`:{let r=b_({label:e.label,choices:e.choices,onSelect:t=>n.dispatch(`part.select`,{key:e.key,value:t})},`${u}-label`);r.setSelected(String(a)),d.set(e.key,r);for(let n of r.values){let i=t.getCachedPartThumbnail(e.key,n);i&&r.setThumbnail(n,i)}l.appendChild(r.element);break}case`float`:case`int`:{let t=typeof a==`number`?a:e.defaultValue,n=$(`div`,`flex items-center gap-2.5`),r=$(`input`,`flex-1 cursor-pointer`);r.type=`range`,r.min=String(e.min),r.max=String(e.max),r.step=String(e.step),r.value=String(t),r.setAttribute(`aria-label`,`${e.label} slider`);let i=$(`input`,`w-20 px-2 py-1 text-xs font-mono tabular-nums text-right bg-slate-50 dark:bg-[#11151d] border rounded-lg text-slate-800 dark:text-slate-100 ${s?`border-red-500 dark:border-red-400`:`border-slate-200 dark:border-slate-700 focus:border-[#0f6858] dark:focus:border-teal-400`}`);i.id=u,i.type=`number`,i.min=String(e.min),i.max=String(e.max),i.step=String(e.step),i.value=String(t),s&&i.setAttribute(`aria-invalid`,`true`),r.addEventListener(`input`,()=>{i.value=r.value}),r.addEventListener(`change`,()=>S(e.key,Number(r.value))),i.addEventListener(`change`,()=>S(e.key,Number(i.value))),n.append(r,i),l.appendChild(n);break}case`bool`:{let t=a===!0,n=$(`div`,`flex items-center justify-between gap-2`),r=E_(e.label,t,()=>S(e.key,!t));r.id=u,n.append($(`span`,`text-[11px] text-slate-500 dark:text-slate-400`,e.description),r),l.appendChild(n);break}case`color`:{let t=typeof a==`string`?a:e.defaultValue,n=$(`div`,`flex items-center gap-2`),r=$(`input`,`w-7 h-7 rounded-lg bg-transparent border border-slate-200 dark:border-slate-700 cursor-pointer p-0.5 shrink-0`);r.id=u,r.type=`color`,r.value=t,r.addEventListener(`change`,()=>S(e.key,r.value.toLowerCase()));let i=$(`div`,`flex items-center gap-1.5 flex-wrap`);for(let n of e.palette){let r=$(`button`,`w-5 h-5 rounded-md border cursor-pointer transition-transform ${t.toLowerCase()===n.toLowerCase()?`border-[#0f6858] dark:border-teal-300 ring-2 ring-[#0f6858]/30 dark:ring-teal-400/35 scale-110`:`border-slate-300 dark:border-slate-600 hover:scale-105`}`);r.type=`button`,r.style.backgroundColor=n,r.setAttribute(`aria-label`,`Definir ${e.label} para ${n}`),r.addEventListener(`click`,()=>S(e.key,n)),i.appendChild(r)}n.append(r,i,$(`span`,`ml-auto text-[11px] font-mono text-slate-400 dark:text-slate-500 uppercase`,t)),l.appendChild(n);break}case`enum`:{let t=$(`div`,`flex flex-wrap gap-1.5`);t.setAttribute(`role`,`radiogroup`),t.setAttribute(`aria-labelledby`,`${u}-label`);let n=e.choices;n.forEach((r,i)=>{let o=a===r.value,s=$(`button`,`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${o?`border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 text-[#0b4f43] dark:text-teal-200`:`border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600`}`,r.label);s.type=`button`,s.setAttribute(`role`,`radio`),s.setAttribute(`aria-checked`,String(o)),s.tabIndex=o?0:-1,s.dataset.value=r.value,s.addEventListener(`click`,()=>S(e.key,r.value)),s.addEventListener(`keydown`,t=>{let r=t.key===`ArrowRight`||t.key===`ArrowDown`?1:t.key===`ArrowLeft`||t.key===`ArrowUp`?-1:0;if(r===0)return;t.preventDefault();let a=n[(i+r+n.length)%n.length];a&&S(e.key,a.value)}),t.appendChild(s)}),l.appendChild(t);break}}return l},E=(e,t,r)=>{let i=w(),a=0;for(let o of e){let e=t.parameters.filter(e=>e.group===o&&e.visible);if(e.length===0)continue;a+=1;let s=Ve.find(e=>e.id===o)?.label??o,c=e.some(e=>i.primary.has(e.key)||i.related.has(e.key)),u=l.has(o)&&!c,d=e.every(e=>r.recipe.lockedParameters.includes(e.key)),f=$(`section`,`rounded-xl border overflow-hidden bg-white dark:bg-[#191f2b] ${c?`border-red-300 dark:border-red-500/60`:`border-slate-200/90 dark:border-slate-700/80`}`),p=$(`div`,`flex items-center justify-between gap-2 px-3.5 py-2.5 border-b ${c?`bg-red-50/70 dark:bg-red-950/30 border-red-200/80 dark:border-red-800/60`:`bg-slate-50/80 dark:bg-[#1d2432] border-slate-200/70 dark:border-slate-700/70`}`),m=$(`button`,`text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-[#0f6858] dark:hover:text-teal-300 transition-colors cursor-pointer text-left flex-1 flex items-center gap-1.5`);m.type=`button`,m.setAttribute(`aria-expanded`,String(!u));let h=i_(u?Aa:ka,13);h.classList.add(`text-slate-400`),m.append(h,$(`span`,``,s)),c&&m.appendChild($(`span`,`w-2 h-2 rounded-full bg-red-500 shrink-0`)),m.addEventListener(`click`,()=>{l.has(o)?l.delete(o):l.add(o),M()});let g=$(`div`,`flex items-center gap-1 shrink-0`),_=$(`button`,`p-1 rounded-md text-slate-400 dark:text-slate-500 hover:text-[#0f6858] dark:hover:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer`);_.type=`button`,_.setAttribute(`aria-label`,`Aleatorizar grupo ${s}`),_.title=`Aleatorizar ${s}`,_.appendChild(i_(Xa,12)),_.addEventListener(`click`,()=>n.dispatch(`recipe.randomize`,{group:o}));let v=$(`button`,d?T_:`${w_} hover:bg-slate-200/60`);if(v.type=`button`,v.setAttribute(`aria-label`,`${d?`Destravar`:`Travar`} grupo ${s}`),v.setAttribute(`aria-pressed`,String(d)),v.appendChild(i_(d?Ha:Va,12)),v.addEventListener(`click`,()=>{let t=new Set(e.map(e=>e.key)),n=r.recipe.lockedParameters.filter(e=>!t.has(e));C(d?n:[...n,...t])}),g.append(_,v),p.append(m,g),f.appendChild(p),!u){let t=$(`div`,`px-3.5 py-1`);for(let n of e)t.appendChild(T(n,r,i));f.appendChild(t)}b.appendChild(f)}return a},D=()=>{let e=n.dispatch(`pose.get`).data;if(!e)return;let t=e=>void n.dispatch(`pose.set`,{pose:e}),r=(e,t)=>{let n=$(`section`,`rounded-xl border overflow-hidden bg-white dark:bg-[#191f2b] border-slate-200/90 dark:border-slate-700/80`),r=$(`div`,`flex items-center justify-between gap-2 px-3.5 py-2.5 border-b bg-slate-50/80 dark:bg-[#1d2432] border-slate-200/70 dark:border-slate-700/70`);r.appendChild($(`h3`,`text-xs font-semibold text-slate-800 dark:text-slate-100`,e)),t&&r.appendChild(t);let i=$(`div`,`px-3.5 py-1`);return n.append(r,i),b.appendChild(n),i},i=(e,t)=>{let n=$(`div`,`flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0`);return n.append($(`span`,`text-xs font-medium text-slate-700 dark:text-slate-200 truncate`,e),t),n},a=(e,t)=>{let n=$(`button`,`px-2 py-1 rounded-md text-[11px] font-semibold text-[#0f6858] dark:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer`,e);return n.type=`button`,n.addEventListener(`click`,t),n},o=e.pivots.filter(e=>e.role!==`wheel-steer`);if(o.length>0){let e=o.every(e=>e.value===e.limits[1]),n=r(`Aberturas`,a(e?`Fechar tudo`:`Abrir tudo`,()=>t({pivots:Object.fromEntries(o.map(t=>[t.id,e?0:t.limits[1]]))})));for(let e of o){let r=e.value!==0;n.appendChild(i(e.label,E_(`Abrir ${e.label}`,r,()=>t({pivots:{[e.id]:r?0:e.limits[1]}}))))}}let s=r(`Rodas`),c=e.pivots.filter(e=>e.role===`wheel-steer`),l=c[0];if(l){let e=$(`input`,`w-36 cursor-pointer`);e.type=`range`,e.min=String(l.limits[0]),e.max=String(l.limits[1]),e.step=`1`,e.value=String(l.value),e.setAttribute(`aria-label`,`Esterço das rodas dianteiras em graus`),e.setAttribute(`aria-valuetext`,`${l.value} graus`),e.addEventListener(`change`,()=>t({pivots:Object.fromEntries(c.map(t=>[t.id,Number(e.value)]))})),s.appendChild(i(`Esterço (${l.value}°)`,e))}s.appendChild(i(`Girar rodas`,E_(`Girar rodas`,e.pose.wheelsSpinning,()=>t({wheelsSpinning:!e.pose.wheelsSpinning}))));let u=r(`Luzes`),d=e.lights.find(e=>e.id===`indicator-left`),f=e.lights.find(e=>e.id===`indicator-right`);if(d&&f){let e=d.on&&f.on;u.appendChild(i(`Pisca-alerta`,E_(`Pisca-alerta`,e,()=>t({lights:{"indicator-left":!e,"indicator-right":!e}}))))}for(let n of e.lights)u.appendChild(i(n.label,E_(n.label,n.on,()=>t({lights:{[n.id]:!n.on}}))));let p=$(`div`,`flex justify-end`);p.appendChild(a(`Restaurar pose`,()=>void n.dispatch(`pose.reset`))),b.appendChild(p)},O=(e,r)=>{let i=$(`section`,`space-y-2`),a=$(`label`,`block text-xs font-semibold text-slate-700 dark:text-slate-300`,`Categoria`);a.htmlFor=`vehiclecraft-family-select`;let o=$(`div`,`relative`),c=$(`span`,`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#0f6858] dark:text-teal-400`);c.appendChild(i_(Ba,15));let l=$(`select`,`w-full appearance-none pl-9 pr-9 py-2.5 text-[13px] font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a202c] text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 focus:border-[#0f6858] dark:focus:border-teal-400 transition-colors cursor-pointer`);l.id=`vehiclecraft-family-select`;for(let e of Qi){let t=document.createElement(`optgroup`);t.label=e.label;for(let n of ea.filter(t=>t.category===e.id)){let e=$(`option`,``,n.implemented?n.label:`${n.label} (planejado, ${n.priority})`);e.value=n.id,e.disabled=!n.implemented,e.selected=n.id===r.recipe.generatorId,t.appendChild(e)}l.appendChild(t)}l.addEventListener(`change`,()=>{l.value!==r.recipe.generatorId&&n.dispatch(`recipe.create`,{familyId:l.value})});let d=$(`span`,`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500`);d.appendChild(i_(ka,15)),o.append(c,l,d),i.append(a,o),b.appendChild(i);let f=$(`section`,`space-y-2.5`),p=$(`div`,`flex items-center justify-between`);p.append($(`h3`,`text-xs font-semibold text-slate-700 dark:text-slate-300`,`Modelos prontos`),$(`span`,`text-[11px] text-slate-400 dark:text-slate-500 tabular-nums`,`${e.presets.length} variações`));let m=$(`div`,`grid grid-cols-[repeat(auto-fill,minmax(152px,1fr))] gap-2.5`);for(let t of e.presets){let e=r.recipe.presetId===t.id,i=$(`button`,`group text-left rounded-xl border overflow-hidden transition-all duration-150 flex flex-col cursor-pointer ${e?`border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 ring-1 ring-[#0f6858]/20 dark:ring-teal-400/20`:`border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#1a202c] hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs`}`);i.type=`button`,i.dataset.presetId=t.id,i.setAttribute(`aria-pressed`,String(e));let a=$(`div`,`relative w-full aspect-[4/3] overflow-hidden flex items-center justify-center p-1.5 ${e?`bg-[#dfeee9] dark:bg-[#132927]`:`bg-[#edf2f7] dark:bg-[#141923] group-hover:bg-[#e7eef5] dark:group-hover:bg-[#181f2c]`}`);a.dataset.thumbKey=t.id;let o=u.get(t.id);if(o){let e=$(`img`,`w-full h-full object-contain transition-transform duration-200 group-hover:scale-105`);e.src=o,e.alt=t.label,a.appendChild(e)}else a.appendChild($(`div`,`w-8 h-8 rounded-lg bg-slate-200/70 dark:bg-slate-700/40 animate-pulse`));if(e){let e=$(`span`,`absolute top-2 right-2 w-5 h-5 rounded-full bg-[#0f6858] dark:bg-teal-500 text-white flex items-center justify-center shadow-xs`);e.appendChild(i_(Oa,12)),a.appendChild(e)}let s=$(`div`,`px-2.5 py-2 flex-1 flex flex-col justify-start`);s.append($(`div`,`text-[12.5px] font-semibold leading-snug line-clamp-1 ${e?`text-[#0b4f43] dark:text-teal-200`:`text-slate-800 dark:text-slate-100`}`,t.label),$(`div`,`text-[11px] leading-snug mt-0.5 line-clamp-2 ${e?`text-[#2b685d] dark:text-teal-300/80`:`text-slate-500 dark:text-slate-400`}`,t.description)),i.append(a,s),i.addEventListener(`click`,()=>n.dispatch(`preset.apply`,{presetId:t.id})),m.appendChild(i)}f.append(p,m),b.appendChild(f);let h=$(`section`,`rounded-xl border border-slate-200/90 dark:border-slate-700/80 overflow-hidden bg-white dark:bg-[#191f2b]`),g=$(`button`,`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/80 dark:bg-[#1d2432] text-left cursor-pointer`);g.type=`button`,g.setAttribute(`aria-expanded`,String(s));let _=$(`div`,`min-w-0`);if(_.append($(`div`,`text-xs font-semibold text-slate-800 dark:text-slate-100`,`Semente e nível de detalhe`),$(`div`,`text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate`,`${r.recipe.seed} · LOD${r.recipe.lod}`)),g.append(_,i_(s?ka:Aa,13)),g.addEventListener(`click`,()=>{s=!s,M()}),h.appendChild(g),s){let e=$(`div`,`px-3.5 py-3 space-y-3`),i=$(`div`,`flex items-center gap-1.5`),a=$(`input`,`flex-1 px-2 py-1.5 text-xs font-mono bg-slate-50 dark:bg-[#11151d] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 focus:border-[#0f6858] dark:focus:border-teal-400`);a.value=r.recipe.seed,a.setAttribute(`aria-label`,`Semente (seed)`),a.addEventListener(`change`,()=>n.dispatch(`recipe.patch`,{seed:a.value}));let o=$(`button`,w_);o.type=`button`,o.setAttribute(`aria-label`,`Copiar semente`),o.appendChild(i_(Ma,13)),o.addEventListener(`click`,()=>{navigator.clipboard?.writeText(r.recipe.seed),t.onFeedback(`Semente copiada`)}),i.append(a,o);let s=$(`div`,`space-y-1.5`);s.appendChild($(`div`,`text-[11px] font-semibold text-slate-600 dark:text-slate-400`,`Nível de detalhe (LOD)`));let c=$(`div`,`grid grid-cols-3 gap-1.5`);c.setAttribute(`role`,`radiogroup`),c.setAttribute(`aria-label`,`Nível de detalhe (LOD)`);for(let e of C_){let t=r.recipe.lod===e.lod,i=$(`button`,`px-2 py-1.5 rounded-lg border text-center cursor-pointer transition-colors ${t?`border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 text-[#0b4f43] dark:text-teal-200`:`border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300`}`);i.type=`button`,i.setAttribute(`role`,`radio`),i.setAttribute(`aria-checked`,String(t)),i.append($(`div`,`text-[11px] font-mono font-semibold`,e.label),$(`div`,`text-[10px] opacity-75`,e.hint)),i.addEventListener(`click`,()=>n.dispatch(`recipe.patch`,{lod:e.lod})),c.appendChild(i)}s.appendChild(c),e.append(i,s),h.appendChild(e)}b.appendChild(h)},k=e=>{let t=e.asset,n=$(`section`,`rounded-xl border border-slate-200/90 dark:border-slate-700/80 overflow-hidden bg-white dark:bg-[#191f2b]`),r=$(`button`,`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/80 dark:bg-[#1d2432] text-left cursor-pointer`);r.type=`button`,r.setAttribute(`aria-expanded`,String(c));let i=$(`div`,`min-w-0`);if(i.append($(`div`,`text-xs font-semibold text-slate-700 dark:text-slate-200`,`Inspeção técnica e peças`),$(`div`,`text-[11px] text-slate-500 dark:text-slate-400`,`Dimensões, pivôs, sockets e peças`)),r.append(i,i_(c?ka:Aa,13)),r.addEventListener(`click`,()=>{c=!c,M()}),n.appendChild(r),c){let e=$(`div`,`px-3.5 py-3 space-y-2`),r=(e,t)=>{let n=$(`div`,`flex items-center justify-between gap-2 text-[11px]`);return n.append($(`span`,`text-slate-500 dark:text-slate-400`,e),$(`span`,`font-mono tabular-nums text-slate-700 dark:text-slate-200`,t)),n},[i,a,o]=t.metadata.dimensions;e.append(r(`Largura × altura × comprimento`,`${i.toFixed(2)} × ${a.toFixed(2)} × ${o.toFixed(2)} m`),r(`Triângulos / orçamento`,`${t.metrics.triangleCount.toLocaleString(`pt-BR`)} / ${t.metadata.triangleBudget.toLocaleString(`pt-BR`)}`),r(`Pivôs / sockets (ocupados)`,`${t.metadata.pivots.length} / ${t.metadata.sockets.length} (${t.metadata.sockets.filter(e=>e.occupied).length})`),r(`Materiais / draw calls`,`${t.metrics.materialCount} / ${t.metrics.estimatedDrawCalls}`),r(`Módulos`,t.metadata.modules.map(e=>`${e.id}@${e.version}`).join(` · `)));let s=$(`div`,`space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 max-h-44 overflow-y-auto studio-scroll pr-0.5`);s.appendChild($(`div`,`text-[11px] font-semibold text-slate-700 dark:text-slate-300`,`Peças modulares (${t.parts.length})`));for(let e of t.parts){let t=$(`div`,`flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/50`),n=$(`div`,`min-w-0`);n.append($(`div`,`text-[11.5px] font-medium truncate text-slate-800 dark:text-slate-100`,e.label),$(`div`,`text-[10px] font-mono text-slate-400 truncate`,`${e.partId} · ${e.ownerModule}`)),t.append(n,$(`span`,`text-[10px] font-mono tabular-nums text-slate-500`,`${e.mesh.indices.length/3}△`)),s.appendChild(t)}e.appendChild(s),n.appendChild(e)}b.appendChild(n)},A=()=>{let e=o.filter(e=>e.severity===`error`),t=(a?.diagnostics??[]).filter(e=>e.severity!==`error`);if(e.length>0){let t=$(`div`,`rounded-xl border-2 border-red-300 dark:border-red-500/60 bg-red-50/80 dark:bg-red-950/30 p-3 space-y-2`);t.setAttribute(`role`,`alert`);let n=$(`div`,`flex items-center gap-2 text-xs font-bold text-red-800 dark:text-red-200`);n.append(i_(eo,14),$(`span`,``,`Esta combinação não pôde ser aplicada. O último veículo válido foi mantido.`)),t.appendChild(n);for(let n of e){let e=$(`div`,`space-y-1 pl-6`);if(e.appendChild($(`p`,`text-xs text-red-900 dark:text-red-100`,n.message)),n.hint){let t=$(`p`,`text-[11px] text-red-800/90 dark:text-red-100/90 bg-white/75 dark:bg-red-950/60 border border-red-200/80 dark:border-red-800/70 rounded-lg px-2.5 py-1.5 leading-snug`);t.append($(`strong`,`font-semibold`,`Como resolver: `),document.createTextNode(n.hint)),e.appendChild(t)}t.appendChild(e)}b.appendChild(t)}for(let e of t){let t=$(`div`,`rounded-xl border px-3 py-2 text-[11px] leading-snug ${e.severity===`warning`?`border-amber-300 bg-amber-50/70 text-amber-900 dark:bg-amber-950/25 dark:text-amber-100 dark:border-amber-500/40`:`border-slate-200 bg-slate-50 text-slate-600 dark:bg-slate-800/50 dark:text-slate-300 dark:border-slate-700`}`);t.setAttribute(`role`,`status`),t.textContent=e.hint?`${e.message} ${e.hint}`:e.message,b.appendChild(t)}},j=e=>{if(!(e instanceof HTMLElement))return;let t=e.closest(`[data-param-row]`)?.dataset.paramRow;if(!t)return;let n=b.querySelector(`[data-param-row="${CSS.escape(t)}"]`),r=e.dataset.value?`[data-value="${CSS.escape(e.dataset.value)}"]`:e.id?`#${CSS.escape(e.id)}`:e.getAttribute(`aria-label`)?`[aria-label="${CSS.escape(e.getAttribute(`aria-label`)??``)}"]`:null;n&&r&&n.querySelector(r)?.focus()},M=()=>{if(!a)return;let e=b.scrollTop,n=document.activeElement,r=x();d=new Map,b.replaceChildren(),y.replaceChildren();for(let e of x_){let t=e.id===i,n=$(`button`,`relative flex flex-col items-center justify-center gap-1 px-0.5 py-2 text-[11px] font-semibold min-w-0 border-b-2 transition-colors cursor-pointer ${t?`border-[#0f6858] dark:border-teal-400 text-[#0f6858] dark:text-teal-300 bg-[#e9f5f2]/65 dark:bg-teal-950/30 rounded-t-lg`:`border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200`}`);n.type=`button`,n.setAttribute(`role`,`tab`),n.setAttribute(`aria-selected`,String(t)),n.append(i_(e.icon,13),$(`span`,``,e.label)),n.addEventListener(`click`,()=>{i=e.id,M()}),y.appendChild(n)}g.textContent=r?.label??a.recipe.generatorId,r&&(A(),i===`models`?O(r,a):i===`animation`?D():(E(S_[i],r,a),i===`appearance`&&k(a))),b.scrollTop=e,j(n),t.onRendered()};return{element:r,listPartCards(){let e=[];for(let[t,n]of d)for(let r of n.values)e.push({key:t,value:r});return e},update(e,t){a=e,o=t,M()},setPresetThumbnail(e,t){u.set(e,t);let n=b.querySelector(`[data-thumb-key="${CSS.escape(e)}"]`);if(!n)return;n.querySelector(`.animate-pulse`)?.remove();let r=n.querySelector(`img`);if(r){r.src=t;return}let i=$(`img`,`w-full h-full object-contain transition-transform duration-200 group-hover:scale-105`);i.src=t,i.alt=``,n.insertBefore(i,n.firstChild)},setPartThumbnail(e,t,n){d.get(e)?.setThumbnail(t,n)}}}function k_(e){return e>=1048576?`${(e/1048576).toFixed(2).replace(`.`,`,`)} MB`:`${Math.max(1,Math.round(e/1024))} KB`}function A_(e){return e.reduce((e,t)=>e+t.mesh.positions.byteLength+t.mesh.normals.byteLength+t.mesh.uvs.byteLength+t.mesh.indices.byteLength,0)}function j_(e){try{return r_(e)}catch{let t=$(`div`,`flex h-full items-center justify-center p-6 text-center text-sm text-slate-500 dark:text-slate-300`,`O navegador não liberou WebGL, então a prévia 3D está desligada. Edição, validação e exportação GLB continuam funcionando.`);return t.setAttribute(`role`,`status`),e.append(t),{setAsset:()=>void 0,setPose:()=>void 0,applySettings:()=>void 0,setVisible:()=>void 0,zoomIn:()=>void 0,zoomOut:()=>void 0,reframe:()=>void 0,setCameraPreset:()=>void 0,dispose:()=>t.remove()}}}function M_(){try{return wg()}catch{return null}}function N_(){let e=$(`div`,`fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/45 dark:bg-black/65 backdrop-blur-[2px] p-4`);e.setAttribute(`role`,`dialog`),e.setAttribute(`aria-modal`,`true`),e.setAttribute(`aria-label`,`Sobre ${Le}`);let t=$(`div`,`w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#171d28] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden`),n=$(`div`,`px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between`),r=$(`div`,`flex items-center gap-2.5`),i=$(`span`,`w-8 h-8 rounded-xl bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center`);i.appendChild(i_(Da,16));let a=$(`div`);a.append($(`h2`,`text-sm font-bold`,Le),$(`p`,`text-[11px] font-mono text-slate-400`,`ALPHA ${Re}`)),r.append(i,a);let o=$(`button`,`p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer`);o.type=`button`,o.setAttribute(`aria-label`,`Fechar`),o.appendChild(i_(ao,16)),n.append(r,o);let s=$(`div`,`p-5 space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed`);s.append($(`p`,``,`Veículos 3D procedurais, modulares e determinísticos. Mesma receita e mesma semente geram sempre a mesma geometria.`),$(`div`,`rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 space-y-1 font-mono text-[11px]`,`Arrastar: orbitar · Scroll: zoom · Botão direito: mover · Ctrl+Z desfazer · Ctrl+Y refazer · F enquadrar · V alternar 3D`)),t.append(n,s),e.appendChild(t),document.body.appendChild(e);let c=()=>{e.classList.add(`hidden`),e.classList.remove(`flex`)};return o.addEventListener(`click`,c),e.addEventListener(`click`,t=>{t.target===e&&c()}),{open(){e.classList.remove(`hidden`),e.classList.add(`flex`),o.focus()}}}function P_(e,t){e.replaceChildren();let{registry:n}=t,r=$(`div`,`relative flex h-screen w-screen overflow-hidden bg-[#edf2f7] dark:bg-[#11151d] text-slate-900 dark:text-slate-100`),i=$(`main`,`relative flex-1 min-w-0 h-full overflow-hidden`);i.setAttribute(`aria-label`,`Preview 3D interativo`);let a=$(`div`,`w-full h-full`);i.appendChild(a);let o=$(`div`,`pointer-events-none fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-[#0f6858]/30 dark:border-teal-500/40 shadow-md text-xs font-medium text-[#0f6858] dark:text-teal-200 opacity-0 transition-opacity duration-150`);o.setAttribute(`role`,`status`),o.setAttribute(`aria-live`,`polite`),r.appendChild(o);let s=0,c=e=>{o.textContent=e,o.classList.replace(`opacity-0`,`opacity-100`),window.clearTimeout(s),s=window.setTimeout(()=>o.classList.replace(`opacity-100`,`opacity-0`),2400)},l=0,u=N_(),d=e=>{n.dispatch(`session.setViewport`,{viewport:e})},f=$(`div`,`pointer-events-none absolute top-3 inset-x-3 sm:top-3.5 sm:inset-x-3.5 z-20 flex items-start justify-between gap-2`),p=$(`div`,`flex flex-wrap items-center gap-2 min-w-0`),m=$(`div`,`pointer-events-auto flex items-center gap-2 sm:gap-2.5 pl-1.5 pr-2 sm:pl-2 sm:pr-2.5 py-1 sm:py-1.5 rounded-xl ${o_} shrink-0`),h=$(`span`,`w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center shrink-0`);h.appendChild(i_(Da,16));let g=$(`div`,`leading-tight`),_=$(`div`,`text-[12px] sm:text-[13px] tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap`);_.append($(`span`,`font-bold`,`VehicleCraft`),$(`span`,`hidden sm:inline font-medium text-slate-600 dark:text-slate-300 ml-1`,`Studio`)),g.append(_,$(`div`,`text-[9px] sm:text-[9.5px] font-semibold tracking-wider text-slate-400 dark:text-slate-500 uppercase mt-0.5`,`ALPHA ${Re}`));let v=$(`button`,`w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center transition-colors cursor-pointer shrink-0`);v.type=`button`,v.title=`Sobre o VehicleCraft Studio e atalhos`,v.setAttribute(`aria-label`,`Sobre o VehicleCraft Studio`),v.appendChild(i_(ja,12)),v.addEventListener(`click`,()=>u.open()),m.append(h,g,v);let y=$(`div`,`pointer-events-auto hidden md:flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl ${o_} text-xs text-slate-600 dark:text-slate-300 tabular-nums`);y.setAttribute(`aria-label`,`Métricas da malha`);let b=(e,t,n=!1)=>{let r=$(`span`,`flex items-center gap-1.5 whitespace-nowrap`),i=i_(e,12);i.classList.add(`text-slate-400`);let a=$(`strong`,`font-semibold text-slate-800 dark:text-slate-100`,`0`),o=$(`span`,`text-slate-500 dark:text-slate-400`,t);return r.append(i,...n?[o,a]:[a,o]),{item:r,value:a}},x=()=>$(`span`,`w-px h-3.5 bg-slate-200 dark:bg-slate-700`),S=b(to,`tris`),C=b(Ba,`peças`),w=b(Ia,`malha`,!0);y.append(S.item,x(),C.item,x(),w.item),p.append(m,y);let T=$(`div`,`pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0`),E=$(`button`,s_);E.type=`button`,E.title=`Ocultar painel de Preview 3D (V)`,E.setAttribute(`aria-label`,`Alternar Preview 3D`),E.append(i_(Pa,14),$(`span`,`hidden sm:inline`,`Ocultar 3D`)),E.addEventListener(`click`,()=>d({showPreviewPane:!1}));let O=$(`div`,`hidden sm:flex items-center p-1 rounded-xl ${o_}`),k=$(`button`,c_.replace(`w-8 h-8`,`w-7 h-7`));k.type=`button`,k.title=`Desfazer (Ctrl+Z)`,k.setAttribute(`aria-label`,`Desfazer`),k.appendChild(i_(no,14)),k.addEventListener(`click`,()=>n.dispatch(`session.undo`));let A=$(`button`,c_.replace(`w-8 h-8`,`w-7 h-7`));A.type=`button`,A.title=`Refazer (Ctrl+Y)`,A.setAttribute(`aria-label`,`Refazer`),A.appendChild(i_(Ka,14)),A.addEventListener(`click`,()=>n.dispatch(`session.redo`)),O.append(k,A);let j=$(`div`,`relative`),M=$(`button`,s_.replace(`text-slate-700`,`text-slate-800`).replace(`text-[11.5px] sm:text-xs font-semibold`,`text-[11.5px] sm:text-xs font-semibold gap-2`));M.type=`button`,M.setAttribute(`aria-haspopup`,`menu`),M.setAttribute(`aria-expanded`,`false`);let N=i_(Qa,14);N.classList.add(`text-[#0f6858]`,`dark:text-teal-400`);let P=$(`span`),ee=i_(ka,13);ee.classList.add(`text-slate-400`),M.append(N,P,ee);let F=$(`div`,`hidden absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-2 space-y-2 z-30`);F.setAttribute(`role`,`menu`),j.append(M,F);let I=!1,te=$(`button`,`w-9 h-9 rounded-xl ${o_} hover:bg-slate-50 dark:hover:bg-slate-800/90 text-slate-700 dark:text-amber-300 flex items-center justify-center transition-colors cursor-pointer shrink-0`);te.type=`button`,te.title=`Alternar tema claro / escuro`,te.setAttribute(`aria-label`,`Alternar tema claro ou escuro`);let ne=()=>te.replaceChildren(i_(I?Ua:$a,16));ne(),te.addEventListener(`click`,()=>{I=!I,document.documentElement.classList.toggle(`dark`,I),ne(),d({background:I?`studio-dark`:`light-cyclorama`})}),T.append(E,O,j,te),f.append(p,T),i.appendChild(f);let re=null,ie=$(`div`,`absolute bottom-16 sm:bottom-4 left-1/2 -translate-x-1/2 sm:left-4 sm:translate-x-0 z-20 flex items-center gap-0.5 p-1 rounded-xl ${o_}`);ie.setAttribute(`role`,`toolbar`),ie.setAttribute(`aria-label`,`Controles de câmera e visualização`);let ae=(e,t,n)=>{let r=$(`button`,c_);return r.type=`button`,r.title=e,r.setAttribute(`aria-label`,e),r.appendChild(i_(t,15)),r.addEventListener(`click`,n),ie.appendChild(r),r};ae(`Aproximar zoom`,oo,()=>re?.zoomIn()),ae(`Afastar zoom`,so,()=>re?.zoomOut()),ae(`Enquadrar modelo (F)`,La,()=>re?.reframe());let oe=ae(`Rotação automática`,Ja,()=>d({autoRotate:!t.getSnapshot().viewport.autoRotate})),se=ae(`Alternar grade do piso`,za,()=>d({showGrid:!t.getSnapshot().viewport.showGrid})),ce=ae(`Alternar wireframe`,Ba,()=>d({showWireframe:!t.getSnapshot().viewport.showWireframe})),le=$(`div`,`relative`),ue=$(`button`,c_);ue.type=`button`,ue.title=`Ângulos de câmera e inspeção (bounds, pivôs, sockets)`,ue.setAttribute(`aria-label`,`Ângulos de câmera e overlays de inspeção`),ue.setAttribute(`aria-haspopup`,`menu`),ue.appendChild(i_(Fa,15));let de=$(`div`,`hidden absolute bottom-11 left-0 w-56 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-2.5 space-y-2.5 z-30`);le.append(ue,de),ie.appendChild(le),i.appendChild(ie);let fe=$(`div`,`absolute bottom-3.5 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-4 z-20 flex items-center gap-2`),pe=`h-10 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap`,L=$(`button`,`${pe} ${o_} hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100`);L.type=`button`,L.append(i_(Xa,14),$(`span`,``,`Aleatório`)),L.addEventListener(`click`,()=>{n.dispatch(`recipe.randomize`,{}).ok&&c(`Novas combinações sorteadas`)});let me=$(`div`,`relative`),he=$(`button`,`h-10 px-4 rounded-xl bg-[#0f6858] hover:bg-[#0c5649] dark:bg-teal-600 dark:hover:bg-teal-500 text-white shadow-sm text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap`);he.type=`button`,he.setAttribute(`aria-haspopup`,`menu`),he.setAttribute(`aria-expanded`,`false`),he.append(i_(Ra,14),$(`span`,``,`Arquivo`),i_(ka,13));let ge=$(`div`,`hidden absolute bottom-12 right-0 w-56 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 space-y-0.5 z-30`);ge.setAttribute(`role`,`menu`);let _e=e=>{let t=n.dispatch(`asset.export`,{format:e});t.ok&&t.data&&(a_(t.data.filename,t.data.mimeType,t.data.bytes??t.data.text??``),c(`${t.data.filename} exportado`))},ve=(e,t,n,r)=>{let i=$(`button`,l_);i.type=`button`,i.setAttribute(`role`,`menuitem`);let a=$(`span`,`flex items-center gap-2`);a.append(i_(n,13),$(`span`,``,e)),i.appendChild(a),t&&i.appendChild($(`span`,`text-[10.5px] font-mono text-slate-400`,t)),i.addEventListener(`click`,()=>{De(),r()}),ge.appendChild(i)},ye=$(`input`,`hidden`);ye.type=`file`,ye.accept=`.json,application/json`,ye.addEventListener(`change`,async()=>{let e=ye.files?.[0];ye.value=``,e&&n.dispatch(`recipe.import`,{json:await e.text()}).ok&&c(`Receita importada`)}),ve(`Exportar GLB 2.0`,`.glb`,Na,()=>_e(`glb`)),ve(`Salvar Receita JSON`,`.json`,Na,()=>_e(`json`)),ge.appendChild($(`div`,`my-1 border-t border-slate-100 dark:border-slate-800`)),ve(`Importar receita JSON…`,null,ro,()=>ye.click()),me.append(he,ge,ye);let be=$(`button`,`lg:hidden ${pe} ${o_} hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100`);be.type=`button`,be.append(i_(Za,14),$(`span`,``,`Personalizar`)),fe.append(L,me,be),i.appendChild(fe);let R=!1,xe=$(`div`,`fixed inset-0 z-30 bg-slate-900/40 dark:bg-black/60 hidden`),Se=$(`div`,`shrink-0 h-full z-40 flex flex-col`),Ce=$(`div`,`hidden shrink-0 items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-[#151a24] border-b border-slate-200/90 dark:border-slate-800`),z=$(`div`,`text-xs font-semibold text-slate-700 dark:text-slate-200 truncate`),we=$(`button`,`px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0f6858] text-white dark:bg-teal-600 flex items-center gap-1.5 cursor-pointer`);we.type=`button`,we.append(i_(Fa,13),$(`span`,``,`Mostrar Preview 3D`)),we.addEventListener(`click`,()=>d({showPreviewPane:!0})),Ce.append(z,we);let B=null,V=O_(t,{onFeedback:c,onClosePanel:()=>{R=!1,Ee()},onRendered:()=>Fe(),getCachedPartThumbnail:(e,t)=>{let r=n.dispatch(`part.previewKey`,{key:e,value:t});return r.data&&B?B.getCached(r.data.cacheKey):void 0}});V.element.classList.add(`flex-1`,`min-h-0`),Se.append(Ce,V.element);let Te=!0,Ee=()=>{let e=window.matchMedia(`(min-width: 1024px)`).matches;i.classList.toggle(`hidden`,!Te),Ce.classList.toggle(`hidden`,Te),Ce.classList.toggle(`flex`,!Te),Te?e?(Se.className=`w-[376px] shrink-0 h-full z-40 flex flex-col`,xe.classList.add(`hidden`)):(Se.className=`w-[min(92vw,376px)] shrink-0 h-full z-40 fixed inset-y-0 right-0 flex flex-col transition-transform duration-200 ${R?`shadow-2xl`:`translate-x-full`}`,xe.classList.toggle(`hidden`,!R)):(Se.className=`flex-1 min-w-0 h-full z-40 flex flex-col`,xe.classList.add(`hidden`)),be.setAttribute(`aria-expanded`,String(R)),re?.setVisible(Te)};be.addEventListener(`click`,()=>{R=!R,Ee()}),xe.addEventListener(`click`,()=>{R=!1,Ee()}),window.addEventListener(`resize`,Ee),r.append(i,xe,Se),e.appendChild(r);function De(){F.classList.add(`hidden`),de.classList.add(`hidden`),ge.classList.add(`hidden`),M.setAttribute(`aria-expanded`,`false`),he.setAttribute(`aria-expanded`,`false`)}let Oe=e=>$(`div`,`px-1 pt-0.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500`,e),ke=(e,t,n,r,i=!1)=>{let a=$(`button`,`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${i?`text-slate-400 cursor-not-allowed`:`cursor-pointer`} ${t?`bg-[#e6f4f0] dark:bg-teal-950/60 text-[#0f6858] dark:text-teal-300`:i?``:`text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800`}`);return a.type=`button`,a.setAttribute(`role`,`menuitemradio`),a.setAttribute(`aria-checked`,String(t)),a.disabled=i,a.append($(`span`,``,e)),r?a.appendChild($(`span`,`text-[10px] text-slate-400`,r)):t&&a.appendChild(i_(Qa,11)),a.addEventListener(`click`,n),a},Ae=e=>{F.replaceChildren(Oe(`Estilo artístico`));let t=$(`div`,`space-y-0.5`);for(let r of D)t.appendChild(ke(r.label.replace(` (planejado)`,``),e.recipe.style===r.id,()=>{De(),n.dispatch(`recipe.patch`,{style:r.id})},r.isImplemented?void 0:`Em breve`,!r.isImplemented));F.append(t,$(`div`,`border-t border-slate-100 dark:border-slate-800`),Oe(`Fundo do viewport`));let r=$(`div`,`grid grid-cols-2 gap-1`);for(let t of fa){let n=ke(t.label,e.viewport.background===t.id,()=>d({background:t.id}));r.appendChild(n)}F.appendChild(r)},je=e=>{de.replaceChildren(Oe(`Ângulos de câmera`));let t=$(`div`,`grid grid-cols-3 gap-1`);for(let e of pa){let n=$(`button`,`px-2 py-1.5 rounded-lg text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer`,e.label);n.type=`button`,n.addEventListener(`click`,()=>re?.setCameraPreset(e.id)),t.appendChild(n)}de.append(t,$(`div`,`border-t border-slate-100 dark:border-slate-800`),Oe(`Overlays de inspeção`));for(let t of[{key:`showBounds`,label:`Bounds (caixa)`},{key:`showPivots`,label:`Pivôs de giro/esterço`},{key:`showSockets`,label:`Sockets dos módulos`}]){let n=e.viewport[t.key],r=ke(t.label,n,()=>d({[t.key]:!n}));r.setAttribute(`role`,`menuitemcheckbox`),de.appendChild(r)}},Me=(e,t,n)=>{let r=e.classList.contains(`hidden`);De(),r&&(t?.(),e.classList.remove(`hidden`),n?.setAttribute(`aria-expanded`,`true`))};M.addEventListener(`click`,e=>{e.stopPropagation(),Me(F,()=>Ae(t.getSnapshot()),M)}),ue.addEventListener(`click`,e=>{e.stopPropagation(),Me(de,()=>je(t.getSnapshot()))}),he.addEventListener(`click`,e=>{e.stopPropagation(),Me(ge,void 0,he)});let Ne=e=>{let t=e.target;t&&!j.contains(t)&&!le.contains(t)&&!me.contains(t)&&De()};document.addEventListener(`click`,Ne),re=j_(a),B=M_();let Pe=new Set,Fe=()=>{window.clearTimeout(l);let e=B;if(!e)return;let r=t.getSnapshot(),i=[];for(let t of n.dispatch(`preset.list`).data?.presets??[])Pe.has(t.id)||i.push(()=>{let r=n.dispatch(`preset.preview`,{presetId:t.id});if(!r.ok||!r.data)return;Pe.add(t.id);let i=e.getCached(r.data.cacheKey)??e.render({cacheKey:r.data.cacheKey,view:`three-quarter`,style:r.data.style,parts:r.data.parts,width:304,height:228});V.setPresetThumbnail(t.id,i)});for(let t of V.listPartCards())i.push(()=>{let i=n.dispatch(`part.previewKey`,t).data?.cacheKey;if(!i||e.getCached(i))return;let a=n.dispatch(`part.preview`,t);a.ok&&a.data&&a.data.parts.length!==0&&V.setPartThumbnail(t.key,t.value,e.render({cacheKey:a.data.cacheKey,view:a.data.view,style:r.recipe.style,parts:a.data.parts}))});let a=()=>{let e=i.shift();e&&(e(),l=window.setTimeout(a,8))};l=window.setTimeout(a,40)},Ie=[],Le=-1,ze=``,Be,Ve=e=>{k.disabled=!e.canUndo,A.disabled=!e.canRedo,P.textContent=D.find(t=>t.id===e.recipe.style)?.label??e.recipe.style;let t=(e,t)=>{for(let n of[`bg-[#e6f4f0]`,`dark:bg-teal-950/70`,`text-[#0f6858]`,`dark:text-teal-300`])e.classList.toggle(n,t);e.setAttribute(`aria-pressed`,String(t))};t(oe,e.viewport.autoRotate),t(se,e.viewport.showGrid),t(ce,e.viewport.showWireframe),t(ue,e.viewport.showBounds||e.viewport.showPivots||e.viewport.showSockets),Te!==e.viewport.showPreviewPane&&(Te=e.viewport.showPreviewPane,Ee()),re?.applySettings(e.viewport),re?.setPose(e.pose);let n=e.asset;if(S.value.textContent=n.metrics.triangleCount.toLocaleString(`pt-BR`),C.value.textContent=String(n.metrics.partCount),w.value.textContent=k_(A_(n.parts)),z.textContent=`${n.metrics.triangleCount.toLocaleString(`pt-BR`)} tris · ${n.metrics.partCount} peças · ${k_(A_(n.parts))}`,de.classList.contains(`hidden`)||je(e),e.revision!==Le){let t=Le===-1||ze!==e.recipe.generatorId||e.recipe.presetId!==void 0&&e.recipe.presetId!==Be;Le=e.revision,ze=e.recipe.generatorId,Be=e.recipe.presetId,re?.setAsset(n,t)}V.update(e,Ie),document.body.dataset.family=e.recipe.generatorId,document.body.dataset.revision=String(e.revision)},He=t.onCommandResult(e=>{e.command.startsWith(`part.preview`)||e.command===`preset.preview`||(Ie=e.ok?[]:e.diagnostics,e.ok||V.update(t.getSnapshot(),Ie))}),Ue=t.subscribe(Ve);Ve(t.getSnapshot()),Ee();let We=e=>{if(e.key===`Escape`){De();return}let r=e.target;if(r&&[`INPUT`,`TEXTAREA`,`SELECT`].includes(r.tagName))return;let i=e.metaKey||e.ctrlKey;i&&e.key.toLowerCase()===`z`?(e.preventDefault(),n.dispatch(e.shiftKey?`session.redo`:`session.undo`)):i&&e.key.toLowerCase()===`y`?(e.preventDefault(),n.dispatch(`session.redo`)):!i&&!e.altKey&&e.key.toLowerCase()===`f`?re?.reframe():!i&&!e.altKey&&e.key.toLowerCase()===`v`&&d({showPreviewPane:!t.getSnapshot().viewport.showPreviewPane})};return window.addEventListener(`keydown`,We),()=>{window.clearTimeout(s),window.clearTimeout(l),document.removeEventListener(`click`,Ne),window.removeEventListener(`resize`,Ee),window.removeEventListener(`keydown`,We),He(),Ue(),B?.dispose(),re?.dispose()}}var F_=document.getElementById(`app`);if(!F_)throw Error(`Root element #app not found.`);var I_=Ca();window.__VEHICLECRAFT_AGENT__=I_.registry;var L_=P_(F_,I_);window.addEventListener(`beforeunload`,L_);
//# sourceMappingURL=index-wL2pzpGj.js.map