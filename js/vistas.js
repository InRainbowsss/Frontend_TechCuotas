/* =========================================================
   Pantallas de TechCuotas (una función por ruta)
   ========================================================= */
const PERIODOS = ["ANUAL", "SEMESTRAL", "TRIMESTRAL", "BIMESTRAL", "MENSUAL", "QUINCENAL", "DIARIA"];
const GIROS = ["Bodega", "Minimarket", "Botica", "Ferretería", "Panadería", "Librería", "Electrónica", "Otro"];
const MEDIOS = ["EFECTIVO", "YAPE", "PLIN", "TRANSFERENCIA", "TARJETA"];
const opts = (arr, sel) => arr.map((x) => `<option value="${x}" ${x === sel ? "selected" : ""}>${x.charAt(0) + x.slice(1).toLowerCase()}</option>`).join("");
const idTienda = () => S.idTienda;
const idCliente = () => (S.clientes && S.clientes[0] ? S.clientes[0].idCliente : null);
const paramHash = (k) => new URLSearchParams(location.hash.split("?")[1] || "").get(k);

function cabecera(crumb, titulo, sub, derecha = "") {
  return `<div class="page-head"><div>
    <div class="crumbs">${crumb.split(" > ").map((c, i) => (i ? '<i data-lucide="chevron-right"></i>' : "") + c).join("")}</div>
    <h1 class="page-title">${titulo}</h1><p class="page-sub">${sub}</p></div><div class="toolbar">${derecha}</div></div>`;
}

/* ---------------------------------------------------------
   Plantilla CRUD: lista a la izquierda, formulario a la derecha
   --------------------------------------------------------- */
async function crud(v, c) {
  let editId = null, filas = [];
  v.innerHTML = cabecera(c.crumb, c.titulo, c.sub) + `
    <div class="grid-2">
      <div class="card">
        <div class="card-head"><h3><span class="ico"><i data-lucide="${c.icono}"></i></span>${c.lista}</h3><div class="grow"></div>
          <div class="toolbar"><div class="search-sm"><i data-lucide="search"></i><input placeholder="Buscar…" oninput="ui.filtrar(this.value)"></div></div></div>
        <div class="table-wrap"><table data-filtrable><thead><tr>${c.columnas.map((h) => `<th class="${h.startsWith("$") ? "num" : ""}">${h.replace("$", "")}</th>`).join("")}<th>Acciones</th></tr></thead><tbody id="tb"></tbody></table></div>
        <div class="card-foot"><span id="conteo"></span></div>
      </div>
      <div class="card">
        <div class="card-head"><h3><span class="ico"><i data-lucide="${c.iconoForm || "plus"}"></i></span><span id="tituloForm">${c.nuevo}</span></h3></div>
        <form class="card-body" id="frm"><div class="form-grid">${c.form}</div>
          <button class="btn btn-primary btn-block mt"><i data-lucide="save"></i> <span id="txtGuardar">Guardar</span></button>
          <div class="btn-row"><button type="button" class="btn btn-outline" id="btnCancelar">Cancelar</button>
          <button type="button" class="btn btn-ghost-bad" id="btnLimpiar"><i data-lucide="eraser"></i> Limpiar</button></div>
        </form>
      </div>
    </div>`;
  const frm = v.querySelector("#frm");

  function limpiar() {
    editId = null; frm.reset();
    v.querySelector("#tituloForm").textContent = c.nuevo;
    v.querySelector("#txtGuardar").textContent = "Guardar";
    if (c.alLimpiar) c.alLimpiar(frm);
    if (c.alCambiar) c.alCambiar(frm);
  }

  async function cargar() {
    filas = await c.cargar();
    const tb = v.querySelector("#tb");
    tb.innerHTML = filas.length ? filas.map((r, i) => `<tr>${c.fila(r).map((td) => `<td${td.num ? ' class="num"' : ""}>${td.html ?? td}</td>`).join("")}
      <td><div class="actions"><button class="icon-btn" title="Editar" data-ed="${i}"><i data-lucide="pencil"></i></button>
      <button class="icon-btn" title="${r.estado ? "Desactivar" : "Activar"}" data-es="${i}"><i data-lucide="${r.estado ? "toggle-right" : "toggle-left"}"></i></button></div></td></tr>`).join("")
      : `<tr><td colspan="${c.columnas.length + 1}">${ui.vacio()}</td></tr>`;
    v.querySelector("#conteo").textContent = `Mostrando ${filas.length} registro(s)`;
    ui.icons();
  }

  v.querySelector("#tb").addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const r = filas[b.dataset.ed ?? b.dataset.es];
    if (b.dataset.ed !== undefined) {
      editId = r[c.id]; ui.llenar(frm, r);
      v.querySelector("#tituloForm").textContent = c.editar;
      v.querySelector("#txtGuardar").textContent = "Actualizar";
      if (c.alEditar) c.alEditar(frm, r);
      if (c.alCambiar) c.alCambiar(frm);
      frm.scrollIntoView({ behavior: "smooth" });
    } else {
      try { await api.patch(`${c.ruta}/${r[c.id]}/estado`, { estado: !r.estado }); ui.toast("Estado actualizado."); cargar(); }
      catch (ex) { ui.toast(ex.message, true); }
    }
  });
  frm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const dto = Object.assign(ui.leer(frm), c.extra ? c.extra() : {});
    try {
      if (editId) await api.put(`${c.ruta}/${editId}`, dto); else await api.post(c.ruta, dto);
      ui.toast(editId ? "Registro actualizado." : "Registro creado.");
      limpiar(); cargar();
    } catch (ex) { ui.toast(ex.message, true); }
  });
  if (c.alCambiar) frm.addEventListener("change", () => c.alCambiar(frm));
  v.querySelector("#btnCancelar").onclick = limpiar;
  v.querySelector("#btnLimpiar").onclick = limpiar;
  if (c.preparar) await c.preparar(frm);
  limpiar();
  await cargar();
}

const campo = (label, input, tip, full) => `<div class="field ${full ? "full" : ""}"><label>${label} ${tip ? ui.tip(tip) : ""}</label>${input}</div>`;
const sel = (name, arr, extra = "") => `<select name="${name}" ${extra}>${opts(arr)}</select>`;
const estadoSel = `<select name="estado" data-tipo="bool"><option value="true">Activa</option><option value="false">Inactiva</option></select>`;

/* ---------------------------------------------------------
   Tablas reutilizables
   --------------------------------------------------------- */
function tablaCronograma(cuotas, m) {
  if (!cuotas || !cuotas.length) return "";
  const tot = (k) => cuotas.reduce((s, q) => s + Number(q[k]), 0);
  return `<div class="table-wrap"><table><thead><tr><th>N.°</th><th>Vence</th><th class="num">Saldo inicial</th><th class="num">Interés</th><th class="num">Amortización</th><th class="num">Cuota</th><th class="num">Saldo final</th><th>Estado</th></tr></thead><tbody>
    ${cuotas.map((q) => `<tr><td>${q.numeroCuota}</td><td>${fmt.fecha(q.fechaVencimiento)}</td><td class="num">${fmt.dinero(q.saldoInicial, m)}</td><td class="num">${fmt.dinero(q.interes, m)}</td><td class="num">${fmt.dinero(q.amortizacion, m)}</td><td class="num strong">${fmt.dinero(q.cuotaFija, m)}</td><td class="num">${fmt.dinero(q.saldoInsoluto, m)}</td><td>${ui.estado(q.estadoPago)}</td></tr>`).join("")}
    <tr class="total"><td colspan="3">Totales</td><td class="num">${fmt.dinero(tot("interes"), m)}</td><td class="num">${fmt.dinero(tot("amortizacion"), m)}</td><td class="num">${fmt.dinero(tot("cuotaFija"), m)}</td><td colspan="2"></td></tr>
    </tbody></table></div>`;
}

function resumenCompra(c) {
  const m = c.moneda;
  const cuotas = c.modalidadPago === "CUOTAS";
  return `<div class="summary">
    <div><small>Monto de la compra</small><b>${fmt.dinero(c.montoTotal, m)}</b></div>
    <div><small>Fecha de corte</small><b>${fmt.fecha(c.fechaCorteAplicable)}</b></div>
    <div><small>Fecha de pago</small><b>${fmt.fecha(c.fechaPagoCorrespondiente)}</b></div>
    <div><small>Días de gracia</small><b>${c.diasGracia}</b></div>
    <div><small>Tasa del periodo de gracia</small><b>${fmt.pct(c.tasaGracia)}</b></div>
    ${cuotas ? `<div><small>Capital capitalizado</small><b>${fmt.dinero(c.capitalCapitalizado, m)}</b></div>
      <div><small>TEM</small><b>${fmt.pct(c.tem)}</b></div>
      <div class="gold"><small>Cuota fija (${c.numeroCuotas})</small><b>${fmt.dinero(c.cuotaFija, m)}</b></div>`
      : `<div><small>Interés compensatorio</small><b>${fmt.dinero(c.interesCompensatorio, m)}</b></div>`}
    <div><small>Total intereses</small><b>${fmt.dinero(c.totalIntereses, m)}</b></div>
    <div class="gold"><small>Total a pagar</small><b>${fmt.dinero(c.totalAPagar, m)}</b></div>
    <div><small>TCEA ${ui.tip("Tasa de Costo Efectivo Anual: costo real del crédito considerando todos los pagos.")}</small><b>${fmt.pct(c.tcea, 2)}</b></div>
  </div>`;
}

async function verCompra(id) {
  const c = await api.get(`/compras/${id}`);
  const m = c.moneda;
  ui.modal(`Compra #${c.idCompra} · ${fmt.esc(c.nombreCliente)}`, "receipt", `
    <div class="toolbar">${ui.estado(c.estado)} <span class="badge b-gold">${c.modalidadPago === "CUOTAS" ? c.numeroCuotas + " cuotas" : "Fin de mes"}</span>
    <span class="muted">Comprada el ${fmt.fechaHora(c.fechaCompra)} · Tasa ${c.tipoTasa.toLowerCase()} ${c.periodoTasa.toLowerCase()} ${fmt.pct(c.tasa, 2)}${c.capitalizacionTasa ? " cap. " + c.capitalizacionTasa.toLowerCase() : ""}</span></div>
    <div class="mt">${resumenCompra(c)}</div>
    <h3 class="mt" style="font-size:15px">Productos</h3>
    <div class="table-wrap mt-s"><table><thead><tr><th>Código</th><th>Producto</th><th class="num">Cant.</th><th class="num">Precio crédito</th><th class="num">Subtotal</th></tr></thead><tbody>
    ${c.detalles.map((d) => `<tr><td>${fmt.esc(d.codigo)}</td><td>${fmt.esc(d.nombreProducto)}</td><td class="num">${d.cantidad}</td><td class="num">${fmt.dinero(d.precioUnitario, m)}</td><td class="num">${fmt.dinero(d.subtotal, m)}</td></tr>`).join("")}</tbody></table></div>
    ${c.cronograma.length ? `<h3 class="mt" style="font-size:15px">Cronograma de pagos (método francés)</h3><div class="mt-s">${tablaCronograma(c.cronograma, m)}</div>` : ""}`);
}

async function verEstado(id, puedeCobrar) {
  const e = await api.get(`/estados-cuenta/${id}`);
  const m = e.moneda;
  ui.modal(`Estado de cuenta #${e.idEstadoCuenta} · ${fmt.esc(e.nombreCliente)}`, "file-text", `
    <div class="toolbar">${ui.estado(e.estado)}<span class="muted">Corte ${fmt.fecha(e.fechaCorte)} · Pago ${fmt.fecha(e.fechaPago)} · ${fmt.esc(e.nombreTienda)}</span></div>
    <div class="summary mt">
      <div><small>Capital</small><b>${fmt.dinero(e.totalCapital, m)}</b></div>
      <div><small>Interés compensatorio</small><b>${fmt.dinero(e.totalInteresCompensatorio, m)}</b></div>
      <div><small>Total exigible</small><b>${fmt.dinero(e.totalExigible, m)}</b></div>
      <div><small>Días de mora al ${fmt.fecha(e.fechaConsulta)}</small><b>${e.diasMora}</b></div>
      <div><small>Interés moratorio</small><b>${fmt.dinero(e.interesMoratorio, m)}</b></div>
      <div class="gold"><small>${e.idPago ? "Total pagado" : "Total a pagar hoy"}</small><b>${fmt.dinero(e.totalAPagar, m)}</b></div>
    </div>
    <div class="table-wrap mt"><table><thead><tr><th>Concepto</th><th class="num">Capital</th><th class="num">Interés comp.</th><th class="num">Total línea</th><th class="num">Mora</th></tr></thead><tbody>
    ${e.lineas.map((l) => `<tr><td>${fmt.esc(l.descripcion)}<small>Compra del ${fmt.fecha(l.fechaCompra)}</small></td><td class="num">${fmt.dinero(l.capitalExigible, m)}</td><td class="num">${fmt.dinero(l.interesCompensatorio, m)}</td><td class="num">${fmt.dinero(l.totalLinea, m)}</td><td class="num">${fmt.dinero(l.interesMoratorio, m)}</td></tr>`).join("")}
    </tbody></table></div>
    ${puedeCobrar && !e.idPago ? `<div class="mt" style="text-align:right"><a class="btn btn-gold" href="#/pagos?ec=${e.idEstadoCuenta}" onclick="ui.cerrarModal()"><i data-lucide="wallet"></i> Cobrar este estado de cuenta</a></div>` : ""}`);
}

function tablaEstados(lista, puedeCobrar) {
  return `<div class="table-wrap"><table data-filtrable><thead><tr><th>N.°</th><th>Cliente</th><th>Corte</th><th>Pago</th><th class="num">Exigible</th><th class="num">Mora</th><th class="num">Total hoy</th><th>Estado</th><th></th></tr></thead><tbody>
    ${lista.length ? lista.map((e) => `<tr><td>#${e.idEstadoCuenta}</td><td><span class="strong">${fmt.esc(e.nombreCliente)}</span><small>DNI ${e.dniCliente}</small></td><td>${fmt.fecha(e.fechaCorte)}</td><td>${fmt.fecha(e.fechaPago)}</td>
      <td class="num">${fmt.dinero(e.totalExigible, e.moneda)}</td><td class="num">${fmt.dinero(e.interesMoratorio, e.moneda)}</td><td class="num strong">${fmt.dinero(e.totalAPagar, e.moneda)}</td><td>${ui.estado(e.estado)}</td>
      <td><div class="actions"><button class="icon-btn" title="Ver detalle" onclick="verEstado(${e.idEstadoCuenta}, ${puedeCobrar})"><i data-lucide="eye"></i></button>
      ${puedeCobrar && e.estado !== "PAGADO" ? `<a class="icon-btn" title="Cobrar" href="#/pagos?ec=${e.idEstadoCuenta}"><i data-lucide="wallet"></i></a>` : ""}</div></td></tr>`).join("")
      : `<tr><td colspan="9">${ui.vacio("No hay estados de cuenta.")}</td></tr>`}</tbody></table></div>`;
}

function tablaCompras(lista) {
  return `<div class="table-wrap"><table data-filtrable><thead><tr><th>N.°</th><th>Cliente</th><th>Fecha</th><th>Modalidad</th><th class="num">Monto</th><th>Pago / 1.ª cuota</th><th>Estado</th><th></th></tr></thead><tbody>
    ${lista.length ? lista.map((c) => `<tr><td>#${c.idCompra}</td><td class="strong">${fmt.esc(c.nombreCliente)}</td><td>${fmt.fechaHora(c.fechaCompra)}</td>
      <td>${c.modalidadPago === "CUOTAS" ? `<span class="badge b-gold">${c.numeroCuotas} cuotas</span>` : '<span class="badge b-info">Fin de mes</span>'}</td>
      <td class="num">${fmt.dinero(c.montoTotal, c.moneda)}</td><td>${fmt.fecha(c.fechaPagoCorrespondiente)}</td><td>${ui.estado(c.estado)}</td>
      <td><button class="icon-btn" title="Ver detalle" onclick="verCompra(${c.idCompra})"><i data-lucide="eye"></i></button></td></tr>`).join("")
      : `<tr><td colspan="8">${ui.vacio("No hay compras registradas.")}</td></tr>`}</tbody></table></div>`;
}

function tablaPagos(lista) {
  return `<div class="table-wrap"><table data-filtrable><thead><tr><th>N.°</th><th>Cliente</th><th>Fecha</th><th>Medio</th><th class="num">Mora</th><th class="num">Interés</th><th class="num">Capital</th><th class="num">Monto</th></tr></thead><tbody>
    ${lista.length ? lista.map((p) => `<tr><td>#${p.idPago}<small>EC #${p.idEstadoCuenta}</small></td><td class="strong">${fmt.esc(p.nombres + " " + p.apellidos)}</td><td>${fmt.fechaHora(p.fechaPagoReal)}</td><td>${p.medioPago}${p.comprobante ? `<small>${fmt.esc(p.comprobante)}</small>` : ""}</td>
      <td class="num">${fmt.dinero(p.montoMora)}</td><td class="num">${fmt.dinero(p.montoCompensatorio)}</td><td class="num">${fmt.dinero(p.montoCapital)}</td><td class="num strong">${fmt.dinero(p.montoPagado)}</td></tr>`).join("")
      : `<tr><td colspan="8">${ui.vacio("Aún no hay pagos.")}</td></tr>`}</tbody></table></div>`;
}

function tablaCuotas(lista, vencidas) {
  return `<div class="table-wrap"><table><thead><tr><th>Cliente</th><th>Compra</th><th>Vence</th><th class="num">Cuota</th>${vencidas ? '<th class="num">Días mora</th>' : ""}</tr></thead><tbody>
    ${lista.length ? lista.map((q) => `<tr><td class="strong">${fmt.esc(q.nombres + " " + q.apellidos)}</td><td>#${q.idCompra} · cuota ${q.numeroCuota}</td><td>${fmt.fecha(q.fechaVencimiento)}</td><td class="num">${fmt.dinero(q.cuotaFija)}</td>${vencidas ? `<td class="num"><span class="badge b-bad">${q.diasMora}</span></td>` : ""}</tr>`).join("")
      : `<tr><td colspan="5">${ui.vacio(vencidas ? "Sin cuotas vencidas. ¡Excelente!" : "Sin cuotas próximas.")}</td></tr>`}</tbody></table></div>`;
}

const kpi = (icono, lbl, val, sub = "", barra = null) =>
  `<div class="card kpi"><div class="lbl"><i data-lucide="${icono}"></i>${lbl}</div><div class="val">${val}</div><div class="sub">${sub}</div>${barra !== null ? `<div class="bar"><i style="width:${Math.min(100, barra)}%"></i></div>` : ""}</div>`;

/* =========================================================
   VISTAS
   ========================================================= */
const Vistas = {

  /* ---------------- ADMIN_TIENDA: Dashboard ---------------- */
  async dashboard(v) {
    const d = await api.get(`/dashboard/tienda/${idTienda()}`);
    const uso = d.lineaOtorgada > 0 ? (d.creditoUtilizado / d.lineaOtorgada) * 100 : 0;
    v.innerHTML = cabecera("Principal > Dashboard", `Hola, ${fmt.esc(S.nombresCompletos.split(" ")[0])}`, `Resumen de ${fmt.esc(d.nombreTienda)} al ${fmt.fecha(d.fecha)}.`,
      `<a class="btn btn-gold" href="#/nueva-compra"><i data-lucide="shopping-cart"></i> Nueva compra</a>`) + `
      <div class="grid-cols">
        ${kpi("trending-up", "Ventas al crédito del mes", fmt.dinero(d.ventasMes), `${d.comprasVigentes} compras vigentes`)}
        ${kpi("hand-coins", "Cobrado en el mes", fmt.dinero(d.cobradoMes), `${d.estadosPagados} estados pagados`)}
        ${kpi("credit-card", "Crédito utilizado", fmt.dinero(d.creditoUtilizado), `de ${fmt.dinero(d.lineaOtorgada)} otorgados`, uso)}
        ${kpi("users", "Clientes activos", d.clientesActivos, `${d.estadosVencidos} estado(s) vencido(s)`)}
      </div>
      <div class="card mt"><div class="card-head"><h3><span class="ico"><i data-lucide="file-text"></i></span>Estados de cuenta por cobrar</h3><div class="grow"></div><a class="btn btn-outline" href="#/estados">Ver todos</a></div>
        ${tablaEstados(d.estadosPorCobrar, true)}</div>
      <div class="grid-half mt">
        <div class="card"><div class="card-head"><h3><span class="ico"><i data-lucide="calendar-clock"></i></span>Próximas cuotas</h3></div>${tablaCuotas(d.proximasCuotas, false)}</div>
        <div class="card"><div class="card-head"><h3><span class="ico"><i data-lucide="alarm-clock"></i></span>Cuotas vencidas</h3></div>${tablaCuotas(d.cuotasVencidas, true)}</div>
      </div>`;
  },

  /* ---------------- ADMIN_SISTEMA: Tiendas ---------------- */
  async tiendas(v) {
    let admins = [];
    await crud(v, {
      crumb: "Administración > Gestión de tiendas", titulo: "Gestión de tiendas", sub: "Administra los establecimientos registrados en la plataforma.",
      icono: "store", lista: "Listado de tiendas", nuevo: "Nueva tienda", editar: "Editar tienda", iconoForm: "store", ruta: "/tiendas", id: "idTienda",
      columnas: ["RUC", "Razón social", "Nombre comercial", "Giro", "Administrador", "Estado", "Registro"],
      cargar: () => api.get("/tiendas"),
      fila: (t) => [t.ruc, fmt.esc(t.razonSocial), `<span class="strong">${fmt.esc(t.nombreComercial)}</span>`, fmt.esc(t.giroNegocio), fmt.esc(t.nombreAdmin), ui.estado(t.estado), fmt.fecha(t.fechaRegistro)],
      preparar: async (frm) => {
        admins = (await api.get("/usuarios?rol=ADMIN_TIENDA")).filter((u) => u.estado);
        frm.querySelector("[name=idUsuarioAdmin]").innerHTML = `<option value="">Selecciona un administrador</option>` + admins.map((u) => `<option value="${u.idUsuario}">${fmt.esc(u.nombresCompletos)}</option>`).join("");
      },
      form: campo("RUC", `<input name="ruc" maxlength="11" placeholder="Ingresa el RUC de la tienda" required>`, "Registro Único de Contribuyente: 11 dígitos.", true)
        + campo("Razón social", `<input name="razonSocial" placeholder="Ingresa la razón social" required>`, "", true)
        + campo("Nombre comercial", `<input name="nombreComercial" placeholder="Nombre con el que operará la tienda" required>`, "", true)
        + campo("Giro del negocio", `<select name="giroNegocio">${opts(GIROS)}</select>`, "Rubro principal: bodega, botica, ferretería…", true)
        + campo("Dirección", `<input name="direccion" placeholder="Ingresa la dirección del establecimiento" required>`, "", true)
        + campo("Teléfono", `<div class="input-group"><span>+51</span><input name="telefono" placeholder="987 654 321"></div>`)
        + campo("Administrador", `<select name="idUsuarioAdmin" data-tipo="int" required></select>`, "Usuario con rol ADMIN_TIENDA que gestionará la tienda.")
        + campo("Estado", estadoSel, "", true),
    });
  },

  /* ---------------- ADMIN_SISTEMA: Usuarios ---------------- */
  async usuarios(v) {
    await crud(v, {
      crumb: "Administración > Usuarios", titulo: "Usuarios", sub: "Cuentas de acceso del sistema y sus roles.",
      icono: "users", lista: "Listado de usuarios", nuevo: "Nuevo usuario", editar: "Editar usuario", iconoForm: "user-plus", ruta: "/usuarios", id: "idUsuario",
      columnas: ["Usuario", "Nombre", "Email", "Rol", "Estado", "Creación"],
      cargar: () => api.get("/usuarios"),
      fila: (u) => [`<span class="strong">${fmt.esc(u.username)}</span>`, fmt.esc(u.nombresCompletos), fmt.esc(u.email), `<span class="badge b-gold">${u.rol}</span>`, ui.estado(u.estado), fmt.fecha(u.fechaCreacion)],
      form: campo("Nombre de usuario", `<input name="username" required>`, "", true)
        + campo("Nombres completos", `<input name="nombresCompletos" required>`, "", true)
        + campo("Email", `<input name="email" type="email" required>`, "", true)
        + campo("Rol", `<select name="rol">${opts(["ADMIN_TIENDA", "ADMIN_SISTEMA", "CLIENTE"])}</select>`)
        + campo("Estado", estadoSel)
        + `<div class="field full" id="boxPass">${`<label>Contraseña ${ui.tip("Mínimo 6 caracteres. Se guarda cifrada (PBKDF2).")}</label><input name="password" type="password">`}</div>`,
      alEditar: (frm) => { frm.querySelector("#boxPass").classList.add("hide"); frm.querySelector("[name=username]").readOnly = true; },
      alLimpiar: (frm) => { frm.querySelector("#boxPass").classList.remove("hide"); frm.querySelector("[name=username]").readOnly = false; },
    });
  },

  /* ---------------- ADMIN_TIENDA: Productos ---------------- */
  async productos(v) {
    await crud(v, {
      crumb: "Principal > Productos y servicios", titulo: "Productos y servicios", sub: "Catálogo con precio al contado y precio de crédito.",
      icono: "package", lista: "Catálogo", nuevo: "Nuevo producto", editar: "Editar producto", iconoForm: "package-plus", ruta: "/productos", id: "idProducto",
      columnas: ["Código", "Producto", "$Contado", "$Crédito", "Modalidades", "Estado"],
      cargar: () => api.get(`/productos?idTienda=${idTienda()}`),
      extra: () => ({ idTienda: idTienda() }),
      fila: (p) => [p.codigo, `<span class="strong">${fmt.esc(p.nombre)}</span><small>${fmt.esc(p.marca || "")} ${fmt.esc(p.unidadMedida)}</small>`,
        { html: fmt.dinero(p.precioContado), num: 1 }, { html: `<b>${fmt.dinero(p.precioCredito)}</b>`, num: 1 },
        (p.permiteFinMes ? '<span class="badge b-info">Fin de mes</span> ' : "") + (p.permiteCuotas ? '<span class="badge b-gold">Cuotas</span>' : ""), ui.estado(p.estado)],
      form: campo("Código", `<input name="codigo" required>`) + campo("Unidad", `<select name="unidadMedida">${opts(["UNIDAD", "KG", "LITRO", "PAQUETE", "CAJA", "SERVICIO"])}</select>`)
        + campo("Nombre", `<input name="nombre" required>`, "", true)
        + campo("Descripción", `<input name="descripcion" required>`, "", true)
        + campo("Marca", `<input name="marca">`) + campo("Proveedor", `<input name="proveedor">`)
        + campo("Precio contado", `<input name="precioContado" data-tipo="num" type="number" step="0.01" min="0.01" required>`)
        + campo("Precio crédito", `<input name="precioCredito" data-tipo="num" type="number" step="0.01" min="0.01" required>`, "Precio que se cobra al vender al crédito.")
        + `<label class="check"><input type="checkbox" name="permiteFinMes" checked> Permite fin de mes</label><label class="check"><input type="checkbox" name="permiteCuotas" checked> Permite cuotas</label>`
        + campo("URL de imagen", `<input name="imagenUrl" placeholder="https://…">`, "", true)
        + campo("Estado", estadoSel, "", true),
      alLimpiar: (frm) => { frm.permiteFinMes.checked = true; frm.permiteCuotas.checked = true; },
    });
  },

  /* ---------------- ADMIN_TIENDA: Clientes ---------------- */
  async clientes(v) {
    const tasaCampos = (pref, nombre) =>
      campo("Tipo de tasa", `<select name="tipo${pref}">${opts(["EFECTIVA", "NOMINAL"])}</select>`, "EFECTIVA: ya incluye la capitalización. NOMINAL: requiere indicar cada cuánto se capitaliza.")
      + campo(`${nombre} (%)`, `<input name="${pref === "Tasa" ? "tasaInteres" : "tasaMora"}" data-tipo="pct" type="number" step="0.0000001" min="0" ${pref === "Tasa" ? "required" : ""}>`, "Escríbela en porcentaje. Ej.: 24 = 24 %.")
      + campo("Periodo", `<select name="periodo${pref === "Tasa" ? "Tasa" : "TasaMora"}">${opts(PERIODOS)}</select>`)
      + `<div class="field cap-${pref}">${`<label>Capitalización ${ui.tip("Solo para tasas nominales: periodo en que se capitalizan los intereses.")}</label><select name="capitalizacion${pref === "Tasa" ? "Tasa" : "Mora"}"><option value="">—</option>${opts(PERIODOS.slice(1))}</select>`}</div>`;

    await crud(v, {
      crumb: "Principal > Clientes", titulo: "Clientes", sub: "Vecinos con línea de crédito y sus condiciones.",
      icono: "users", lista: "Cartera de clientes", nuevo: "Nuevo cliente", editar: "Editar cliente", iconoForm: "user-plus", ruta: "/clientes", id: "idCliente",
      columnas: ["Cliente", "$Límite", "Disponible", "Tasa", "Ciclo", "Estado"],
      cargar: () => api.get(`/clientes?idTienda=${idTienda()}`),
      extra: () => ({ idTienda: idTienda() }),
      fila: (c) => {
        const uso = c.limiteCredito ? (c.creditoUtilizado / c.limiteCredito) * 100 : 0;
        return [`<span class="strong">${fmt.esc(c.nombres + " " + c.apellidos)}</span><small>DNI ${c.dni}${c.username ? " · @" + fmt.esc(c.username) : ""}</small>`,
          { html: fmt.dinero(c.limiteCredito, c.moneda), num: 1 },
          `<b class="tnum">${fmt.dinero(c.creditoDisponible, c.moneda)}</b><div class="bar" style="width:120px"><i style="width:${uso}%"></i></div>`,
          `${c.tipoTasa === "NOMINAL" ? "TN" : "TE"} ${c.periodoTasa.slice(0, 1) + c.periodoTasa.slice(1).toLowerCase()} ${fmt.pct(c.tasaInteres, 2)}<small>Mora ${fmt.pct(c.tasaMora, 2)}</small>`,
          `Corte ${c.diaCorte} · Pago ${c.diaPago}<small>Máx. ${c.plazoMaximoMeses} meses</small>`, ui.estado(c.estado)];
      },
      form: `<div class="section-title">Datos personales</div>`
        + campo("DNI", `<input name="dni" maxlength="8" required>`) + campo("Teléfono", `<input name="telefono">`)
        + campo("Nombres", `<input name="nombres" required>`) + campo("Apellidos", `<input name="apellidos" required>`)
        + campo("Dirección", `<input name="direccion">`, "", true)
        + `<div class="section-title">Línea de crédito</div>`
        + campo("Moneda", `<select name="moneda"><option value="PEN">Soles (PEN)</option><option value="USD">Dólares (USD)</option></select>`)
        + campo("Límite de crédito", `<input name="limiteCredito" data-tipo="num" type="number" step="0.01" min="1" required>`, "Monto máximo que el cliente puede deber a la vez.")
        + `<div class="section-title">Tasa compensatoria</div>` + tasaCampos("Tasa", "Tasa")
        + `<div class="section-title">Tasa moratoria</div>` + tasaCampos("TasaMora", "Tasa moratoria")
        + `<div class="section-title">Ciclo de facturación</div>`
        + campo("Día de corte", `<input name="diaCorte" data-tipo="int" type="number" min="1" max="28" required>`, "Día del mes en que se cierra el ciclo y se genera el estado de cuenta (1–28).")
        + campo("Hora de corte", `<input name="horaCorte" data-tipo="time" type="time" step="1" value="23:59:59">`, "Compras después de esta hora pasan al ciclo siguiente.")
        + campo("Día de pago", `<input name="diaPago" data-tipo="int" type="number" min="1" max="28" required>`, "Si es mayor que el día de corte, se paga el mismo mes; si no, el mes siguiente.")
        + campo("Plazo máximo (meses)", `<input name="plazoMaximoMeses" data-tipo="int" type="number" min="1" max="360" required>`, "Número máximo de cuotas permitido.")
        + `<div class="section-title">Cuenta de acceso (opcional)</div>`
        + campo("Usuario", `<input name="username" placeholder="Para que vea 'Mi cuenta'">`) + campo("Contraseña", `<input name="password" type="password">`)
        + campo("Email", `<input name="email" type="email">`, "", true)
        + campo("Estado", estadoSel, "", true),
      alCambiar: (frm) => {
        frm.querySelector(".cap-Tasa").classList.toggle("hide", frm.tipoTasa.value !== "NOMINAL");
        frm.querySelector(".cap-TasaMora").classList.toggle("hide", frm.tipoTasaMora.value !== "NOMINAL");
      },
      alLimpiar: (frm) => { frm.horaCorte.value = "23:59:59"; frm.tipoTasa.value = "EFECTIVA"; frm.tipoTasaMora.value = "EFECTIVA"; },
    });
  },

  /* ---------------- ADMIN_TIENDA: Nueva compra ---------------- */
  async "nueva-compra"(v) {
    const [clientes, productos] = await Promise.all([
      api.get(`/clientes?idTienda=${idTienda()}`), api.get(`/productos?idTienda=${idTienda()}&soloActivos=true`)]);
    const activos = clientes.filter((c) => c.estado);
    let carrito = [];

    v.innerHTML = cabecera("Transacciones > Nueva compra", "Nueva compra al crédito", "Registra la venta y genera su cronograma con el método francés.") + `
      <div class="grid-2">
        <div>
          <div class="card"><div class="card-head"><h3><span class="ico"><i data-lucide="user-round"></i></span>1. Cliente</h3></div>
            <div class="card-body"><div class="field"><select id="cli"><option value="">Selecciona un cliente</option>${activos.map((c) => `<option value="${c.idCliente}">${fmt.esc(c.apellidos + ", " + c.nombres)} · DNI ${c.dni}</option>`).join("")}</select></div>
            <div id="infoCli" class="mt-s"></div></div></div>
          <div class="card mt"><div class="card-head"><h3><span class="ico"><i data-lucide="package"></i></span>2. Productos</h3></div>
            <div class="card-body"><div class="cart-row">
              <div class="field"><label>Producto</label><select id="prod">${productos.map((p) => `<option value="${p.idProducto}">${fmt.esc(p.nombre)} — ${fmt.dinero(p.precioCredito)}</option>`).join("")}</select></div>
              <div class="field"><label>Cantidad</label><input id="cant" type="number" min="0.01" step="0.01" value="1"></div>
              <button class="btn btn-outline" id="btnAdd"><i data-lucide="plus"></i> Agregar</button></div>
              <div id="carrito" class="mt"></div></div></div>
          <div class="card mt" id="resultado"></div>
        </div>
        <div class="card"><div class="card-head"><h3><span class="ico"><i data-lucide="settings-2"></i></span>3. Condiciones</h3></div>
          <div class="card-body">
            <div class="field"><label>Modalidad ${ui.tip("Fin de mes: un solo pago en la fecha de pago. Cuotas: gracia total hasta la fecha de pago y luego cuotas fijas mensuales.")}</label>
              <div class="radio-cards"><label><input type="radio" name="mod" value="CUOTAS" checked><b>Cuotas</b><small>Método francés</small></label>
              <label><input type="radio" name="mod" value="FIN_DE_MES"><b>Fin de mes</b><small>Pago único</small></label></div></div>
            <div class="field mt" id="boxCuotas"><label>Número de cuotas</label><input id="ncuotas" type="number" min="2" value="3"><div class="hint" id="hintPlazo"></div></div>
            <div class="field mt"><label>Fecha y hora de compra ${ui.tip("Define el ciclo: si es posterior a la hora de corte, la compra pasa al siguiente corte.")}</label><input id="fcompra" type="datetime-local" value="${fmt.ahoraLocal()}"></div>
            <button class="btn btn-outline btn-block mt" id="btnCalc"><i data-lucide="calculator"></i> Calcular cronograma</button>
            <button class="btn btn-primary btn-block mt-s" id="btnReg" disabled><i data-lucide="check"></i> Registrar compra</button>
            <p class="hint muted mt-s">Primero calcula para revisar el cronograma; luego registra.</p>
          </div></div>
      </div>`;

    const $ = (s) => v.querySelector(s);
    const dto = () => ({ idTienda: idTienda(), idCliente: Number($("#cli").value) || null, fechaCompra: $("#fcompra").value + ":00",
      modalidadPago: v.querySelector("[name=mod]:checked").value, numeroCuotas: Number($("#ncuotas").value),
      items: carrito.map((i) => ({ idProducto: i.p.idProducto, cantidad: i.cant })) });
    const invalidar = () => { $("#btnReg").disabled = true; };

    function pintarCarrito() {
      const total = carrito.reduce((s, i) => s + i.cant * i.p.precioCredito, 0);
      $("#carrito").innerHTML = carrito.length ? `<div class="table-wrap"><table><thead><tr><th>Producto</th><th class="num">Cant.</th><th class="num">Precio</th><th class="num">Subtotal</th><th></th></tr></thead><tbody>
        ${carrito.map((i, k) => `<tr><td>${fmt.esc(i.p.nombre)}</td><td class="num">${i.cant}</td><td class="num">${fmt.dinero(i.p.precioCredito)}</td><td class="num">${fmt.dinero(i.cant * i.p.precioCredito)}</td><td><button class="icon-btn" data-del="${k}"><i data-lucide="trash-2"></i></button></td></tr>`).join("")}
        <tr class="total"><td colspan="3">Total</td><td class="num">${fmt.dinero(total)}</td><td></td></tr></tbody></table></div>` : ui.vacio("Agrega productos a la compra.");
      ui.icons(); invalidar();
    }
    $("#cli").onchange = () => {
      const c = activos.find((x) => x.idCliente == $("#cli").value);
      $("#infoCli").innerHTML = c ? `<div class="summary"><div class="gold"><small>Disponible</small><b>${fmt.dinero(c.creditoDisponible, c.moneda)}</b></div>
        <div><small>Tasa</small><b>${fmt.pct(c.tasaInteres, 2)}</b></div><div><small>Corte / pago</small><b>${c.diaCorte} / ${c.diaPago}</b></div><div><small>Plazo máx.</small><b>${c.plazoMaximoMeses} m</b></div></div>` : "";
      $("#hintPlazo").textContent = c ? `Máximo ${c.plazoMaximoMeses} cuotas para este cliente.` : "";
      invalidar();
    };
    $("#btnAdd").onclick = () => {
      const p = productos.find((x) => x.idProducto == $("#prod").value), cant = Number($("#cant").value);
      if (!p || !(cant > 0)) return ui.toast("Elige un producto y una cantidad válida.", true);
      const ya = carrito.find((i) => i.p.idProducto === p.idProducto);
      ya ? (ya.cant += cant) : carrito.push({ p, cant });
      pintarCarrito();
    };
    $("#carrito").onclick = (e) => { const b = e.target.closest("[data-del]"); if (b) { carrito.splice(b.dataset.del, 1); pintarCarrito(); } };
    v.querySelectorAll("[name=mod]").forEach((r) => r.onchange = () => { $("#boxCuotas").classList.toggle("hide", r.value === "FIN_DE_MES" && r.checked); invalidar(); });
    $("#ncuotas").oninput = invalidar; $("#fcompra").oninput = invalidar;

    $("#btnCalc").onclick = async () => {
      try {
        const r = await api.post("/compras/previsualizar", dto());
        $("#resultado").innerHTML = `<div class="card-head"><h3><span class="ico"><i data-lucide="sparkles"></i></span>Resultado</h3><div class="grow"></div>${ui.estado("SIMULACION")}</div>
          <div class="card-body">${resumenCompra(r)}${r.cronograma.length ? `<div class="mt">${tablaCronograma(r.cronograma, r.moneda)}</div>` : ""}</div>`;
        $("#btnReg").disabled = false; ui.icons();
      } catch (e) { $("#resultado").innerHTML = `<div class="card-body"><div class="notice bad"><i data-lucide="circle-alert"></i><div>${fmt.esc(e.message)}</div></div></div>`; ui.icons(); invalidar(); }
    };
    $("#btnReg").onclick = async () => {
      try {
        const r = await api.post("/compras", dto());
        ui.toast(`Compra #${r.idCompra} registrada correctamente.`);
        location.hash = "#/compras"; setTimeout(() => verCompra(r.idCompra), 300);
      } catch (e) { ui.toast(e.message, true); }
    };
    pintarCarrito();
  },

  /* ---------------- ADMIN_TIENDA: Compras ---------------- */
  async compras(v) {
    const lista = await api.get(`/compras?idTienda=${idTienda()}`);
    v.innerHTML = cabecera("Transacciones > Compras", "Compras al crédito", "Historial de ventas con su cronograma.", `<a class="btn btn-gold" href="#/nueva-compra"><i data-lucide="plus"></i> Nueva compra</a>`)
      + `<div class="card">${tablaCompras(lista)}<div class="card-foot">Mostrando ${lista.length} compra(s)</div></div>`;
  },

  /* ---------------- ADMIN_TIENDA: Estados de cuenta ---------------- */
  async estados(v) {
    const [lista, clientes] = await Promise.all([api.get(`/estados-cuenta?idTienda=${idTienda()}`), api.get(`/clientes?idTienda=${idTienda()}`)]);
    v.innerHTML = cabecera("Transacciones > Estados de cuenta", "Estados de cuenta", "Se generan en la fecha de corte de cada cliente.") + `
      <div class="grid-half">
        <div class="card"><div class="card-head"><h3><span class="ico"><i data-lucide="wand-sparkles"></i></span>Generar cortes pendientes</h3></div>
          <div class="card-body"><div class="field"><label>Fecha de referencia ${ui.tip("Genera todos los estados de cuenta cuyo corte sea anterior o igual a esta fecha.")}</label><input type="date" id="fref" value="${fmt.hoy()}"></div>
          <button class="btn btn-primary btn-block mt" id="btnPend"><i data-lucide="play"></i> Generar todos</button></div></div>
        <div class="card"><div class="card-head"><h3><span class="ico"><i data-lucide="file-plus"></i></span>Generar corte de un cliente</h3></div>
          <div class="card-body"><div class="form-grid"><div class="field"><label>Cliente</label><select id="gcli">${clientes.map((c) => `<option value="${c.idCliente}">${fmt.esc(c.apellidos + ", " + c.nombres)}</option>`).join("")}</select></div>
          <div class="field"><label>Fecha de corte</label><input type="date" id="gfc" value="${fmt.hoy()}"></div></div>
          <button class="btn btn-outline btn-block mt" id="btnUno"><i data-lucide="file-plus"></i> Generar</button></div></div>
      </div>
      <div class="card mt"><div class="card-head"><h3><span class="ico"><i data-lucide="file-text"></i></span>Listado</h3></div>${tablaEstados(lista, true)}</div>`;
    v.querySelector("#btnPend").onclick = async () => {
      try { const r = await api.post("/estados-cuenta/generar-pendientes", { idTienda: idTienda(), fechaReferencia: v.querySelector("#fref").value });
        ui.toast(r.length ? `${r.length} estado(s) de cuenta generado(s).` : "No había cortes pendientes."); Vistas.estados(v).then(ui.icons); }
      catch (e) { ui.toast(e.message, true); }
    };
    v.querySelector("#btnUno").onclick = async () => {
      try { const r = await api.post("/estados-cuenta/generar", { idTienda: idTienda(), idCliente: Number(v.querySelector("#gcli").value), fechaCorte: v.querySelector("#gfc").value });
        ui.toast(`Estado de cuenta #${r.idEstadoCuenta} listo.`); await Vistas.estados(v); ui.icons(); verEstado(r.idEstadoCuenta, true); }
      catch (e) { ui.toast(e.message, true); }
    };
  },

  /* ---------------- ADMIN_TIENDA: Pagos ---------------- */
  async pagos(v) {
    const [estados, historial] = await Promise.all([api.get(`/estados-cuenta?idTienda=${idTienda()}`), api.get(`/pagos?idTienda=${idTienda()}`)]);
    const porCobrar = estados.filter((e) => e.estado !== "PAGADO");
    const pre = paramHash("ec");
    v.innerHTML = cabecera("Transacciones > Pagos", "Registrar pago", "Solo se acepta el pago total exacto; se imputa por prelación.") + `
      <div class="grid-2">
        <div class="card" id="liq">${ui.vacio("Elige un estado de cuenta y calcula el total a pagar.")}</div>
        <div class="card"><div class="card-head"><h3><span class="ico"><i data-lucide="wallet"></i></span>Datos del pago</h3></div>
          <form class="card-body" id="frmPago">
            <div class="field"><label>Estado de cuenta</label><select id="ec" required><option value="">Selecciona…</option>${porCobrar.map((e) => `<option value="${e.idEstadoCuenta}" ${e.idEstadoCuenta == pre ? "selected" : ""}>#${e.idEstadoCuenta} · ${fmt.esc(e.nombreCliente)} · ${fmt.dinero(e.totalExigible)} (${e.estado.toLowerCase()})</option>`).join("")}</select></div>
            <div class="field mt"><label>Fecha y hora del pago ${ui.tip("Si es posterior a la fecha de pago, se cobra interés moratorio por los días de atraso.")}</label><input id="fpago" type="datetime-local" value="${fmt.ahoraLocal()}"></div>
            <button type="button" class="btn btn-outline btn-block mt" id="btnLiq"><i data-lucide="calculator"></i> Calcular total a pagar</button>
            <div class="field mt"><label>Monto a pagar</label><input id="monto" readonly placeholder="Se completa al calcular"></div>
            <div class="form-grid mt"><div class="field"><label>Medio de pago</label><select id="medio">${opts(MEDIOS)}</select></div>
            <div class="field"><label>Comprobante</label><input id="comp" placeholder="N.° operación / boleta"></div></div>
            <button class="btn btn-gold btn-block mt" id="btnPagar" disabled><i data-lucide="badge-check"></i> Registrar pago</button>
          </form></div>
      </div>
      <div class="card mt"><div class="card-head"><h3><span class="ico"><i data-lucide="history"></i></span>Historial de pagos</h3></div>${tablaPagos(historial)}</div>`;

    const $ = (s) => v.querySelector(s);
    let total = null;
    const reset = () => { total = null; $("#monto").value = ""; $("#btnPagar").disabled = true; };
    $("#ec").onchange = reset; $("#fpago").oninput = reset;
    $("#btnLiq").onclick = async () => {
      if (!$("#ec").value) return ui.toast("Selecciona un estado de cuenta.", true);
      try {
        const l = await api.get(`/estados-cuenta/${$("#ec").value}/liquidacion?fechaPagoReal=${$("#fpago").value}:00`);
        total = l.totalAPagar; $("#monto").value = fmt.dinero(total); $("#btnPagar").disabled = false;
        $("#liq").innerHTML = `<div class="card-head"><h3><span class="ico"><i data-lucide="scale"></i></span>Liquidación del estado #${l.idEstadoCuenta}</h3></div><div class="card-body">
          <div class="summary"><div><small>Fecha de pago pactada</small><b>${fmt.fecha(l.fechaPagoPactada)}</b></div><div><small>Días de mora</small><b>${l.diasMora}</b></div>
          <div><small>Total exigible</small><b>${fmt.dinero(l.totalExigible)}</b></div><div><small>Interés moratorio</small><b>${fmt.dinero(l.interesMoratorio)}</b></div>
          <div class="gold"><small>Total a pagar</small><b>${fmt.dinero(l.totalAPagar)}</b></div></div>
          <h3 class="mt" style="font-size:15px">Prelación del pago ${ui.tip("Orden de imputación: 1.° interés moratorio, 2.° interés compensatorio, 3.° capital.")}</h3>
          <div class="table-wrap mt-s"><table><thead><tr><th>Concepto</th><th class="num">1.° Mora</th><th class="num">2.° Interés</th><th class="num">3.° Capital</th><th class="num">Total</th></tr></thead><tbody>
          ${l.prelacion.map((p) => `<tr><td>Compra #${p.idCompra}${p.numeroCuota ? " · cuota " + p.numeroCuota : " · fin de mes"}</td><td class="num">${fmt.dinero(p.montoMora)}</td><td class="num">${fmt.dinero(p.montoCompensatorio)}</td><td class="num">${fmt.dinero(p.montoCapital)}</td><td class="num strong">${fmt.dinero(p.total)}</td></tr>`).join("")}
          </tbody></table></div></div>`;
        ui.icons();
      } catch (e) { ui.toast(e.message, true); }
    };
    $("#frmPago").onsubmit = async (e) => {
      e.preventDefault();
      try {
        const r = await api.post("/pagos", { idEstadoCuenta: Number($("#ec").value), fechaPagoReal: $("#fpago").value + ":00", montoPagado: total, medioPago: $("#medio").value, comprobante: $("#comp").value || null });
        ui.toast(`Pago #${r.idPago} registrado. Estado de cuenta ${r.estadoCuenta.toLowerCase()}.`);
        location.hash = "#/pagos"; Vistas.pagos(v).then(ui.icons);
      } catch (ex) { ui.toast(ex.message, true); }
    };
    if (pre) $("#btnLiq").click();
  },

  /* ---------------- Simulador (todos los roles) ---------------- */
  async simulador(v) {
    v.innerHTML = cabecera("Herramientas > Simulador", "Simulador del método francés", "Resuelve un problema paso a paso. No guarda nada en la base de datos.") + `
      <div class="grid-2" style="grid-template-columns: 380px minmax(0,1fr)">
        <div class="card"><div class="card-head"><h3><span class="ico"><i data-lucide="sliders-horizontal"></i></span>Datos del problema</h3></div>
          <form class="card-body" id="frmSim"><div class="form-grid">
            <div class="section-title">Operación</div>
            ${campo("Capital", `<input name="capital" data-tipo="num" type="number" step="0.01" value="600" required>`)}
            ${campo("Moneda", `<select name="moneda"><option>PEN</option><option>USD</option></select>`)}
            <div class="field full"><div class="radio-cards"><label><input type="radio" name="modalidadPago" value="CUOTAS" checked><b>Cuotas</b><small>Gracia total + francés</small></label><label><input type="radio" name="modalidadPago" value="FIN_DE_MES"><b>Fin de mes</b><small>Pago único</small></label></div></div>
            ${campo("N.° de cuotas", `<input name="numeroCuotas" data-tipo="int" type="number" min="2" value="3">`)}
            ${campo("Fecha de compra", `<input name="fechaCompra" data-tipo="dt" type="datetime-local" value="2026-09-15T10:00">`)}
            <div class="section-title">Tasa</div>
            ${campo("Tipo", `<select name="tipoTasa"><option>NOMINAL</option><option>EFECTIVA</option></select>`)}
            ${campo("Tasa (%)", `<input name="tasa" data-tipo="pct" type="number" step="0.0000001" value="24" required>`)}
            ${campo("Periodo", `<select name="periodoTasa">${opts(PERIODOS, "ANUAL")}</select>`)}
            <div class="field" id="simCap"><label>Capitalización</label><select name="capitalizacionTasa">${opts(PERIODOS.slice(1), "MENSUAL")}</select></div>
            <div class="section-title">Ciclo</div>
            ${campo("Día de corte", `<input name="diaCorte" data-tipo="int" type="number" min="1" max="28" value="20">`)}
            ${campo("Día de pago", `<input name="diaPago" data-tipo="int" type="number" min="1" max="28" value="26">`)}
            <div class="section-title">Mora (opcional)</div>
            ${campo("Tasa moratoria (%)", `<input name="tasaMora" data-tipo="pct" type="number" step="0.0000001" placeholder="12">`, "TEA moratoria. Déjala vacía si no quieres calcular mora.")}
            ${campo("Fecha real de pago", `<input name="fechaPagoReal" data-tipo="dt" type="datetime-local">`)}
          </div><button class="btn btn-primary btn-block mt"><i data-lucide="calculator"></i> Resolver</button></form></div>
        <div class="card" id="simRes">${ui.vacio("Completa los datos y presiona Resolver. Los valores por defecto son el juego de prueba 2 del informe.")}</div>
      </div>`;
    const frm = v.querySelector("#frmSim");
    const sync = () => {
      v.querySelector("#simCap").classList.toggle("hide", frm.tipoTasa.value !== "NOMINAL");
      frm.numeroCuotas.closest(".field").classList.toggle("hide", frm.querySelector("[name=modalidadPago]:checked").value === "FIN_DE_MES");
    };
    frm.onchange = sync; sync();
    frm.onsubmit = async (e) => {
      e.preventDefault();
      const d = ui.leer(frm);
      d.modalidadPago = frm.querySelector("[name=modalidadPago]:checked").value;
      if (d.tipoTasa === "EFECTIVA") d.capitalizacionTasa = null;
      if (d.tasaMora) { d.tipoTasaMora = "EFECTIVA"; d.periodoTasaMora = "ANUAL"; }
      try {
        const r = await api.post("/calculadora/simular", d);
        const m = r.moneda;
        v.querySelector("#simRes").innerHTML = `<div class="card-head"><h3><span class="ico"><i data-lucide="sparkles"></i></span>Solución</h3></div><div class="card-body">
          <div class="summary">
            <div><small>Fecha de corte</small><b>${fmt.fecha(r.fechaCorte)}</b></div><div><small>Fecha de pago</small><b>${fmt.fecha(r.fechaPago)}</b></div>
            <div><small>Días de gracia</small><b>${r.diasGracia}</b></div><div><small>TEM</small><b>${fmt.pct(r.tem)}</b></div>
            <div><small>TEA equivalente</small><b>${fmt.pct(r.tea)}</b></div><div><small>Tasa de gracia</small><b>${fmt.pct(r.tasaGracia)}</b></div>
            ${r.capitalCapitalizado ? `<div><small>Capital capitalizado</small><b>${fmt.dinero(r.capitalCapitalizado, m)}</b></div><div class="gold"><small>Cuota fija</small><b>${fmt.dinero(r.cuotaFija, m)}</b></div>`
              : `<div><small>Interés compensatorio</small><b>${fmt.dinero(r.interesCompensatorio, m)}</b></div><div class="gold"><small>Total exigible</small><b>${fmt.dinero(r.totalExigible, m)}</b></div>`}
            <div><small>Total intereses</small><b>${fmt.dinero(r.totalIntereses, m)}</b></div><div class="gold"><small>Total pagado</small><b>${fmt.dinero(r.totalPagado, m)}</b></div>
            <div><small>TCEA</small><b>${fmt.pct(r.tcea, 2)}</b></div>
            ${r.diasMora !== null && r.diasMora !== undefined ? `<div><small>Días de mora</small><b>${r.diasMora}</b></div><div><small>Interés moratorio</small><b>${fmt.dinero(r.interesMoratorio, m)}</b></div><div class="gold"><small>Total con mora</small><b>${fmt.dinero(r.totalAPagarConMora, m)}</b></div>` : ""}
          </div>
          <h3 class="mt" style="font-size:15px">Paso a paso</h3><ol class="steps mt-s">${r.pasos.map((p) => `<li>${fmt.esc(p)}</li>`).join("")}</ol>
          <h3 class="mt" style="font-size:15px">Cronograma</h3><div class="mt-s">${tablaCronograma(r.cronograma, m)}</div></div>`;
        ui.icons();
      } catch (ex) { ui.toast(ex.message, true); }
    };
  },

  /* ---------------- CLIENTE: Mi cuenta ---------------- */
  async "mi-cuenta"(v) {
    if (!idCliente()) { v.innerHTML = ui.vacio("Tu usuario aún no está vinculado a una tienda."); return; }
    const r = await api.get(`/dashboard/cliente/${idCliente()}`);
    const uso = r.limiteCredito ? (r.creditoUtilizado / r.limiteCredito) * 100 : 0;
    v.innerHTML = cabecera("Mi crédito > Mi cuenta", `Hola, ${fmt.esc(r.nombreCliente.split(" ")[0])}`, `Tu línea de crédito en ${fmt.esc(r.nombreTienda)}.`) + `
      <div class="grid-cols">
        ${kpi("wallet", "Crédito disponible", fmt.dinero(r.creditoDisponible, r.moneda), `Línea de ${fmt.dinero(r.limiteCredito, r.moneda)}`, 100 - uso)}
        ${kpi("credit-card", "Crédito utilizado", fmt.dinero(r.creditoUtilizado, r.moneda), `${uso.toFixed(0)} % de tu línea`)}
        ${kpi("calendar", "Próxima fecha de pago", fmt.fecha(r.proximaFechaPago), "Paga a tiempo y evita la mora")}
        ${kpi("shopping-bag", "Compras activas", r.comprasActivas)}
      </div>
      <div class="card mt"><div class="card-head"><h3><span class="ico"><i data-lucide="file-text"></i></span>Por pagar</h3></div>${tablaEstados(r.estadosPorPagar, false)}</div>
      <div class="grid-half mt">
        <div class="card"><div class="card-head"><h3><span class="ico"><i data-lucide="calendar-clock"></i></span>Próximas cuotas</h3></div>${tablaCuotas(r.proximasCuotas, false)}</div>
        <div class="card"><div class="card-head"><h3><span class="ico"><i data-lucide="history"></i></span>Últimos pagos</h3></div>${tablaPagos(r.ultimosPagos)}</div>
      </div>`;
  },
  async "mis-compras"(v) {
    const l = idCliente() ? await api.get(`/compras?idCliente=${idCliente()}`) : [];
    v.innerHTML = cabecera("Mi crédito > Mis compras", "Mis compras", "Toca el ojo para ver tu cronograma.") + `<div class="card">${tablaCompras(l)}</div>`;
  },
  async "mis-estados"(v) {
    const l = idCliente() ? await api.get(`/estados-cuenta?idCliente=${idCliente()}`) : [];
    v.innerHTML = cabecera("Mi crédito > Mis estados de cuenta", "Mis estados de cuenta", "Montos a pagar en cada fecha de pago.") + `<div class="card">${tablaEstados(l, false)}</div>`;
  },
  async "mis-pagos"(v) {
    const l = idCliente() ? await api.get(`/pagos?idCliente=${idCliente()}`) : [];
    v.innerHTML = cabecera("Mi crédito > Mis pagos", "Mis pagos", "Historial y distribución de cada pago.") + `<div class="card">${tablaPagos(l)}</div>`;
  },
};
