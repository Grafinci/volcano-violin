// Day or night. Loaded in <head> before anything is drawn, so the page never flashes the wrong one.
(function () {
  var r = document.documentElement, k = 'vlc-mode', s; try { s = localStorage.getItem(k); } catch (e) { }
  if (s === 'day' || s === 'night') r.dataset.mode = s;
  // New Year: keep the door shut from the first paint, so the page does not flash before the ribbon.
  var m = document.querySelector('meta[name=vlc-season]'); if (m) try {
    var S = JSON.parse(m.content), q = new URLSearchParams(location.search), live = q.has('open') || !S.until || new Date() < new Date(S.until + 'T23:59:59'), nav = (performance.getEntriesByType('navigation')[0] || {}).type;
    // Every time someone opens the site; not when they are already inside (a link from another page of ours, or the back button).
    var seen = nav !== 'reload' && (nav === 'back_forward' || document.referrer.indexOf(location.origin + '/') === 0);
    window.VLC_SEASON = live ? S : {};
    if (live && S.ribbon && !q.has('preview') && !location.hash && (q.has('open') || !seen) && !matchMedia('(prefers-reduced-motion:reduce)').matches) { r.classList.add('shut'); setTimeout(function () { if (!window.VLC_GATE) r.classList.remove('shut'); }, 4000); }
  } catch (e) { }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-mode-btn]'); if (!b) return;
    var set = function () { r.dataset.mode = r.dataset.mode === 'day' ? 'night' : 'day'; try { localStorage.setItem(k, r.dataset.mode); } catch (x) { } };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) return set();
    var q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(set).ready.then(function () { r.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 900, easing: 'cubic-bezier(.3,.7,.2,1)', pseudoElement: '::view-transition-new(root)' }); });
  });
})();
