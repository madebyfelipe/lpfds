# Intro de mãos ASCII · rodada 3

Prévia no Vite da porta 3411. As capturas foram feitas no Firefox, em inglês no desktop escuro e em português no celular claro. [Desktop](http://localhost:3411/?theme=dark&lang=en) · [Celular](http://localhost:3411/?theme=light&lang=pt)

- A referência `ref-maos/maos-ref3.png` foi amostrada em uma grade de 288 × 96. O script `scripts/bake-intro-hands.py` grava cinco bits de luminância com correção de gama e um bit de acento em `src/intro-hands-data.js`. O mapa ocupa 5,8 kB em gzip e o PNG fica fora do bundle.
- O antebraço de Adão entra pelo canto inferior esquerdo. O de Deus entra pelo superior direito, com os dedos recolhidos abaixo do indicador. Cada braço segue a diagonal até o contato central, com glifos pequenos, relevo branco e cinza no escuro, tinta escura no claro e acentos no vermelho do tema.
- Os braços deslizam com desaceleração, glifos percorrem os antebraços e o relevo pulsa com uma oscilação suave de enquadramento. Os indicadores tremem na aproximação e se tocam aos 4,08 s. A centelha lança uma onda radial de glifos e dois pulsos percorrem os antebraços do centro aos cantos. A citação começa a decodificar aos 4,24 s, termina aos 4,97 s e fica legível até a dissolução aos 7,40 s. O evento `intro-enter` é emitido aos 7,78 s.
- A intro compõe os braços em canvases rasterizados, usa uma camada menor para os efeitos e libera as camadas na saída. A animação dos planetas começa com `intro-enter`, quando a home entra em cena. O movimento reduzido exibe os braços e a citação estáticos.

## Nome e verificação

- Comparei `GLYPHS`, `COL_GLYPHS`, a máscara, os buffers RGB, a reação ao cursor, a invasão e a explosão com `41c166d`. O Firefox confirmou igualdade pixel a pixel no nome resolvido, na reação ao cursor, em dois quadros da invasão e nos três quadros da explosão, usando o mesmo relógio e a mesma semente nas duas versões. [Explosão inicial](shots/maos3/nome-blast-01.png) · [160 ms](shots/maos3/nome-blast-02.png) · [510 ms](shots/maos3/nome-blast-03.png)
- O teste de layout verificou glifos nos dois cantos e espaço entre a citação e a arte em 1440 × 900 e 390 × 844. Também verificou teclado, toque, pausa com a aba oculta, redimensionamento, composição estática em movimento reduzido e emissão única de `intro-enter`.
- O desenho mediano por quadro levou 5 ms no desktop e 4 ms no celular no Firefox headless. A taxa variou, com quedas abaixo de 60 fps, sobretudo na invasão RGB e na centelha. O Chrome headless no desktop teve intervalo mediano de 6,1 ms, com média de 52 fps no trecho da centelha.
- `npm run build` passou com o aviso de tamanho do chunk `Scene`.
- Uma edição paralela da transição foi preservada em `shots/maos3/.qa/edicao-paralela/`. A rodada usa a invasão de `41c166d`.

| Momento | Desktop · 1440 × 900 | Celular · 390 × 844 |
| --- | --- | --- |
| Entrada · 2,17 s | [PNG](shots/maos3/desktop-entrada.png) | [PNG](shots/maos3/mobile-entrada.png) |
| Dedos próximos · 3,89 s | [PNG](shots/maos3/desktop-dedos-proximos.png) | [PNG](shots/maos3/mobile-dedos-proximos.png) |
| Centelha · 4,24 s | [PNG](shots/maos3/desktop-centelha.png) | [PNG](shots/maos3/mobile-centelha.png) |
| Citação completa · 6,30 s | [PNG](shots/maos3/desktop-frase.png) | [PNG](shots/maos3/mobile-frase.png) |

As capturas ficam em `shots/maos3/`, diretório local ignorado pelo Git.

## Rodada 4 · glitch em blocos

- Entre 0,70 s e 1,80 s após a entrada, o nome se parte em placas horizontais e blocos quadrados, com deslocamentos laterais, duplicação de fragmentos, inversões de luminância e saltos de fatias de largura inteira. Uma semente fixa mantém a ordem dos cortes. Alguns quadros ficam retidos por alguns ciclos do relógio de 60 Hz. Os mesmos blocos passam a mostrar trechos deslocados das mãos e encaixam a imagem em cortes secos.
- Em movimento reduzido, o nome dá lugar às mãos estáticas em um único corte. A citação segue o modo estático da rodada 3.
- `npm run build` passou com o aviso existente de tamanho do chunk `Scene`. No Chrome, os 66 instantes da transição passaram na verificação de canais RGB nos dois tamanhos. Os oito PNGs inspecionados têm zero pixels saturados. A comparação com a rodada 3 confirmou igualdade pixel a pixel no nome resolvido e em seis momentos após a transição, incluindo a centelha e a citação.

| Momento | Desktop escuro · 1440 × 900 | Celular claro · 390 × 844 |
| --- | --- | --- |
| Fragmentação · 0,86 s | [PNG](shots/maos4/desktop-fragmentacao.png) | [PNG](shots/maos4/mobile-fragmentacao.png) |
| Salto horizontal · 1,16 s | [PNG](shots/maos4/desktop-corte.png) | [PNG](shots/maos4/mobile-corte.png) |
| Mãos em blocos · 1,42 s | [PNG](shots/maos4/desktop-maos-em-blocos.png) | [PNG](shots/maos4/mobile-maos-em-blocos.png) |
| Encaixe · 1,62 s | [PNG](shots/maos4/desktop-encaixe.png) | [PNG](shots/maos4/mobile-encaixe.png) |

As capturas ficam em `shots/maos4/`, diretório local ignorado pelo Git.
