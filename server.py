from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit,urljoin
from pathlib import Path
import re,json,ipaddress,socket,subprocess,urllib3,ssl
from bs4 import BeautifulSoup
root=Path(__file__).resolve().parent
vision=Path.home()/'Library/Caches/OmniCart/scan'
vision.parent.mkdir(parents=True,exist_ok=True)
if not vision.exists() or vision.stat().st_mtime<(root/'scan.swift').stat().st_mtime:
    subprocess.run(['swiftc',str(root/'scan.swift'),'-o',str(vision)],check=True)
def fetch(url):
    for _ in range(5):
        u=urlsplit(url)
        if u.scheme!='https' or u.port not in (None,443) or not u.hostname or u.username or '\\' in url: raise ValueError()
        host=u.hostname.encode('idna').decode()
        ips=[i[4][0] for i in socket.getaddrinfo(host,443,type=socket.SOCK_STREAM)]
        if not all(ipaddress.ip_address(i).is_global and not ipaddress.ip_address(i).is_multicast for i in ips): raise ValueError()
        with urllib3.HTTPSConnectionPool(ips[0],port=443,server_hostname=host,assert_hostname=host,ssl_context=ssl.create_default_context()) as pool:
            r=pool.urlopen('GET',(u.path or '/')+('?'+u.query if u.query else ''),headers={'Host':host,'User-Agent':'Mozilla/5.0 (compatible; OmniCart/1.0)','Accept-Encoding':'identity'},redirect=False,retries=False,timeout=7,preload_content=False)
            if r.status in [301,302,303,307,308]:
                url=urljoin(url,r.headers['Location'])
                continue
            if r.status!=200: raise ValueError()
            return url,r.read(3000000)
    raise ValueError()
def product(url):
    url,raw=fetch(url)
    soup=BeautifulSoup(raw,'html.parser')
    meta={m.get('property') or m.get('name'):m.get('content') for m in soup.find_all('meta')}
    def walk(o):
        if isinstance(o,list):
            for n in o: yield from walk(n)
        elif isinstance(o,dict):
            if 'Product' in str(o.get('@type','')): yield o
            for n in o.values(): yield from walk(n)
    p={}
    for el in soup.find_all('script',type='application/ld+json'):
        try: p=next(walk(json.loads(el.string)))
        except Exception: continue
        break
    def first(x): return x[0] if isinstance(x,list) and x else x
    offer=first(p.get('offers')) or {}
    if not isinstance(offer,dict): offer={}
    brand=first(p.get('brand'))
    image=first(p.get('image')) or meta.get('og:image')
    if isinstance(image,dict): image=image.get('url')
    def content(selector,attr='content'):
        node=soup.select_one(selector)
        return (node.get(attr) or node.get_text(' ',strip=True)) if node else None
    price=offer.get('price') or meta.get('product:price:amount') or content('[itemprop=price], .product_main .price_color, .product-price')
    currency=offer.get('priceCurrency') or meta.get('product:price:currency') or content('[itemprop=priceCurrency]')
    if isinstance(price,str):
        if not currency:
            currency=next((cur for sign,cur in [('£','GBP'),('₩','KRW'),('€','EUR')] if sign in price),None)
        value=re.search(r'[0-9]+(?:,[0-9]{3})*(?:[.][0-9]+)?',price)
        price=value.group().replace(',','') if value else None
    image=image or content('img[itemprop=image], .product_gallery img, .item.active img','src')
    return dict(name=p.get('name') or meta.get('og:title') or content('h1') or content('title'),
                brand=brand.get('name') if isinstance(brand,dict) else brand,desc=p.get('description') or meta.get('og:description') or content('[itemprop=description], #product_description + p'),
                type=p.get('category'),size=p.get('size'),image=urljoin(url,image) if isinstance(image,str) else '',price=price,currency=currency,
                code=p.get('gtin13') or p.get('gtin') or p.get('gtin12'),seller=urlsplit(url).hostname)
class Handler(BaseHTTPRequestHandler):
    def send(self,body,mime='application/json',status=200):
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        name=self.path.split('?')[0]
        if name=='/': name='/index.html'
        types={'/study.js':'text/javascript','/browser.js':'text/javascript','/review.css':'text/css','/index.html':'text/html','/app.js':'text/javascript','/style.css':'text/css'}
        if name not in types: return self.send_error(404)
        self.send((root/'docs'/name[1:]).read_bytes(),types[name]+'; charset=utf-8')
    def do_POST(self):
        if self.headers.get('Host') not in ('localhost:8765','127.0.0.1:8765') or self.headers.get('X-Omni')!='1': return self.send_error(403)
        try:
            n=int(self.headers['Content-Length'])
            if not 0<n<=6000000: raise ValueError()
            raw=self.rfile.read(n)
            if self.path=='/scan':
                out=subprocess.run([str(vision)],input=raw,capture_output=True,timeout=30,check=True).stdout
            elif self.path=='/product': out=json.dumps(product(raw.decode())).encode()
            else: return self.send_error(404)
        except Exception: return self.send(b'{}',status=422)
        self.send(out)
if __name__=='__main__':
    ThreadingHTTPServer(('127.0.0.1',8765),Handler).serve_forever()
