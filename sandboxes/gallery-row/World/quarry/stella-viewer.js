import * as T from 'three';
import {stella} from './stella.js';

const canvas = document.querySelector('canvas');
const gl = canvas.getContext('webgl2', {alpha: true, antialias: true});
// Keep the three-pose concept visible if WebGL is unavailable.
if (gl) launch();

function launch(){
  const renderer = new T.WebGLRenderer({canvas, context: gl, antialias: true, alpha: true});
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const view = new T.OrthographicCamera(-1, 1, 1, -1, .1, 10);
  const actor = stella(), turn = new T.Group();
  turn.add(actor.root);
  scene.add(turn, new T.HemisphereLight(0xfffaf3, 0xffd7bb, 1.58));
  const sun = new T.DirectionalLight(0xffedd8, 2.14);
  sun.position.set(-3, 5, 4);
  sun.target.position.y = .93;
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left:-1.25, right:1.25, top:1.25, bottom:-1.25, near:3, far:10});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = .007;
  sun.shadow.bias = -.0004;
  sun.shadow.radius = 5;
  const fill = new T.DirectionalLight(0xe9efff, .63);
  fill.position.set(4, 2, 4);
  const rim = new T.DirectionalLight(0xffdeb9, 1.36);
  rim.position.set(1.4, 2, -3);
  scene.add(sun, sun.target, fill, rim);

  // Shallow, feathered grounding shadows do not introduce a horizon line.
  const contact = document.createElement('canvas');
  contact.width = contact.height = 128;
  const ctx = contact.getContext('2d');
  const soft = ctx.createRadialGradient(64,64,0,64,64,64);
  soft.addColorStop(0,'#482310cc');
  soft.addColorStop(.52,'#48231064');
  soft.addColorStop(1,'#48231000');
  ctx.fillStyle = soft;
  ctx.fillRect(0,0,128,128);
  const map = new T.CanvasTexture(contact);
  map.colorSpace = T.SRGBColorSpace;
  for(const x of [-.124, 0, .124]){
    const shadow = new T.Mesh(new T.PlaneGeometry(x ? .36 : 1.23, x ? .55 : .85),
      new T.MeshBasicMaterial({transparent: true, map, depthWrite: false, opacity: x ? .6 : .22}));
    shadow.position.set(x, -.002, .03);
    shadow.rotation.x = -Math.PI / 2;
    turn.add(shadow);
  }

  const home = .23;
  const poses = [...document.querySelectorAll('[data-pose]')];
  function choose(button){
    actor.setPose(button.dataset.pose);
    for(const item of poses) item.setAttribute('aria-pressed', String(item === button));
  }
  for(const button of poses) button.onclick = () => choose(button);
  function reset(){
    turn.rotation.y = home;
    choose(poses[0]);
  }
  reset();
  document.querySelector('#reset').onclick = reset;

  let dragging = null, prevX = 0;
  canvas.onpointerdown = e => {
    if (e.button || dragging !== null) return;
    canvas.setPointerCapture(e.pointerId);
    dragging = e.pointerId;
    prevX = e.clientX;
  };
  canvas.onpointermove = e => {
    if(e.pointerId !== dragging) return;
    turn.rotation.y += (e.clientX - prevX) * Math.PI / Math.min(360, canvas.clientWidth * .62);
    prevX = e.clientX;
  };
  canvas.onlostpointercapture = e => { if(dragging === e.pointerId) dragging = null; };
  window.onkeydown = e => {
    if(e.altKey || e.metaKey || e.ctrlKey) return;
    switch(e.key.toLowerCase()){
      case 'arrowleft': turn.rotation.y -= Math.PI / 12; break;
      case 'arrowright': turn.rotation.y += Math.PI / 12; break;
      case 'r': reset(); break;
      case '1': case '2': case '3': choose(poses[Number(e.key) - 1]); break;
      default: return;
    }
    e.preventDefault();
  };

  document.body.classList.add('live');
  actor.update(0);
  const bounds = new T.Box3().setFromObject(actor.root, true);
  const center = (bounds.min.y + bounds.max.y) / 2;
  view.position.set(0, center + .57, 5);
  view.lookAt(0, center, 0);
  function resize(){
    const w = Math.max(1,canvas.clientWidth), h = Math.max(1,canvas.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w,h,false);
    const half = Math.max((bounds.max.y - bounds.min.y) * .56, .77 * h / w);
    view.left = -(view.right = half * w / h);
    view.bottom = -(view.top = half);
    view.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  renderer.setAnimationLoop(ms => {
    actor.update(reduced.matches ? 0 : ms / 1000);
    renderer.render(scene,view);
  });
}
