// One tepal, drawn in the vertex shader. Its spine is an angle phi(v) from the flower's axis, added up along the length;
// across the width it bends round the axis while closed and flattens while opening.
export const petalFn = /* glsl */`
  float prof(float v){ return pow(sin(3.14159*pow(clamp(v,0.,1.),.80)),.54)*(1.-.18*pow(v,9.)); }
  void coef(float layer,float o,float r,out vec3 k,out float len,out float wid,out float cup){
    vec3 cl=vec3(.60,-1.20,0.);
    vec3 op=layer<.5?vec3(.86,.05,.62):layer<1.5?vec3(.62,-.16,.46):vec3(.40,-.42,.34);
    op.x+=(r-.5)*.22; op.z+=(r-.5)*.30;
    k=mix(cl,op,o); len=layer<.5?1.62:layer<1.5?1.60:1.46; len*=.95+.1*r; wid=layer<.5?.50:layer<1.5?.52:.46; cup=mix(1.,layer<.5?.42:layer<1.5?.60:.86,o);
  }
  vec3 petal(vec2 uv,float layer,float o,vec3 rnd){
    vec3 k; float len,wid,cup; coef(layer,o,rnd.x,k,len,wid,cup);
    float u=uv.x*2.-1., v=uv.y, r=.045+.018*(2.-layer), y=0., st=v/12.;
    for(int i=0;i<12;i++){ float s=(float(i)+.5)*st; float f=k.x+k.y*s+k.z*s*s*s; r+=sin(f)*st*len; y+=cos(f)*st*len; }
    float f=k.x+k.y*v+k.z*v*v*v;
    float x=u*wid*prof(v);
    float cr=cup/max(r+.10,.17); cr=mix(cr,cup*1.5,smoothstep(0.,1.,o)*.75);
    float a=x*cr, tx=sin(a)/cr, inn=(1.-cos(a))/cr;
    inn+=o*.030*sin(v*8.+rnd.y*6.28)*u*u; inn-=o*.05*smoothstep(.75,1.,v)*abs(u);
    float rr=r-cos(f)*inn, yy=y+sin(f)*inn;
    return vec3(tx+o*.05*sin(v*3.+rnd.z*6.28)*v,yy,rr);
  }`;

export const petalVert = /* glsl */`
  precision highp float;
  attribute float aFlower,aLayer,aAngle; attribute vec3 aRnd;
  uniform float uOpen[16]; uniform vec4 uRot[16]; uniform vec4 uPos[16]; uniform float uTime;
  varying vec2 vUv; varying vec3 vN,vW; varying float vLayer,vOpen,vR;
  ${petalFn}
  vec3 q(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
  vec3 ry(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); }
  void main(){
    int i=int(aFlower+.5); float o=uOpen[i];
    o=clamp(o*(1.24)-aLayer*.10-aRnd.y*.14,0.,1.); o=o*o*(3.-2.*o);
    o+=o*.02*sin(uTime*.9+aRnd.z*6.28+aFlower);
    float e=.012; vec2 w=vec2(uv.x,uv.y);
    vec3 p=petal(w,aLayer,o,aRnd), pu=petal(w+vec2(e,0.),aLayer,o,aRnd), pv=petal(w+vec2(0.,e),aLayer,o,aRnd);
    vec3 du=pu-p, dv=pv-p; if(uv.y<.02) du=vec3(1.,0.,0.);
    vec3 n=normalize(cross(du,dv)+vec3(0.,0.,1e-6));
    p=ry(p,aAngle); n=ry(n,aAngle);
    p=q(uRot[i],p*uPos[i].w)+uPos[i].xyz; n=q(uRot[i],n);
    vUv=uv; vLayer=aLayer; vOpen=o; vR=aRnd.x;
    vec4 wp=modelMatrix*vec4(p,1.); vW=wp.xyz; vN=normalize(mat3(modelMatrix)*n);
    gl_Position=projectionMatrix*viewMatrix*wp;
  }`;

export const petalFrag = /* glsl */`
  precision highp float;
  uniform vec3 uKey,uRim,uKeyC,uRimC,uAmb; uniform float uDawn;
  varying vec2 vUv; varying vec3 vN,vW; varying float vLayer,vOpen,vR;
  float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){
    float u=vUv.x*2.-1., v=vUv.y;
    vec3 V=normalize(cameraPosition-vW), N=normalize(vN);
    float side=gl_FrontFacing?-1.:1.; // front of the sheet = outside of the flower
    N*=sign(dot(N,V));
    // veins run from the claw to the edge
    float fan=u*(1.+.9*(1.-v))*(8.5+vR*2.); float vein=pow(1.-abs(fract(fan+ns(vec2(fan*.6,v*5.+vR*9.))*.55)-.5)*2.,5.);
    float grow=smoothstep(.05,.92+.14*vR,v+.10*abs(u)-.07*ns(vec2(u*7.,v*3.+vR*17.)));
    vec3 deep=vec3(.545,.085,.275), pink=vec3(.900,.500,.640), pale=vec3(1.,.915,.925), white=vec3(1.,.965,.945);
    vec3 outc=mix(deep,pink,smoothstep(0.,.52,grow)); outc=mix(outc,pale,smoothstep(.42,1.,grow)); outc=mix(outc,outc*vec3(.90,.66,.77),vein*.85*(1.-smoothstep(.62,1.,v)));
    vec3 inc=mix(vec3(.93,.66,.74),white,smoothstep(.0,.34,v)); inc=mix(inc,inc*vec3(.955,.86,.90),vein*.6);
    vec3 base=side<0.?outc:inc;
    float ao=side<0.?mix(.80,1.,smoothstep(0.,.25,v)):mix(mix(.62,.30,1.-vOpen),1.,smoothstep(.02,.62,v+.12*vOpen));
    float kd=dot(N,uKey), key=clamp((kd+.42)/1.42,0.,1.); key*=key;
    float back=clamp(-kd,0.,1.);                         // light that comes through the petal
    float rim=clamp((dot(N,uRim)+.25)/1.25,0.,1.); rim*=rim;
    float fr=pow(1.-clamp(dot(N,V),0.,1.),3.);
    vec3 thru=mix(base*base,base*vec3(1.05,.62,.70),.6);
    vec3 c=base*(uAmb*ao+uKeyC*key*ao+uRimC*rim*.75)+thru*uKeyC*back*.42*ao+fr*.16*(uAmb+uRimC*.6);
    c=c/(1.+max(max(c.r,c.g),c.b)*.34)*1.06;
    gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);
  }`;

export const skyFrag = /* glsl */`
  precision highp float; varying vec2 vUv; uniform float uDawn,uTime,uAspect,uPx,uMistOn; uniform vec2 uPan,uMoon,uMist;
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  void main(){
    float y=vUv.y; vec2 s=vec2((vUv.x-.5)*uAspect,vUv.y-.5);
    vec3 n=mix(mix(vec3(.135,.180,.335),vec3(.060,.098,.225),smoothstep(0.,.62,y)),vec3(.028,.050,.135),smoothstep(.45,1.,y));
    vec3 d=mix(mix(vec3(.600,.335,.430),vec3(.350,.300,.500),smoothstep(0.,.48,y)),vec3(.110,.155,.345),smoothstep(.38,1.,y));
    vec3 c=mix(n,d,uDawn);
    if(uMistOn>.5){ float a=1.-smoothstep(uMist.x,uMist.y,y+.018*sin(s.x*2.6+uTime*.12)+.012*sin(s.x*6.1-uTime*.17)); c+=(h(gl_FragCoord.xy*.01)-.5)/255.*1.5; gl_FragColor=vec4(c,a*a*(3.-2.*a)); return; }
    float st=0.; for(int i=0;i<3;i++){ float k=float(i); vec2 g=(s+uPan*(.010+.012*k))*(13.+k*9.); vec2 id=floor(g),f=fract(g)-.5; float r=h(id+k*17.); vec2 o=(vec2(h(id+3.1),h(id+7.7))-.5)*.7;
      float px=uPx*(13.+k*9.); float di=length(f-o); float sz=(.020+.045*r*r); st+=step(.80-.05*k,r)*smoothstep(sz+px,sz*.2,di)*(.45+.55*sin(uTime*(.5+r)+r*40.)*.5+.2); }
    c+=vec3(.86,.89,1.)*st*(1.-uDawn*.88)*smoothstep(.12,.6,y);
    float R=min(.058,uAspect*.088); vec2 m=s-uMoon+vec2(clamp(uPan.x*.006,-.05,.05),0.); float a=length(m), b=length(m-vec2(-.48,.24)*R);
    float cres=smoothstep(R+uPx*1.5,R-uPx*1.5,a)*smoothstep(R*.90-uPx*1.5,R*.90+uPx*3.,b);
    c=mix(c,vec3(1.,.955,.86),cres*(1.-uDawn*.55)); c+=vec3(.55,.60,.80)*.10*exp(-a*7.)*(1.-uDawn*.6);
    c+=(h(gl_FragCoord.xy*.01)-.5)/255.*1.5;
    gl_FragColor=vec4(c,1.);
  }`;

export const fallVert = /* glsl */`
  precision highp float; attribute vec4 aSeed; uniform float uTime,uFall; uniform vec3 uBox,uMid; varying vec2 vUv; varying vec3 vN,vW; varying float vA;
  mat3 rot(vec3 a,float t){ a=normalize(a); float c=cos(t),s=sin(t),k=1.-c; return mat3(c+a.x*a.x*k,a.y*a.x*k+a.z*s,a.z*a.x*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.z*a.y*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k); }
  void main(){ vUv=uv; float sp=.030+.030*aSeed.w, t=fract(aSeed.y+uTime*sp); vec3 p=vec3(uv.x-.5,uv.y-.5,0.);
    p.x*=.62*sin(3.14159*pow(uv.y,.8))+.02; p.z=.55*p.x*p.x+.34*(uv.y-.5)*(uv.y-.5); vec3 n=normalize(vec3(-1.1*p.x,-.68*(uv.y-.5),1.));
    mat3 r=rot(vec3(aSeed.x-.5,.6,aSeed.z-.5),uTime*(.5+aSeed.w)+aSeed.x*20.); p=r*p*(.34+.22*aSeed.z); n=r*n;
    vec3 c=uMid+vec3((aSeed.x-.5)*uBox.x+sin(uTime*.55+aSeed.z*20.)*.45,(.5-t)*uBox.y,(aSeed.z-.5)*uBox.z);
    vA=smoothstep(aSeed.w-.04,aSeed.w+.02,uFall)*step(aSeed.w,uFall); vec4 w=vec4(p*vA+c,1.); vW=w.xyz; vN=n; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const fallFrag = /* glsl */`
  precision highp float; uniform vec3 uKey,uRim,uKeyC,uRimC,uAmb; varying vec2 vUv; varying vec3 vN,vW; varying float vA;
  void main(){ if(vA<.5) discard; vec3 V=normalize(cameraPosition-vW),N=normalize(vN); N*=sign(dot(N,V)); vec3 b=mix(vec3(.86,.42,.58),vec3(1.,.93,.93),smoothstep(.0,.6,vUv.y));
    float k=clamp((dot(N,uKey)+.5)/1.5,0.,1.), r=clamp((dot(N,uRim)+.3)/1.3,0.,1.); vec3 c=b*(uAmb+uKeyC*k*k+uRimC*r*.7); c=c/(1.+max(max(c.r,c.g),c.b)*.16); gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.); }`;
