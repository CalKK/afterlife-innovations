"""Bundle the site into one self-contained HTML file (CSS, JS and images inlined).

Usage (from the repository root):  python3 scripts/build-preview.py
Writes afterlife-preview-single-file.html, which is git-ignored.
"""
import base64, re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text()
html = html.replace('<link rel="stylesheet" href="styles.css" />', '<style>' + (root / 'styles.css').read_text() + '</style>')
for js in re.findall(r'<script src="([^"]+)"></script>', html):
    code = (root / js).read_text().replace('</script', '<\\/script')
    html = html.replace(f'<script src="{js}"></script>', f'<script>{code}</script>')
mime = {'png': 'png', 'jpg': 'jpeg', 'svg': 'svg+xml'}
for img in sorted(set(re.findall(r'assets/[\w/\-.]+\.(?:png|jpg|svg)', html)), key=len, reverse=True):
    data = base64.b64encode((root / img).read_bytes()).decode()
    html = html.replace(img, f'data:image/{mime[img.rsplit(".", 1)[1]]};base64,{data}')
(root / 'afterlife-preview-single-file.html').write_text(html)
print('Wrote afterlife-preview-single-file.html')
