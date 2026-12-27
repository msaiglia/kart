window.GIOCHI = window.GIOCHI || {};
GIOCHI.run = function(hub) {
  "use strict";
  const { players, online, send, buzz, COL, $ } = hub, el = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x !== void 0) e.textContent = x;
    return e;
  };
  const box = el("div");
  box.style.cssText = "position:absolute;left:0;top:0;right:0;bottom:0;background:#000";
  const fr = el("iframe");
  fr.style.cssText = "border:0;width:100%;height:100%;display:block";
  fr.setAttribute("allow", "autoplay");
  fr.src = "run-race.html?v=5dc89275#tv";
  box.appendChild(fr);
  $("scene").appendChild(box);
  let doppio = false, R = null, attivo = false, state = "lobby", turno = null, ls = 0, premiato = false, tFine = 0, via = false, vecchioStile = "";
  const lista = () => players.filter(Boolean), presenti = () => players.filter(online), num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
  const classifica = () => lista().filter((k) => k.run && k.run.fatto).sort((a, b) => b.run.punti - a.run.punti);
  const prossimo = () => {
    const p = presenti();
    return p.find((k) => !(k.run && k.run.fatto)) || null;
  };
  const extra = () => {
    const d = R.finestra.document.createElement("div");
    d.className = "cl";
    classifica().forEach((k, i) => {
      const r = R.finestra.document.createElement("div"), a = R.finestra.document.createElement("span"), b = R.finestra.document.createElement("span");
      r.style.borderColor = COL[k.slot];
      a.textContent = i + 1 + "°  " + k.name;
      b.textContent = num(k.run.punti) + (k.run.vinti ? "   +" + k.run.vinti : "");
      b.style.marginLeft = "2em";
      r.appendChild(a);
      r.appendChild(b);
      d.appendChild(r);
    });
    return d;
  };
  let sig = "";
  function testo() {
    if (!R || state === "play") return;
    if (!turno || !online(turno)) turno = prossimo() || presenti()[0] || null;
    const p = presenti(), n = p.length > 1 && turno ? (premiato ? "Nuova sfida, comincia " : "Tocca a ") + turno.name + ". " : "", s = turno ? n + "Strada a " + (doppio ? "doppio senso" : "senso unico") + ". Premi «Via!» sul telefono" : "Inquadra il codice nel menu per entrare";
    R.extra = classifica().length ? extra : "";
    const q = s + state + JSON.stringify(classifica().map((k) => [k.slot, k.name, k.run.punti, k.run.vinti]));
    if (q === sig) return;
    sig = q;
    R.testa = s;
    R.schermata();
  }
  function pronto() {
    const w = fr.contentWindow;
    if (R || !w || !w.RR) return;
    R = w.RR;
    R.finestra = w;
    R.qual = hub.quality;
    R.buzz = (ms) => {
      if (turno) buzz(turno, ms);
    };
    if (attivo) entra();
  }
  fr.onload = pronto;
  function entra() {
    stile(true);
    R.disponi();
    if (state !== "play") {
      state = "lobby";
      R.demo();
      sig = "";
      testo();
    }
    if (via) {
      via = false;
      start();
    }
  }
  function stile(f) {
    const s = AUD.style;
    if (f || s !== vecchioStile) {
      vecchioStile = s;
      R.imposta(s === "muto", false);
    }
    if (AUD.ready()) R.avvia(AUD.ctx);
  }
  function start() {
    if (!R) {
      via = true;
      return;
    }
    if (state === "play") return;
    if (premiato) {
      premiato = false;
      lista().forEach((k) => {
        k.run = null;
      });
    }
    if (!turno || !online(turno) || turno.run && turno.run.fatto) turno = prossimo() || presenti()[0];
    if (!turno) return;
    state = "play";
    sig = "";
    R.pilota = turno.name;
    R.colore = COL[turno.slot];
    R.liv.spinta = { facile: 0.72, normale: 1, esperto: 1.12 }[turno.lv] || 1;
    R.liv.doppio = doppio;
    stile(true);
    R.inizia();
    hub.fr.reset();
    ls = 0;
  }
  function fine() {
    const d = R.dati;
    state = "over";
    tFine = hub.now();
    sig = "";
    if (turno) turno.run = { punti: d.punti, fatto: true };
    const ultimo = turno;
    turno = prossimo();
    if (!turno) {
      const c = classifica();
      hub.award(c);
      c.forEach((k) => {
        k.run.vinti = k.won;
      });
      premiato = true;
      turno = presenti()[0] || ultimo;
    }
    testo();
  }
  function act(k, a) {
    if (!R) return;
    if (state === "play") {
      if (k === turno && a === "b") R.turbo();
      return;
    }
    if (a === "b") {
      doppio = !doppio;
      R.liv.doppio = doppio;
      AUD.play("beep");
      R.demo();
      sig = "";
      testo();
      return;
    }
    if (a === "a" && !(k.run && k.run.fatto && !premiato)) {
      turno = k;
      AUD.play("power");
      sig = "";
      testo();
    }
  }
  function frame(t, ms) {
    if (!R) {
      pronto();
      if (!R) return;
    }
    stile();
    if (state === "play") {
      const ok = turno && online(turno) && t - turno.seen < 2500;
      if (!ok && R.stato === "play") {
        R.testa = "Aspetto il telefono di " + (turno ? turno.name : "") + "…";
        R.pausa();
      } else if (ok && R.stato === "pausa") R.riprendi();
      R.com.an = ok ? turno.in : 0;
      R.com.f = ok && turno.br ? 1 : 0;
      if (!ok && R.stato === "pausa" && t - (turno ? turno.seen : 0) > 25e3) R.termina();
    }
    AUD.setMode(state === "play" ? "race" : "lobby");
    AUD.update([], 0);
    R.quadro(ms);
    if (state === "play" && R.stato === "fine") fine();
    else if (state !== "play" && t - ls > 350) testo();
    if (t - ls > 250) {
      ls = t;
      const d = R.dati;
      players.forEach((k) => {
        if (!k) return;
        const io = k === turno, gioca = state === "play";
        send(k, { t: "st", g: "run", s: gioca ? "play" : state, i: gioca ? io ? num(d.punti) + " punti" : "Guida " + (turno ? turno.name : "") : k.run && k.run.fatto ? "Hai fatto " + num(k.run.punti) : io ? "Tocca a te" : "Pronto", a: gioca ? "FRENO" : k.run && k.run.fatto && !premiato ? "Hai già corso" : io ? "Tocca a te" : "Guido io", b: !gioca ? doppio ? "DOPPIO SENSO" : "SENSO UNICO" : d.turbo > 0 ? "TURBO!" : "TURBO " + Math.round(d.carica * 100) + "%", mus: AUD.style, pts: k.pts });
      });
    }
  }
  return {
    frame,
    start,
    act,
    size() {
      if (R) R.disponi();
    },
    quality(v) {
      if (R) {
        R.qual = v;
        R.disponi();
      }
    },
    join(k) {
      k.run = null;
      sig = "";
    },
    enter() {
      attivo = true;
      box.style.display = "block";
      state = "lobby";
      turno = null;
      premiato = false;
      lista().forEach((k) => {
        k.run = null;
      });
      sig = "";
      if (R) entra();
    },
    leave() {
      attivo = false;
      if (R) {
        R.zitto();
        R.demo();
      }
      state = "lobby";
      box.style.display = "none";
    },
    destroy() {
      if (R) R.zitto();
      box.remove();
    },
    get idle() {
      return state !== "play";
    },
    get state() {
      return R ? state : "carico";
    },
    get dbg() {
      return R;
    }
  };
};
