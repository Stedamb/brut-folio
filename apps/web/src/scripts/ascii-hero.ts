// Homepage hero: a Berlin skyline (the Brandenburger Tor, the Dom, the Fernsehturm and two
// Plattenbau slabs; on portrait screens the Fernsehturm alone), drawn by a WebGL fragment shader
// and printed as ASCII. A scene pass samples each character cell 2×2; the
// print pass picks a glyph by darkness, from a ramp sorted by each glyph's measured ink, or an
// edge glyph (| / - \\) where the cell straddles a boundary. It is always day: only the current
// weather from /api/berlin-weather changes the scene (clouds, rain, snow, fog or storm). Birds and
// planes cross the sky. A few easter eggs hide in it: a rare UFO (or one when you type "ufo"), a sun
// that smiles when clicked, and fireworks when you type "berlin" (or the Konami code).
// `?weather=<WMO code>` on the page previews a weather. Without WebGL the CMS hero media is shown
// instead. While motion is paused (motion.ts; reduced motion by default) it draws still frames. Idempotent, so a live-preview swap can call it again.

import {
  CALM_SKY,
  parseWeather,
  skyCaption,
  skyWeather,
  type BerlinWeather,
  type SkyWeather,
} from '../lib/berlin-sky';
import { motionPaused, onMotionChange } from './motion';

// Candidates for the darkness ramp; the atlas measures their ink and keeps an evenly spaced set.
// Symbols only: letters would read as words.
const RAMP_CANDIDATES = " .`',:;-~^\"=+<>!*?()[]{}%#&$@";
const RAMP_STEPS = 14;
// After the ramp: rain |, slanted rain \, snow *, then the edges / - _, the birds' v and ~,
// and the rest of the UFO's ( ) o . ' `.
const EXTRA = "|\\*/-_v~()o.'`";
// The UFO, typed: a dome, a hull with a row of lights that chase, and a dish underneath.
const UFO = [
  '      .---.      ',
  ' ____/_____\\____ ',
  '(_o__o__o__o__o_)',
  "     `-----'     ",
];
// The UFO drops by once a few seconds after the page opens, and again whenever someone types "ufo";
// each visit takes this long to cross.
const UFO_DELAY_MS = 4000;
const UFO_SECONDS = 24;
const CELL_CSS_PX = 6;
const INK = [0x09 / 255, 0x09 / 255, 0x09 / 255]; // --text
const PAPER = [0xf5 / 255, 0xf5 / 255, 0xf5 / 255]; // --background
const WEATHER_REFRESH_MS = 15 * 60 * 1000;
// ASCII moves a cell at a time, so 30 frames a second look as smooth as 60 or 120, for a fraction of the GPU.
const FRAME_MS = 1000 / 30;
// Where the sun stands, in 0–1 of the hero (x across, y up): high, between the Tor and the Dom.
const SUN: [number, number] = [0.3, 0.8];
// The easter eggs' durations, in seconds.
const SMILE_SECONDS = 4;
const FIREWORKS_SECONDS = 12;
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const SCENE_FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uCell;
uniform vec2 uSun;
uniform float uLightX;
// Easter eggs: seconds since each began, large when idle.
uniform float uSmile;
uniform float uFireworks;
// Weather.
uniform float uClouds;
uniform float uRain;
uniform float uSnow;
uniform float uFog;
uniform float uStorm;
uniform float uWind;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
float box(vec2 p, vec2 lo, vec2 hi) { return step(lo.x, p.x) * step(p.x, hi.x) * step(lo.y, p.y) * step(p.y, hi.y); }

// Prefab facade: floor slabs, recessed windows, a few lit ones that change slowly.
float facade(vec2 p, vec2 grid, float base, float seed, float shade) {
  vec2 g = p * grid;
  vec2 f = fract(g);
  vec2 id = floor(g);
  float lum = base + 0.1 * (noise(p * 60.0) - 0.5);
  if (f.y < 0.18) return (base + 0.25) * shade;               // slab edge
  if (f.x > 0.18 && f.x < 0.82 && f.y > 0.32) {
    float lit = step(0.9, hash(id + seed + floor(uTime * 0.15 + hash(id) * 7.0)));
    return mix(0.04, 0.95, lit);                              // window
  }
  return lum * shade;
}

// An airliner seen side on, nose towards +x: a slim fuselage, a swept wing and a tail fin.
// d is in plane lengths, centred on the plane.
float airliner(vec2 d) {
  if (abs(d.x) > 0.5 || abs(d.y) > 0.25) return 0.0;
  float body = step(abs(d.y), 0.045 * sqrt(max(0.0, 1.0 - 4.0 * d.x * d.x)) + 0.008);
  float fin = step(-0.5, d.x) * step(d.x, -0.32) * step(0.0, d.y) * step(d.y, 0.2 * (-0.32 - d.x) / 0.18 + 0.02);
  float wing = step(-0.16, d.x) * step(d.x, 0.1) * step(abs(d.y + 0.035 + 0.3 * d.x), 0.018);
  return max(body, max(fin, wing));
}

// Two airliners cross on their own schedules, at their own heights, drawing contrails
// that widen and break up behind them. Returns (ink, trail).
vec2 planes(vec2 p, float span, float t) {
  float ink = 0.0, trail = 0.0;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float trip = fi < 0.5 ? 41.0 : 67.0;                      // seconds between crossings
    float lap = floor((t + fi * 23.0) / trip);
    float k = fract((t + fi * 23.0) / trip);
    float dir = hash(vec2(lap, 4.1 + fi)) > 0.5 ? 1.0 : -1.0;
    float reach = span * 0.5 + 0.6;
    vec2 pos = vec2(dir * mix(-reach, reach, k), mix(0.62, 0.9, hash(vec2(lap, 7.3 + fi))));
    if (i == 1 && lap > 0.5 && hash(vec2(lap, 13.7)) > 0.8) continue;      // the UFO's lap: the print pass types it
    float size = 0.1;
    vec2 d = (p - pos) / size;
    d.x *= dir;                                               // nose first
    ink = max(ink, airliner(d));
    float behind = -d.x * size - 0.03;                        // distance behind the tail, in screen heights
    float width = 0.004 + 0.012 * behind;
    float fade = 1.0 - smoothstep(0.1, 0.9, behind);
    float broken = step(0.35, noise(vec2(behind * 18.0 - t * 0.3, fi * 9.0)));
    trail = max(trail, step(0.0, behind) * step(abs(p.y - pos.y + 0.004), width) * fade * broken);
  }
  return vec2(ink, trail);
}

// Fireworks, the third easter egg: bursts over the skyline, each a ring of sparks that fly out,
// fall and fade. age is seconds since the show began.
float fireworks(vec2 p, float span, float age) {
  float ink = 0.0;
  for (int b = 0; b < 7; b++) {
    float fb = float(b);
    float a = age - fb * 1.3 - hash(vec2(fb, 1.9)) * 0.6;    // this burst's own age
    if (a < 0.0 || a > 2.4) continue;
    vec2 c = vec2((hash(vec2(fb, 3.3)) - 0.5) * span * 0.8, 0.55 + 0.3 * hash(vec2(fb, 5.7)));
    float r = 0.16 * (1.0 - exp(-2.5 * a));                   // the ring opens fast, then slows
    float size = 0.012 * (1.0 - a / 2.4) + 0.005;
    float tail = 0.05 * exp(-1.5 * a);                        // a streak behind each spark while it flies
    for (int s = 0; s < 16; s++) {
      vec2 dir = vec2(cos(float(s) / 16.0 * 6.2832 + fb), sin(float(s) / 16.0 * 6.2832 + fb));
      vec2 spark = c + dir * r - vec2(0.0, 0.05 * a * a);
      vec2 q = p - spark;
      float along = clamp(-dot(q, dir), 0.0, tail);           // back along the path
      ink = max(ink, step(length(q + dir * along), size));
    }
  }
  return ink;
}

float sky(vec2 p, vec2 m, float aspect, float t) {
  // The sky itself is paper; only what is in it prints.
  float lum = 1.0;


  // The sun: an outlined disc with turning rays. Clicked, it smiles for a few seconds.
  // On narrow screens it shrinks and moves in from the edge, so the whole sun shows, rays and all,
  // clear of the Fernsehturm.
  float r = clamp(aspect, 0.6, 1.0);
  vec2 sun = vec2(max((uSun.x - 0.5) * aspect, 0.12 * r - 0.5 * aspect), uSun.y);
  float ds = length(p - sun) / r;
  if (ds < 0.055) {
    lum = ds > 0.045 ? 0.1 : 0.4;
    if (uSmile < ${SMILE_SECONDS.toFixed(1)} && ds < 0.045) {
      vec2 f = (p - sun) / (0.045 * r);                       // -1..1 across the face
      float eyes = step(length(vec2(abs(f.x) - 0.35, f.y - 0.25)), 0.14);
      float mouth = step(abs(length(f - vec2(0.0, 0.1)) - 0.55), 0.09) * step(f.y, -0.05);
      lum = eyes + mouth > 0.0 ? 0.05 : 0.95;
    }
  }
  else if (ds < 0.1 && fract(atan(p.y - sun.y, p.x - sun.x) * 1.9 + t * 0.05) < 0.25) lum = mix(lum, 0.55, 1.0 - uClouds);
  // Clouds drift with the wind. Even overcast leaves gaps of open sky.
  float n = fbm(vec2(p.x * 2.5 + t * (0.015 + 0.08 * uWind), p.y * 5.0));
  float edge = mix(0.82, 0.5, uClouds);
  float cloud = smoothstep(edge, edge + 0.15, n);
  lum = mix(lum, 0.68 + 0.15 * (n - 0.5), cloud * 0.9);

  // Planes and their contrails, which the fog hides.
  vec2 plane = planes(p, max(aspect, 1.0), t) * (1.0 - 0.85 * uFog);
  lum = mix(lum, 0.72, plane.y);
  lum = mix(lum, 0.1, plane.x);

  // Fireworks, when someone types "berlin".
  if (uFireworks < ${FIREWORKS_SECONDS.toFixed(1)}) lum = mix(lum, 0.05, fireworks(p, max(aspect, 1.0), uFireworks));

  // Lightning bleaches the clouds.
  float flash = uStorm * step(0.965, hash(vec2(floor(t * 6.0), 1.7)));
  lum = mix(lum, 1.0, flash * 0.85);

  // A faint halo follows the cursor.
  lum -= 0.18 * exp(-160.0 * dot(p - m, p - m));
  return lum;
}

// Snow settles on a flat roof ending at height top.
float roof(float y, float top) { return step(top - 0.013, y) * step(0.25, uSnow); }

float scene(vec2 uv) {
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y);
  vec2 m = vec2((uMouse.x - 0.5) * aspect, uMouse.y);
  vec2 light = normalize(vec2(mix((uLightX - 0.5) * 2.0, (uMouse.x - 0.5) * 2.0, 0.4), 0.6));
  float shade = 1.0;                                        // how lit stone and concrete are
  float t = uTime;
  float y = p.y;

  float lum = sky(p, m, aspect, t);

  float par = (uMouse.x - 0.5) * 0.02;                      // background parallax
  vec2 q = p + vec2(par, 0.0);

  // On narrow, portrait screens only the Fernsehturm stands, centred.
  bool solo = aspect < 1.1;

  if (!solo) {
    // Berliner Dom, behind: a hall with arched windows, corner towers, a drum and the ribbed dome.
    float dx0 = (0.33 - 0.5) * aspect, dx1 = (0.48 - 0.5) * aspect;
    float dc = (dx0 + dx1) * 0.5, hw = (dx1 - dx0) * 0.5;
    float dr = (q.x - dc) / hw;                               // -1..1 across the hall
    if (abs(dr) < 1.0 && y > 0.06 && y < 0.3) {
      vec2 g = vec2((dr + 1.0) * 7.0, (y - 0.06) * 18.0);
      vec2 f = fract(g);
      float arch = step(0.3, f.x) * step(f.x, 0.7) * step(0.2, f.y) * step(length(vec2(f.x - 0.5, (f.y - 0.62) * 1.2)), 0.22 + step(f.y, 0.62));
      lum = arch > 0.0 ? mix(0.12, 0.9, step(0.95, hash(floor(g) + 9.0))) : (0.6 + 0.05 * noise(q * 60.0)) * shade;
      if (fract(g.y) < 0.12) lum = 0.4 * shade;                 // cornices
      lum = mix(lum, 0.97, roof(y, 0.3));
    }
    for (int i = 0; i < 2; i++) {                             // corner towers with small domes
      float tx = dc + (i == 0 ? -0.88 : 0.88) * hw;
      float tw = 0.12 * hw;
      if (abs(q.x - tx) < tw && y > 0.06 && y < 0.38) lum = (0.5 + 0.2 * light.x * sign(q.x - tx)) * shade;
      vec2 td = vec2((q.x - tx) / tw, (y - 0.38) / 0.03);
      if (td.y > 0.0 && dot(td, td) < 1.0) lum = (0.25 + 0.25 * max(0.0, td.x * light.x + 0.5)) * shade;
      if (abs(q.x - tx) < 0.003 && y > 0.4 && y < 0.43) lum = 0.1;
    }
    if (abs(dr) < 0.6 && y > 0.3 && y < 0.39) {               // drum with columns
      lum = (fract(dr * 9.0) < 0.3 ? 0.3 : 0.62) * shade;
      if (y > 0.375) lum = 0.35 * shade;
    }
    vec2 dd = vec2(dr / 0.62, (y - 0.39) / 0.13);
    if (dd.y > 0.0 && dot(dd, dd) < 1.0) {                    // the dome, lit from the side, with ribs
      float nz = sqrt(max(0.0, 1.0 - dot(dd, dd)));
      lum = (0.12 + 0.55 * max(0.0, dot(normalize(vec3(dd.x, dd.y, nz)), normalize(vec3(light, 0.9)))));
      if (fract(atan(dd.x, nz) * 2.6) < 0.12) lum *= 0.5;
      lum = mix(lum, 0.97, step(0.25, uSnow) * step(0.75, dd.y) * 0.8);
    }
    if (abs(q.x - dc) < 0.1 * hw && y > 0.505 && y < 0.55) lum = 0.3 * shade; // lantern
    if (abs(q.x - dc) < 0.003 && y > 0.55 && y < 0.6) lum = 0.1;               // cross
    if (abs(q.x - dc) < 0.012 && abs(y - 0.585) < 0.003) lum = 0.1;

    // Plattenbau, right: a tall prefab slab behind a long low one with balcony bands.
    float ax0 = (0.72 - 0.5) * aspect, ax1 = (0.97 - 0.5) * aspect;
    if (box(q, vec2(ax0, 0.06), vec2(ax1, 0.47)) > 0.0) {
      lum = facade(q - vec2(ax0, 0.06), vec2(48.0, 30.0), 0.62, 3.0, shade);
      if (fract((q.x - ax0) * 6.0) < 0.04) lum = 0.35 * shade;   // panel joints
      lum = mix(lum, 0.97, roof(y, 0.47));
    }
    if (abs(q.x - (ax0 + ax1) * 0.5) < 0.003 && y > 0.47 && y < 0.56) lum = 0.15; // rooftop mast
    float bx0 = (0.67 - 0.5) * aspect, bx1 = (0.88 - 0.5) * aspect;
    if (box(p, vec2(bx0, 0.06), vec2(bx1, 0.26)) > 0.0) {
      vec2 f = fract((p - vec2(bx0, 0.06)) * vec2(30.0, 25.0));
      lum = facade(p - vec2(bx0, 0.06), vec2(30.0, 25.0), 0.55, 4.0, shade);
      if (f.y < 0.3) lum = (0.3 + 0.1 * step(0.5, fract(p.x * 9.0))) * shade; // balcony bands
      lum -= 0.15 * smoothstep(bx1 - 0.05, bx1, p.x) * max(0.0, -light.x) * shade;
      lum = mix(lum, 0.97, roof(y, 0.26));
    }

    // Brandenburger Tor, left: six columns, the entablature, the attic and the Quadriga.
    float gx0 = (0.05 - 0.5) * aspect, gx1 = (0.3 - 0.5) * aspect, gw = gx1 - gx0;
    float gc = (gx0 + gx1) * 0.5;
    for (int i = 0; i < 2; i++) {                             // the guardhouses at either side
      float hx = i == 0 ? gx0 - 0.1 * gw : gx1 + 0.1 * gw;
      if (abs(p.x - hx) < 0.08 * gw && y > 0.06 && y < 0.2) {
        lum = 0.62 * shade;
        if (fract((p.x - hx) / gw * 25.0) < 0.5 && y > 0.1 && y < 0.16) lum = 0.25 * shade;
        lum = mix(lum, 0.97, roof(y, 0.2));
      }
    }
    if (p.x > gx0 && p.x < gx1 && y > 0.06 && y < 0.3) {
      float f = (p.x - gx0) / gw * 5.0;                       // five passages, six columns
      float c = f - floor(f + 0.5);
      float w = 0.18 + 0.06 * step(0.28, y);                  // capitals flare at the top
      if (abs(c) < w || y < 0.075) lum = (0.42 + 0.25 * (c / w) * light.x) * shade;
    }
    if (p.x > gx0 - 0.01 && p.x < gx1 + 0.01 && y >= 0.3 && y < 0.36) {
      lum = 0.55 * shade;
      if (y > 0.315 && y < 0.34) lum = (fract((p.x - gx0) / gw * 30.0) < 0.35 ? 0.2 : 0.6) * shade; // triglyphs
      if (y > 0.35) lum = 0.3 * shade;
    }
    if (abs(p.x - gc) < 0.36 * gw && y >= 0.36 && y < 0.4) {
      lum = abs(p.x - gc) > 0.33 * gw || y > 0.39 ? 0.3 * shade : 0.6 * shade; // attic
      lum = mix(lum, 0.97, roof(y, 0.4));
    }
    vec2 hq = vec2((p.x - gc) / (0.11 * gw), (y - 0.4) / 0.04);
    if (abs(hq.x) < 1.0 && hq.y > 0.0 && hq.y < 1.0) {          // four horses: legs, bodies, raised heads
      float lane = fract((hq.x + 1.0) * 2.0);
      float body = step(0.45, hq.y) * step(hq.y, 0.8) * step(0.1, lane) * step(lane, 0.9);
      float legs = step(hq.y, 0.45) * step(0.5, fract(lane * 3.0));
      float head = step(0.8, hq.y) * step(lane, 0.3);
      if (body + legs + head > 0.0) lum = 0.12;
    }
    if (abs(p.x - gc) < 0.004 && y > 0.44 && y < 0.5) lum = 0.1;      // Victoria and her staff
    if (abs(p.x - gc) < 0.012 && y > 0.43 && y < 0.465) lum = 0.12;
    if (abs(length(vec2(p.x - gc, y - 0.507)) - 0.008) < 0.003) lum = 0.1; // the wreath
  }

  // Fernsehturm: shaft, sphere with panel grid, upper shaft and striped antenna.
  float cx = solo ? 0.0 : 0.1 * aspect;
  float w = mix(0.03, 0.016, smoothstep(0.06, 0.6, y));
  if (abs(p.x - cx) < w && y > 0.06 && y < 0.62) {
    float n = (p.x - cx) / w;
    lum = 0.08 + 0.4 * shade * max(0.0, n * light.x + sqrt(max(0.0, 1.0 - n * n)) * 0.4);
  }
  vec2 sc = vec2(cx, 0.66);
  float r = 0.075;
  vec2 d = p - sc;
  if (dot(d, d) < r * r) {
    vec3 nrm = vec3(d / r, sqrt(max(0.0, 1.0 - dot(d, d) / (r * r))));
    float diff = max(0.0, dot(nrm, normalize(vec3(light, 0.8))));
    lum = 0.04 + 0.7 * diff;
    float lat = fract(asin(nrm.y) * 6.0), lon = fract(atan(nrm.x, nrm.z) * 5.0 + t * 0.05);
    if (lat < 0.08 || lon < 0.08) lum *= 0.55;               // facets
  }
  if (abs(p.x - cx) < 0.042 && abs(y - 0.6) < 0.01) lum = 0.1; // platform ring
  if (abs(p.x - cx) < 0.011 && y > 0.72 && y < 0.82) lum = 0.15;
  if (abs(p.x - cx) < 0.005 && y > 0.82 && y < 0.95) lum = fract(y * 40.0) < 0.5 ? 0.05 : 0.5;
  float blink = step(0.5, fract(t * 0.6));
  if (dot(p - vec2(cx, 0.955), p - vec2(cx, 0.955)) < 0.00004) lum = mix(0.9, 0.05, blink);

  // Ground: darker when wet, white under snow.
  if (y < 0.06) {
    lum = (0.55 + 0.2 * noise(vec2(p.x * 30.0, y * 80.0))) * (1.0 - 0.35 * uRain);
    lum = mix(lum, 0.95 - 0.08 * noise(p * 90.0), smoothstep(0.1, 0.4, uSnow));
  }

  // Fog fades the scene into the paper, more so higher up.
  lum = mix(lum, 1.0, uFog * (0.35 + 0.45 * smoothstep(0.0, 0.7, y)));

  return clamp(lum, 0.0, 1.0);
}

void main() {
  // One sample per quarter cell: the scene texture is twice the cell grid in each direction.
  vec2 uv = gl_FragCoord.xy * (uCell * 0.5) / uRes;
  gl_FragColor = vec4(scene(uv), 0.0, 0.0, 1.0);
}
`;

const PRINT_FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uCell;
uniform float uGlyphs;
uniform float uAtlasGlyphs;
uniform sampler2D uAtlas;
uniform sampler2D uScene;
uniform vec2 uSceneRes;
uniform vec3 uInk;
uniform vec3 uPaper;
uniform float uRain;
uniform float uSnow;
uniform float uWind;
uniform float uFog;
uniform sampler2D uSprite;
uniform vec2 uSpriteSize;
uniform float uSummon;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// Precipitation, in character cells: streaks of rain slanted by the wind, swaying snow.
float rainAt(vec2 c) {
  float col = floor(c.x + c.y * uWind * 0.6);
  float h = hash(vec2(col, 3.7));
  float period = 10.0 + 14.0 * h;
  float y = c.y + uTime * (22.0 + 14.0 * h) + h * 97.0;
  float on = step(hash(vec2(col, floor(y / period))), uRain * 0.45) * step(0.01, uRain);
  return on * step(fract(y / period) * period, 1.5);
}
float snowAt(vec2 c) {
  float col = floor(c.x + c.y * uWind * 0.4 + 1.3 * sin(uTime * 0.6 + c.y * 0.15));
  float h = hash(vec2(col, 7.1));
  float period = 5.0 + 9.0 * h;
  float y = c.y + uTime * (2.5 + 3.0 * h) + h * 53.0;
  float on = step(hash(vec2(col, floor(y / period) + 0.5)), uSnow * 0.35) * step(0.01, uSnow);
  return on * step(fract(y / period) * period, 1.0);
}

// Birds are typed, not shaded: a near bird is three cells, its wings flapping \\v/ -v- _v_ and
// now and then gliding ~v~; a far one is a single v. Returns the glyph past the ramp, or -1.
float wing(float fi, float right) {
  if (fract(uTime * 0.11 + hash(vec2(fi, 1.0))) > 0.75) return 7.0;          // gliding: ~
  float ph = fract(uTime * (1.5 + 0.5 * hash(vec2(fi, 9.0))) + hash(vec2(fi, 4.0)));
  if (ph < 0.34) return right > 0.0 ? 3.0 : 1.0;                            // up: \\ and /
  return ph < 0.67 ? 4.0 : 5.0;                                             // level -, down _
}
float birdAt(vec2 c, vec2 grid) {
  // A flock in a loose V crosses every 46 seconds, with a straggler.
  float trip = 46.0;
  float lap = floor(uTime / trip);
  float dir = hash(vec2(lap, 2.3)) > 0.5 ? 1.0 : -1.0;
  float x = mix(-40.0, grid.x + 40.0, fract(uTime / trip));
  vec2 lead = vec2(dir > 0.0 ? x : grid.x - x, grid.y * (0.66 + 0.16 * hash(vec2(lap, 5.1))) + 1.5 * sin(uTime * 0.4));
  vec2 rel = (c - lead) * vec2(-dir, 1.0);                                  // ahead is +x
  if (rel.x < 4.0 && rel.x > -44.0 && abs(rel.y) < 12.0) {                 // cells far from the flock skip it
    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      float rank = floor((fi + 1.0) * 0.5);                                   // 0, 1, 1, 2, 2, 3, 3
      float side = mod(fi, 2.0) * 2.0 - 1.0;
      vec2 pos = lead + vec2(-dir * rank * 8.0, side * rank * 2.8);
      if (i == 6) pos = lead + vec2(-dir * 38.0, 5.0 + 1.5 * sin(uTime * 0.9)); // the straggler
      pos += vec2(1.2 * sin(uTime * 0.35 + fi * 2.3), 0.8 * sin(uTime * 0.8 + fi * 1.7));
      vec2 d = c - floor(pos + 0.5);
      if (d.y == 0.0 && abs(d.x) < 1.5) return d.x == 0.0 ? 6.0 : wing(fi, d.x);
    }
  }
  // Two far birds drift slowly, higher up, on their own schedule.
  float far = 83.0;
  float flap = fract(uTime * 1.3);
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float lapF = floor(uTime / far + fi * 0.37);
    float xf = mix(-10.0, grid.x + 10.0, fract(uTime / far + fi * 0.37));
    if (hash(vec2(lapF, 8.0 + fi)) > 0.5) xf = grid.x - xf;
    vec2 pos = vec2(xf + fi * 3.0, grid.y * (0.82 + 0.1 * hash(vec2(lapF, 3.0 + fi))) + sin(uTime * 0.5 + fi));
    if (c == floor(pos + 0.5)) return fract(flap + fi * 0.5) < 0.5 ? 6.0 : 7.0;
  }
  return -1.0;
}

// The UFO takes the second plane's place on one lap in five, or crosses when someone types "ufo".
// It hops: a dash, then a hover with a tractor beam down. Returns the glyph past the ramp, or -1.
float ufoAt(vec2 c, vec2 grid) {
  float k;
  float lap = floor((uTime + 23.0) / 67.0);                 // the second plane's schedule
  float seed = lap;
  if (uSummon >= 0.0 && uSummon < ${UFO_SECONDS.toFixed(1)}) { k = uSummon / ${UFO_SECONDS.toFixed(1)}; seed = 0.5; }
  else if (lap > 0.5 && hash(vec2(lap, 13.7)) > 0.8) k = fract((uTime + 23.0) / 67.0);
  else return -1.0;
  float s = k * 6.0;
  float hop = floor(s) + smoothstep(0.2, 0.5, fract(s));
  float x = mix(-uSpriteSize.x, grid.x + uSpriteSize.x, hop / 6.0);
  if (hash(vec2(seed, 21.0)) > 0.5) x = grid.x - x;
  float top = floor(grid.y * (0.72 + 0.12 * hash(vec2(seed, 17.0))) + 0.7 * sin(uTime * 2.0) + 0.5);
  vec2 q = vec2(c.x - floor(x - uSpriteSize.x * 0.5 + 0.5), top - c.y); // column, and row from the top
  if (q.x < 0.0 || q.x >= uSpriteSize.x || q.y < 0.0) return -1.0;
  if (q.y < uSpriteSize.y) {
    float g = floor(texture2D(uSprite, (q + 0.5) / uSpriteSize).r * 255.0 + 0.5);
    if (g == 10.0 && fract(uTime * 2.5 - q.x / 15.0) < 0.2) g = 2.0;   // the lights chase: o turns *
    return g < 255.0 ? g : -1.0;
  }
  // The beam, while it hovers: it reaches down, widens, and specks fall through it.
  float u = fract(s - 0.5);
  float row = q.y - uSpriteSize.y;
  if (row >= 8.0 * smoothstep(0.1, 0.2, u) * (1.0 - smoothstep(0.5, 0.6, u))) return -1.0;
  float off = q.x - (uSpriteSize.x - 1.0) * 0.5;
  float edge = 1.0 + row;
  if (off == -edge) return 3.0;                              // /
  if (off == edge) return 1.0;                               // \\
  if (abs(off) < edge && fract((row - uTime * 6.0) / 3.0) < 0.34 && hash(vec2(off, floor(row - uTime * 6.0))) > 0.6) return 11.0;
  return -1.0;
}

float inkAt(vec2 texel) { return 1.0 - texture2D(uScene, (texel + 0.5) / uSceneRes).r; }

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 cell = floor(frag / uCell);
  vec2 uv = (cell + 0.5) * uCell / uRes;
  vec2 t = cell * 2.0;
  float bl = inkAt(t), br = inkAt(t + vec2(1, 0)), tl = inkAt(t + vec2(0, 1)), tr = inkAt(t + vec2(1, 1));
  float raw = 0.25 * (bl + br + tl + tr);
  // Contrast: light surfaces stay light, shade goes dense.
  float ink = smoothstep(0.06, 0.82, raw);
  float idx = floor(clamp(ink, 0.0, 0.999) * uGlyphs);
  // A cell split between light and dark prints the edge's direction instead.
  float range = max(max(bl, br), max(tl, tr)) - min(min(bl, br), min(tl, tr));
  if (range > 0.4 && raw > 0.22 && raw < 0.85) {
    float gx = (br + tr) - (bl + tl), gy = (tl + tr) - (bl + br);
    if (abs(gx) > 2.0 * abs(gy)) idx = uGlyphs;                         // |
    else if (abs(gy) > 2.0 * abs(gx)) idx = uGlyphs + (gy < 0.0 ? 5.0 : 4.0); // _ under ink, - over it
    else idx = uGlyphs + (gx * gy > 0.0 ? 1.0 : 3.0);                  // \\ or /
  }
  // Rain and snow show against the sky and light walls; dark cells would swallow them.
  if (uv.y > 0.06 && ink < 0.72) {
    if (snowAt(cell) > 0.0) idx = uGlyphs + 2.0;
    else if (rainAt(cell) > 0.0) idx = uGlyphs + (uWind > 0.25 ? 1.0 : 0.0);
  }
  // Birds fly in front of the clouds, not of the sun or the skyline; they stay in when it rains or snows.
  if (ink < 0.5 && uRain < 0.3 && uSnow < 0.3 && uFog < 0.6) {
    float bird = birdAt(cell, floor(uRes / uCell));
    if (bird >= 0.0) idx = uGlyphs + bird;
  }
  if (ink < 0.5 && uFog < 0.6) {
    float ufo = ufoAt(cell, floor(uRes / uCell));
    if (ufo >= 0.0) idx = uGlyphs + ufo;
  }
  vec2 local = fract(frag / uCell);
  float a = texture2D(uAtlas, vec2((idx + local.x) / uAtlasGlyphs, 1.0 - local.y)).r;
  gl_FragColor = vec4(mix(uPaper, uInk, a), 1.0);
}
`;

const bound = new WeakSet<HTMLElement>();

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

const atlasFont = (cell: number) => `700 ${Math.round(cell * 1.1)}px ui-monospace, Menlo, Consolas, monospace`;

/** The candidates' ink, measured once at a fixed size, picked into an evenly spaced ramp from light to dark. */
const ramp = (() => {
  let cached: string[] | null = null;
  return () => {
    if (cached) return cached;
    const size = 32;
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    ctx.canvas.width = ctx.canvas.height = size;
    ctx.font = atlasFont(size);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const measured = [...new Set(RAMP_CANDIDATES)].map((glyph) => {
      ctx.clearRect(0, 0, size, size);
      ctx.fillText(glyph, size / 2, size * 0.55);
      const { data } = ctx.getImageData(0, 0, size, size);
      let ink = 0;
      for (let i = 3; i < data.length; i += 4) ink += data[i];
      return { glyph, ink };
    });
    measured.sort((a, b) => a.ink - b.ink);
    const max = measured[measured.length - 1].ink;
    const picked: string[] = [];
    for (let i = 0; i < RAMP_STEPS; i++) {
      const target = (i / (RAMP_STEPS - 1)) * max;
      const best = measured.reduce((a, b) => (Math.abs(b.ink - target) < Math.abs(a.ink - target) ? b : a));
      if (!picked.includes(best.glyph)) picked.push(best.glyph);
    }
    return (cached = picked);
  };
})();

function atlas(cell: number): HTMLCanvasElement {
  const glyphs = [...ramp(), ...EXTRA];
  const canvas = document.createElement('canvas');
  canvas.width = cell * glyphs.length;
  canvas.height = cell;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.font = atlasFont(cell);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  glyphs.forEach((glyph, i) => ctx.fillText(glyph, (i + 0.5) * cell, cell * 0.55));
  return canvas;
}

function showFallback(root: HTMLElement, canvas: HTMLCanvasElement) {
  canvas.remove();
  root.querySelector<HTMLElement>('[data-ascii-fallback]')?.removeAttribute('hidden');
}

/** `?weather=<WMO code>` previews a weather instead of the live one. */
function previewWeather(search: string): BerlinWeather | undefined {
  const code = new URLSearchParams(search).get('weather');
  if (code === null || !Number.isInteger(Number(code))) return undefined;
  const weatherCode = Number(code);
  const cloudCover = [0, 25, 55, 100][weatherCode] ?? 95;
  return { weatherCode, cloudCover, windSpeed: 18 };
}

export function initAsciiHero() {
  const root = document.querySelector<HTMLElement>('[data-ascii-hero]');
  if (!root || bound.has(root)) return;
  bound.add(root);
  const canvas = root.querySelector('canvas');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  const link = (fragment: string) => {
    if (!gl) return null;
    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
  };
  const sceneProgram = link(SCENE_FRAGMENT);
  const printProgram = link(PRINT_FRAGMENT);
  if (!gl || !sceneProgram || !printProgram) return showFallback(root, canvas);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  for (const program of [sceneProgram, printProgram]) {
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  }

  const sceneU = (name: string) => gl.getUniformLocation(sceneProgram, name);
  const printU = (name: string) => gl.getUniformLocation(printProgram, name);
  const uMouse = sceneU('uMouse'), uSmile = sceneU('uSmile'), uFireworks = sceneU('uFireworks');
  const weatherUniforms = {
    clouds: sceneU('uClouds'),
    rain: sceneU('uRain'),
    snow: sceneU('uSnow'),
    fog: sceneU('uFog'),
    storm: sceneU('uStorm'),
    wind: sceneU('uWind'),
  } satisfies Record<keyof SkyWeather, WebGLUniformLocation | null>;
  const printWeather = { rain: printU('uRain'), snow: printU('uSnow'), wind: printU('uWind'), fog: printU('uFog') };

  // The atlas on unit 0, the scene samples on unit 1.
  const atlasTexture = gl.createTexture();
  const sceneTexture = gl.createTexture();
  for (const [unit, texture, filter] of [
    [gl.TEXTURE0, atlasTexture, gl.LINEAR],
    [gl.TEXTURE1, sceneTexture, gl.NEAREST],
  ] as const) {
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTexture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  gl.useProgram(printProgram);
  const glyphCount = ramp().length;
  gl.uniform1f(printU('uGlyphs'), glyphCount);
  gl.uniform1f(printU('uAtlasGlyphs'), glyphCount + EXTRA.length);
  gl.uniform3fv(printU('uInk'), INK);
  gl.uniform3fv(printU('uPaper'), PAPER);
  gl.uniform1i(printU('uAtlas'), 0);
  gl.uniform1i(printU('uScene'), 1);
  // The UFO on unit 2, one byte a cell: its glyph past the ramp, 255 where it's see-through.
  const sprite = new Uint8Array(UFO.flatMap((row) => [...row].map((ch) => (ch === ' ' ? 255 : EXTRA.indexOf(ch)))));
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [key, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
    [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ]) gl.texParameteri(gl.TEXTURE_2D, key, value);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, UFO[0].length, UFO.length, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, sprite);
  gl.uniform1i(printU('uSprite'), 2);
  gl.uniform2f(printU('uSpriteSize'), UFO[0].length, UFO.length);
  gl.useProgram(sceneProgram);
  gl.uniform2f(sceneU('uSun'), ...SUN);
  gl.uniform1f(sceneU('uLightX'), SUN[0]);

  let cell = 0;
  let sceneW = 1;
  let sceneH = 1;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    const next = Math.round(CELL_CSS_PX * dpr);
    if (next !== cell) {
      cell = next;
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas(cell));
    }
    sceneW = Math.ceil(canvas.width / cell) * 2;
    sceneH = Math.ceil(canvas.height / cell) * 2;
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, sceneW, sceneH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [program, at] of [[sceneProgram, sceneU], [printProgram, printU]] as const) {
      gl.useProgram(program);
      gl.uniform2f(at('uRes'), canvas.width, canvas.height);
      gl.uniform1f(at('uCell'), cell);
    }
    gl.uniform2f(printU('uSceneRes'), sceneW, sceneH);
  };

  const preview = previewWeather(window.location.search);
  // The easter eggs: when each last began, in performance.now() milliseconds.
  let smiledAt = -Infinity;
  let fireworksAt = -Infinity;
  let summonedAt = performance.now() + UFO_DELAY_MS;
  const since = (at: number) => Math.min(999, (performance.now() - at) / 1000);
  // The weather eases from a calm sky to the reading, and between readings.
  const weather: SkyWeather = { ...CALM_SKY };
  let target: SkyWeather = { ...CALM_SKY };

  // The caption in the top right corner: Berlin's time and weather.
  const caption = root.querySelector<HTMLElement>('[data-ascii-caption]');
  let reading: BerlinWeather | null = null;
  const toCss = (rgb: number[]) => `rgb(${rgb.map((c) => Math.round(c * 255)).join(' ')})`;
  const updateCaption = () => {
    if (!caption) return;
    caption.textContent = skyCaption(new Date(), reading);
    caption.style.color = toCss(INK);
    caption.hidden = false;
  };

  const mouse = { x: 0.6, y: 0.7 };
  const pointer = { x: 0.6, y: 0.7 };
  let still = motionPaused();
  // The scene's clock: it stands where it is while paused.
  let time = 0;
  let clock = performance.now();
  const draw = () => {
    const now = performance.now();
    if (!still) time += (now - clock) / 1000;
    clock = now;
    mouse.x += (pointer.x - mouse.x) * 0.08;
    mouse.y += (pointer.y - mouse.y) * 0.08;
    gl.useProgram(sceneProgram);
    for (const key of Object.keys(weather) as (keyof SkyWeather)[]) {
      weather[key] = still ? target[key] : weather[key] + (target[key] - weather[key]) * 0.02;
      gl.uniform1f(weatherUniforms[key], weather[key]);
    }
    gl.uniform1f(uSmile, since(smiledAt));
    gl.uniform1f(uFireworks, since(fireworksAt));
    gl.uniform1f(sceneU('uTime'), time);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.viewport(0, 0, sceneW, sceneH);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(printProgram);
    gl.uniform1f(printU('uTime'), time);
    gl.uniform1f(printWeather.rain, weather.rain);
    gl.uniform1f(printWeather.snow, weather.snow);
    gl.uniform1f(printWeather.wind, weather.wind);
    gl.uniform1f(printWeather.fog, weather.fog);
    gl.uniform1f(printU('uSummon'), since(summonedAt));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const setWeather = (next: BerlinWeather) => {
    reading = next;
    target = skyWeather(next);
    updateCaption();
    if (still) draw();
  };
  const timers: ReturnType<typeof setInterval>[] = [];
  const connected = () => canvas.isConnected || (timers.forEach(clearInterval), false); // gone after a live-preview swap
  const fetchWeather = async () => {
    if (!connected()) return;
    try {
      const response = await fetch('/api/berlin-weather');
      const next = response.ok ? parseWeather(await response.json()) : null;
      if (next) setWeather(next);
    } catch {
      // Keep the last sky; the clock still moves the sun.
    }
  };
  if (preview) setWeather(preview);
  else {
    void fetchWeather();
    timers.push(setInterval(fetchWeather, WEATHER_REFRESH_MS));
  }
  updateCaption();
  timers.push(setInterval(() => connected() && updateCaption(), 10_000)); // the clock ticks

  let visible = true;
  let frame = 0;
  let lastDraw = -Infinity;
  const loop = (now: number) => {
    frame = 0;
    if (!canvas.isConnected) return; // replaced by a live-preview swap
    if (now - lastDraw >= FRAME_MS - 2) {
      lastDraw = now;
      draw();
    }
    if (visible && !document.hidden) frame = requestAnimationFrame(loop);
  };
  const kick = () => {
    if (!frame && !still) frame = requestAnimationFrame(loop);
  };

  // Easter egg: click the sun and it smiles.
  root.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const aspect = rect.width / rect.height;
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * aspect;
    const y = 1 - (event.clientY - rect.top) / rect.height;
    const r = Math.min(Math.max(aspect, 0.6), 1); // as the shader sizes and places it
    const sunX = Math.max((SUN[0] - 0.5) * aspect, 0.12 * r - 0.5 * aspect);
    if (Math.hypot(x - sunX, y - SUN[1]) < 0.065 * r) {
      smiledAt = performance.now();
      kick();
      if (still) draw();
    }
  });
  // Easter egg: type "berlin", or the Konami code, for fireworks.
  let typed: string[] = [];
  window.addEventListener('keydown', (event) => {
    const target = event.target;
    if (!canvas.isConnected || (target instanceof Element && target.closest('input, textarea, select, [contenteditable]'))) return;
    typed = [...typed, event.key.length === 1 ? event.key.toLowerCase() : event.key].slice(-KONAMI.length);
    const konami = typed.join(' ') === KONAMI.join(' ');
    if (konami || typed.slice(-6).join('') === 'berlin') {
      typed = [];
      fireworksAt = performance.now();
      kick();
      if (still) draw();
    } else if (typed.slice(-3).join('') === 'ufo') {
      typed = [];
      summonedAt = performance.now();
      kick();
    }
  });

  root.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) / rect.width;
    pointer.y = 1 - (event.clientY - rect.top) / rect.height;
    if (still) {
      mouse.x = pointer.x;
      mouse.y = pointer.y;
      draw();
    }
  });
  new ResizeObserver(() => {
    resize();
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) kick();
  }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  onMotionChange((paused) => {
    still = paused;
    if (still) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else {
      clock = performance.now();
      kick();
    }
  });

  resize();
  draw();
  kick();
}
