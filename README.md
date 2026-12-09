# Star Concrete: Colored & Stamped Concrete 🌟

Website for **Star Concrete** (Ahmad Nijmeh). It's a static site with no build step.

- **Pattern Designer**: customers pick one of 9 stamp patterns, a main colour, a border colour and an antique release colour, and can add a compass medallion and a glossy sealer. A realistic preview is drawn live in the browser, and the finished design is sent as a WhatsApp quote request.
- **Pattern catalog**: European Fan, Decor, Edinburgh Stamp, Mexican, Circle & Compass, Ashlar, Wood Stamp, 10×10 and Cobble Stone.
- **Projects gallery** (European Fan) with a lightbox.
- WhatsApp / call buttons go to **+961 71 004 573**.

To change the WhatsApp number, edit `WHATSAPP` in `js/main.js` and the `wa.me` / `tel:` links in `index.html`.
To add project photos, put them in `assets/img/` and add a `<figure>` to the gallery in `index.html`.

Run locally: `python3 -m http.server 8000`, then open http://localhost:8000
