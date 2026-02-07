(function () {
  'use strict';

  function rewriteIframe(iframe) {
    if (!iframe || !iframe.src) {
      return;
    }

    var src = iframe.src;
    if (src.indexOf('youtube-nocookie.com') !== -1) {
      return;
    }

    if (src.indexOf('youtube.com/embed/') !== -1 || src.indexOf('youtube.com/watch') !== -1 || src.indexOf('youtu.be/') !== -1) {
      iframe.src = src
        .replace('://www.youtube.com/', '://www.youtube-nocookie.com/')
        .replace('://youtube.com/', '://www.youtube-nocookie.com/')
        .replace('://youtu.be/', '://www.youtube-nocookie.com/embed/')
        .replace('://www.youtu.be/', '://www.youtube-nocookie.com/embed/');
    }
  }

  function rewriteAll() {
    var iframes = document.querySelectorAll('iframe[src*="youtube.com"], iframe[src*="youtu.be"], iframe[src*="youtube-nocookie.com"]');
    for (var i = 0; i < iframes.length; i += 1) {
      rewriteIframe(iframes[i]);
    }
  }

  function rewriteInternalAnchor(anchor) {
    if (!anchor || !anchor.getAttribute) {
      return;
    }

    var href = anchor.getAttribute('href');
    if (!href) {
      return;
    }

    if (/^(mailto:|tel:|javascript:|#)/i.test(href)) {
      return;
    }

    var normalized = href
      .replace(/^https?:\/\/(www\.)?thegoodnewsstory\.com/i, '')
      .replace(/^\/\/(www\.)?thegoodnewsstory\.com/i, '');

    if (normalized !== href) {
      anchor.setAttribute('href', normalized || '/');
    }
  }

  function rewriteInternalLinks() {
    var links = document.querySelectorAll('a[href]');
    for (var i = 0; i < links.length; i += 1) {
      rewriteInternalAnchor(links[i]);
    }
  }

  function forceLogoLinksToRoot() {
    var logoLinks = document.querySelectorAll('.wpbf-logo a, .wpbf-mobile-logo a');
    for (var i = 0; i < logoLinks.length; i += 1) {
      if (logoLinks[i].getAttribute('href') !== '/') {
        logoLinks[i].setAttribute('href', '/');
      }
    }
  }

  function updateFooterCopyrightYear() {
    var currentYear = String(new Date().getFullYear());
    var nodes = document.querySelectorAll('footer, .wpbf-page-footer, .wpbf-footer');

    for (var i = 0; i < nodes.length; i += 1) {
      var node = nodes[i];
      if (!node || !node.innerHTML) {
        continue;
      }

      if (node.innerHTML.indexOf('The Good News Story') === -1 || node.innerHTML.indexOf('&copy;') === -1) {
        continue;
      }

      node.innerHTML = node.innerHTML.replace(
        /(&copy;\s*)(\d{4})(\s*-\s*The Good News Story\s*\|\s*All rights reserved)/i,
        '$1' + currentYear + '$3'
      );
    }
  }

  function initObserver() {
    var observer = new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i += 1) {
        var m = mutations[i];
        if (m.type === 'attributes' && m.target && m.target.tagName === 'IFRAME' && m.attributeName === 'src') {
          rewriteIframe(m.target);
          continue;
        }

        if (m.type === 'attributes' && m.target && m.target.tagName === 'A' && m.attributeName === 'href') {
          rewriteInternalAnchor(m.target);
          if (m.target.closest && m.target.closest('.wpbf-logo, .wpbf-mobile-logo')) {
            if (m.target.getAttribute('href') !== '/') {
              m.target.setAttribute('href', '/');
            }
          }
          continue;
        }

        if (!m.addedNodes) {
          continue;
        }

        for (var j = 0; j < m.addedNodes.length; j += 1) {
          var node = m.addedNodes[j];
          if (!node || node.nodeType !== 1) {
            continue;
          }

          if (node.tagName === 'IFRAME') {
            rewriteIframe(node);
          }
          if (node.tagName === 'A') {
            rewriteInternalAnchor(node);
          }

          var nested = node.querySelectorAll ? node.querySelectorAll('iframe') : [];
          for (var k = 0; k < nested.length; k += 1) {
            rewriteIframe(nested[k]);
          }

          var nestedLinks = node.querySelectorAll ? node.querySelectorAll('a[href]') : [];
          for (var mIndex = 0; mIndex < nestedLinks.length; mIndex += 1) {
            rewriteInternalAnchor(nestedLinks[mIndex]);
          }

          forceLogoLinksToRoot();
        }
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src', 'href']
    });
  }

  function init() {
    rewriteAll();
    rewriteInternalLinks();
    forceLogoLinksToRoot();
    updateFooterCopyrightYear();
    initObserver();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
