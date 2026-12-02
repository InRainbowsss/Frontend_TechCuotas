/* =========================================================
   Conexión con el backend Spring Boot + utilidades comunes
   ========================================================= */
const API_URL = "http://localhost:8080/upc/api/V1";   // cambia el puerto si tu backend usa otro

const api = {
  async request(metodo, ruta, cuerpo) {
    let resp;
    try {
      resp = await fetch(API_URL + ruta, {
        method: metodo,
        headers: cuerpo ? { "Content-Type": "application/json" } : {},
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      });
    } catch {
      throw new Error("No se pudo conectar con el backend. ¿Está corriendo DemoApplication en IntelliJ?");
    }
    const texto = await resp.text();
    const datos = texto ? JSON.parse(texto) : null;
    if (!resp.ok) throw new Error((datos && (datos.mensaje || datos.message)) || "Error " + resp.status);
    return datos;
  },
  get: (r) => api.request("GET", r),
  post: (r, b) => api.request("POST", r, b),
  put: (r, b) => api.request("PUT", r, b),
  patch: (r, b) => api.request("PATCH", r, b),
};

/* ---------- Sesión (localStorage) ---------- */
const Sesion = {
  guardar(u) { try { localStorage.setItem("tc_sesion", JSON.stringify(u)); } catch {} window.__sesion = u; },
  obtener() {
    if (window.__sesion) return window.__sesion;
    try { return JSON.parse(localStorage.getItem("tc_sesion")); } catch { return null; }
  },
  salir() { try { localStorage.removeItem("tc_sesion"); } catch {} window.__sesion = null; location.href = "index.html"; },
};

/* ---------- Formatos ---------- */
const fmt = {
  dinero(v, moneda = "PEN") {
    if (v === null || v === undefined || v === "") return "—";
    const s = moneda === "USD" ? "US$" : "S/";
    return s + " " + Number(v).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },
  pct(v, dec = 4) { return v === null || v === undefined ? "—" : (Number(v) * 100).toFixed(dec) + " %"; },
  fecha(v) {
    if (!v) return "—";
    const [a, m, d] = String(v).slice(0, 10).split("-");
    return `${d}/${m}/${a}`;
  },
  fechaHora(v) { return v ? fmt.fecha(v) + " " + String(v).slice(11, 16) : "—"; },
  ahoraLocal() {   // valor para <input type="datetime-local">
    const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  },
  hoy() { return fmt.ahoraLocal().slice(0, 10); },
  iniciales(n) { return (n || "?").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase(); },
  esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); },
};

/* ---------- Componentes pequeños ---------- */
const ui = {
  icons() { if (window.lucide) lucide.createIcons(); },

  toast(msg, error = false) {
    const t = document.createElement("div");
    t.className = "toast" + (error ? " err" : "");
    t.innerHTML = `<i data-lucide="${error ? "circle-alert" : "circle-check"}"></i><div>${fmt.esc(msg)}</div>`;
    document.getElementById("toasts").appendChild(t);
    ui.icons();
    setTimeout(() => t.remove(), error ? 6500 : 3500);
  },

  tip(texto) { return `<span class="tip" data-tip="${fmt.esc(texto)}"><i data-lucide="info"></i></span>`; },

  estado(e) {
    const mapa = {
      true: ["Activa", "b-ok"], false: ["Inactiva", "b-bad"],
      VIGENTE: ["Vigente", "b-info"], PENDIENTE: ["Pendiente", "b-warn"], VENCIDA: ["Vencida", "b-bad"],
      VENCIDO: ["Vencido", "b-bad"], PAGADA: ["Pagada", "b-ok"], PAGADO: ["Pagado", "b-ok"], ANULADA: ["Anulada", "b-bad"],
      SIMULACION: ["Simulación", "b-gold"],
    };
    const [txt, cls] = mapa[e] || [e, "b-info"];
    return `<span class="badge ${cls}">${txt}</span>`;
  },

  vacio(msg = "No hay registros todavía.") {
    return `<div class="empty"><i data-lucide="inbox"></i>${msg}</div>`;
  },

  modal(titulo, icono, html) {
    const m = document.getElementById("modal");
    m.innerHTML = `<div class="modal-bg" onclick="if(event.target===this)ui.cerrarModal()">
      <div class="modal"><div class="card-head"><h3><span class="ico"><i data-lucide="${icono}"></i></span>${titulo}</h3>
      <div class="grow"></div><button class="icon-btn" onclick="ui.cerrarModal()"><i data-lucide="x"></i></button></div>
      <div class="card-body">${html}</div></div></div>`;
    ui.icons();
  },
  cerrarModal() { document.getElementById("modal").innerHTML = ""; },

  /** Lee un formulario y devuelve un objeto; data-tipo="num|pct|bool|int" convierte el valor. */
  leer(form) {
    const o = {};
    form.querySelectorAll("[name]").forEach((el) => {
      let v = el.type === "checkbox" ? el.checked : el.value.trim();
      const t = el.dataset.tipo;
      if (v === "" && el.type !== "checkbox") v = null;
      else if (t === "num") v = Number(v);
      else if (t === "int") v = parseInt(v, 10);
      else if (t === "pct") v = Number(v) / 100;              // 24 % -> 0.24
      else if (t === "bool") v = v === "true" || v === true;
      else if (t === "dt" && v) v = v.length === 16 ? v + ":00" : v;
      else if (t === "time" && v) v = v.length === 5 ? v + ":00" : v;
      o[el.name] = v;
    });
    return o;
  },

  /** Llena un formulario desde un objeto (inverso de leer). */
  llenar(form, datos) {
    form.querySelectorAll("[name]").forEach((el) => {
      let v = datos[el.name];
      if (el.dataset.tipo === "pct" && v !== null && v !== undefined) v = +(Number(v) * 100).toFixed(7);
      if (el.type === "checkbox") el.checked = !!v;
      else el.value = v === null || v === undefined ? "" : String(v);
    });
  },

  /** Filtra las filas de la tabla visible según el buscador superior. */
  filtrar(texto) {
    const q = texto.toLowerCase();
    document.querySelectorAll("#vista table[data-filtrable] tbody tr").forEach((tr) => {
      tr.style.display = tr.textContent.toLowerCase().includes(q) ? "" : "none";
    });
  },
};
