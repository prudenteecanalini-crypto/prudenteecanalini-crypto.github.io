/* Prudente & Canalini · sistema do site
   Rastreamento de todos os botões, formulário de agendamento, origem dos visitantes (UTM),
   textos e destinos editáveis pelo painel, tags (GA4, Meta, Google Ads) ligadas pelo painel.
   Dados gravados no Supabase do escritório (config-banco.js). */
(function () {
  "use strict";

  /* ---------- valores de fábrica (o painel sobrescreve) ---------- */
  var PADRAO = {
    destinos: {
      whatsapp: "5521992087912",
      msg_whatsapp: "Olá! Vim pelo site do Prudente & Canalini e gostaria de agendar uma consulta.",
      msg_area: "Olá! Vim pelo site do Prudente & Canalini e gostaria de falar sobre {area}.",
      msg_lead: "Olá! Sou {nome} e acabei de preencher o formulário do site sobre {area}.{mensagem}",
      instagram: "https://www.instagram.com/prudenteecanalini/",
      email: "contato@prudenteecanalini.com.br",
      telefone: "+5521992087912",
      mapa: "https://www.google.com/maps/search/?api=1&query=Av.%20Franklin%20Roosevelt%2C%2039%20-%20Centro%2C%20Rio%20de%20Janeiro%20-%20RJ%2C%2020021-120",
      video_inventario: "", video_previdencia: "", video_separacao_total: "", video_sumula_377: ""
    },
    tags: { ga4: "", meta_pixel: "", ads_id: "", ads_rotulo_lead: "", ads_rotulo_whatsapp: "" },
  };
  var AREAS = ["Sucessões e inventário", "Família", "Planejamento patrimonial", "Trabalhista", "Direito médico e do paciente", "Cível e consumidor", "Condomínios", "Trânsito", "Outro assunto"];

  var cfg = { destinos: Object.assign({}, PADRAO.destinos), tags: Object.assign({}, PADRAO.tags) };

  /* ---------- armazenamento local seguro ---------- */
  function ler(k, sess) { try { var v = (sess ? sessionStorage : localStorage).getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function grava(k, v, sess) { try { (sess ? sessionStorage : localStorage).setItem(k, JSON.stringify(v)); } catch (e) {} }
  function idNovo() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  /* ---------- origem do visitante (primeiro e último toque) ---------- */
  var vid = ler("pc-vid") || idNovo(); grava("pc-vid", vid);
  var sid = ler("pc-sid", true) || idNovo(); grava("pc-sid", sid, true);
  function origemAtual() {
    var q = new URLSearchParams(location.search), o = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid", "gbraid", "wbraid"].forEach(function (k) { var v = q.get(k); if (v) o[k] = v.slice(0, 120); });
    var ref = document.referrer && document.referrer.indexOf(location.host) < 0 ? document.referrer : "";
    if (!o.utm_source) {
      if (o.gclid || o.gbraid || o.wbraid) { o.utm_source = "google"; o.utm_medium = "cpc"; }
      else if (o.fbclid) { o.utm_source = "meta"; o.utm_medium = "paid_social"; }
      else if (ref) {
        var h = ""; try { h = new URL(ref).hostname; } catch (e) {}
        o.utm_source = /google\./.test(h) ? "google" : /instagram|l\.instagram/.test(h) ? "instagram" : /facebook|fb\.|m\.facebook/.test(h) ? "facebook" : /chatgpt|openai/.test(h) ? "chatgpt" : /perplexity/.test(h) ? "perplexity" : /bing\./.test(h) ? "bing" : h.replace(/^www\./, "");
        o.utm_medium = /google|bing/.test(h) ? "organic" : /chatgpt|openai|perplexity/.test(h) ? "ia" : "referral";
      } else { o.utm_source = "direto"; o.utm_medium = "none"; }
    }
    o.referrer = ref.slice(0, 200); o.pagina_entrada = location.pathname + location.hash; o.em = new Date().toISOString();
    return o;
  }
  var agora = origemAtual();
  var primeiro = ler("pc-first"); if (!primeiro) { primeiro = agora; grava("pc-first", primeiro); }
  var ultimo = ler("pc-last");
  if (!ultimo || !ler("pc-sess-ok", true) || agora.utm_source !== "direto") { ultimo = agora; grava("pc-last", ultimo); grava("pc-sess-ok", 1, true); }

  /* ---------- consentimento (LGPD) ---------- */
  function consent() { return ler("pc-consent"); }
  var caixaCookies = document.getElementById("cookies");
  if (caixaCookies && !consent()) caixaCookies.hidden = false;
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-consent]"); if (!b) return;
    grava("pc-consent", b.getAttribute("data-consent")); caixaCookies.hidden = true;
    if (b.getAttribute("data-consent") === "sim") { ligaTags(); registra("page_view", { id: "pagina", pos: "pagina" }); }
  });

  /* ---------- tags de terceiros (só com consentimento e com ID preenchido) ---------- */
  var tagsLigadas = false;
  function addScript(src) { var s = document.createElement("script"); s.async = true; s.src = src; document.head.appendChild(s); }
  function ligaTags() {
    var t = cfg.tags;
    if (tagsLigadas || consent() !== "sim" || !(t.ga4 || t.ads_id || t.meta_pixel)) return; tagsLigadas = true;
    if (t.ga4 || t.ads_id) {
      window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
      gtag("js", new Date());
      addScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(t.ga4 || t.ads_id));
      if (t.ga4) gtag("config", t.ga4, { campaign_source: ultimo.utm_source, campaign_medium: ultimo.utm_medium, campaign_name: ultimo.utm_campaign });
      if (t.ads_id) gtag("config", t.ads_id);
    }
    if (t.meta_pixel) {
      !function (f, b, e, v, n, t2, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t2 = b.createElement(e); t2.async = !0; t2.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t2, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      fbq("init", t.meta_pixel); fbq("track", "PageView");
    }
  }

  /* ---------- envio dos eventos ---------- */
  var MAPA_GA4 = { whatsapp: "whatsapp_click", telefone: "phone_click", email: "email_click", instagram: "instagram_click", mapa: "maps_click", video: "video_click", nav: "nav_click", ui: "ui_click", form: "form_open" };
  var MAPA_META = { whatsapp: "Contact", telefone: "Contact", email: "Contact", form: "ViewContent" };
  function dispositivo() { return matchMedia("(max-width:640px)").matches ? "celular" : matchMedia("(max-width:1100px)").matches ? "tablet" : "computador"; }
  function base(extra) {
    return Object.assign({ em: new Date().toISOString(), pagina: location.pathname, vid: vid, sid: sid, dispositivo: dispositivo(),
      origem: { fonte: ultimo.utm_source || "", meio: ultimo.utm_medium || "", campanha: ultimo.utm_campaign || "", conteudo: ultimo.utm_content || "", termo: ultimo.utm_term || "", referrer: ultimo.referrer || "" },
      primeiro_toque: { fonte: primeiro.utm_source || "", meio: primeiro.utm_medium || "", campanha: primeiro.utm_campaign || "" } }, extra || {});
  }
  var fila = ler("pc-fila") || [];
  function salvaFila() { grava("pc-fila", fila.slice(-200)); }
  var BANCO = window.PC_BANCO || {};
  function guarda(colecao, dados) {
    // banco do escritório (Supabase): o site só insere; leitura fica restrita ao painel
    if (!BANCO.url || !BANCO.chave) return Promise.reject(new Error("sem banco"));
    var corpo = colecao === "leads" ? { id: dados.id, dados: dados } : { id: dados.id, tipo: dados.evento, dados: dados };
    return fetch(BANCO.url + "/rest/v1/" + (colecao === "leads" ? "leads" : "site_events"), {
      method: "POST", keepalive: true,
      headers: { "apikey": BANCO.chave, "Content-Type": "application/json", "Prefer": "return=minimal" },
      body: JSON.stringify(corpo)
    }).then(function (r) { if (!r.ok && r.status !== 409) throw new Error("banco " + r.status); });
  }
  function envia(colecao, dados) {
    return guarda(colecao, dados).catch(function () { fila.push({ c: colecao, d: dados }); salvaFila(); });
  }
  function esvaziaFila() {
    if (!fila.length) return; var pend = fila.splice(0); salvaFila();
    pend.reduce(function (p, x) { return p.then(function () { return envia(x.c, x.d); }); }, Promise.resolve());
  }
  function registra(evento, info) {
    if (consent() !== "sim") return; // eventos só com consentimento, como no site da Spark
    var dados = base({ id: idNovo(), evento: evento, botao: info.id || "", posicao: info.pos || "", rotulo: (info.rotulo || "").slice(0, 80), destino: (info.destino || "").slice(0, 200), area: info.area || "" });
    envia("eventos", dados);
    if (info.tipo === "lead" || evento === "page_view") return; // a visita e o lead já seguem pelas próprias tags
    if (window.gtag && cfg.tags.ga4) gtag("event", MAPA_GA4[info.tipo] || evento, { button_id: dados.botao, position: dados.posicao, link_url: dados.destino, area: dados.area });
    if (window.fbq && cfg.tags.meta_pixel) { var m = MAPA_META[info.tipo]; if (m) fbq("track", m, { content_name: dados.botao }); else if (/^(instagram|mapa|video)$/.test(info.tipo)) fbq("trackCustom", evento, { botao: dados.botao }); } // navegação, setas e rolagem não vão para o Meta
    if (window.gtag && cfg.tags.ads_id && info.tipo === "whatsapp" && cfg.tags.ads_rotulo_whatsapp) gtag("event", "conversion", { send_to: cfg.tags.ads_id + "/" + cfg.tags.ads_rotulo_whatsapp });
  }
  window.pcRegistra = registra;

  /* ---------- destinos dos botões ---------- */
  function linkWhats(msg) { return "https://wa.me/" + String(cfg.destinos.whatsapp).replace(/\D/g, "") + "?text=" + encodeURIComponent(msg); }
  function aplicaDestinos() {
    var d = cfg.destinos;
    document.querySelectorAll("[data-ev]").forEach(function (el) {
      var t = el.getAttribute("data-ev");
      if (t === "whatsapp") el.href = linkWhats(d.msg_whatsapp);
      else if (t === "form") { el.dataset.whats = el.dataset.area ? linkWhats(d.msg_area.replace("{area}", el.dataset.area)) : linkWhats(d.msg_whatsapp); el.setAttribute("href", "#agendar"); el.removeAttribute("target"); el.removeAttribute("rel"); } // com o sistema ativo abre o formulário; sem JS, o link original vai direto ao WhatsApp
      else if (t === "instagram" && /^https:\/\//.test(d.instagram)) el.href = d.instagram;
      else if (t === "email") el.href = "mailto:" + d.email;
      else if (t === "telefone") el.href = "tel:" + String(d.telefone).replace(/[^\d+]/g, "");
      else if (t === "mapa" && /^https:\/\//.test(d.mapa)) el.href = d.mapa;
      else if (t === "video") { var v = d[el.dataset.destino]; el.href = /^https:\/\//.test(v || "") ? v : d.instagram; }
    });
  }

  /* ---------- textos editáveis ---------- */
  function aplicaTexto(el, txt) {
    el.textContent = ""; String(txt).split("\n").forEach(function (linha, i) { if (i) el.appendChild(document.createElement("br")); el.appendChild(document.createTextNode(linha)); });
  }
  function aplicaConteudo(c) {
    var mudou = false;
    document.querySelectorAll("[data-edit]").forEach(function (el) {
      var k = el.getAttribute("data-edit"); if (typeof c[k] !== "string" || !c[k].trim()) return;
      var icone = el.querySelector("i"); aplicaTexto(el, c[k]); if (icone) { el.appendChild(document.createTextNode(" ")); el.appendChild(icone); }
      if (el.id === "revela") mudou = true;
    });
    if (mudou && window.pcRevela) window.pcRevela();
  }

  /* ---------- cliques: um ouvinte para o site inteiro ---------- */
  window.addEventListener("click", function (e) {
    var el = e.target.closest("[data-ev]"); if (!el) return;
    var tipo = el.getAttribute("data-ev");
    var info = { tipo: tipo, id: el.getAttribute("data-id"), pos: el.getAttribute("data-pos"), rotulo: el.textContent.trim(), destino: el.getAttribute("href") || "", area: el.dataset.area || "" };
    var nomes = { whatsapp: "whatsapp_click", telefone: "phone_click", email: "email_click", instagram: "instagram_click", mapa: "maps_click", video: "video_click", nav: "nav_click", ui: "ui_click", form: "form_open" };
    registra(nomes[tipo] || "click", info);
    if (tipo === "form") { e.preventDefault(); abreForm(info); }
  }, true);

  /* profundidade de rolagem */
  var marcas = [25, 50, 75, 90], feitas = {};
  addEventListener("scroll", function () {
    var h = document.documentElement, p = (scrollY + innerHeight) / h.scrollHeight * 100;
    marcas.forEach(function (m) { if (p >= m && !feitas[m]) { feitas[m] = 1; registra("scroll_depth", { id: "rolagem_" + m, pos: m + "%" }); } });
  }, { passive: true });

  /* ---------- formulário de agendamento ---------- */
  var modal = document.getElementById("agendar"), form = document.getElementById("agForm"), erro = document.getElementById("agErro");
  var origemForm = null, ultimoFoco = null;
  if (form) {
    var sel = form.elements.area; AREAS.forEach(function (a) { var o = document.createElement("option"); o.value = a; o.textContent = a; sel.appendChild(o); });
    form.elements.whatsapp.addEventListener("input", function (e) {
      var d = e.target.value.replace(/\D/g, "").slice(0, 11);
      e.target.value = d.length > 6 ? "(" + d.slice(0, 2) + ") " + d.slice(2, d.length - 4) + "-" + d.slice(-4) : d.length > 2 ? "(" + d.slice(0, 2) + ") " + d.slice(2) : d;
    });
    modal.addEventListener("click", function (e) { if (e.target.hasAttribute("data-fechar")) fechaForm(); });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) fechaForm(); });
    form.addEventListener("submit", function (e) {
      e.preventDefault(); erro.textContent = "";
      var f = form.elements, nome = f.nome.value.trim(), zap = f.whatsapp.value.replace(/\D/g, ""), area = f.area.value, msg = f.mensagem.value.trim();
      if (nome.length < 2) { erro.textContent = "Informe seu nome."; f.nome.focus(); return; }
      if (zap.length < 10) { erro.textContent = "Informe um WhatsApp com DDD."; f.whatsapp.focus(); return; }
      if (!area) { erro.textContent = "Escolha o assunto."; f.area.focus(); return; }
      if (!f.consentimento.checked) { erro.textContent = "Marque a autorização de contato para continuar."; return; }
      var lead = base({ id: idNovo(), evento: "lead", nome: nome.slice(0, 80), whatsapp: zap, area: area, mensagem: msg.slice(0, 600), status: "novo", notas: "",
        botao: (origemForm && origemForm.id) || "", posicao: (origemForm && origemForm.pos) || "", consentimento_contato: true, consentimento_cookies: consent() || "sem_resposta" });
      var botao = form.querySelector(".enviar"); botao.disabled = true;
      // abre o WhatsApp na hora (antes da gravação terminar), para o navegador não bloquear a janela
      var texto = cfg.destinos.msg_lead.replace("{nome}", nome).replace("{area}", area.toLowerCase()).replace("{mensagem}", msg ? " " + msg : "");
      var janela = window.open(linkWhats(texto), "_blank"); if (janela) { try { janela.opener = null; } catch (e2) {} }
      envia("leads", lead);
      registra("generate_lead", { tipo: "lead", id: lead.botao, pos: lead.posicao, area: area });
      if (window.gtag && cfg.tags.ga4) gtag("event", "generate_lead", { area: area, button_id: lead.botao, position: lead.posicao });
      if (window.fbq && cfg.tags.meta_pixel) fbq("track", "Lead", { content_name: area });
      if (window.gtag && cfg.tags.ads_id && cfg.tags.ads_rotulo_lead) gtag("event", "conversion", { send_to: cfg.tags.ads_id + "/" + cfg.tags.ads_rotulo_lead });
      form.reset(); botao.disabled = false; fechaForm();
      if (!janela) location.href = linkWhats(texto);
    });
  }
  function abreForm(info) {
    origemForm = info; ultimoFoco = document.activeElement;
    if (info.area) { var o = [].find.call(form.elements.area.options, function (x) { return x.value === info.area; }); if (o) form.elements.area.value = info.area; }
    modal.hidden = false; document.body.style.overflow = "hidden";
    setTimeout(function () { form.elements.nome.focus(); }, 60);
  }
  function fechaForm() { modal.hidden = true; document.body.style.overflow = ""; if (ultimoFoco) ultimoFoco.focus(); }

  /* ---------- liga ao banco e carrega configurações do painel ---------- */
  aplicaDestinos();
  if (consent() === "sim") { ligaTags(); }
  (async function () {
    if (BANCO.url && BANCO.chave) {
      try {
        var r = await fetch(BANCO.url + "/rest/v1/config?select=chave,valor", { headers: { "apikey": BANCO.chave } });
        if (r.ok) {
          (await r.json()).forEach(function (l) {
            if (l.chave === "destinos") Object.assign(cfg.destinos, l.valor || {});
            if (l.chave === "tags") Object.assign(cfg.tags, l.valor || {});
            if (l.chave === "conteudo") aplicaConteudo(l.valor || {});
          });
          aplicaDestinos();
        }
      } catch (e) {}
    }
    if (consent() === "sim") { ligaTags(); registra("page_view", { id: "pagina", pos: "pagina" }); }
    esvaziaFila();
  })();
})();
