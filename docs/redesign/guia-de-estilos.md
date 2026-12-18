# Guia de estilos · redesign "estilo referência"

Extraído em 18/12/2026 do site de referência (rodrigomoraes.net.br) lendo o CSS computado e as folhas de estilo no navegador. Aqui só entram **estilos e estrutura**; nenhum texto, imagem ou asset da referência foi copiado. Implementação: `assets/css/style.css` e `assets/js/app.js` na branch `redesign/estilo-referencia`.

## 1. Tipografia

| Papel | Fonte | Peso | Tamanho (desktop) | Entrelinha | Tracking |
|---|---|---|---|---|---|
| Hero (nome) | Geist | 690 | `clamp(78px, 13.4vw, 218px)` | 0.68 | -0.085em |
| Hero, linha serif | Castoro itálico | 400 | 1.06em do hero | — | -0.055em |
| Título de seção (h2) | Geist | 620 | `clamp(52px, 7vw, 112px)` | 0.9 | -0.07em |
| Título de case sobre a imagem | Geist | 590 | `clamp(52px, 7.2vw, 118px)` | 0.86 | -0.07em |
| Título do case (página) | Geist | 620 | `clamp(76px, 13vw, 210px)` | 0.78 | -0.08em |
| Lead / intro do case | Geist | 560 | `clamp(38px, 5.2vw, 78px)` | 0.95 | -0.06em |
| Contato gigante | Geist | 650 | `clamp(64px, 11.5vw, 190px)` | 0.78 | -0.085em, caixa alta |
| Corpo | Geist | 400 | 15–16px | 1.5–1.62 | -0.02em |
| Lead de parágrafo | Geist | 400 | 20px | 1.45 | -0.025em |
| Eyebrow / labels / anos | Geist Mono | 400 | 8–10px | 1.4 | +0.05 a 0.08em, caixa alta |
| Nav | Geist | 550 | 13px | — | — |
| Wordmark | Geist | 620 | 24px | 1 | -0.07em, caixa alta |

A referência usa pesos "quebrados" (550, 590, 620, 690) da Geist variável. Castoro itálico (escolha do Ney, no lugar da Instrument Serif da referência) aparece só como contraponto na primeira linha do hero ("AI speed." / "Ritmo de IA.").

## 2. Cores

| Token | Valor | Uso |
|---|---|---|
| `--ink` | `#0b0b0b` | fundo escuro, texto em papel |
| `--bg` / `--fg` | `#ffffff` / `#0b0b0b` (escuro: `#0b0b0b` / `#f1efe8`) | fundo e texto das seções claras; trocam sozinhos com o tema do sistema |
| `--paper` | `#f1efe8` | texto claro sobre áreas escuras |
| `--muted` | `#9d9b94` | texto secundário em escuro |
| `--muted-ink` | `#55534e` | corpo em papel |
| `--accent` | `#ff2f1c` | seu vermelho (a referência usa `#ff3b20`, quase igual) |
| `--acid` | `#d7ff3f` | destaque secundário: ponto final do título do case, badges de número, hover |
| `--chapter` | `#101311` | banda escura do capítulo Experiments |
| linhas | `rgba(11,11,11,.22)` em papel, `rgba(241,239,232,.22)` em escuro | hairlines de 1px |

As seções alternam fundo em blocos chapados de ponta a ponta: hero escuro → fundo da página → capítulo escuro → fundo da página (clientes e footer também no fundo da página). O fundo da página é branco no tema claro e `#0b0b0b` no escuro. O tema segue o sistema (`prefers-color-scheme`) até a pessoa clicar no botão redondo do header; a escolha fica salva no navegador (`localStorage`, chave `nb-theme`) e vai no `data-theme` do `<html>`.

## 3. Grid e espaçamento

- Header fixo: transparente com `mix-blend-mode: difference` sobre o hero; depois do hero ganha fundo do tema com blur de 14px.
- Os marcadores de seção do tipo "(Selected Work / 05)" ficam escondidos.

- Margem lateral: 32px (18px abaixo de 900px). Sem container central: tudo vai de borda a borda.
- Cabeçalho de seção: grid `0.58fr 1.78fr 0.64fr` (eyebrow | título | intro), gap 32px.
- Seções: 150px em cima, 96px embaixo (105/72 no mobile).
- Página de case: intro e blocos de texto em `0.58fr 2.2fr`, gap 5vw; metadados em 6 colunas com hairline em cima.
- Breakpoint único: 900px.

## 4. Como os cases aparecem (lista cinematográfica)

- Um case por linha, imagem `16 / 8.7` (4/5 no mobile), fundo `#111`.
- Sombra em dois gradientes (lateral 90° e vertical) por cima da imagem.
- Número `01` em mono no mesmo recuo do título (`clamp(24px, 4vw, 66px)`), do mesmo lado que ele.
- Título gigante **sobre a imagem**, a ~4vw da borda e ~8.5vw do pé, alternando esquerda e direita (pares à direita).
- Abaixo do título, duas pílulas: ano e "View case ↗" (borda branca 44%, fundo 16%, blur 12px; a do case fica branca no hover).
- Legenda embaixo, sem linha: descrição à esquerda, tags em mono à direita.
- Hover: imagem de `scale(1.015)` para `1.045` em 1.3s, saturação 1.08.
- Entrada: opacidade 0 e `translateY(60px)` até 0 em 0.9–1.1s.

Experiments na home: capítulo com título sticky à esquerda (`0.72fr`) e cards 4:3 à direita, número em círculo acid de 38px.

## 5. Motion

- Easing padrão: `cubic-bezier(0.16, 1, 0.3, 1)`.
- Hero: slideshow com crossfade de 1.1s e zoom lento de 6s; as imagens vêm das capas dos cases; pílula com 01, 02… para trocar.
- Letras do hero se afastam do cursor (transição 0.52s, 0.18s durante o hover).
- Títulos de seção entram com glitch cromático (camadas rosa `#ff3265` e ciano `#00caff`, 0.76s em steps). No hover, franja de monitor antigo estática e discreta: vermelho e azul a 30% de opacidade, deslocados 0.012em na horizontal, com 1.5px de desfoque. Sem animação.
- Links da nav: sublinhado de 1px que cresce da esquerda.
- Experience: no hover a linha desliza 18px para a direita em 0.9s (cargo e anos com pequeno atraso) e o texto de apoio ganha a cor do texto.
- Marquee de clientes: 34s linear, pausa no hover. Logos em preto no claro e invertidos no escuro.
- E-mail do footer na cor do texto (não vermelho); no hover desliza para a esquerda.
- Tudo desliga com `prefers-reduced-motion`.

## 6. Vídeos (para depois)

O CSS já tem `.motion-media` (poster + `<video>` cobrindo o card) e o JS dá play só quando o `<video data-autoplay muted loop playsinline>` está visível. Para trocar a capa de um case por vídeo, basta colocar o `<video>` dentro de `.work-card__media`.

## 7. O que mudou no HTML

- Todas as páginas: link da Google Fonts (Geist, Geist Mono, Castoro), remoção do GSAP, versão do CSS/JS, um rótulo "Product Designer / UX·UI / Design Engineer" no meio do cabeçalho.
- Home EN e PT: o hero foi reorganizado (mesmos textos; entraram "Explore/Explorar" e "Now showing/Em destaque") e passou a mostrar só as capas dos cases; a foto do Ney foi para o About, do meio da tela até a borda direita; cada case ganhou a pílula "View case/Ver case".
- Todas as páginas: saiu o `data-theme="light"` fixo do `<html>` e entrou um script curto no `<head>` que aplica o tema escolhido antes de desenhar a página (evita piscar).
- Cases e experiments: nenhum texto ou imagem foi alterado.
