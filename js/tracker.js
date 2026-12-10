// Ver.1.7.2: MindAR は紙の認識専用。認識後は main.js が固定画面に切り替える。
import {MindARThree} from 'mindar-image-three';
export async function startTracker({container,onTracking,active}) {
  const ar = new MindARThree({container,imageTargetSrc:'assets/targets/targets.mind',maxTrack:1,warmupTolerance:5,uiLoading:'no',uiScanning:'no',uiError:'no'});
  const {renderer} = ar;
  renderer.setPixelRatio(1);
  // 描画物を紙に貼り付けない。カメラ映像は認識中のみ表示する。
  renderer.domElement.style.visibility = 'hidden';
  const anchor = ar.addAnchor(0);
  let stopped = false, ready = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    anchor.onTargetFound = null;
    anchor.onTargetLost = null;
    renderer.setAnimationLoop(null);
    const video = ar.video;
    try { if (ready) ar.stop(); else ar.controller?.stopProcessVideo(); } catch {}
    video?.srcObject?.getTracks().forEach(t => t.stop());
    renderer.dispose();
    container.replaceChildren();
  };
  anchor.onTargetFound = () => {
    // MindAR 内部の更新処理が終わってから停止・画面遷移する。
    queueMicrotask(() => { if (!stopped && active() && anchor.group.visible) onTracking(true); });
  };
  anchor.onTargetLost = () => {
    if (!stopped && active()) onTracking(false);
  };
  try {
    if (!active()) { stop(); return {stop,visible:()=>false}; }
    await ar.start();
    ready = true;
    if (!active()) { stop(); return {stop,visible:()=>false}; }
    return {stop,visible:()=>!stopped && anchor.group.visible};
  } catch (error) { stop(); throw error; }
}
