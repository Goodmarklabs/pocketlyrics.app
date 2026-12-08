// Samsung Internet's dark mode darkens every photo on a page by about 30%, and plain background
// colours too, even on sites with their own dark theme, and nothing in CSS can stop it. It leaves
// <canvas> alone, so once each phone screenshot has loaded the whole screen (the cream strip at the
// top and the screenshot under it) is redrawn on one canvas that looks exactly like the original,
// and the <img> is hidden. Without JavaScript the <img> and the CSS strip simply stay, as before.
(function () {
  // The hero's two phones share the song screenshot's shape (see .hero-phones in site.css): a
  // shorter screenshot sits at the bottom of that box, with the cream screen colour above it.
  var HERO_SHAPE = 844 / 390;
  // The strip above the screenshot: .phone picture's padding-top, a share of the screen's width.
  var STRIP = 0.12;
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
      var screen = img.parentNode;
      // The strip's colour (cream, or grey on a dimmed phone), read before the canvas takes over.
      var fill = getComputedStyle(screen).backgroundColor;
      var item = { img: img, full: full, canvas: canvas, fill: fill, radius: -1 };
      if (!draw(item)) return;
      screen.insertBefore(canvas, img.nextSibling);
      img.style.display = 'none';
      screen.classList.add('drawn');
      drawn.push(item);
    };
    full.src = img.currentSrc || img.src;
  }

  // The screen's corners are rounded by the phone frame. A canvas inside a rotated, rounded frame
  // isn't always clipped to it (Samsung Internet), so the canvas rounds its own corners.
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
    // The page lays the screenshot out by its width and height attributes (the hero by its box), so
    // the canvas takes the same shape, or it would sit a pixel off.
    var aw = parseFloat(item.img.getAttribute('width'));
    var ah = parseFloat(item.img.getAttribute('height'));
    var shape = hero ? HERO_SHAPE : (aw && ah ? ah / aw : h / w);
    var cw = w;
    var strip = w * STRIP;
    var ch = Math.round(strip + w * shape);
    var shotH = ch - strip;
    var radius = cornerRadius(item, cw);
    if (canvas.width === cw && canvas.height === ch && radius === item.radius) return true;
    item.radius = radius;
    canvas.width = cw;
    canvas.height = ch;
    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    if (radius > 0) {
      ctx.beginPath();
      ctx.moveTo(radius, 0);
      ctx.arcTo(cw, 0, cw, radius, radius);
      ctx.arcTo(cw, ch, cw - radius, ch, radius);
      ctx.arcTo(0, ch, 0, ch - radius, radius);
      ctx.arcTo(0, 0, radius, 0, radius);
      ctx.closePath();
      ctx.clip();
    }
    ctx.fillStyle = item.fill;
    ctx.fillRect(0, 0, cw, ch);
    // Under the strip: like object-fit: contain at the bottom (the hero), or the image's own shape.
    var scale = Math.min(cw / w, shotH / h);
    var dw = hero ? w * scale : cw;
    var dh = hero ? h * scale : shotH;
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
