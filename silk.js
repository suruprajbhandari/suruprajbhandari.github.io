/* Merlot silk, drawn live behind each page title.
   If WebGL is missing or slow, the still image in style.css stays instead. */
(function () {
  const canvas = document.getElementById('silk');
  const gl = canvas.getContext('webgl', {
    antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true
  });
  if (!gl) return;

  const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';
  const FRAGMENT = `precision highp float;
uniform vec2 r; uniform float t; uniform vec2 m;
float h(vec2 p){
  p = mat2(.80,.60,-.60,.80)*p;
  p.y += .34*sin(p.x*.95+t*.21) + .10*sin(p.x*2.1-t*.17+p.y*.9);
  p.x += .22*sin(p.y*1.2+t*.13);
  float a = sin(p.y*3.1+1.3*sin(p.x*1.05+t*.09));
  float b = sin(p.y*7.1+p.x*1.1+1.2*sin(p.x*1.1-t*.11));
  float c = sin(p.y*15.-p.x*1.6+1.5*sin(p.x*1.4+p.y*1.5));
  return .46*a + .17*b + .045*c;
}
float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 u = gl_FragCoord.xy/r;
  vec2 p = (gl_FragCoord.xy-.5*r)/min(r.y,r.x*1.1)*2.0;
  float e=.004, c=h(p);
  vec3 N = normalize(vec3(c-h(p+vec2(e,0.)), c-h(p+vec2(0.,e)), e*1.15));
  vec3 L = normalize(vec3(-.45+m.x*.5,.62+m.y*.35,.55));
  vec3 H = normalize(L+vec3(0.,0.,1.));
  float d = max(dot(N,L),0.), s = max(dot(N,H),0.);
  vec3 k = mix(vec3(.035,.004,.012), vec3(.42,.020,.090), pow(d,1.25));
  k += vec3(.62,.16,.17)*pow(s,10.)*.27;
  k += vec3(1.,.74,.52)*pow(s,60.)*.30;
  k *= .55+.45*smoothstep(-.75,.35,c);
  k += (n(gl_FragCoord.xy)-.5)*.018;
  gl_FragColor = vec4(k,1.);
}`;

  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.bindAttribLocation(program, 0, 'a');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const uSize  = gl.getUniformLocation(program, 'r');
  const uTime  = gl.getUniformLocation(program, 't');
  const uLight = gl.getUniformLocation(program, 'm');

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const START = 30;                    // matches the still image
  const light = { x: 0, y: 0, toX: 0, toY: 0 };
  let time = START, last = 0, onScreen = true, queued = false;

  function draw() {
    gl.uniform1f(uTime, time);
    gl.uniform2f(uLight, light.x, light.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function resize() {
    // Soft folds need few pixels, so draw at up to 1280 wide and let CSS scale.
    const scale = Math.min(1, 1280 / canvas.clientWidth);
    canvas.width  = Math.round(canvas.clientWidth * scale);
    canvas.height = Math.round(canvas.clientHeight * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uSize, canvas.width, canvas.height);
    draw();
  }

  function frame(now) {
    queued = false;
    if (!onScreen || document.hidden || still.matches) return;
    if (now - last > 30) {             // about 30 frames a second
      time += Math.min(now - last, 100) / 1000;
      last = now;
      light.x += (light.toX - light.x) * 0.05;
      light.y += (light.toY - light.y) * 0.05;
      draw();
    }
    play();
  }

  function play() {
    if (!queued) { queued = true; requestAnimationFrame(frame); }
  }

  addEventListener('pointermove', event => {
    light.toX = event.clientX / innerWidth * 2 - 1;
    light.toY = 1 - event.clientY / innerHeight * 2;
  }, { passive: true });

  canvas.addEventListener('webglcontextlost', () => { onScreen = false; });
  document.addEventListener('visibilitychange', play);
  still.addEventListener('change', play);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; play(); }).observe(canvas);
})();
