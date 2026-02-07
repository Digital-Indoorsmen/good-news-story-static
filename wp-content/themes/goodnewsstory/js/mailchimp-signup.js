(function () {
  'use strict';

  var MAILCHIMP_POST_JSON =
    'https://gracestoryteam.us1.list-manage.com/subscribe/post-json?u=7fcc5181bcfbd18006bcf067b&id=2262ed5d64&f_id=0006c7e4f0';
  var MAILCHIMP_HONEYPOT = 'b_7fcc5181bcfbd18006bcf067b_2262ed5d64';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function ensureStyles() {
    if (document.getElementById('gns-mailchimp-signup-style')) {
      return;
    }

    var style = document.createElement('style');
    style.id = 'gns-mailchimp-signup-style';
    style.textContent =
      '.gns-mailchimp-signup{width:100%;max-width:700px;margin:0 auto;}' +
      '.gns-mailchimp-description{margin:0 0 10px;}' +
      '.gns-mailchimp-form{display:flex;align-items:center;gap:10px;}' +
      '.gns-mailchimp-field{flex:1 1 auto;}' +
      '.gns-mailchimp-field input[type=\"email\"]{width:100%;height:42px;border:1px solid #d7d7d7;border-radius:4px;padding:8px 12px;font-family:\"Jost\",\"Montserrat\",sans-serif;font-size:14px;}' +
      '.gns-mailchimp-submit{flex:0 0 auto;margin-top:0;background:#3C3D3F;color:#fff;border:1px solid #3C3D3F;border-radius:4px;box-shadow:0 4px 6px rgba(50,50,93,.11),0 1px 3px rgba(0,0,0,.08);cursor:pointer;}' +
      '.gns-mailchimp-submit:hover,.gns-mailchimp-submit:focus{background:#414141;color:#fff;border-color:#414141;}' +
      '.gns-mailchimp-submit[disabled]{opacity:.7;cursor:not-allowed;}' +
      '.gns-mailchimp-message{margin:10px 0 0;font-size:14px;line-height:1.4;}' +
      '.gns-mailchimp-message.is-error{color:#a51e1e;}' +
      '.gns-mailchimp-message.is-success{color:#2f5e45;}' +
      '.gns-mailchimp-trap{position:absolute;left:-5000px;}' +
      '@media (max-width:768px){.gns-mailchimp-form{flex-direction:column;align-items:stretch;}.gns-mailchimp-submit{width:100%;}}';
    document.head.appendChild(style);
  }

  function jsonp(url, callbackName, onDone) {
    var script = document.createElement('script');
    var done = false;

    function cleanup() {
      if (done) {
        return;
      }
      done = true;
      try {
        delete window[callbackName];
      } catch (err) {
        window[callbackName] = undefined;
      }
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    }

    window[callbackName] = function (data) {
      cleanup();
      onDone(null, data);
    };

    script.onerror = function () {
      cleanup();
      onDone(new Error('Network error'));
    };
    script.src = url + '&c=' + encodeURIComponent(callbackName);
    document.body.appendChild(script);

    setTimeout(function () {
      if (!done) {
        cleanup();
        onDone(new Error('Request timed out'));
      }
    }, 12000);
  }

  function renderSignup(container) {
    var placeholder = container.getAttribute('data-mailchimp-placeholder') || 'Email Address';
    var description = container.getAttribute('data-mailchimp-description') || '';
    var inputId = container.getAttribute('data-mailchimp-input-id') || 'gns-mailchimp-email';

    var descriptionHtml = description
      ? '<p class="gns-mailchimp-description">' + description + '</p>'
      : '';

    container.innerHTML =
      descriptionHtml +
      '<form class="gns-mailchimp-form" action="https://gracestoryteam.us1.list-manage.com/subscribe/post?u=7fcc5181bcfbd18006bcf067b&amp;id=2262ed5d64&amp;f_id=0006c7e4f0" method="post" target="_blank" novalidate>' +
      '  <label class="gns-mailchimp-field" for="' + inputId + '">' +
      '    <span class="screen-reader-text">Email Address</span>' +
      '    <input id="' + inputId + '" name="EMAIL" type="email" placeholder="' + placeholder + '" required>' +
      '  </label>' +
      '  <div aria-hidden="true" class="gns-mailchimp-trap">' +
      '    <input type="text" name="' + MAILCHIMP_HONEYPOT + '" tabindex="-1" value="">' +
      '  </div>' +
      '  <button type="submit" class="btn btn-primary gns-mailchimp-submit">Update me!</button>' +
      '</form>' +
      '<p class="gns-mailchimp-message" aria-live="polite"></p>';

    var form = container.querySelector('form');
    var message = container.querySelector('.gns-mailchimp-message');
    var submit = container.querySelector('.gns-mailchimp-submit');

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      message.textContent = '';
      message.className = 'gns-mailchimp-message';

      var emailInput = form.querySelector('input[name="EMAIL"]');
      var trapInput = form.querySelector('input[name="' + MAILCHIMP_HONEYPOT + '"]');
      var email = emailInput ? emailInput.value.trim() : '';
      var trap = trapInput ? trapInput.value : '';

      if (!email) {
        message.textContent = 'Please enter your email address.';
        message.classList.add('is-error');
        return;
      }

      submit.disabled = true;
      var callbackName = 'gnsMailchimpCb_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      var url =
        MAILCHIMP_POST_JSON +
        '&EMAIL=' +
        encodeURIComponent(email) +
        '&' +
        encodeURIComponent(MAILCHIMP_HONEYPOT) +
        '=' +
        encodeURIComponent(trap);

      jsonp(url, callbackName, function (err, data) {
        submit.disabled = false;

        if (err || !data) {
          message.textContent = 'Signup failed. Please try again in a moment.';
          message.classList.add('is-error');
          return;
        }

        if (data.result === 'success') {
          message.innerHTML = 'Thank you. Check your email to finish opting into the newsletter.';
          message.classList.add('is-success');
          form.reset();
          return;
        }

        message.innerHTML = escapeHtml(data.msg || 'Signup failed. Please try again.');
        message.classList.add('is-error');
      });
    });
  }

  function init() {
    ensureStyles();
    var nodes = document.querySelectorAll('.gns-mailchimp-signup');
    for (var i = 0; i < nodes.length; i += 1) {
      renderSignup(nodes[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
