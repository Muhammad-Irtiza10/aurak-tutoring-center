import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

// Dark theme: sunrise over a planet with a glowing timetable on its surface.
// Light theme: afternoon over layered Ras Al Khaimah dunes.
const VERT = "void main(){gl_Position=vec4(position.xy,0.,1.);}";
const FRAG = `uniform float uT;uniform vec2 uRes;uniform vec2 uM;uniform float uLight;uniform float uDim;uniform float uS;uniform float uSink;uniform vec3 uBg;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 pal(float x){x=clamp(x,0.,1.);
  vec3 col=mix(vec3(1.,.86,.58),vec3(1.,.46,.18),smoothstep(0.,.22,x));
  col=mix(col,vec3(.89,.14,.24),smoothstep(.18,.5,x));
  return mix(col,vec3(.42,.1,.42),smoothstep(.5,1.,x));}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  vec2 c=vec2(.22+uM.x*.05,-2.55-uM.y*.035+uS-uSink*1.35);
  float R=2.86;vec2 q=uv-c;float ang=atan(q.y,q.x);
  float d=length(q)-R-(sin(ang*5.+uT*.35)*.012+sin(ang*11.-uT*.5)*.006);
  float outside=smoothstep(-.004,.004,d),od=max(d,0.);
  float top=pow(max(0.,cos((ang-1.5708-.25*sin(uT*.08)+.1)*2.2)),2.5);
  float band=exp(-od*9.)*outside,haze=exp(-od*2.4)*.32*outside;
  vec3 col=pal(od*2.3+.14*sin(ang*3.+uT*.2))*(band*1.05+haze)*(.18+.82*top);
  col+=vec3(1.,.74,.48)*exp(min(d,0.)*55.)*(1.-outside)*(.2+.6*top);
  float streak=exp(-abs(uv.y-(c.y+R+.04))*60.)*exp(-abs(uv.x-c.x)*1.6)*.25*outside;
  col+=vec3(1.,.8,.6)*streak;
  col*=uDim;
  float g=(hash(gl_FragCoord.xy+fract(uT*.7)*91.)-.5)*.05;
  if(uLight<.5){
    vec3 base=mix(uBg,uBg*.55+vec3(.006,.008,.016),1.-outside);
    vec3 o=base+col+g;
    o*=1.-.3*smoothstep(.45,1.25,length(uv*vec2(.75,1.)));
    gl_FragColor=vec4(o,1.);
  }else{
    float yy=uv.y;
    vec3 sky=mix(vec3(1.,.9,.76),vec3(.99,.81,.75),smoothstep(-.32,.02,yy));
    sky=mix(sky,vec3(.76,.83,.98),smoothstep(-.02,.5,yy));
    vec2 b1=vec2(-.6+.08*sin(uT*.07),.22+.05*cos(uT*.05)),b2=vec2(.62+.06*cos(uT*.06),-.12+.05*sin(uT*.08));
    sky=mix(sky,vec3(.95,.42,.48),exp(-length(uv-b1)*3.2)*.3*uSink);
    sky=mix(sky,vec3(1.,.8,.45),exp(-length(uv-b2)*3.)*.35*uSink);
    vec2 sp=vec2(.5+uM.x*.02,.355-uM.y*.012);
    float sd=length(uv-sp);
    float disc=(1.-smoothstep(.056,.061,sd))*(1.-uSink);
    vec3 lc=mix(sky,mix(vec3(1.,.99,.93),vec3(1.,.78,.45),smoothstep(0.,.058,sd)),disc);
    lc+=vec3(1.,.8,.52)*(exp(-sd*6.)*.22+exp(-sd*16.)*.32)*(1.-.6*uSink);
    float x=uv.x+uM.x*.025,s=uSink*.45,aa=1.5/uRes.y;
    float d1=-.21-s+.035*sin(x*3.1+1.)+.018*sin(x*7.3+uT*.05);
    float d2=-.30-s+.04*sin(x*2.4+2.6)+.016*sin(x*6.1-uT*.04);
    float d3=-.39-s+.045*sin(x*1.9+4.1)+.014*sin(x*8.7+uT*.03);
    vec3 c1=mix(vec3(.99,.85,.63),vec3(.97,.77,.53),smoothstep(d1,d1-.14,yy));
    vec3 c2=mix(vec3(.96,.65,.44),vec3(.9,.52,.37),smoothstep(d2,d2-.14,yy));
    vec3 c3=mix(vec3(.83,.29,.31),vec3(.62,.14,.21),smoothstep(d3,d3-.14,yy));
    lc=mix(lc,c1,smoothstep(d1+aa,d1-aa,yy));
    lc+=vec3(1.,.93,.75)*exp(-abs(yy-d1)*260.)*.18*step(d2,yy);
    lc=mix(lc,c2,smoothstep(d2+aa,d2-aa,yy));
    lc+=vec3(1.,.88,.7)*exp(-abs(yy-d2)*260.)*.16*step(d3,yy);
    lc=mix(lc,c3,smoothstep(d3+aa,d3-aa,yy));
    lc+=g*.45;
    gl_FragColor=vec4(lc,1.);
  }
}`;

function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,.7)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export default function HorizonBackground({ theme, full, grid }) {
  const canvasRef = useRef(null);
  const target = useRef({ light: theme !== "dark", full });
  target.current = { light: theme !== "dark", full };

  useEffect(() => {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
    camera.position.set(0, 0, 9);

    const uniforms = {
      uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uM: { value: new THREE.Vector2() },
      uLight: { value: target.current.light ? 1 : 0 }, uDim: { value: target.current.full ? 1 : 0.7 },
      uS: { value: 0 }, uSink: { value: target.current.full ? 0 : 1 }, uBg: { value: new THREE.Color("#070a13") },
    };
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, depthWrite: false, depthTest: false })
    );
    plane.frustumCulled = false;
    plane.renderOrder = -1;
    scene.add(plane);

    const tex = dotTexture();
    const N = 260, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) pos.set([Math.random() * 26 - 13, Math.random() * 14 - 7, Math.random() * 10 - 6], i * 3);
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dustMat = new THREE.PointsMaterial({ color: 0xf3cd82, size: 0.07, map: tex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e) => { mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2; mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2; };
    window.addEventListener("pointermove", onMove, { passive: true });

    const size = new THREE.Vector2();
    const t0 = performance.now();
    let raf = 0;
    const frame = (now) => {
      const t = (now - t0) / 1000;
      const cv = renderer.domElement;
      const w = cv.clientWidth, h = cv.clientHeight;
      if (w && h && (cv.width !== Math.round(w * renderer.getPixelRatio()) || cv.height !== Math.round(h * renderer.getPixelRatio()))) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      const { light, full } = target.current;
      renderer.getDrawingBufferSize(size);
      uniforms.uRes.value.copy(size);
      uniforms.uT.value = t;
      uniforms.uM.value.set(mouse.x, mouse.y);
      uniforms.uS.value = Math.min(window.scrollY / window.innerHeight, 1) * 0.35;
      uniforms.uLight.value = light ? 1 : 0;
      uniforms.uDim.value += ((full ? 1 : 0.7) - uniforms.uDim.value) * 0.06;
      uniforms.uSink.value += ((full ? 0 : 1) - uniforms.uSink.value) * 0.035;
      dust.visible = !light;
      dust.rotation.y = t * 0.012 + mouse.x * 0.05;
      dust.position.y = Math.sin(t * 0.2) * 0.2;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      plane.geometry.dispose();
      plane.material.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      tex.dispose();
      renderer.dispose();
    };
  }, []);

  const pills = useMemo(
    () => Array.from({ length: 56 }, () =>
      Math.random() < 0.2 ? { delay: -(Math.random() * 7).toFixed(2), dur: (5 + Math.random() * 5).toFixed(1) } : null
    ),
    []
  );

  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" className="fixed inset-0 z-0 h-full w-full pointer-events-none" />
      {theme === "dark" && grid && (
        <div className="tt-layer" aria-hidden="true">
          <div className="tt-grid">
            {pills.map((p, i) => (
              <div key={i}>{p && <span className="tt-pill" style={{ animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }} />}</div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
