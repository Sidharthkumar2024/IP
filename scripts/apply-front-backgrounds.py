"""Attach approved front-only backdrop edits without changing reverse views."""
from copy import deepcopy
from pathlib import Path
import json

root = Path(__file__).resolve().parents[1]
path = root / 'public/assets/catalog.json'
catalog = json.loads(path.read_text())
rows = []
for filename in ['background-ocean-manifest.json', 'background-folk-manifest.json',
                 'background-motif-peel-manifest.json']:
    manifest = json.loads((root / filename).read_text())
    rows.extend(manifest if isinstance(manifest, list) else manifest['products'])
assert len(rows) == 18 and len({row['id'] for row in rows}) == 18
by_id = {row['id']: row for row in rows}

for product in catalog['products']:
    row = by_id.get(product['id'])
    if row is None:
        continue
    old_default = {key: deepcopy(product[key]) for key in
                   ['source', 'sourceWidth', 'sourceHeight', 'crop', 'pdfPage'] if key in product}
    product.setdefault('originalArtwork', deepcopy(old_default))
    product.setdefault('originalViews', deepcopy(product['views']))
    preserved_views = []
    for view in product['views']:
        resolved = deepcopy(view)
        for key in ['source', 'sourceWidth', 'sourceHeight']:
            resolved.setdefault(key, old_default[key])
        resolved.setdefault('backdropColor', product.get('backdropColor', '#fff'))
        preserved_views.append(resolved)
    product.setdefault('preBackdropFront', deepcopy(preserved_views[0]))
    front = {key: deepcopy(row[key]) for key in
             ['source', 'sourceWidth', 'sourceHeight', 'crop', 'backdropColor']}
    front.update(label='Front', generated=True, generatedKind='front',
                 provenance='AI-refined front with studio backdrop')
    product.update({key: deepcopy(front[key]) for key in
                    ['source', 'sourceWidth', 'sourceHeight', 'crop', 'backdropColor']})
    product['views'] = [front] + preserved_views[1:]

catalog['version'] = 4
path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n')
print(f'Applied {len(rows)} front backdrops; reverse and technical sources preserved.')
