// Konekte: stockage facultatif et diagnostic sans données personnelles.
(function () {
  function stockage(nom) {
    var mem = Object.create(null);
    return {
      getItem: function(k) { try { var v = window[nom].getItem(k); return v === null && Object.prototype.hasOwnProperty.call(mem,k) ? mem[k] : v; } catch (_) { return Object.prototype.hasOwnProperty.call(mem,k) ? mem[k] : null; } },
      setItem: function(k,v) { mem[k] = String(v); try { window[nom].setItem(k,v); } catch (_) {} },
      removeItem: function(k) { delete mem[k]; try { window[nom].removeItem(k); } catch (_) {} }
    };
  }
  window.bkLocal = stockage('localStorage'); window.bkSession = stockage('sessionStorage');
  var nombre = 0;
  window.bkDiagnostic = function(code) {
    if (nombre++ >= 12) return;
    console.warn('[Konekte]', code);
    try { fetch('/api/diagnostic-client', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({code:code}), credentials:'omit', keepalive:true}).catch(function(){}); } catch (_) {}
  };
  window.addEventListener('error', function(e) { if (e.error || e.message) window.bkDiagnostic('javascript'); });
  window.addEventListener('unhandledrejection', function() { window.bkDiagnostic('promise'); });
})();
