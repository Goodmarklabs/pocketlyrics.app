// Samsung Internet's dark mode darkens every photo on a page by about 30%, even on sites with their
// own dark theme, and nothing in CSS can stop it. It leaves <canvas> alone, so once each phone
// screenshot has loaded it is redrawn on a canvas of the same size, and the <img> is hidden.
// Without JavaScript the <img> simply stays, as before.
(function () {
  // The hero's two phones share the song screenshot's shape (see .hero-phones in site.css): a
  // shorter screenshot fills that box from the top, scaled up and trimmed equally at the sides.
  var HERO_SHAPE = 844 / 390;

  function redraw(img) {
    if (!img.naturalWidth || img.getAttribute('data-canvas')) return;
    img.setAttribute('data-canvas', '1');
    // naturalWidth of a srcset image is scaled by its density (a 780 px file reads as 270 at 2x
    // with sizes="270px"), so the chosen file is loaded again, from the cache, for its real pixels.
    var full = new Image();
    full.onload = function () { draw(img, full); };
    full.src = img.currentSrc || img.src;
  }

  function draw(img, full) {
    var w = full.naturalWidth;
    var h = full.naturalHeight;
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!w || !h || !ctx) return;
    var shape = img.closest && img.closest('.hero-phones') ? HERO_SHAPE : h / w;
    canvas.width = w;
    canvas.height = Math.round(w * shape);
    var scale = Math.max(canvas.width / w, canvas.height / h);
    var dw = w * scale;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(full, (canvas.width - dw) / 2, 0, dw, h * scale);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', img.alt);
    img.parentNode.insertBefore(canvas, img.nextSibling);
    img.style.display = 'none';
  }

  var imgs = document.querySelectorAll('.phone img');
  for (var i = 0; i < imgs.length; i++) {
    var img = imgs[i];
    if (img.complete && img.naturalWidth) redraw(img);
    else img.addEventListener('load', function (e) { redraw(e.target); });
  }
})();
