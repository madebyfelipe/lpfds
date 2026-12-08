"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { PARTICLES, particleSeeds } from "./particles-data";
import type { Palette } from "./scene-textures";

type MotionLike = { time: { value: number }; velocity: THREE.Vector2; paused: boolean };

const vertexShader = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime;
  uniform vec3 uPointer;
  uniform float uPush;
  uniform float uSize;
  uniform vec3 uBoxMin;
  uniform vec3 uBoxSize;
  varying float vRed;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    // Poeira: cai devagar e oscila; tudo no shader, a CPU só atualiza o tempo.
    p.y -= uTime * (0.05 + aSeed.x * 0.09);
    p.x += sin(uTime * (0.18 + aSeed.y * 0.3) + aSeed.z * 6.2832) * 0.28;
    p.z += cos(uTime * (0.14 + aSeed.x * 0.2) + aSeed.y * 6.2832) * 0.22;
    p = uBoxMin + mod(p - uBoxMin, uBoxSize);
    // O cursor abre um vão que cresce com a velocidade do gesto e fecha sozinho.
    vec2 d = p.xy - uPointer.xy;
    float near = exp(-dot(d, d) / 0.55);
    float push = near * uPush;
    p.xy += normalize(d + vec2(0.0001)) * push * 0.55;
    p.z += push * 0.25;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * (0.55 + aSeed.z * 0.9) * (9.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
    vRed = aSeed.w;
    vAlpha = (0.32 + 0.5 * aSeed.y) * (1.0 + push * 0.8);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uRed;
  uniform float uOpacity;
  varying float vRed;
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float alpha = (1.0 - r * 2.0) * vAlpha * uOpacity;
    gl_FragColor = vec4(mix(uColor, uRed, vRed), alpha);
  }
`;

/**
 * Campo de poeira: poucas centenas de pontos (menos no celular), uma chamada de desenho.
 * Uma parcela mínima é vermelha. Reage ao ponteiro; não monta com reduced-motion.
 */
export function Particles({ motion, mobile, palette }: { motion: MotionLike; mobile: boolean; palette: Palette }) {
  const { gl } = useThree();
  const count = mobile ? PARTICLES.mobile : PARTICLES.desktop;
  const { geometry, material } = useMemo(() => {
    const { positions, seeds } = particleSeeds(count);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, transparent: true, depthWrite: false,
      uniforms: {
        uTime: motion.time,
        uPointer: { value: new THREE.Vector3(99, 99, 0) },
        uPush: { value: 0 },
        uSize: { value: 2.2 },
        uBoxMin: { value: new THREE.Vector3(...PARTICLES.boxMin) },
        uBoxSize: { value: new THREE.Vector3(...PARTICLES.boxSize) },
        uColor: { value: new THREE.Color() },
        uRed: { value: new THREE.Color() },
        uOpacity: { value: 1 }
      }
    });
    return { geometry, material };
  }, [count, motion]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useEffect(() => {
    material.uniforms.uColor.value.set(palette.dust);
    material.uniforms.uRed.value.set(palette.red);
  }, [material, palette]);
  const ray = useMemo(() => ({ caster: new THREE.Raycaster(), plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.6), hit: new THREE.Vector3() }), []);
  useFrame(({ pointer, camera }, delta) => {
    if (motion.paused) return;
    const u = material.uniforms;
    u.uSize.value = 2.2 * gl.getPixelRatio();
    // Ponto do cursor num plano logo à frente da pilha.
    ray.caster.setFromCamera(pointer, camera);
    if (ray.caster.ray.intersectPlane(ray.plane, ray.hit)) u.uPointer.value.lerp(ray.hit, 1 - Math.exp(-10 * Math.min(delta, 0.05)));
    const target = 0.12 + Math.min(1, motion.velocity.length() * 0.45);
    u.uPush.value += (target - u.uPush.value) * (1 - Math.exp(-6 * Math.min(delta, 0.05)));
  });
  return <points geometry={geometry} material={material} frustumCulled={false} raycast={() => null} />;
}
