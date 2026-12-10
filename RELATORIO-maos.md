# Relatório da intro de mãos ASCII · rodada 2

Prévia no Vite em [localhost:3411](http://localhost:3411/). As capturas usam [tema escuro em inglês](http://localhost:3411/?theme=dark&lang=en) no desktop e [tema claro em português](http://localhost:3411/?theme=light&lang=pt) no celular.

## Arte e animação

- Tracei a silhueta no recorte colorido de *A Criação de Adão* e amostrei a luminância e as bordas internas da versão em preto e branco em blocos de 5 px. A grade resultante está em `src/intro-hands-data.js` e ocupa 3,7 kB em gzip. Os PNGs de referência ficam fora do bundle.
- A grade mantém o punho de Adão dobrado e os dedos pendentes. Na mão de Deus, o indicador estendido se separa do polegar cruzado e dos dedos recolhidos. Os antebraços se dissolvem nas laterais durante a aproximação. No celular, o enquadramento mais próximo e os glifos mais densos destacam os dedos.
- Aos 4,08 s, um núcleo maior no vão lança duas frentes radiais de glifos e colore brevemente as duas mãos em `#ff2a4f` no tema escuro e `#d80f2a` no claro. A citação aparece em uma área abaixo da arte e está completa por volta de 4,97 s. A entrada do site começa com `intro-enter` aos 7,78 s, junto da transição final de 2,2 s.
- O modo de movimento reduzido mostra as mãos estáticas e a citação completa. A introdução pode ser pulada pelos controles existentes.

## Verificação

- `npm run build` passou com o aviso de tamanho do chunk 3D `Scene`.
- Inspecionei os seis quadros nos tamanhos finais e revi a sequência normal e a de movimento reduzido no Chrome. O Playwright verificou a área da citação, inclusive em telas baixas, a cor nos dois temas, teclado, toque, pausa com a aba oculta, redimensionamento e emissão única de `intro-enter`.

| Momento | Desktop · 1440 × 900 | Celular · 390 × 844 |
| --- | --- | --- |
| Formação · ~1,54 s | [PNG](shots/maos2/desktop-formando.png) | [PNG](shots/maos2/mobile-formando.png) |
| Dedos próximos · ~3,87 s | [PNG](shots/maos2/desktop-dedos-proximos.png) | [PNG](shots/maos2/mobile-dedos-proximos.png) |
| Centelha e citação · ~5,00 s | [PNG](shots/maos2/desktop-centelha-frase.png) | [PNG](shots/maos2/mobile-centelha-frase.png) |

As capturas estão em `shots/maos2/`, diretório local ignorado pelo Git.
