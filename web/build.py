# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Noel Chan
"""Build web/dist/index.html: one self-contained, offline page.

Inlines the Solve script, the nerdamer algebra library and the fonts into
src/index.html, so the result needs no network access. Run `npm ci` first.
"""
import base64
import html
from html.parser import HTMLParser
import hashlib
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
NM = os.path.join(HERE, 'node_modules')


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


class _Blocks(HTMLParser):
    """Collects the raw text of every <script> and <style> element, in page order."""
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.blocks, self.cur = [], None

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style'):
            self.cur = [tag, attrs, []]

    def handle_data(self, data):
        if self.cur is not None:
            self.cur[2].append(data)

    def handle_endtag(self, tag):
        if self.cur is not None and tag == self.cur[0]:
            self.blocks.append((self.cur[0], self.cur[1], ''.join(self.cur[2])))
            self.cur = None


def inline_blocks(page):
    """Script and style contents for the CSP hashes. Uses an HTML parser rather than regular expressions:
    GitHub code scanning flags tag-matching regexes ("Bad HTML filtering regexp")."""
    p = _Blocks()
    p.feed(page)
    p.close()
    return p.blocks


class _Loads(HTMLParser):
    """Collects every address the page would load by itself: the src of any element and the href of <link>.
    Ordinary links (<a href>) only open when tapped, so they don't count."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.urls = []

    def handle_starttag(self, tag, attrs):
        self.urls += [v or '' for k, v in attrs if k in ('src', 'srcset', 'poster', 'data') or (k == 'href' and tag in ('link', 'base'))]


def external_loads(page):
    """Addresses outside the page itself, in its elements or its style sheets."""
    p = _Loads()
    p.feed(page)
    p.close()
    found = [u for u in p.urls if not u.startswith('data:')]
    for tag, _, text in inline_blocks(page):
        if tag == 'style':
            found += [u for u in re.findall(r'url\(\s*["\']?([^"\')]+)', text) if not u.startswith('data:')]
            found += re.findall(r'@import[^;]*', text)
    return found


def font_face(family, pkg, subset, weight, style, unicode_range=''):
    path = os.path.join(NM, '@fontsource', pkg, 'files', f'{pkg}-{subset}-{weight}-{style}.woff2')
    with open(path, 'rb') as f:
        data = base64.b64encode(f.read()).decode()
    rng = f'unicode-range:{unicode_range};' if unicode_range else ''
    return (f'@font-face{{font-family:"{family}";font-style:{style};font-weight:{weight};'
            f'font-display:swap;src:url(data:font/woff2;base64,{data}) format("woff2");{rng}}}\n')


def main():
    page = read(HERE, 'src', 'index.html')
    solve = read(HERE, 'src', 'solve.js')
    lib = read(NM, 'nerdamer', 'all.min.js')
    solve = solve.replace(
        'The algebra library did not load, so symbolic results are unavailable. '
        'Check the connection and reload. Matrix and Geometry still work.',
        'The built-in algebra library failed to start, so symbolic results are unavailable. '
        'Matrix and Geometry still work.')
    for name, code in (('solve.js', solve), ('nerdamer', lib)):
        if '</script' in code.lower():
            sys.exit(f'{name} contains </script and cannot be inlined')

    tags = ('<script src="https://cdn.jsdelivr.net/npm/nerdamer@1.1.13/all.min.js"></script>\n'
            '<script src="solve.js"></script>')
    if page.count(tags) != 1:
        sys.exit('script tags for nerdamer and solve.js not found in src/index.html')
    if not lib.startswith('var nerdamer='):
        sys.exit('nerdamer bundle no longer starts with "var nerdamer=": check the lazy-load wrapper')
    # Wrapped in a function so the browser only pre-parses it at start-up; solve.js runs it on first use.
    lib = 'window.__loadNerdamer=function(){\n' + lib + '\n;return nerdamer;};'
    page = page.replace(tags, '<script>\n' + lib + '\n</script>\n<script>\n' + solve + '\n</script>')

    # The web fonts used while editing src/index.html; the built page carries its own copies.
    page = ''.join(ln for ln in page.splitlines(keepends=True) if not (ln.startswith('<link ') and 'https://fonts.g' in ln))
    greek = 'U+0370-03FF'
    css = ''.join([
        font_face('STIX Two Text', 'stix-two-text', 'latin', 400, 'normal'),
        font_face('STIX Two Text', 'stix-two-text', 'latin', 400, 'italic'),
        font_face('STIX Two Text', 'stix-two-text', 'latin', 600, 'normal'),
        font_face('STIX Two Text', 'stix-two-text', 'greek', 400, 'normal', greek),
        font_face('STIX Two Text', 'stix-two-text', 'greek', 400, 'italic', greek),
        font_face('STIX Two Text', 'stix-two-text', 'greek', 600, 'normal', greek),
        font_face('IBM Plex Sans', 'ibm-plex-sans', 'latin', 400, 'normal'),
        font_face('IBM Plex Sans', 'ibm-plex-sans', 'latin', 500, 'normal'),
        font_face('IBM Plex Sans', 'ibm-plex-sans', 'latin', 600, 'normal'),
    ])
    page = page.replace('<style>\n', '<style>\n' + css, 1)

    # Licence texts for the About tab, so every copy carries them (GPL-3.0 section 4 and 6, MIT, OFL, Apache-2.0, BSD, Zlib, MPL-2.0, Unicode-3.0).
    root = os.path.dirname(HERE)
    version = read(root, 'VERSION').strip()
    # The MPL-2.0 and Unicode-3.0 texts (Rust crates in the Windows app) go at the end of the notices.
    extra = ''.join(f'\n\n---------- licenses/{n} ----------\n\n' + read(root, 'licenses', n)
                    for n in ('MPL-2.0.txt', 'Unicode-3.0.txt'))
    texts = {'lic-gpl': read(root, 'LICENSE'), 'lic-3p': read(root, 'THIRD-PARTY-NOTICES.md') + extra,
             'lic-apache': read(root, 'licenses', 'Apache-2.0.txt'), 'lic-mit': read(root, 'licenses', 'MIT.txt')}
    tpl = ''.join(f'<template id="{k}">{html.escape(v, quote=False)}</template>\n' for k, v in texts.items())
    # At the very end of the body: they are only read when the About tab opens, so they must not hold up
    # parsing of the scripts above them (measured: about 35 ms later start-up on a slow phone otherwise).
    if page.count('</body>') != 1:
        sys.exit('</body> not found once')
    page = page.replace('</body>', tpl + '</body>', 1)
    if page.count('__APP_VERSION__') < 1:
        sys.exit('__APP_VERSION__ placeholder not found')
    page = page.replace('__APP_VERSION__', version)

    outside = external_loads(page)
    if outside:
        sys.exit('the page would still load something from outside itself: ' + ', '.join(u[:120] for u in outside))

    # Content Security Policy: only this page's own inline scripts and styles may run (matched by hash), and it may
    # not load or send anything. The Windows (WebView2), Android and offline copies all use this file. 'self' for the
    # manifest, icons and service worker is only used on the website (the page registers them there and nowhere else).
    def sha(text):
        return "'sha256-" + base64.b64encode(hashlib.sha256(text.encode('utf-8')).digest()).decode() + "'"
    blocks = inline_blocks(page)
    if any(tag == 'script' and attrs not in ([], [('id', 'engine')]) for tag, attrs, _ in blocks):
        sys.exit('a <script> tag with attributes would not be covered by the CSP hashes')
    scripts = [sha(t) for tag, attrs, t in blocks if tag == 'script' and not attrs]
    scripts += [sha(t) for tag, attrs, t in blocks if tag == 'script' and attrs]
    styles = [sha(t) for tag, attrs, t in blocks if tag == 'style']
    csp = ("default-src 'none'; script-src " + ' '.join(scripts) + "; style-src " + ' '.join(styles) +
           "; font-src data:; img-src 'self' data:; manifest-src 'self'; worker-src 'self'; connect-src ipc: http://ipc.localhost; base-uri 'none'; form-action 'none'")
    meta = '<meta http-equiv="Content-Security-Policy" content="' + csp + '">\n'
    if page.count('<meta charset="utf-8">\n') != 1:
        sys.exit('<meta charset="utf-8"> not found once in the page head')
    page = page.replace('<meta charset="utf-8">\n', '<meta charset="utf-8">\n' + meta, 1)

    os.makedirs(os.path.join(HERE, 'dist'), exist_ok=True)
    out = os.path.join(HERE, 'dist', 'index.html')
    with open(out, 'w', encoding='utf-8') as f:
        f.write(page)
    print(f'wrote {out} ({len(page) // 1024} KB)')


if __name__ == '__main__':
    main()
