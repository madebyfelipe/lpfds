# Créditos Meshy — 6 modelos 3D

saldo inicial: 702 (mensal 692 + permanente 10)
saldo final (após criar as 6 tarefas): 612
gasto total: 90 créditos (teto 100) — 15 por tarefa

Configuração (igual nas 6): image-to-3d, ai_model meshy-6-lite, texture_model meshy-6-lite, enable_pbr false, should_texture true, should_remesh true, target_polycount 5000, target_formats glb.

| peça | task id | modelo | configuração | créditos |
|---|---|---|---|---|
| crt | 01a241e8-9d3d-7094-b057-eb3abf010fda | meshy-6-lite | glb, 5000 faces, sem PBR, com textura | 15 |
| tower | 01a241e8-c415-7061-9f52-defe0512559a | meshy-6-lite | glb, 5000 faces, sem PBR, com textura | 15 |
| teclado | 01a241e8-ca38-74fd-a40b-cd0fb6b9abc5 | meshy-6-lite | glb, 5000 faces, sem PBR, com textura | 15 |
| controle | 01a241e8-d08a-7435-b893-dcc5569f0c40 | meshy-6-lite | glb, 5000 faces, sem PBR, com textura | 15 |
| cds | 01a241e8-d800-744a-b0e2-354bd93a6d52 | meshy-6-lite | glb, 5000 faces, sem PBR, com textura | 15 |
| caixa-som | 01a241e8-ddaa-7577-bddf-4290e6a27f02 | meshy-6-lite | glb, 5000 faces, sem PBR, com textura | 15 |

Status na última consulta (uma por tarefa): todas IN_PROGRESS (crt, tower, teclado: 7%; controle, cds, caixa-som: 1%). Nenhum download feito.

Na cena da home (04/12/2026) ficaram só crt, teclado e controle; tower, cds e
caixa-som saíram da cena e os .glb foram removidos.

# Modelos de terceiros (escolhidos pelo Felipe, 04/12/2026)

| arquivo | origem | autor / pack | licença | original → otimizado |
|---|---|---|---|---|
| reel-to-reel.glb | `13_reel_to_reel_deck.glb` | Polyy.AI | CC0 (domínio público) | 2,87 MB → 271 KB |
| typewriter.glb | `25_manual_typewriter.glb` | Polyy.AI | CC0 (domínio público) | 3,37 MB → 302 KB |
| rack.glb | PP089 (rack escuro estilo servidor) | Pixel Palace, najjar320 | uso permitido em projeto final (licença do pack) | 9 KB → 7,5 KB |

Otimização: `npx @gltf-transform/cli@4 optimize <in> <out> --compress meshopt
--texture-compress webp --texture-size 1024 --simplify false` (meshopt é
decodificado pelo three-stdlib embutido, sem CDN). Na cena, as texturas do rack
(azul) e da máquina de escrever (verde) e a madeira do gravador são passadas
para cinza no shader, para caber na paleta.
