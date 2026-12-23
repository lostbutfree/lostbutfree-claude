/* La vraie Terre sous les points : image satellite « Blue Marble » de la NASA
   (domaine public), enroulée sur une sphère par la carte graphique. Même
   projection que radio.js, qui dessine points et noms par-dessus.
   Sans WebGL, ou tant que l'image n'est pas là, radio.js garde son globe dessiné. */
(function () {
  'use strict';
  var toile = document.getElementById('terre');
  var gl = toile.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;

  var SOMMET = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';
  var POINT = [
    'precision highp float;',
    'uniform sampler2D image; uniform vec2 taille, milieu, centre; uniform float R;',
    'void main() {',
    '  vec2 q = (vec2(gl_FragCoord.x, taille.y - gl_FragCoord.y) - milieu) / R; q.y = -q.y;',
    '  float d = length(q), bord = 1.5 / R;',
    '  float halo = d > 1. ? pow(max(0., 1. - (d - 1.) / .16), 3.) * .5 : 0.;',
    '  vec4 dehors = vec4(vec3(.42, .72, 1.) * halo, halo);',
    '  if (d > 1.) { gl_FragColor = dehors; return; }',
    '  float z = sqrt(1. - d * d), ca = cos(centre.x), sa = sin(centre.x), cb = cos(centre.y), sb = sin(centre.y);',
    '  float face = z * cb - q.y * sb;',
    '  vec3 v = vec3(face * ca - q.x * sa, face * sa + q.x * ca, q.y * cb + z * sb);',
    '  vec2 uv = vec2(atan(v.y, v.x) / 6.2831853 + .5, .5 - asin(clamp(v.z, -1., 1.)) / 3.14159265);',
    '  vec3 c = pow(texture2D(image, uv).rgb, vec3(.8)) * 1.12;',
    '  float jour = .62 + .38 * clamp(dot(vec3(q, z), normalize(vec3(-.45, .5, .8))) * 1.25, 0., 1.);',
    '  c = mix(c * jour, vec3(.45, .74, 1.), pow(1. - z, 3.) * .55);',
    '  gl_FragColor = mix(vec4(c, 1.), dehors, smoothstep(1. - bord, 1., d));',
    '}'].join('\n');

  var prog, lieux, prete = false, demandee = '', abonne = null;
  function monter() {
    prog = gl.createProgram();
    [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, POINT]].forEach(function (x) {
      var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(prog, s);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    lieux = {};
    ['taille', 'milieu', 'centre', 'R'].forEach(function (n) { lieux[n] = gl.getUniformLocation(prog, n); });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]
      .forEach(function (r) { gl.texParameteri(gl.TEXTURE_2D, r[0], r[1]); });
    return true;
  }
  if (!monter()) return;

  function charger(nom) {
    if (demandee === nom || demandee === 'terre-4k.webp') return;
    if (nom === 'terre-4k.webp' && gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) return;
    demandee = nom;
    var i = new Image();
    i.onload = function () {
      if (nom !== demandee || gl.isContextLost()) return;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i);
      prete = true; if (abonne) abonne();
    };
    i.onerror = function () { if (demandee === nom) demandee = prete ? 'terre-2k.webp' : ''; };
    i.src = nom;
  }
  // Le téléphone peut reprendre la mémoire graphique en arrière-plan : on recharge au retour.
  toile.addEventListener('webglcontextlost', function (e) { e.preventDefault(); prete = false; if (abonne) abonne(); });
  toile.addEventListener('webglcontextrestored', function () { if (monter()) { demandee = ''; charger('terre-2k.webp'); } });

  window.Terre = {
    get prete() { return prete; },
    suivre: function (f) { abonne = f; charger('terre-2k.webp'); },
    affiner: function () { if (prete) charger('terre-4k.webp'); },
    mesurer: function (l, h) { toile.width = l; toile.height = h; gl.viewport(0, 0, l, h); },
    dessiner: function (r, R, m, centre) {
      gl.uniform2f(lieux.taille, toile.width, toile.height);
      gl.uniform2f(lieux.milieu, m[0] * r, m[1] * r);
      gl.uniform2f(lieux.centre, centre[0] * Math.PI / 180, centre[1] * Math.PI / 180);
      gl.uniform1f(lieux.R, R * r);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
})();
