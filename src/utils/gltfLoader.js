import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

let sharedLoader = null;

export function assetUrl(path) {
  const base = import.meta.env.BASE_URL || '/';
  return `${base}${String(path).replace(/^\/+/, '')}`;
}

export function getGltfLoader() {
  if (!sharedLoader) {
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(assetUrl('/draco/'));
    sharedLoader = new GLTFLoader();
    sharedLoader.setDRACOLoader(dracoLoader);
  }
  return sharedLoader;
}

export function applyModelTransform(object3d, { scale = 1, rotationDeg = [0, 0, 0], offset = [0, 0, 0] }) {
  object3d.scale.setScalar(scale);
  object3d.rotation.set(
    THREE.MathUtils.degToRad(rotationDeg[0] || 0),
    THREE.MathUtils.degToRad(rotationDeg[1] || 0),
    THREE.MathUtils.degToRad(rotationDeg[2] || 0)
  );
  object3d.position.set(offset[0] || 0, offset[1] || 0, offset[2] || 0);
}

export function loadGlb(url) {
  const loader = getGltfLoader();
  const resolved = assetUrl(url);
  return new Promise((resolve, reject) => {
    loader.load(
      resolved,
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => reject(err)
    );
  });
}
