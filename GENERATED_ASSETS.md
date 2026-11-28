# Image provenance

The current [catalog](public/assets/catalog.json) contains **25 designs and 51 views**.

| View source | Count |
| --- | ---: |
| AI-refined front with studio backdrop | 18 |
| AI-generated back concept | 18 |
| Original outdoor front photograph | 7 |
| Original back artwork/photograph | 7 |
| Original technical drawings | 1 |
| **Total** | **51** |

The seven original fronts are six Contemporary Ethnic photographs and the Shibori dress. Original back artwork for the five Motif designs, Shibori and Peel is preserved, together with the Peel technical sheet. Original full collection boards remain available.

Generated back views are design concepts whose garment construction has not been independently verified. Front refinements can change fine details. View metadata distinguishes original artwork, AI-refined fronts and AI-generated backs. [Current studio-background assets](BACKGROUND_ASSETS.md) document the 18 displayed generated fronts and the revised lavender reference board.

## Preserved front/back generation files

Built-in Imagegen produced **18 paired sheets and one isolated Peel front**. Paired sheets place the front on the left and back on the right. Their back halves remain in use; current generated fronts use the later studio-background files.

| Group | Saved files | Actual dimensions |
| --- | --- | --- |
| Contemporary Ethnic | [01](public/assets/products/ethnic-01-sheet.webp), [02](public/assets/products/ethnic-02-sheet.webp), [03](public/assets/products/ethnic-03-sheet.webp), [04](public/assets/products/ethnic-04-sheet.webp), [05](public/assets/products/ethnic-05-sheet.webp), [06](public/assets/products/ethnic-06-sheet.webp) | 1536 × 1024; 02 is 1774 × 887 |
| Ocean Whispers | [01](public/assets/products/ocean-01-sheet.webp), [02](public/assets/products/ocean-02-sheet.webp), [03](public/assets/products/ocean-03-sheet.webp), [04](public/assets/products/ocean-04-sheet.webp), [05](public/assets/products/ocean-05-sheet.webp), [06](public/assets/products/ocean-06-sheet.webp) | 1539 × 1022; 02 is 1536 × 1024 |
| Folk Fusion | [01](public/assets/products/folk-01-sheet.webp), [02](public/assets/products/folk-02-sheet.webp), [03](public/assets/products/folk-03-sheet.webp), [04](public/assets/products/folk-04-sheet.webp), [05](public/assets/products/folk-05-sheet.webp), [06](public/assets/products/folk-06-sheet.webp) | 1536 × 1024 |
| Earlier Peel isolated front | [01](public/assets/products/peel-01-front.webp) | 1024 × 1536 |

Original PDF-derived images were retained, and complete generated outputs were encoded to WebP. Source-window dimensions are recorded in the catalog and manifests.

## Exact generation prompts

| Manifest | Assets |
| --- | --- |
| [Ethnic prompts](generated-ethnic-manifest.json) | Six paired sheets |
| [Ocean prompts](generated-ocean-manifest.json) | Paired sheets 01, 03, 04, 05 and 06 |
| [Ocean 02 prompt](generated-ocean-02-manifest.json) | Paired sheet 02 |
| [Folk prompts](generated-folk-manifest.json) | Six paired sheets |
| [Peel prompt](generated-peel-manifest.json) | Earlier isolated front |

Each manifest contains the exact prompts and corresponding generated-source/saved-asset records. The later front-background prompt set is linked from [BACKGROUND_ASSETS.md](BACKGROUND_ASSETS.md).
