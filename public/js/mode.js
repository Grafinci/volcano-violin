// Day or night. Loaded in <head> before anything is drawn, so the page never flashes the wrong one.
(function () {
  var r = document.documentElement, k = 'vlc-mode', s; try { s = localStorage.getItem(k); } catch (e) { }
  if (s === 'day' || s === 'night') r.dataset.mode = s;
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-mode-btn]'); if (!b) return;
    var set = function () { r.dataset.mode = r.dataset.mode === 'day' ? 'night' : 'day'; try { localStorage.setItem(k, r.dataset.mode); } catch (x) { } };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) return set();
    var q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(set).ready.then(function () { r.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 900, easing: 'cubic-bezier(.3,.7,.2,1)', pseudoElement: '::view-transition-new(root)' }); });
  });
})();
