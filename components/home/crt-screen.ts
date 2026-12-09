import { BufferAttribute, BufferGeometry, CanvasTexture, SRGBColorSpace, Vector3 } from "three";

/** Recorta a região UV da tela Gato, preservando a curvatura da malha original. */
export function monitorScreenGeometry(source: BufferGeometry): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const position = source.getAttribute("position");
  const normal = source.getAttribute("normal");
  const uv = source.getAttribute("uv");
  const count = source.index?.count ?? position.count;
  const vertex = new Vector3();
  for (let i = 0; i < count; i += 3) {
    const ids = [0, 1, 2].map((offset) => source.index?.getX(i + offset) ?? i + offset);
    if (!ids.every((id) => uv.getX(id) >= 0.02 && uv.getX(id) <= 0.51 && uv.getY(id) >= 0.015 && uv.getY(id) <= 0.39)) continue;
    for (const id of ids) {
      vertex.fromBufferAttribute(position, id);
      vertex.addScaledVector(new Vector3().fromBufferAttribute(normal, id), 0.0015);
      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.getX(id), normal.getY(id), normal.getZ(id));
      uvs.push((uv.getX(id) - 0.025) / 0.478, 1 - (uv.getY(id) - 0.022) / 0.359);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  return geometry;
}

/** Arte compartilhada por todas as telas CRT. */
export function createScreenTexture(logo: HTMLImageElement): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 768;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D indisponível para a textura CRT");
  context.fillStyle = "#f6f9ff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#8fb4f0";
  context.lineWidth = 1;
  context.beginPath();
  for (let x = 0; x <= canvas.width; x += 64) {
    context.moveTo(x, 0);
    context.lineTo(x, canvas.height);
  }
  for (let y = 0; y <= canvas.height; y += 64) {
    context.moveTo(0, y);
    context.lineTo(canvas.width, y);
  }
  context.stroke();
  const scale = Math.min(canvas.width * 0.28 / logo.width, canvas.height * 0.24 / logo.height);
  const width = logo.width * scale;
  const height = logo.height * scale;
  context.drawImage(logo, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
