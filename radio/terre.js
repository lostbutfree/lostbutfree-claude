/* La vraie Terre sous les points : image satellite « Blue Marble » de la NASA
   (domaine public), enroulée sur une sphère par la carte graphique. Même
   projection que radio.js, qui écrit les noms par-dessus. Les villes (des milliers de
   points lumineux) sont aussi peintes ici : la carte graphique le fait bien plus vite.
   Sans WebGL, ou tant que l'image n'est pas là, radio.js garde son globe dessiné. */
(function () {
  'use strict';
  var toile = document.getElementById('terre');
  var gl = toile.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: true, powerPreference: 'low-power' });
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

  // Les villes : un halo doré, puis un cœur clair. Un point caché derrière la Terre part hors de l'écran.
  var SOMMET_V = [
    'attribute vec4 v; uniform vec2 taille, milieu, centre; uniform float R, grossir; varying float rayon;',
    'void main() {',
    '  float ca = cos(centre.x), sa = sin(centre.x), cb = cos(centre.y), sb = sin(centre.y);',
    '  float est = v.y * ca - v.x * sa, face = v.x * ca + v.y * sa, prof = face * cb + v.z * sb;',
    '  vec2 e = milieu + R * vec2(est, face * sb - v.z * cb);',
    '  rayon = v.w * grossir; gl_PointSize = 2. * rayon + 2.;',
    '  gl_Position = prof > .05 ? vec4(e.x / taille.x * 2. - 1., 1. - e.y / taille.y * 2., 0., 1.) : vec4(9., 9., 0., 1.);',
    '}'].join('\n');
  var POINT_V = [
    'precision mediump float; uniform vec4 teinte; varying float rayon;',
    'void main() {',
    '  float a = clamp(rayon + .5 - length(gl_PointCoord - .5) * (2. * rayon + 2.), 0., 1.);',
    '  if (a <= 0.) discard;',
    '  gl_FragColor = teinte * a;',
    '}'].join('\n');
  var COUCHES = [[2.3, [.2, .149, .047, .2]], [1, [1, .824, .341, 1]], [.45, [1, .984, .902, 1]]]; // rayon, couleur × opacité

  var prog, progV, lieuxV, plein, points, nPoints = 0, donnees = null;
  function programme(s, f) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, s], [gl.FRAGMENT_SHADER, f]].forEach(function (x) {
      var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  }
  function uniformes(p, noms) { var o = {}; noms.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); }); return o; }
  function envoyerVilles() {
    if (!donnees) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, points); gl.bufferData(gl.ARRAY_BUFFER, donnees, gl.STATIC_DRAW);
    nPoints = donnees.length / 4;
  }
  var lieux, prete = false, demandee = '', abonne = null;
  function monter() {
    prog = programme(SOMMET, POINT); progV = programme(SOMMET_V, POINT_V);
    if (!prog || !progV) return false;
    plein = gl.createBuffer(); points = gl.createBuffer(); nPoints = 0;
    gl.bindBuffer(gl.ARRAY_BUFFER, plein);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.bindAttribLocation(prog, 0, 'p'); gl.bindAttribLocation(progV, 0, 'v');
    gl.linkProgram(prog); gl.linkProgram(progV);
    gl.enableVertexAttribArray(0);
    lieux = uniformes(prog, ['taille', 'milieu', 'centre', 'R']);
    lieuxV = uniformes(progV, ['taille', 'milieu', 'centre', 'R', 'grossir', 'teinte']);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LESS);
    envoyerVilles();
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
    // liste : x, y, z sur la sphère et rayon de chaque ville à montrer
    villes: function (liste) { donnees = liste; envoyerVilles(); },
    dessiner: function (r, R, m, centre, k) {
      function regler(l) {
        gl.uniform2f(l.taille, toile.width, toile.height);
        gl.uniform2f(l.milieu, m[0] * r, m[1] * r);
        gl.uniform2f(l.centre, centre[0] * Math.PI / 180, centre[1] * Math.PI / 180);
        gl.uniform1f(l.R, R * r);
      }
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(prog); regler(lieux);
      gl.bindBuffer(gl.ARRAY_BUFFER, plein); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!nPoints) return;
      gl.enable(gl.BLEND);
      gl.useProgram(progV); regler(lieuxV);
      gl.bindBuffer(gl.ARRAY_BUFFER, points); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      COUCHES.forEach(function (c, i) {
        // Les halos ne s'additionnent pas là où les villes se touchent : la profondeur garde le premier
        if (i === 0) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); } else gl.disable(gl.DEPTH_TEST);
        gl.uniform1f(lieuxV.grossir, k * c[0] * r); gl.uniform4fv(lieuxV.teinte, c[1]);
        gl.drawArrays(gl.POINTS, 0, nPoints);
      });
    }
  };
})();
