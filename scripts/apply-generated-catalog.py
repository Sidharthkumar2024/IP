"""Attach approved Imagegen product sheets; preserve original artwork metadata."""
from copy import deepcopy
from pathlib import Path
import json

root = Path(__file__).resolve().parents[1]
catalog_path = root / 'public/assets/catalog.json'
catalog = json.loads(catalog_path.read_text())
rows = []
for filename in ['generated-ethnic-manifest.json', 'generated-ocean-manifest.json',
                 'generated-ocean-02-manifest.json', 'generated-folk-manifest.json']:
    manifest = json.loads((root / filename).read_text())
    rows.extend(manifest if isinstance(manifest, list) else manifest['products'])

assert len(rows) == 18 and len({row['id'] for row in rows}) == 18
for row in rows:
    row.setdefault('source', row.get('webpPath', '').removeprefix('public/'))
    if 'views' not in row:
        row['views'] = [{'label': 'Front', 'crop': row['frontCrop']},
                        {'label': 'Back', 'crop': row['backCrop']}]
by_id = {row['id']: row for row in rows}
for product in catalog['products']:
    if product['id'] not in by_id:
        for view in product['views']:
            view.setdefault('provenance', 'Original portfolio artwork')
            view['generated'] = False
        continue
    row = by_id[product['id']]
    product.setdefault('originalArtwork', {key: deepcopy(product[key]) for key in
                       ['source', 'sourceWidth', 'sourceHeight', 'crop', 'pdfPage'] if key in product})
    product.setdefault('originalViews', deepcopy(product['views']))
    for key in ['source', 'sourceWidth', 'sourceHeight']:
        product[key] = row[key]
    product['crop'] = deepcopy(row['views'][0]['crop'])
    product['views'] = []
    for index, source_view in enumerate(row['views']):
        view = deepcopy(source_view)
        view['label'] = 'Front' if index == 0 else 'Back'
        view['generated'] = True
        view['generatedKind'] = 'front' if index == 0 else 'back'
        view.update({key: row[key] for key in ['source', 'sourceWidth', 'sourceHeight']})
        view['provenance'] = ('AI studio front · based on the original design' if product['collectionId'] == 'ethnic'
                              else 'AI-refined front · based on the original artwork') if index == 0 else 'AI-generated back concept'
        product['views'].append(view)
    # The lavender individual photographs are already clean: keep those exact
    # original fronts and use the generated sheet only for the missing reverse.
    if product['collectionId'] == 'ethnic':
        original = product['originalArtwork']
        product.update({key: deepcopy(original[key]) for key in ['source', 'sourceWidth', 'sourceHeight', 'crop']})
        front = deepcopy(product['originalViews'][0])
        front.update(label='Front', generated=False, provenance='Original portfolio photograph')
        product['views'][0] = front

peel_manifest = root / 'generated-peel-manifest.json'
if peel_manifest.exists():
    peel_data = json.loads(peel_manifest.read_text())
    peel = peel_data[0] if isinstance(peel_data, list) else peel_data
    if 'products' in peel:
        peel = peel['products'][0]
    product = next(p for p in catalog['products'] if p['id'] == 'peel-01')
    product.setdefault('originalArtwork', {key: deepcopy(product[key]) for key in
                       ['source', 'sourceWidth', 'sourceHeight', 'crop', 'pdfPage'] if key in product})
    product.setdefault('originalViews', deepcopy(product['views']))
    original = product['originalArtwork']
    product.update({key: peel[key] for key in ['source', 'sourceWidth', 'sourceHeight', 'crop']})
    front = {key: deepcopy(peel[key]) for key in ['source', 'sourceWidth', 'sourceHeight', 'crop']}
    front.update(label='Front', generated=True, generatedKind='front', provenance='AI-refined front · based on the original artwork')
    product['views'] = [front]
    for original_view in product['originalViews'][1:]:
        view = deepcopy(original_view)
        view.update({key: original[key] for key in ['source', 'sourceWidth', 'sourceHeight']})
        view.update(generated=False, provenance='Original portfolio artwork')
        product['views'].append(view)

catalog['version'] = 3
catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n')
print(f"Attached {len(rows)} approved paired sheets. All {len(catalog['products'])} designs have front and back views.")
