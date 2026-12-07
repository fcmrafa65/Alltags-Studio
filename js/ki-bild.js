/* Bilder lesen lassen: ein Screenshot oder Foto geht an Claude (oder OpenAI), zurück kommen saubere Daten.
   Genutzt für Spielplan und Tabelle aus FuPa/fussball.de-Screenshots. Kosten laufen über das Guthaben. */
(function () {
  const S = AS.store, E = () => S.d.einstellungen;
  const PREIS = { claude: { ein: 0.10 / 1e6, aus: 0.50 / 1e6 }, openai: { ein: 0.15 / 1e6, aus: 0.60 / 1e6 } };

  /* Bild verkleinern, damit die Anfrage klein und günstig bleibt */
  function verkleinern(datei, max = 1600) {
    return new Promise((ok, fehler) => {
      const r = new FileReader();
      r.onerror = () => fehler(new Error('Datei nicht lesbar'));
      r.onload = () => {
        const img = new Image();
        img.onerror = () => fehler(new Error('Kein Bild'));
        img.onload = () => {
          const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          ok(c.toDataURL('image/jpeg', 0.85));
        };
        img.src = r.result;
      };
      r.readAsDataURL(datei);
    });
  }

  function gehirn() {
    const G = AS.guthaben, ok = a => AS.ki.hat(a) && !(G && G.leer(a)), w = E().gehirn || 'auto';
    if ((w === 'auto' || w === 'claude') && ok('claude')) return 'claude';
    if ((w === 'auto' || w === 'openai') && ok('openai')) return 'openai';
    return null;
  }

  /* auftrag: was gelesen werden soll; schema: JSON-Schema der Antwort */
  async function lesen({ bild, auftrag, schema }) {
    const art = gehirn(); if (!art) throw new Error('Für das Auslesen brauche ich Claude oder OpenAI im Studio.');
    const [kopf, daten] = bild.split(','), typ = (kopf.match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
    let r, j, erg, usd = 0;
    if (art === 'claude') {
      r = await AS.ki.holen('claude', '/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
        model: E().claude.modell || 'claude-haiku-5-5', max_tokens: 2500,
        tools: [{ name: 'daten', description: 'Gibt die ausgelesenen Daten zurück.', input_schema: schema }], tool_choice: { type: 'tool', name: 'daten' },
        messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: typ, data: daten } }, { type: 'text', text: auftrag }] }]
      }) });
      if (!r.ok) throw new Error(r.status === 401 ? 'Der Claude-Schlüssel stimmt nicht.' : 'Claude hat nicht geantwortet (' + r.status + ').');
      j = await r.json(); const u = j.usage || {}; usd = (u.input_tokens || 0) * PREIS.claude.ein + (u.output_tokens || 0) * PREIS.claude.aus;
      erg = ((j.content || []).find(x => x.type === 'tool_use') || {}).input;
    } else {
      r = await AS.ki.holen('openai', '/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
        model: E().openaiModell || 'gpt-4o-mini', max_tokens: 2500, response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: [{ type: 'text', text: auftrag + '\nAntworte nur mit JSON nach diesem Schema: ' + JSON.stringify(schema) }, { type: 'image_url', image_url: { url: bild } }] }]
      }) });
      if (!r.ok) throw new Error(r.status === 401 ? 'Der OpenAI-Schlüssel stimmt nicht.' : 'OpenAI hat nicht geantwortet (' + r.status + ').');
      j = await r.json(); const u = j.usage || {}; usd = (u.prompt_tokens || 0) * PREIS.openai.ein + (u.completion_tokens || 0) * PREIS.openai.aus;
      try { erg = JSON.parse(j.choices[0].message.content); } catch (e) { erg = null; }
    }
    if (AS.guthaben) AS.guthaben.nachAnfrage(art, usd);
    if (!erg) throw new Error('Im Bild habe ich nichts Passendes gefunden.');
    return { daten: erg, gehirn: art, usd };
  }

  AS.kiBild = { verkleinern, lesen, verfuegbar: () => !!gehirn() };
})();
