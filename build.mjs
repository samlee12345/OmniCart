import {mkdirSync, copyFileSync} from "node:fs";
const out = "docs/vendor/";
mkdirSync(out, {recursive:true});
function vendor(source, target = source.split("/").pop()) {
  copyFileSync("node_modules/"+source, out+target);
}
for (const file of ["tesseract.min.js","worker.min.js"]) {
  vendor("tesseract.js/dist/"+file);
  vendor("tesseract.js/dist/"+file+".LICENSE.txt");
}
vendor("tesseract.js-core/tesseract-core-lstm.wasm.js");
for (const lang of ["kor","eng"]) vendor("@tesseract.js-data/"+lang+"/4.0.0_best_int/"+lang+".traineddata.gz");
vendor("@zxing/browser/umd/zxing-browser.min.js");
vendor("tesseract.js/LICENSE.md","Tesseract-LICENSE.md");
vendor("tesseract.js-core/LICENSE","TesseractCore-LICENSE.txt");
for (const lib of ["browser","library"]) vendor("@zxing/"+lib+"/LICENSE","ZXing-"+lib+"-LICENSE.txt");
