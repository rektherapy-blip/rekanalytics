// Product and privacy pages: mobile menu and the pilot sign-up form.
(function () {
  var nav = document.getElementById('nav');
  var btn = document.getElementById('menuBtn');
  if (nav && btn) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.querySelectorAll('.links a').forEach(function (a) {
      a.addEventListener('click', function () { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); });
    });
  }

  // Pilot sign-up, sent to the same Formspree form as the homepage contact form.
  var form = document.getElementById('pilot-form');
  if (!form) return;
  var send = document.getElementById('p-send');
  var ok = document.getElementById('fsuccess');
  var err = document.getElementById('p-err');
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    err.classList.remove('show');
    send.textContent = 'Sending…';
    send.disabled = true;
    try {
      var res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } });
      if (!res.ok) throw new Error('not ok');
      send.classList.add('hide');
      ok.classList.add('show');
      ok.focus && ok.setAttribute('tabindex', '-1');
      ok.focus();
    } catch (x) {
      send.textContent = 'Join the pilot';
      send.disabled = false;
      err.classList.add('show');
    }
  });
})();
