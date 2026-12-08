// Samsung Internet's dark mode darkens every photo on a page by about 30%, even on sites with their
// own dark theme, and nothing in CSS can stop it. It leaves <canvas> alone, so once each phone
// screenshot has loaded it is redrawn on a canvas that looks exactly like the <img>, and the <img>
// is hidden. Without JavaScript the <img> simply stays, as before.
(function () {
  // The hero's two phones share the song screenshot's shape (see .hero-phones in site.css): a
  // shorter screenshot sits at the bottom of that box, with the cream screen colour above it.
  var HERO_SHAPE = 844 / 390;
  var drawn = [];

  function redraw(img) {
    if (!img.naturalWidth || img.getAttribute('data-canvas')) return;
    img.setAttribute('data-canvas', '1');
    // naturalWidth of a srcset image is scaled by its density (a 780 px file reads as 270 at 2x
    // with sizes="270px"), so the chosen file is loaded again, from the cache, for its real pixels.
    var full = new Image();
    full.onload = function () {
      var canvas = document.createElement('canvas');
      if (!canvas.getContext || !canvas.getContext('2d')) return;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', img.alt);
      var item = { img: img, full: full, canvas: canvas, radius: -1 };
      if (!draw(item)) return;
      img.parentNode.insertBefore(canvas, img.nextSibling);
      img.style.display = 'none';
      drawn.push(item);
    };
    full.src = img.currentSrc || img.src;
  }

  // The screen's bottom corners are rounded by the phone frame. A canvas inside a rotated, rounded
  // frame isn't always clipped to it (Samsung Internet), so the canvas rounds its own corners.
  function cornerRadius(item, width) {
    var screen = item.img.parentNode;
    var cssWidth = screen.clientWidth;
    if (!cssWidth) return 0;
    var r = parseFloat(getComputedStyle(screen).borderBottomLeftRadius) || 0;
    return Math.round(r * width / cssWidth);
  }

  function draw(item) {
    var full = item.full;
    var canvas = item.canvas;
    var w = full.naturalWidth;
    var h = full.naturalHeight;
    var ctx = canvas.getContext('2d');
    if (!w || !h || !ctx) return false;
    var hero = item.img.closest && item.img.closest('.hero-phones');
    var cw = w;
    var ch = hero ? Math.round(w * HERO_SHAPE) : h;
    var radius = cornerRadius(item, cw);
    if (canvas.width === cw && canvas.height === ch && radius === item.radius) return true;
    item.radius = radius;
    canvas.width = cw;
    canvas.height = ch;
    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    if (radius > 0) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cw, 0);
      ctx.lineTo(cw, ch - radius);
      ctx.arcTo(cw, ch, cw - radius, ch, radius);
      ctx.lineTo(radius, ch);
      ctx.arcTo(0, ch, 0, ch - radius, radius);
      ctx.closePath();
      ctx.clip();
    }
    // Like object-fit: contain at the bottom (the hero), or the image's own shape everywhere else.
    var scale = Math.min(cw / w, ch / h);
    var dw = w * scale;
    var dh = h * scale;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(full, (cw - dw) / 2, ch - dh, dw, dh);
    ctx.restore();
    return true;
  }

  // The frame's corner size changes with the window (smaller phones on small screens).
  var timer;
  window.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { for (var i = 0; i < drawn.length; i++) draw(drawn[i]); }, 150);
  });

  var imgs = document.querySelectorAll('.phone img');
  for (var i = 0; i < imgs.length; i++) {
    var img = imgs[i];
    if (img.complete && img.naturalWidth) redraw(img);
    else img.addEventListener('load', function (e) { redraw(e.target); });
  }
})();
