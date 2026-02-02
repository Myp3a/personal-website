precision highp float;

varying vec3 vPos;
varying vec3 vNrm;

uniform float uGridScale;    // cells per unit (e.g. 10.0)
uniform float uLineWidth;    // line half-width in cell units (e.g. 0.02)
uniform float uWireAmount;   // 0..1 (scroll-driven)
uniform vec3  uBaseColor;
uniform vec3  uLineColor;

float gridLine(vec2 uv, float lw) {
  // distance to nearest cell border (0 at border, 0.5 at cell center)
  vec2 f = fract(uv);
  vec2 d = min(f, 1.0 - f);
  float dist = min(d.x, d.y);

  // anti-aliasing in screen space
  float aa = fwidth(dist);
  return 1.0 - smoothstep(lw, lw + aa, dist);
}

void main() {
  vec3 n = normalize(vNrm);

  // tri-planar weights (sharpen with pow)
  vec3 w = abs(n);
  w = pow(w, vec3(4.0));
  w /= (w.x + w.y + w.z);

  float gx = gridLine(vPos.yz * uGridScale, uLineWidth);
  float gy = gridLine(vPos.xz * uGridScale, uLineWidth);
  float gz = gridLine(vPos.xy * uGridScale, uLineWidth);

  float g = gx * w.x + gy * w.y + gz * w.z;

  vec3 col = mix(uBaseColor, uLineColor, g * uWireAmount);
  gl_FragColor = vec4(col, uWireAmount);
}
