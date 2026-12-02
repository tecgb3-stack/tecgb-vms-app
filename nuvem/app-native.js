/* TEC-GB VMS — funções da app de telemóvel (Android / iPhone).
 * Este ficheiro é servido pela nuvem e só faz alguma coisa dentro da app oficial
 * (Capacitor). Num navegador normal termina logo na primeira linha.
 *  - Bloqueio com impressão digital / Face ID (ao abrir e ao voltar à app)
 *  - Interruptor do bloqueio no portal "Os meus locais"
 *  - Aviso nos botões de descarregar, que não funcionam dentro da app
 */
(function () {
  'use strict';
  var C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform() || window.__tecgbNative) return;
  window.__tecgbNative = true;

  var LOCK_AFTER_MS = 60 * 1000; // volta a pedir o dedo/rosto depois de 1 minuto fora da app
  var KEY = 'tecgb_bio_lock';
  var lang = (localStorage.getItem('vms_lang') || navigator.language || 'pt').slice(0, 2);
  var TXT = {
    pt: { locked: 'App bloqueada', unlock: 'Desbloquear', reason: 'Desbloquear o TEC-GB VMS', toggle: 'Bloquear a app com impressão digital / Face ID', on: 'Ligado', off: 'Desligado', fail: 'Não foi possível confirmar. Tente de novo.', noBio: 'Este telemóvel não tem impressão digital, Face ID nem código de ecrã configurado.', dl: 'Para descarregar gravações ou ficheiros, use o portal num computador ou no navegador do telemóvel.', fallback: 'Usar código' },
    en: { locked: 'App locked', unlock: 'Unlock', reason: 'Unlock TEC-GB VMS', toggle: 'Lock the app with fingerprint / Face ID', on: 'On', off: 'Off', fail: 'Could not verify. Please try again.', noBio: 'This phone has no fingerprint, Face ID or screen lock set up.', dl: 'To download recordings or files, use the portal on a computer or in the phone browser.', fallback: 'Use passcode' },
    fr: { locked: 'App verrouillée', unlock: 'Déverrouiller', reason: 'Déverrouiller TEC-GB VMS', toggle: "Verrouiller l'app avec l'empreinte / Face ID", on: 'Activé', off: 'Désactivé', fail: 'Vérification impossible. Réessayez.', noBio: "Ce téléphone n'a ni empreinte, ni Face ID, ni verrouillage d'écran configuré.", dl: 'Pour télécharger des enregistrements ou des fichiers, utilisez le portail sur un ordinateur ou dans le navigateur du téléphone.', fallback: 'Utiliser le code' }
  };
  var t = TXT[lang] || TXT.pt;

  function call(plugin, method, opts) { return C.nativePromise(plugin, method, opts || {}); }
  function getPref() { return call('Preferences', 'get', { key: KEY }).then(function (r) { return r && r.value === '1'; }).catch(function () { return false; }); }
  function setPref(v) { return call('Preferences', 'set', { key: KEY, value: v ? '1' : '0' }); }
  function bioInfo() { return call('BiometricAuthNative', 'checkBiometry').catch(function () { return {}; }); }
  function authenticate() {
    return call('BiometricAuthNative', 'internalAuthenticate', {
      reason: t.reason, androidTitle: 'TEC-GB VMS', androidSubtitle: t.reason,
      iosFallbackTitle: t.fallback, allowDeviceCredential: true, androidConfirmationRequired: false
    });
  }

  // ---------- Ecrã de bloqueio ----------
  var css = document.createElement('style');
  css.textContent =
    '#tecgb-lock{position:fixed;inset:0;z-index:2147483647;background:#05080f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;color:#e6f1ff;font-family:-apple-system,system-ui,Roboto,sans-serif;text-align:center;padding:24px}' +
    '#tecgb-lock img{width:96px;height:96px;border-radius:22px}' +
    '#tecgb-lock button{background:#00e5ff;color:#05080f;border:0;border-radius:10px;padding:14px 28px;font-size:16px;font-weight:700}' +
    '#tecgb-lock p{color:#8aa0b8;margin:0;min-height:1.4em}' +
    '#tecgb-bio-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border:1px solid var(--border,#223);border-radius:8px;font-size:14px}' +
    '#tecgb-bio-row button{min-width:96px}' +
    '#tecgb-toast{position:fixed;left:16px;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:2147483646;background:#111a26;color:#e6f1ff;border:1px solid #2a3a4f;border-radius:10px;padding:12px 14px;font:14px -apple-system,system-ui,Roboto,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5)}';
  (document.head || document.documentElement).appendChild(css);

  var lockEl = null, busy = false;
  function showLock() {
    if (!lockEl) {
      lockEl = document.createElement('div');
      lockEl.id = 'tecgb-lock';
      lockEl.innerHTML = '<img src="/cloud/icon-192.png" alt=""><h2 style="margin:0">' + t.locked + '</h2><p></p><button type="button">' + t.unlock + '</button>';
      lockEl.querySelector('button').onclick = tryUnlock;
    }
    if (!lockEl.isConnected) (document.body || document.documentElement).appendChild(lockEl);
    try { sessionStorage.removeItem('tecgb_unlocked'); } catch (e) {}
  }
  function hideLock() {
    if (lockEl && lockEl.isConnected) lockEl.remove();
    try { sessionStorage.setItem('tecgb_unlocked', '1'); } catch (e) {}
  }
  function tryUnlock() {
    if (busy) return; busy = true;
    authenticate().then(hideLock, function () { if (lockEl) lockEl.querySelector('p').textContent = t.fail; })
      .then(function () { busy = false; });
  }
  function lockNow() { getPref().then(function (on) { if (on) { showLock(); tryUnlock(); } }); }

  // Ao abrir a app (a sessão começa vazia); ao mudar de página dentro da app não volta a pedir.
  var unlocked = false;
  try { unlocked = sessionStorage.getItem('tecgb_unlocked') === '1'; } catch (e) {}
  if (!unlocked) {
    getPref().then(function (on) {
      if (!on) { try { sessionStorage.setItem('tecgb_unlocked', '1'); } catch (e) {} return; }
      var go = function () { showLock(); tryUnlock(); };
      if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
    });
  }

  // Ao sair e voltar à app
  C.addListener('App', 'pause', function () { try { sessionStorage.setItem('tecgb_paused_at', String(Date.now())); } catch (e) {} });
  C.addListener('App', 'resume', function () {
    var at = 0; try { at = +sessionStorage.getItem('tecgb_paused_at') || 0; } catch (e) {}
    if (at && Date.now() - at > LOCK_AFTER_MS) lockNow();
  });

  // ---------- Interruptor no portal ----------
  function addToggle() {
    if (location.pathname.indexOf('/cloud') !== 0 || document.getElementById('tecgb-bio-row')) return;
    var main = document.querySelector('#app main.portal');
    if (!main) return;
    bioInfo().then(function (info) {
      if (document.getElementById('tecgb-bio-row')) return;
      var row = document.createElement('div');
      row.id = 'tecgb-bio-row';
      row.setAttribute('data-noi18n', '');
      row.innerHTML = '<span>🔒 ' + t.toggle + '</span><button type="button" class="btn"></button>';
      var btn = row.querySelector('button');
      var paint = function (on) { btn.textContent = on ? t.on : t.off; btn.classList.toggle('primary', on); };
      getPref().then(paint);
      btn.onclick = function () {
        getPref().then(function (on) {
          if (on) return setPref(false).then(function () { paint(false); });
          if (!(info && (info.isAvailable || info.deviceIsSecure))) return toast(t.noBio);
          return authenticate().then(function () { return setPref(true).then(function () { paint(true); hideLock(); }); }, function () { toast(t.fail); });
        });
      };
      var notice = main.querySelector('#notice');
      main.insertBefore(row, notice ? notice.nextSibling : main.firstChild);
    });
  }

  // ---------- Descarregar: aviso em vez de um botão que não faz nada ----------
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('tecgb-toast');
    if (!el) { el = document.createElement('div'); el.id = 'tecgb-toast'; document.body.appendChild(el); }
    el.textContent = msg; clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.remove(); }, 5000);
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (a.hasAttribute('download') || /[?&]download=1\b/.test(href)) { e.preventDefault(); e.stopPropagation(); toast(t.dl); }
  }, true);
  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download')) { toast(t.dl); return; }
    return origClick.apply(this, arguments);
  };

  function boot() {
    addToggle();
    new MutationObserver(addToggle).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
