import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { HalfFloatType, WebGLRenderTarget } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
// @ts-expect-error n8ao no trae tipos
import { N8AOPass } from 'n8ao';

/** Oclusión ambiental: oscurece rincones, bajos de alero y encuentros con el suelo. Solo en ordenador. */
export function Efectos() {
  const { gl, scene, camera, size } = useThree(), dpr = useThree((s) => s.viewport.dpr);
  const comp = useMemo(() => {
    const c = new EffectComposer(gl, new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }));
    const ao = new N8AOPass(scene, camera, 4, 4);
    Object.assign(ao.configuration, { aoRadius: 1.2, distanceFalloff: 1.1, intensity: 2.4, halfRes: true, depthAwareUpsampling: true, gammaCorrection: false });
    ao.setQualityMode('Medium');
    ao.beautyRenderTarget.samples = 4; // la escena se dibuja aquí: sin esto no hay suavizado de bordes
    c.addPass(ao); c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera]);
  useEffect(() => { comp.setPixelRatio(dpr); comp.setSize(size.width, size.height); }, [comp, size, dpr]);
  useEffect(() => () => comp.dispose(), [comp]);
  useFrame(() => comp.render(), 1);
  return null;
}
