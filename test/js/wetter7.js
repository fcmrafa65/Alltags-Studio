/* Wetter für die nächsten 7 Tage (Open-Meteo, ohne Schlüssel), für Kalender und Wochenliste.
   AS.wetterTag('2026-12-14') → { code, max, icon, text } oder null. Lädt einmal und merkt sich das Ergebnis drei Stunden.
   Wenn neue Daten da sind, feuert das Fenster das Ereignis 'as-wetter'. */
(function () {
  const SPEICHER = 'alltags-studio-wetter7', DAUER = 3 * 3600e3;
  let daten = null, laedt = false;
  try { const x = JSON.parse(localStorage.getItem(SPEICHER)); if (x && Date.now() - x.zeit < DAUER) daten = x; } catch (e) { }
  function art(c) {
    if (c <= 1) return ['sun', 'klar'];
    if (c === 2) return ['cloud-sun', 'teils bewölkt'];
    if (c === 3) return ['cloud', 'bewölkt'];
    if (c === 45 || c === 48) return ['cloud-fog', 'Nebel'];
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ['cloud-snow', 'Schnee'];
    if (c >= 95) return ['cloud-lightning', 'Gewitter'];
    return ['cloud-rain', 'Regen'];
  }
  AS.wetterArt = art;
  function laden() {
    const ort = AS.store && AS.store.d.einstellungen.wetter;
    if (!ort || laedt || !navigator.onLine) return;
    laedt = true;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${ort.lat}&longitude=${ort.lon}&daily=weather_code,temperature_2m_max&timezone=auto&forecast_days=7`)
      .then(r => r.json()).then(j => {
        const tage = {};
        (j.daily.time || []).forEach((t, i) => { tage[t] = { code: j.daily.weather_code[i], max: Math.round(j.daily.temperature_2m_max[i]) }; });
        daten = { zeit: Date.now(), ort: ort.lat + ',' + ort.lon, tage };
        try { localStorage.setItem(SPEICHER, JSON.stringify(daten)); } catch (e) { }
        dispatchEvent(new Event('as-wetter'));
      }).catch(() => { }).finally(() => { laedt = false; });
  }
  AS.wetterTag = function (iso) {
    const ort = AS.store && AS.store.d.einstellungen.wetter;
    if (!ort) return null;
    if (!daten || Date.now() - daten.zeit > DAUER || daten.ort !== ort.lat + ',' + ort.lon) { laden(); if (!daten || daten.ort !== ort.lat + ',' + ort.lon) return null; }
    const t = daten.tage[iso]; if (!t) return null;
    const [icon, text] = art(t.code);
    return { ...t, icon, text };
  };
})();
