/**
 * Física leve em 3D para objetos arrastáveis e lançáveis sobre a mesa Y2K.
 * Sem dependência WASM pesada: roda a 60fps em desktop e mobile, com colisão
 * contra a mesa, bordas suaves, colisão entre objetos, rotação por impulso
 * e desativação limpa com prefers-reduced-motion.
 */

export type PhysicsBodyConfig = {
  id: string;
  homePos: [number, number, number];
  homeRotY: number;
  radius: number;
  halfHeight: number;
  bounciness?: number;
};

export type PhysicsBodyState = {
  id: string;
  homePos: [number, number, number];
  homeRotY: number;
  radius: number;
  halfHeight: number;
  bounciness: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  angVelY: number;
  dragging: boolean;
  targetX: number;
  targetY: number;
  targetZ: number;
};

export type DeskBounds = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  surfaceY: number;
};

const GRAVITY = -16.5;

export class DeskPhysicsWorld {
  readonly bodies = new Map<string, PhysicsBodyState>();
  readonly bounds: DeskBounds;
  private onImpact?: (speed: number) => void;
  private lastImpactAt = 0;

  constructor(configs: readonly PhysicsBodyConfig[], bounds: DeskBounds, onImpact?: (speed: number) => void) {
    this.bounds = bounds;
    this.onImpact = onImpact;
    for (const c of configs) {
      this.bodies.set(c.id, {
        id: c.id,
        homePos: c.homePos,
        homeRotY: c.homeRotY,
        radius: c.radius,
        halfHeight: c.halfHeight,
        bounciness: c.bounciness ?? 0.44,
        x: c.homePos[0],
        y: Math.max(bounds.surfaceY + c.halfHeight, c.homePos[1]),
        z: c.homePos[2],
        vx: 0,
        vy: 0,
        vz: 0,
        rotX: 0,
        rotY: c.homeRotY,
        rotZ: 0,
        angVelY: 0,
        dragging: false,
        targetX: c.homePos[0],
        targetY: c.homePos[1],
        targetZ: c.homePos[2]
      });
    }
  }

  setImpactHandler(fn?: (speed: number) => void): void {
    this.onImpact = fn;
  }

  private emitImpact(speed: number): void {
    if (!this.onImpact || speed < 1.1) return;
    const now = performance.now();
    if (now - this.lastImpactAt < 90) return;
    this.lastImpactAt = now;
    this.onImpact(Math.min(1, speed / 8));
  }

  startDrag(id: string, x: number, y: number, z: number): void {
    const b = this.bodies.get(id);
    if (!b) return;
    b.dragging = true;
    b.targetX = x;
    b.targetY = Math.max(this.bounds.surfaceY + b.halfHeight + 0.32, y);
    b.targetZ = z;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
  }

  moveDrag(id: string, x: number, y: number, z: number): void {
    const b = this.bodies.get(id);
    if (!b || !b.dragging) return;
    b.targetX = Math.max(this.bounds.minX - 0.35, Math.min(this.bounds.maxX + 0.35, x));
    b.targetY = Math.max(this.bounds.surfaceY + b.halfHeight + 0.28, y);
    b.targetZ = Math.max(this.bounds.minZ - 0.25, Math.min(this.bounds.maxZ + 0.35, z));
  }

  endDrag(id: string, boostY = 1.6): void {
    const b = this.bodies.get(id);
    if (!b) return;
    b.dragging = false;
    // Clamp velocidade de lançamento para manter a diversão dentro da mesa
    const maxV = 9.5;
    b.vx = Math.max(-maxV, Math.min(maxV, b.vx * 1.35));
    b.vz = Math.max(-maxV, Math.min(maxV, b.vz * 1.35));
    const planar = Math.hypot(b.vx, b.vz);
    b.vy = Math.min(6.2, Math.max(0.8, planar * 0.42 + boostY * 0.35));
    b.angVelY = Math.max(-12, Math.min(12, (b.vx - b.vz) * 1.6));
  }

  /** Impulso brincalhão (ex.: ao clicar ou ativar easter egg). */
  popBody(id: string, vx = 0, vy = 3.6, vz = 0): void {
    const b = this.bodies.get(id);
    if (!b) return;
    b.vx += vx;
    b.vy = Math.max(b.vy, vy);
    b.vz += vz;
    b.angVelY += (Math.random() - 0.5) * 9;
  }

  /** Organiza todos os objetos de volta em seus lugares com um pulinho leve. */
  resetAll(instant = false): void {
    for (const b of this.bodies.values()) {
      b.dragging = false;
      b.x = b.homePos[0];
      b.y = instant ? this.bounds.surfaceY + b.halfHeight : this.bounds.surfaceY + b.halfHeight + 0.55;
      b.z = b.homePos[2];
      b.vx = 0;
      b.vy = instant ? 0 : 1.2;
      b.vz = 0;
      b.rotX = 0;
      b.rotY = b.homeRotY;
      b.rotZ = 0;
      b.angVelY = 0;
    }
  }

  step(rawDelta: number): void {
    const dt = Math.min(rawDelta, 0.04);
    if (dt <= 0) return;

    const list = Array.from(this.bodies.values());

    for (const b of list) {
      if (b.dragging) {
        const follow = 1 - Math.exp(-20 * dt);
        const nx = b.x + (b.targetX - b.x) * follow;
        const ny = b.y + (b.targetY - b.y) * follow;
        const nz = b.z + (b.targetZ - b.z) * follow;
        b.vx = (nx - b.x) / dt;
        b.vy = (ny - b.y) / dt;
        b.vz = (nz - b.z) / dt;
        b.x = nx;
        b.y = ny;
        b.z = nz;
        b.rotX = b.rotX + (Math.max(-0.45, Math.min(0.45, b.vz * 0.08)) - b.rotX) * 0.2;
        b.rotZ = b.rotZ + (Math.max(-0.45, Math.min(0.45, -b.vx * 0.08)) - b.rotZ) * 0.2;
        b.angVelY *= 0.9;
        continue;
      }

      // Gravidade e integração
      b.vy += GRAVITY * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.rotY += b.angVelY * dt;

      // Colisão com a superfície da mesa
      const floorY = this.bounds.surfaceY + b.halfHeight;
      if (b.y < floorY) {
        const impactSpeed = Math.abs(b.vy);
        b.y = floorY;
        if (impactSpeed > 0.75) {
          b.vy = impactSpeed * b.bounciness;
          this.emitImpact(impactSpeed);
        } else {
          b.vy = 0;
        }
        // Atrito na superfície de vidro
        const friction = Math.exp(-5.8 * dt);
        b.vx *= friction;
        b.vz *= friction;
        b.angVelY *= Math.exp(-5.0 * dt);
        b.rotX *= Math.exp(-12 * dt);
        b.rotZ *= Math.exp(-12 * dt);
        if (Math.hypot(b.vx, b.vz) < 0.02) {
          b.vx = 0;
          b.vz = 0;
        }
        if (Math.abs(b.angVelY) < 0.03) b.angVelY = 0;
      } else {
        // Inclinação aerodinâmica leve no ar
        b.rotX += b.vz * dt * 0.35;
        b.rotZ -= b.vx * dt * 0.35;
      }

      // Bordas suaves da mesa para os itens quicarem sem sumir
      const pad = b.radius;
      if (b.x < this.bounds.minX + pad) {
        b.x = this.bounds.minX + pad;
        b.vx = Math.abs(b.vx) * 0.68;
        this.emitImpact(Math.abs(b.vx));
      } else if (b.x > this.bounds.maxX - pad) {
        b.x = this.bounds.maxX - pad;
        b.vx = -Math.abs(b.vx) * 0.68;
        this.emitImpact(Math.abs(b.vx));
      }

      if (b.z < this.bounds.minZ + pad) {
        b.z = this.bounds.minZ + pad;
        b.vz = Math.abs(b.vz) * 0.68;
        this.emitImpact(Math.abs(b.vz));
      } else if (b.z > this.bounds.maxZ - pad) {
        b.z = this.bounds.maxZ - pad;
        b.vz = -Math.abs(b.vz) * 0.68;
        this.emitImpact(Math.abs(b.vz));
      }

      // Mantém distância do pé central do CRT (obstáculo elíptico no centro-fundo)
      const dxCrt = b.x - -0.05;
      const dzCrt = b.z - -0.45;
      const distCrt = Math.hypot(dxCrt, dzCrt);
      const minCrt = 1.02 + b.radius;
      if (distCrt < minCrt && distCrt > 0.001) {
        const nx = dxCrt / distCrt;
        const nz = dzCrt / distCrt;
        b.x = -0.05 + nx * minCrt;
        b.z = -0.45 + nz * minCrt;
        const vn = b.vx * nx + b.vz * nz;
        if (vn < 0) {
          b.vx -= 1.65 * vn * nx;
          b.vz -= 1.65 * vn * nz;
          this.emitImpact(Math.abs(vn));
        }
      }
    }

    // Colisão elástica simples entre objetos lançáveis
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dz);
        const minDist = a.radius + b.radius;
        if (dist > 0.001 && dist < minDist && Math.abs(dy) < 0.35) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = (minDist - dist) * 0.5;
          if (!a.dragging) {
            a.x -= nx * overlap;
            a.z -= nz * overlap;
          }
          if (!b.dragging) {
            b.x += nx * overlap;
            b.z += nz * overlap;
          }
          const rvx = b.vx - a.vx;
          const rvz = b.vz - a.vz;
          const relNormal = rvx * nx + rvz * nz;
          if (relNormal < 0) {
            const impulse = -0.78 * relNormal;
            if (!a.dragging) {
              a.vx -= impulse * nx;
              a.vz -= impulse * nz;
              a.angVelY += impulse * 1.2;
            }
            if (!b.dragging) {
              b.vx += impulse * nx;
              b.vz += impulse * nz;
              b.angVelY -= impulse * 1.2;
            }
            this.emitImpact(Math.abs(relNormal));
          }
        }
      }
    }
  }
}
