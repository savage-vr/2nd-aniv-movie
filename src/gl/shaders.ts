// GLSL ES 3.00 fragment shaders. ShaderCanvas prepends #version / precision / uRes / outColor.

const COMMON = /* glsl */ `
uniform float uTime;   // seconds
uniform float uFrame;  // integer frame, drives the grain

// Integer PCG hashes: identical on every GPU (no fract(sin()) patterns).
uint pcg(uint v){
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
float hash11(float p){ return float(pcg(uint(int(floor(p))))) / 4294967295.0; }
float hash12(vec2 p){
  ivec2 i = ivec2(floor(p));
  return float(pcg(uint(i.x) ^ pcg(uint(i.y)))) / 4294967295.0;
}
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return s;
}
float grain(){ return hash12(gl_FragCoord.xy + vec2(uFrame * 131.0, uFrame * 57.0)) - 0.5; }
float vignette(vec2 c){ return smoothstep(2.3, 0.35, length(c * vec2(0.8, 1.0))); }
`;

/**
 * Background: monochrome smoke + the logo's construction geometry.
 * The SAVAGE mark is built from horizontals and 45deg diagonals, so everything
 * here lives in a sheared space where cells are those same parallelograms.
 */
export const BG_FRAG = /* glsl */ `
${COMMON}
uniform float uBeat;    // integer beat index: reshuffles the shards
uniform float uPulse;   // 1 on the beat -> 0
uniform float uShards;  // 0..1 density of lit parallelograms
uniform float uGlow;    // smoke brightness
uniform float uLines;   // construction line opacity

float lineAA(float d, float px){ return 1.0 - smoothstep(0.0, px * 1.5, abs(d)); }

void main(){
  vec2 c = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;
  float px = 2.0 / uRes.y;
  float t = uTime;

  // domain-warped smoke
  vec2 q = c * 1.1;
  vec2 w = vec2(fbm(q + vec2(0.0, t * 0.12)), fbm(q + vec2(5.2, -t * 0.10)));
  float n = fbm(q * 1.4 + 2.6 * w + vec2(t * 0.05, 0.0));
  float smoke = smoothstep(0.32, 0.85, n);
  vec3 col = vec3(0.012) + vec3(0.11) * smoke * uGlow;

  // sheared lattice: horizontals + "\\" diagonals (x + y = const)
  vec2 s = vec2(c.x + c.y, c.y);
  vec2 g = s * vec2(1.35, 3.2);
  float row = floor(g.y);
  float dir = mod(row, 2.0) * 2.0 - 1.0;
  g.x += dir * t * (0.10 + 0.35 * hash11(row + 40.0));
  vec2 id = floor(g), f = fract(g);
  float h  = hash12(id + vec2(uBeat * 17.0, 3.0));
  float h2 = hash12(id + vec2(91.0, uBeat * 5.0));
  float lit = step(1.0 - 0.34 * uShards, h);
  float inset = smoothstep(0.0, 0.03, f.x) * smoothstep(1.0, 0.97, f.x)
              * smoothstep(0.0, 0.07, f.y) * smoothstep(1.0, 0.93, f.y);
  float hatch = mix(1.0, step(0.5, fract(f.x * 9.0)), step(0.62, h2));
  float shard = lit * inset * hatch * (0.05 + 0.30 * h2 * h2);
  col += vec3(shard) * (0.55 + 0.9 * uPulse) * (0.35 + 0.65 * smoke);

  // construction lines, like the logo's draw-on
  float L = 0.0;
  for (int i = 0; i < 7; i++){
    float fi = float(i);
    float pos = (hash11(fi + 7.0) * 2.0 - 1.0) * 3.2 + sin(t * 0.15 + fi) * 0.25;
    L += lineAA(c.x + c.y - pos, px) * (0.25 + 0.5 * hash11(fi + 70.0));
    float ypos = (hash11(fi + 23.0) * 2.0 - 1.0) * 1.05;
    L += lineAA(c.y - ypos, px) * 0.22;
  }
  col += vec3(L) * 0.20 * uLines;

  col *= 1.0 + 0.5 * uPulse;
  col *= vignette(c);
  col += grain() * 0.045;
  outColor = vec4(max(col, 0.0), 1.0);
}
`;

/**
 * Photo layer: two cover-fitted textures, cut together with a sheared slice
 * wipe, band displacement and RGB split, then graded towards the brand's B/W.
 */
export const PHOTO_FRAG = /* glsl */ `
${COMMON}
uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2 uARes;
uniform vec2 uBRes;
uniform float uMix;     // 0 = A, 1 = B
uniform float uGlitch;  // 0..1 displacement / split amount
uniform float uZoomA;
uniform float uZoomB;
uniform float uSeed;    // changes per cut
uniform float uSat;     // 0 = monochrome, 1 = source colour
uniform float uPulse;
uniform float uDim;     // overall exposure

vec2 cover(vec2 uv, vec2 texRes, float zoom){
  float sa = uRes.x / uRes.y, ta = texRes.x / texRes.y;
  vec2 sc = sa > ta ? vec2(1.0, ta / sa) : vec2(sa / ta, 1.0);
  return (uv - 0.5) * sc / zoom + 0.5;
}
vec3 split(sampler2D tex, vec2 uv, float e){
  return vec3(texture(tex, uv + vec2(e, 0.0)).r, texture(tex, uv).g, texture(tex, uv - vec2(e, 0.0)).b);
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 c = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;
  float aspect = uRes.x / uRes.y;

  // horizontal bands, each with its own offset and its own switch time
  float band = floor(c.y * 7.0 + hash11(uSeed) * 3.0);
  float hb = hash12(vec2(band, uSeed));
  float jit = hash12(vec2(band + 31.0, uFrame));
  float shift = ((hb - 0.5) * 0.22 + (jit - 0.5) * 0.05 * step(0.75, jit)) * uGlitch;

  // sheared wipe front (parallel to the logo's diagonals), ragged per band
  float sweep = ((c.x + c.y) / (aspect + 1.0)) * 0.5 + 0.5;
  float th = clamp(mix(sweep, hb, 0.45), 0.02, 0.98);
  float sel = step(th, uMix);

  float e = 0.0015 + 0.018 * uGlitch;
  vec2 duv = uv + vec2(shift, 0.0);
  vec3 a = split(uA, cover(duv, uARes, uZoomA), e);
  vec3 b = split(uB, cover(duv, uBRes, uZoomB), e);
  vec3 col = mix(a, b, sel);

  // grade: mostly monochrome, lifted contrast
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, uSat);
  col = smoothstep(vec3(0.02), vec3(0.80), col);
  col = pow(col, vec3(0.82)) * uDim;

  // hot edge on the wipe front + beat flash on highlights
  float edge = (1.0 - smoothstep(0.0, 0.035, abs(th - uMix))) * step(0.001, uGlitch);
  col += vec3(edge) * 0.55 * uGlitch;
  col += vec3(l * l) * 0.35 * uPulse;

  // scanlines, vignette, grain
  col *= 0.94 + 0.06 * sin(gl_FragCoord.y * 3.14159 * 0.5);
  col *= vignette(c);
  col += grain() * 0.07;
  outColor = vec4(max(col, 0.0), 1.0);
}
`;

/**
 * Intro logo: the rasterised mark (public/logo-mark.png) lit by a wipe that
 * runs along the logo's own diagonal, with band glitch, RGB split, bloom,
 * a travelling highlight and a parallelogram shockwave.
 * Drawn black-backed and composited with `mix-blend-mode: screen`.
 */
export const LOGO_FRAG = /* glsl */ `
${COMMON}
uniform sampler2D uLogo;
uniform vec2 uLogoRes;
uniform vec2 uCenter;   // px, y up
uniform float uHeight;  // px
uniform float uReveal;  // 0..1 wipe
uniform float uGlitch;  // 0..1
uniform float uFlash;   // 0..1 bloom burst
uniform float uGlow;    // steady bloom
uniform float uSweep;   // highlight position along the diagonal (0..1 across the mark)
uniform float uRing;    // shockwave size in px
uniform float uRingAmp;

vec2 logoSize(){ return vec2(uHeight * uLogoRes.x / uLogoRes.y, uHeight); }
float mark(vec2 fc){
  vec2 uv = (fc - uCenter) / logoSize() + 0.5;
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  return texture(uLogo, clamp(uv, 0.0, 1.0)).r * inside;
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 size = logoSize();
  vec2 rel = fc - uCenter;

  // band displacement
  float band = floor(fc.y / 22.0);
  float hb = hash12(vec2(band, floor(uFrame * 0.5)));
  float on = step(0.45, hash12(vec2(band + 9.0, uFrame)));
  vec2 p = fc + vec2((hb - 0.5) * 260.0 * uGlitch * on, 0.0);

  // wipe front parallel to the "\\" edges (x + y = const), ragged per band
  float d = (rel.x + rel.y) / (size.x + size.y) + 0.5;
  float front = uReveal * 1.5 - 0.25;
  float lit = step(d + (hb - 0.5) * 0.12 * (1.0 - uReveal), front);

  float e = 1.5 + 34.0 * uGlitch;
  vec3 m = vec3(mark(p + vec2(e, 0.0)), mark(p), mark(p - vec2(e, 0.0))) * lit;

  // bloom: two rings of taps
  float g = 0.0;
  for (int i = 0; i < 12; i++){
    float a = float(i) * 0.5236;
    vec2 dir = vec2(cos(a), sin(a));
    g += mark(p + dir * 14.0) + 0.6 * mark(p + dir * 38.0) + 0.35 * mark(p + dir * 80.0);
  }
  g = g / 23.4 * lit;

  float sweep = exp(-pow((d - uSweep) * 7.0, 2.0));
  vec3 col = m * (0.80 + 0.35 * sweep);
  col += vec3(g) * (uGlow * (0.35 + 0.5 * sweep) + 1.6 * uFlash);

  // hot line riding the wipe front
  float edge = exp(-abs(d - front) * 70.0) * step(0.001, uReveal) * step(uReveal, 0.999);
  col += vec3(edge) * (0.25 + 2.5 * g + mark(p));

  // parallelogram shockwave in the logo's sheared metric
  vec2 q = vec2(rel.x + rel.y, rel.y * 2.2);
  float r = max(abs(q.x), abs(q.y));
  col += vec3(1.0 - smoothstep(0.0, 3.0, abs(r - uRing))) * uRingAmp;
  col += vec3(exp(-abs(r - uRing) / 60.0)) * 0.12 * uRingAmp;

  col += vec3(uFlash * 0.10) * exp(-length(rel) / (uHeight * 1.2));
  outColor = vec4(max(col, 0.0), 1.0);
}
`;
