# Omni Cart

[Try the interactive demo](https://samlee12345.github.io/OmniCart/?demo) · [Open a board that saves in your browser](https://samlee12345.github.io/OmniCart/)

Omni Cart helps you keep track of ranked alternatives when shopping across stores. Buying a backup can cover a request while you keep looking for a better choice.

## Try the Korea trip

1. Susan’s third choice is already purchased. Her first and second choices are still on the list.
2. Open **Filters**, check **Groups with no purchases**, and tap **Apply filters**. Only Mom’s group remains.
3. Check **Oat Milk Cleanser** and choose **Bought, finish group**.
4. Open **Purchased**. Both purchases are recorded, but only Mom’s group is finished.

Reload the interactive demo to start over. The sample products and prices are fictional. The regular board stores your changes in this browser on this device.

## How it runs

GitHub Pages serves the files in `docs/`. The site loads English and Korean text recognition and barcode tools on demand. It processes images in the browser. Recognition can miss packaging, so check each suggested match. Barcodes require a matching code on a saved product. Camera access is optional.

Reading a URL depends on the retailer allowing browser requests. If a site blocks the request, use a screenshot or enter details manually. The product link and remotely hosted product images contact the relevant sites.

## Local development

To preview the static site, run `python3 -m http.server 8000 --directory docs` and open [the local demo](http://localhost:8000/?demo). The browser libraries are already bundled. To regenerate them from the lockfile, run `npm ci --ignore-scripts` and then `npm run build`.

On macOS, an optional local server uses Apple Vision and a Python product importer. With Python 3 and the Swift command line tools installed, run the following in the project folder.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 server.py
```

Open [the Mac version](http://127.0.0.1:8765/). This server listens on the local computer only.

## Credits

The browser build uses Tesseract.js, Tesseract.js Core, English and Korean language data, and ZXing Browser. See [bundled notices](docs/vendor/) and [dependency versions](package-lock.json).
