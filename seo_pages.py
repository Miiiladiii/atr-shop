#!/usr/bin/env python3
"""SEO: from <dir>/state.json + <dir>/index.html (template with <!--SEO-LIST-->), writes static
/p/<id>/index.html product pages, sitemap.xml and the crawlable product list. Usage: seo_pages.py <dir>"""
import json, pathlib, re, sys, html
D = pathlib.Path(sys.argv[1]); ORIGIN = "https://atremashadi.ir"
E = lambda t: html.escape(str(t or ""), quote=True)
st = json.loads((D / "state.json").read_text(encoding="utf-8"))
tpl = (D / "index.html").read_text(encoding="utf-8")
ps = [p for p in st["products"] if p.get("id") and p.get("name")]
SEP = "<!--SEO-LIST-->"
base = re.sub(r"<!--SEO-LIST-->.*?<!--/SEO-LIST-->", SEP, tpl, flags=re.S)
if SEP not in base: sys.exit("no marker")
def fa(n): return f"{int(n):,}".translate(str.maketrans("0123456789,", "۰۱۲۳۴۵۶۷۸۹،"))
def listing(cur=None):
    li = "".join(f'<li><a href="{ORIGIN}/p/{E(p["id"])}/">{E(p["name"])}</a></li>' for p in ps if p["id"] != cur)
    return f'<!--SEO-LIST--><nav class="seo-list wrap" aria-label="فهرست عطرها"><h2>فهرست عطرهای عطر مشدی</h2><ul>{li}</ul></nav><!--/SEO-LIST-->'
home = base.replace(SEP, listing())
ld = {"@context": "https://schema.org", "@graph": [
  {"@type": "WebSite", "@id": ORIGIN + "/#site", "url": ORIGIN + "/", "name": "عطر مشدی", "inLanguage": "fa-IR"},
  {"@type": "OnlineStore", "@id": ORIGIN + "/#store", "name": "عطر مشدی", "url": ORIGIN + "/", "logo": ORIGIN + "/img/hero/h1.webp",
   "image": ORIGIN + "/img/hero/h1.webp", "description": "خرید عطر اورجینال از ۱۵ میل (گرم) با قیمت روز و ارسال به سراسر ایران",
   "areaServed": "IR", "sameAs": ["https://www.instagram.com/atremashadii/"]},
  {"@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": f'{ORIGIN}/p/{p["id"]}/', "name": p["name"]} for i, p in enumerate(ps)]}]}
home = home.replace("</head>", '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace("<", "\\u003c") + "</script>\n</head>", 1)
(D / "index.html").write_text(home, encoding="utf-8")
urls = [ORIGIN + "/"]
for p in ps:
    pid = p["id"]; ml = st["config"].get("minMl", 15)
    gender = {"men": "مردانه", "women": "زنانه", "unisex": "یونیسکس"}.get(p.get("gender"), "")
    bits = [f'خرید {p["name"]}' + (f' از {p["brand"]}' if p.get("brand") else "") + f" از {fa(ml)} میل"]
    if p.get("scent"): bits.append(p["scent"])
    if p.get("pricePerMl"): bits.append(f'قیمت هر میل {fa(p["pricePerMl"])} تومان')
    bits.append("ارسال به سراسر ایران")
    desc = "؛ ".join(bits)[:230]
    title = f'خرید عطر {p["name"]} · عطر مشدی'
    url = f"{ORIGIN}/p/{pid}/"
    img = p.get("image") or ""
    pj = {"@context": "https://schema.org", "@type": "Product", "name": p["name"], "description": desc, "url": url,
          "sku": str(pid), "category": "عطر", "inLanguage": "fa-IR"}
    if p.get("brand"): pj["brand"] = {"@type": "Brand", "name": p["brand"]}
    if img: pj["image"] = img
    if p.get("pricePerMl"):
        pj["offers"] = {"@type": "Offer", "priceCurrency": "IRR", "price": str(int(p["pricePerMl"] * ml * 10)), "url": url,
                        "availability": "https://schema.org/InStock" if p.get("inStock") else "https://schema.org/OutOfStock",
                        "seller": {"@type": "Organization", "name": "عطر مشدی"}}
    crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "عطر مشدی", "item": ORIGIN + "/"},
        {"@type": "ListItem", "position": 2, "name": p["name"], "item": url}]}
    body = f'<article class="seo-prod wrap"><h2>{E(p["name"])}</h2><p>{E(desc)}.</p>'
    for k, lab in (("top", "نت سر"), ("mid", "نت میانی"), ("base", "نت پایه"), ("season", "فصل مناسب")):
        if p.get(k): body += f"<p><b>{lab}:</b> {E(p[k])}</p>"
    if gender: body += f"<p><b>مناسب:</b> {gender}</p>"
    body += '<p><a href="' + ORIGIN + '/">بازگشت به همه عطرها</a></p></article>'
    pg = base.replace(SEP, body + listing(pid))
    pg = re.sub(r'<link rel="canonical"[^>]*>|<meta property="og:[^>]*>|<title>.*?</title>|<meta name="description"[^>]*>|<meta name="twitter:[^>]*>', "", pg, flags=re.S)
    head = (f'<base href="/"><title>{E(title)}</title><meta name="description" content="{E(desc)}"><link rel="canonical" href="{url}">'
            f'<meta property="og:type" content="product"><meta property="og:locale" content="fa_IR"><meta property="og:site_name" content="عطر مشدی">'
            f'<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{url}">'
            + (f'<meta property="og:image" content="{E(img)}">' if img else "")
            + '<script type="application/ld+json">' + json.dumps(pj, ensure_ascii=False).replace("<", "\\u003c") + '</script>'
            + '<script type="application/ld+json">' + json.dumps(crumbs, ensure_ascii=False).replace("<", "\\u003c") + '</script>')
    pg = pg.replace("<head>", "<head>" + head, 1)
    pg = re.sub(r'<script type="application/ld\+json">\{"@context": "https://schema.org", "@graph".*?</script>\n?', "", pg, flags=re.S)
    pg = re.sub(r'<script type="application/ld\+json">\{"@context":\s*"https://schema.org",\s*"@type":\s*"FAQPage".*?</script>\n?', "", pg, flags=re.S)
    d = D / "p" / str(pid); d.mkdir(parents=True, exist_ok=True); (d / "index.html").write_text(pg, encoding="utf-8")
    urls.append(url)
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{u}</loc><changefreq>daily</changefreq></url>" for u in urls) + "</urlset>\n"
(D / "sitemap.xml").write_text(sm, encoding="utf-8")
print("seo pages:", len(ps))
