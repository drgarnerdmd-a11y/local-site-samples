/* PREVIEW ONLY: stops every form on this preview copy from sending a real lead. Not part of the production files. */
(function () {
  window.addEventListener('submit', function (e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    var f = e.target;
    var s = f.querySelector && f.querySelector('.form-status');
    if (s) { s.textContent = 'Preview only: this form is disabled and nothing was sent.'; }
  }, true);
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('form').forEach(function (f) {
      f.setAttribute('action', '#');
      f.removeAttribute('data-thankyou');
      f.querySelectorAll('button[type=submit], input[type=submit], button:not([type])').forEach(function (b) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); });
    });
  });
})();
