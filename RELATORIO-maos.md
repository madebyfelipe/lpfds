# Relatório da intro de mãos ASCII

Prévia local em [localhost:3411](http://localhost:3411/). As capturas usam [tema escuro em inglês](http://localhost:3411/?theme=dark&lang=en) no desktop e [tema claro em português](http://localhost:3411/?theme=light&lang=pt) no celular. O servidor Vite permanece em execução.

## O que mudou

- `src/Intro.jsx` desenha as mãos em contornos e planos de relevo pintados à mão. O canvas amostra esse relevo com a mesma família monoespaçada e a mesma rampa de densidade dos planetas. A animação usa apenas glifos visíveis, sem arquivo de imagem.
- A poeira converge para as mãos, a densidade respira e os indicadores se aproximam. Aos 4,08 s, uma centelha no vão lança uma onda radial de caracteres vermelhos. A citação começa a decodificar aos 4,24 s e permanece visível até a dissolução aos 7,40 s. A explosão final dura 2,2 s.
- O canvas ajusta a resolução ao DPR e recalcula a arte ao redimensionar. O relógio pausa enquanto a aba está oculta. O modo de movimento reduzido mostra as mãos estáticas e a citação completa. Os controles localizados e o evento `intro-enter` seguem disponíveis.
- `src/intro.css` reserva espaço para a frase abaixo da arte e organiza o foco e os alvos de toque dos controles do intro.

## Verificação

- `npm run build` passou. O Vite emitiu um aviso de tamanho do chunk 3D `Scene`.
- Inspecionei os seis PNGs abaixo. Em ambos os tamanhos, os dedos ficam separados e a arte, a citação e o botão ocupam áreas distintas.
- O Playwright com Chrome headless verificou a saída automática, teclado, toque, pulo, pausa e retomada com evento de visibilidade simulado, resize durante a sequência e o fallback estático. Confirmei a emissão única de `intro-enter` e inspecionei o voo dos cards na [home clássica](http://localhost:3411/?home=a).
- As amostras da sequência em tempo real ficaram com percentil 95 de 12,0 ms entre callbacks de animação no desktop e 12,2 ms na emulação móvel. A medição cobre o Chrome local. Dispositivos físicos, Safari e Firefox ficaram fora da verificação.

| Momento | Desktop · 1440 × 900 | Mobile · 390 × 844 |
| --- | --- | --- |
| Formação · 1,54 s | [PNG](shots/maos/desktop-formando.png) | [PNG](shots/maos/mobile-formando.png) |
| Dedos próximos · 3,87 s | [PNG](shots/maos/desktop-dedos-proximos.png) | [PNG](shots/maos/mobile-dedos-proximos.png) |
| Centelha e frase · 5,00 s | [PNG](shots/maos/desktop-centelha-frase.png) | [PNG](shots/maos/mobile-centelha-frase.png) |

Os PNGs ficam em `shots/maos/`, diretório local ignorado pelo Git. O progresso está em `PROGRESSO-maos.md` e o marcador de conclusão em `maos.fim`.
