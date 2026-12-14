// The optional Mac server handles these operations locally. Pages has no POST endpoints.
const useLocalServer = ["localhost", "127.0.0.1"].includes(location.hostname)
  && location.port === "8765" && location.pathname === "/";
const libs = new Map();
const vendorURL = file => new URL("./vendor/" + file, document.baseURI).href;
function library(name) {
  if (!libs.has(name)) libs.set(name, new Promise((resolve,reject)=>{
    const tag = document.createElement("script");
    tag.src = vendorURL(name);
    tag.onload = resolve;
    tag.onerror = () => { libs.delete(name); reject(new Error("Library unavailable")); };
    document.head.append(tag);
  }));
  return libs.get(name);
}
async function barcodes(image) {
  if ("BarcodeDetector" in window) {
    try {
      const results = await new BarcodeDetector().detect(image);
      if (results.length) return results.map(({rawValue,boundingBox:b})=>({
        text:rawValue,code:true,x:(b.x+b.width/2)/image.naturalWidth,y:1-(b.y+b.height/2)/image.naturalHeight
      }));
    } catch {}
  }
  await library("zxing-browser.min.js");
  let result;
  try { result = await new ZXingBrowser.BrowserMultiFormatReader().decodeFromImageElement(image); }
  catch { return []; }
  const points = result.getResultPoints() || [];
  const mean = (key, size) => points.length ? points.reduce((sum,p)=>sum+p[key](),0)/points.length/size : .5;
  return [{text:result.getText(),code:true,x:mean("getX",image.naturalWidth),y:1-mean("getY",image.naturalHeight)}];
}
let engine;
async function readImage(src, mode) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const codes = await barcodes(image);
  if (mode === "code") return codes;
  try {
    await library("tesseract.min.js");
    if (!engine) engine = Tesseract.createWorker(["kor","eng"],1,{
      workerPath:vendorURL("worker.min.js"),workerBlobURL:false,
      corePath:vendorURL("tesseract-core-lstm.wasm.js"),langPath:vendorURL("").slice(0,-1)
    });
    const worker = await engine;
    const {data} = await worker.recognize(image,{}, {blocks:true});
    const hits = [...codes];
    for (const block of data.blocks || []) for (const para of block.paragraphs)
      for (const line of para.lines) {
        const b=line.bbox;
        hits.push({text:line.text.trim(),code:false,x:(b.x0+b.x1)/2/image.naturalWidth,y:1-(b.y0+b.y1)/2/image.naturalHeight});
      }
    return hits;
  } catch (err) {
    engine = null;
    if (codes.length) return codes;
    throw err;
  }
}
// Only request a page the visitor explicitly supplies. Never forward a URL to a proxy.
async function readPublicPage(raw) {
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password) throw Error();
  const page = await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(10000)});
  if (!page.ok) throw Error();
  const html = await page.text();
  const template=document.createElement("template");
  template.innerHTML=html;
  const doc=template.content;
  const meta=key=>doc.querySelector('meta[property="'+key+'"],meta[name="'+key+'"]')?.content;
  let product;
  for (const node of doc.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const values=[JSON.parse(node.textContent)].flat();
      product=values.flatMap(v=>v["@graph"]||v).find(v=>[v["@type"]].flat().includes("Product"));
      if(product)break;
    }catch{}
  }
  const p=product||{}, o=[p.offers].flat()[0]||{};
  const name=p.name||meta("og:title")||doc.querySelector("h1")?.textContent;
  if(!name)throw Error();
  const pic=[p.image].flat()[0]||meta("og:image");
  return {name,desc:p.description||meta("og:description"),brand:p.brand?.name||p.brand,
    type:p.category,size:p.size,code:p.gtin13||p.gtin,seller:url.hostname,
    image:pic?new URL(pic.url||pic,page.url).href:"",price:o.price||meta("product:price:amount"),
    currency:o.priceCurrency||meta("product:price:currency")};
}
