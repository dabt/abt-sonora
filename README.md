# Abt Sonora

Selo musical independente e estúdio autoral. O site apresenta People in Pictures, East of Monday e seus lançamentos de estreia.

## Desenvolvimento

Node.js 20+, sem dependências externas.

```sh
npm run dev
npm run check
npm test
npm run build
```

A prévia local abre em http://127.0.0.1:4322/. O build estático sai em `dist/` e usa a configuração de hospedagem de `vercel.json`.

- `index.html` apresenta o selo, os artistas, os lançamentos e a seção Ouvir.
- `lancamentos/index.html` reúne os lançamentos e suas faixas confirmadas.
- `selo/index.html` apresenta a filosofia do selo e o contato.
- `artistas/` contém as páginas individuais. As imagens continuam em `assets/artists/`.
- Os endereços antigos `/trabalhos/`, `/estudio/`, `/artists/` e `/playlists` redirecionam para os novos. A lista fica só em `vercel.json`; a prévia local lê o mesmo arquivo.
- `sonora.css` guarda a base: a paleta (espectro da logo), as fontes, o cabeçalho e o menu. `label.css` aplica a direção "o disco é o índice". A base de cor vem do espectro da logo, cada banda tem o próprio ambiente e os títulos usam a fonte Anybody (OFL, via Fontsource), variando a largura. O site usa português, com apenas a assinatura do hero em inglês. As larguras e os tamanhos das quatro linhas do hero (`.lockup`) foram ajustados juntos; ao mudar o texto, ajuste os dois.
- O cabeçalho não tem fundo próprio: ele repousa sobre a primeira seção de cada página, com um sombreado leve. Uma nova página precisa reservar `--head` (a altura do cabeçalho) mais `--head-gap` (o respiro até o conteúdo) no topo da primeira seção.
- O hero da home mostra só o essencial de cada disco: capa, vinil, título, artista e o link "Ver as faixas". A lista completa fica em `/lancamentos/` e nas páginas das bandas.
- As datas de lançamento ficam na lista `releases` de `scripts/label.mjs` (`releaseDate` do disco e `single` com título e data). Delas saem o adesivo colado em cada capa, com o formato (Álbum ou EP) e a data do disco completo (`<!--sticker:lançamento-->`, decorativo), a lista de datas abaixo das faixas (`<!--dates:lançamento-->`) e o calendário "Próximos lançamentos" da home. As capas dos singles do calendário ficam em `assets/artists/<banda>/<single>-single-192.webp`.
- `deck.js` gira os discos e, onde há lista de faixas, transforma cada uma em sulco no vinil, permite girar o disco arrastando e alterna os discos na home. Enquanto um lançamento não tem faixas na vitrola, a lista continua texto: passar o mouse acende o sulco, mas nada convida a clicar. Com faixas, cada uma vira um botão e o leitor abaixo do disco mostra a escolhida. Sem JavaScript, os dois discos e as listas continuam visíveis.
- `scripts/label.mjs` prepara os links da seção Ouvir e preenche a marcação da vitrola em `scripts/player-template.html`. `player.js` e `player.css` são os arquivos originais do componente.
- As páginas e estudos da fase anterior (coleções, playlists, opções de marca e botões) saíram do repositório. Eles continuam na tag `arquivo-site-anterior`. O número de faixas dos cartões vem de `<!--count:lançamento-->`, preenchido a partir da lista em `scripts/label.mjs`.

## Áudio do catálogo

Enquanto nenhuma faixa tem os arquivos de reprodução, a seção Ouvir passa a se chamar "Próximos lançamentos" e mostra o calendário de lançamentos, com uma parada por data sobre o espectro da logo (vertical no celular), seguido de uma linha dizendo que todos chegam ao Spotify, à Apple Music e às outras plataformas de streaming nas datas acima. "Ouvir" sai do menu e do rodapé. Para incorporar uma faixa autorizada, prepare MP3 e AAC/M4A com o mesmo nome de base e coloque o par na pasta `audio/` do artista. Por exemplo, `pacific-days.mp3` e `pacific-days.m4a` em `assets/artists/people-in-pictures/audio/`. As listas em `scripts/label.mjs` definem a ordem das faixas no site e na vitrola, que carrega áudio sob demanda.

## SEO

`SITE_URL` define a origem canônica. Se a variável estiver ausente, o build usa o domínio de produção informado pela Vercel ou `https://sonora.abt.dev.br`. A Vercel libera a indexação em produção. Em outros provedores, use `INDEXAR=1` com a origem de produção. Defina `INDEXAR=0` para manter uma publicação fora da busca.

Prévias e builds locais padrão usam `noindex` e omitem o sitemap. A página 404 fica fora do sitemap. Para validar o build indexável, execute `SITE_URL=https://sonora.abt.dev.br INDEXAR=1 npm run build`.

## Analytics

O tracker da Abt (`https://core-in.abt.dev.br/tracker/abt.js`, site `yvqgdboc13iuz5yrbxya`) fica em `ANALYTICS_TAG`, em `scripts/seo.mjs`. Cada página tem um marcador `<!--analytics-->` no `<head>`: o build troca o marcador pela tag só quando a indexação está liberada (produção) e o apaga nas prévias da Vercel, nos builds locais e no `npm run dev`, para essas visitas não entrarem na contagem. Uma página nova precisa do marcador, ou o build falha. O script não tem `integrity` (SRI) porque o arquivo não é versionado e pode mudar sem aviso.

## Imagens do site

A imagem do hero foi criada com ImageGen e mostra o detalhe de um disco de vinil com luz âmbar, rótulo vermelho e fundo verde-petróleo. As versões responsivas estão em `assets/identidade/vinil-poster*.webp`.

Os dois logotipos e as duas imagens editoriais foram recriados com o ImageGen a partir dos três painéis fornecidos e exportados em WebP nas pastas `assets/artists/people-in-pictures/` e `assets/artists/east-of-monday/`. As imagens editoriais ilustram a direção visual de cada projeto. As fotos complementares mostram pranchas na costa, um amplificador de guitarra e uma coleção de discos. A textura em `assets/identidade/papel-de-impressao.webp` continua arquivada e não é usada na direção atual. As capas são as artes oficiais dos lançamentos (`pacific-days.webp` e `before-monday-comes.webp`), reduzidas a partir dos originais de distribuição: 960 px com `cwebp -q 78 -m 6`, e versões de 480 e 192 px (`-480.webp` e `-192.webp`, `-q 80` e `-q 82`) para as miniaturas, o rótulo do vinil e o `srcset`. Os prompts de capa abaixo são das versões anteriores.

<details>
<summary>Prompts usados no ImageGen</summary>

- **Imagem da abertura**

  Create an ultra-wide 2.4:1 cinematic image for the full-bleed homepage of an independent record label called Abt Sonora. The image contains no text. It should feel like an avant-garde independent music festival poster photograph, a graphic physical object rendered with analog photography and print textures. Close-up of a single large black vinyl record whose circular grooves and cropped edge make a graphic sun-like arc, standing almost vertically with its edge angled slightly away, against a textured matte cobalt-petrol and vermilion studio backdrop. Occupies the right 58% of the image, extending out of the top and right edges. Right half is dramatic: a hard warm beam cuts behind the rim, with a sharp, asymmetrical vermilion-orange area visible on the bottom right and a creamy amber reflection across the grooved surface. A simple dark red or rust center label, no writing. Keep the entire left 42% mostly very dark midnight petrol with very little detail, so large cream text can be layered over it. Make roughly the bottom 10% dark across the entire image, with room for navigation/footnote. Some fine paper abrasion and convincing 35 mm grain, quiet occasional sparks of light, subtle imperfect halation. Moody and decisively graphic. Realistic analog blacks, dark bottle green, punchy vermilion accents and natural warm yellow reflections. Avoid sepia wash, imitation neon, futuristic graphics, UI elements, thin decorative lines, watermarks, lettering of any kind, extraneous records, hands, people, speakers, generic cozy studio decor, or record player mockups. Render the subject at a dominant architectural scale.

- **Logotipo de People in Pictures**

  Create a new production-quality standalone transparent logo faithfully reconstructed from the primary logo in the upper-left of this supplied People in Pictures identity moodboard. Exact lettering “People in Pictures” in two tightly set lines (“People in” then “Pictures”), sweeping 1970s cream lettering, hand-drawn high-contrast italic serif with long curved swashes, underneath to the right the small flat orange terracotta horizontally striped sunset semicircle. Match the reference letter shapes and letter case closely. The logo is isolated, fill the canvas with reasonable 5% breathing room, completely transparent background including holes. Clean crisp letter edges, flat warm ivory #F5DEB9 and burnt orange, no other text, no photo, no drop shadows, no rectangular background, no extra assets. Horizontal 3:2 framing.

- **Capa de Pacific Days**

  Create a new full-bleed square flat album cover for the website, closely matching the square record sleeve on the left middle of this People in Pictures moodboard. Content: a warm hazy Pacific sunset seen from a rocky California coastline with foreground coastal plants and a dark wooden fence at the lower left, sun on horizon to the right reflecting in ocean below, rich dark teal sky at top and muted orange sunset, detailed natural 35 mm film photo, subtle paper and distressed printed corner texture. Upper third shows the exact script text “People in Pictures” in warm cream with recognizable generous 1970s swashes, centered in two lines. Beneath it, the exact widely letterspaced cream all-caps text “PACIFIC DAYS”. Re-create the album art as a single flat perfect square facing camera, no record disc, no physical mockup, no mockup background, no other text, no new symbols, no framing beyond distressed printed edges. Keep the clear editorial composition and sunset of the reference.

- **Imagem editorial de People in Pictures**

  Create a new landscape 3:2 editorial photograph for People in Pictures, faithful to the 35mm visual world in bottom-right of user-provided Pacific Days moodboard, especially the coastal road frame. An understated vintage ochre car moving away on the single asphalt road curving between Pacific surf and a rocky California bluff, framed from a distance, late afternoon with warm muted orange light, teal ocean, a glimpse of a palm near edge if natural, softly visible motion in water, organic film grain and faint orange light leak at a single edge. Sky and scenery with darker blue-green tonality, natural contrast, authentic 1970s road photo; visually quiet and polished. Full-bleed continuous photograph, no border, text, brand mark, title, layout or people. Do not depict band members.

- **Logotipo de East of Monday**

  Create a new production-quality standalone transparent East of Monday logo, faithfully reconstructed from the large upper-left wordmark in supplied image 1, corroborated by image 2. Exact text in two lines: “EAST OF” top and “MONDAY” bottom. Very bold tightly tracked condensed geometric all-caps italic rock poster lettering, with the subtle rising baseline in image 1, warm ivory #EBD9B6. Two solid parallel slashes leaning right to the right of “EAST OF”, first brick red #A53224 then mustard #BC8329, aligned like the reference. Keep exactly this lockup, strong negative spaces and sharp forms. Transparent background including all gaps and counters, no scenery, no black or teal plate, no extraneous text. Flat inks, no shadows or texture. Horizontal 3:2 framing, artwork fills canvas with breathing room.

- **Capa de East of Monday**

  Create a new flat full-bleed square EP cover faithful to the square debut EP art at middle-left of image 1, using the wordmark in image 2 for its lettering style. Analog 35 mm and vintage indie rock print. A battered very dark petroleum teal #0F3B41 table or printed paper ground, tape roll at the upper left, torn cream and red paper scraps at upper right and along lower left/lower edge, a small old metal key and ticket fragments at lower right, original tactility and warm ivory ink. The only prominent text, centrally aligned with slight rising baseline, exactly “EAST OF” on line 1 and “MONDAY” on line 2, condensed thick right-oblique uppercase, with two broad parallelogram slash marks brick red then mustard at the right as on the reference cover. No invented track names, no dates, no phrases, no “OUT NOW”, no other large legible text. The result is the standalone square flat artwork, perfectly straight edges and no vinyl disc or surrounding moodboard.

- **Imagem editorial de East of Monday**

  Create a new landscape 3:2 editorial image for East of Monday, matching the supplied analog indie-rock identity imagery, especially the “Under My Skin” artwork and the platform banner. Photorealistic 35mm roadside motel facade at blue hour, angular low camera framing, a real physical illuminated orange-red neon sign reading “MOTEL” with no other text, rough asphalt or dark wall at left, deep petroleum blue sky and warm brick and mustard glow at right. Faded slightly grainy record-sleeve printing, tactile real surfaces, energetic diagonal composition, restrained authentic American roadside scene. No floating lettering, music titles, band names, logos, graphic striping, and no people. Full-bleed single image without borders.

- **Foto de People in Pictures** (`assets/artists/people-in-pictures/pranchas-na-costa.webp`)

  Use case photorealistic-natural, wide landscape 3:2. An understated analog editorial still for the fictional indie band People in Pictures and its album Pacific Days. Close side view of two unbranded, worn cream and burnt-orange longboards with their fins visible resting against the rear of a vintage station wagon above a Californian beach. A glimpse of teal Pacific surf beyond, airy warm sunlight at the end of the day, wild dry grasses and the faded lacquer of the car. Strong horizontal visual order, bold simple color patches. Underexposed 35mm print from a 1970s road trip, true warm highlights, tactile restrained grain. Palette #20383D, #687F80, #DEB98D, #B65A30, #903F29. Frame the objects and the coast. No people, lettering, readable license plates, logos, graphic treatments or watermarks.

- **Foto de East of Monday** (`assets/artists/east-of-monday/amplificador.webp`)

  Use case photorealistic-natural, wide landscape 3:2. Independent alternative rock music editorial for East of Monday. A tightly framed physical analog guitar amplifier on a scuffed dark wood rehearsal room floor, a coiled guitar cable in the foreground and the edge of a parked electric guitar behind it. Slanted hard reddish light from left and details of the woven speaker cloth. A small natural glint on amplifier knobs. Look like a candid 35mm photograph printed in an indie rock fanzine, bold petroleum shadows and rust red with warm mustard accents. Palette #0F3B41, #EBD9B6, #A53224, #BC8329, #20201E. Real material, confident asymmetric diagonal framing, no people, hands, words, instrument brands, logos, fake glow, or watermarks.

- **Foto do selo** (`assets/identidade/capas-de-vinil.webp`)

  Use case photorealistic-natural, horizontal 3:2 independent record label editorial photograph. Inside a modest mid-century record archive, close-up of unprinted paper record sleeves and worn cardboard jackets stacked upright with one black vinyl edge peeking out. Warm diagonal window light touching the paper and amber highlights on the grooves, deep green-black shadows. A sheer foreground corner of a faded brick red sleeve frames the image. Full bleed, analog film, tactile paper fibers, realistic and understated. Palette petroleum green, rust, honey, charcoal and cream. No people or hands, text, stickers, logos, identifiable album covers or watermark. Art direction like a contemporary independent music zine with material texture and quiet confidence.

- **Textura de impressão** (`assets/identidade/papel-de-impressao.webp`)

  Square 1:1 macro texture of an OLD UNPRINTED warm cream paper record sleeve, evenly lit perfectly flat scanned material full bleed with absolutely no objects or edges. Photoreal paper fibers, finely scattered warm flecks and random tactile grain, subtle diffuse accumulations of imperfect pulp, some tiny dark ink specks and shallow pinpricks distributed evenly with no large dark patches. Base reasonably neutral warm ivory so that it can be used at low opacity on a screen. Visual energy should look like a refined boutique vintage record jacket, not wrinkled parchment. No folds, imprinted graphics, borders, lettering, frames, shadows, blotchy sepia, uniform visible grid, or watermark. Keep it safe as a repeating CSS texture image.

</details>
