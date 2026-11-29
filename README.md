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
- `trabalhos/index.html` reúne os lançamentos e suas faixas confirmadas.
- `estudio/index.html` apresenta a filosofia do selo e o contato.
- `artists/` contém as páginas individuais.
- `label.css` aplica a direção de capas e pôsteres, com textura de impressão, tipografia de cartaz e as paletas das bandas. O site usa português, com apenas a assinatura do hero em inglês.
- `scripts/label.mjs` prepara os links da seção Ouvir e preenche a marcação da vitrola em `scripts/player-template.html`. `player.js` e `player.css` são os arquivos originais do componente.
- As coleções antigas, demos e estudos continuam no repositório. O build do selo publica apenas as páginas e os recursos do novo catálogo.

## Áudio do catálogo

A seção Ouvir apresenta um aviso enquanto nenhuma faixa tem os arquivos de reprodução. Para incorporar uma faixa autorizada ao EP de East of Monday, prepare MP3 e AAC/M4A com o mesmo nome de base e coloque o par em `assets/artists/east-of-monday/audio/`. Por exemplo, `nothing-left-to-lose.mp3` e `nothing-left-to-lose.m4a`. As faixas são selecionadas na ordem do EP e o player carrega áudio sob demanda. Confirme a lista de faixas de Pacific Days antes de adicioná-las a `scripts/label.mjs`.

## SEO

`SITE_URL` define a origem canônica. Se a variável estiver ausente, o build usa o domínio de produção informado pela Vercel ou `https://sonora.abt.dev.br`. A Vercel libera a indexação em produção. Em outros provedores, use `INDEXAR=1` com a origem de produção. Defina `INDEXAR=0` para manter uma publicação fora da busca.

Prévias e builds locais padrão usam `noindex` e omitem o sitemap. A página 404 fica fora do sitemap. Para validar o build indexável, execute `SITE_URL=https://sonora.abt.dev.br INDEXAR=1 npm run build`.

## Imagens do site

A imagem do hero foi criada com ImageGen e mostra o detalhe de um disco de vinil com luz âmbar, rótulo vermelho e fundo verde-petróleo. As versões responsivas estão em `assets/identidade/vinil-poster*.webp`.

Os dois logotipos, as duas capas e as duas imagens editoriais foram recriados com o ImageGen a partir dos três painéis fornecidos e exportados em WebP nas pastas `assets/artists/people-in-pictures/` e `assets/artists/east-of-monday/`. As imagens editoriais ilustram a direção visual de cada projeto.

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

</details>
