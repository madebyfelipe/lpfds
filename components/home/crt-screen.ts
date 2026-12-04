import { BufferAttribute, BufferGeometry, Vector3 } from "three";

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
