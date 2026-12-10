// AR 1.8.4: fixed front view, looking slightly downward. No phase-dependent changes.
export function createCraneCamera({ THREE }) {
  const camera = new THREE.PerspectiveCamera(39,1,0.1,100);
  camera.position.set(0,10.4,18.2);
  camera.lookAt(0,5.1,0);
  let rendererRef;
  function resize(){
    if(!rendererRef)return;
    const width=Math.max(1,window.innerWidth),height=Math.max(1,window.innerHeight);
    camera.aspect=width/height;
    camera.fov=Math.min(76,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(39/2))*Math.max(1,.78/camera.aspect))));
    camera.updateProjectionMatrix();
    rendererRef.setSize(width,height);
  }
  function bindRenderer(renderer){
    rendererRef=renderer;
    window.addEventListener('resize',resize);
    resize();
  }
  return {camera,bindRenderer,update(){}};
}
