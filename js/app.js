/* =========================================================
   Menú según el rol y enrutador (#/ruta)
   ========================================================= */
const S = Sesion.obtener();
if (!S) location.href = "index.html";

const MENUS = {
  ADMIN_SISTEMA: [
    ["Administración"],
    ["tiendas", "store", "Tiendas"],
    ["usuarios", "users", "Usuarios"],
    ["Herramientas"],
    ["simulador", "calculator", "Simulador"],
  ],
  ADMIN_TIENDA: [
    ["Principal"],
    ["dashboard", "layout-dashboard", "Dashboard"],
    ["clientes", "users", "Clientes"],
    ["productos", "package", "Productos y servicios"],
    ["Transacciones"],
    ["nueva-compra", "shopping-cart", "Nueva compra"],
    ["compras", "receipt", "Compras"],
    ["estados", "file-text", "Estados de cuenta"],
    ["pagos", "wallet", "Pagos"],
    ["Herramientas"],
    ["simulador", "calculator", "Simulador"],
  ],
  CLIENTE: [
    ["Mi crédito"],
    ["mi-cuenta", "user-round", "Mi cuenta"],
    ["mis-compras", "receipt", "Mis compras"],
    ["mis-estados", "file-text", "Mis estados de cuenta"],
    ["mis-pagos", "wallet", "Mis pagos"],
    ["Herramientas"],
    ["simulador", "calculator", "Simulador"],
  ],
};

const ROL_TXT = { ADMIN_SISTEMA: "Administrador del sistema", ADMIN_TIENDA: "Administrador de tienda", CLIENTE: "Cliente" };

function pintarMenu(ruta) {
  const items = MENUS[S.rol] || [];
  document.getElementById("nav").innerHTML = items.map((it) =>
    it.length === 1
      ? `<div class="nav-label">${it[0]}</div>`
      : `<a href="#/${it[0]}" class="${it[0] === ruta ? "active" : ""}"><i data-lucide="${it[1]}"></i>${it[2]}</a>`
  ).join("");
}

async function navegar() {
  const ruta = (location.hash.replace("#/", "") || "").split("?")[0] || (MENUS[S.rol] || [])[1]?.[0];
  pintarMenu(ruta);
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("buscarGlobal").value = "";
  const vista = document.getElementById("vista");
  const fn = Vistas[ruta];
  if (!fn) { vista.innerHTML = ui.vacio("Página no encontrada."); ui.icons(); return; }
  vista.innerHTML = `<div class="empty"><i data-lucide="loader"></i>Cargando…</div>`;
  ui.icons();
  try {
    await fn(vista);
  } catch (e) {
    vista.innerHTML = `<div class="notice bad"><i data-lucide="circle-alert"></i><div>${fmt.esc(e.message)}</div></div>`;
  }
  ui.icons();
  window.scrollTo(0, 0);
}

// Datos del usuario en la barra superior
document.getElementById("userName").textContent = S.nombresCompletos;
document.getElementById("userRol").textContent = (ROL_TXT[S.rol] || S.rol) + (S.nombreTienda ? " · " + S.nombreTienda : "");
document.getElementById("avatar").textContent = fmt.iniciales(S.nombresCompletos);
document.getElementById("buscarGlobal").addEventListener("input", (e) => ui.filtrar(e.target.value));

window.addEventListener("hashchange", navegar);
navegar();
