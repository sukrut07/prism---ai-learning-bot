// Use same-origin Vite assets, including in offline-capable builds. No remote inference.
import { FaceDetector } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url';
import wasmBinaryPath from '../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url';

export const createDetector = () =>
  FaceDetector.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath },
    {
      baseOptions: { modelAssetPath: '/blaze-face.tflite' },
      runningMode: 'VIDEO',
      minDetectionConfidence: 0.6,
    },
  );

export function facingCamera(detector, video) {
  const faces = detector.detectForVideo(video, performance.now()).detections;
  return faces.some(({ keypoints: [left, right, nose] }) => {
    const span = Math.abs(right.x - left.x);
    return span > 0.035 && Math.abs(nose.x - (left.x + right.x) / 2) < span * 0.48;
  });
}
