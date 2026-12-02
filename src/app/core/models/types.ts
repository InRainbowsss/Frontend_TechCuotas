export const PERIODOS = ['ANUAL', 'SEMESTRAL', 'TRIMESTRAL', 'BIMESTRAL', 'MENSUAL', 'QUINCENAL', 'DIARIA'] as const;
export const GIROS = ['Bodega', 'Minimarket', 'Botica', 'Ferretería', 'Panadería', 'Librería', 'Electrónica', 'Otro'] as const;
export const MEDIOS = ['EFECTIVO', 'YAPE', 'PLIN', 'TRANSFERENCIA', 'TARJETA'] as const;

export type RolUsuario = 'ADMIN_SISTEMA' | 'ADMIN_TIENDA' | 'CLIENTE';

export interface ClienteSesion {
  idCliente: number;
  idTienda?: number;
  nombreTienda?: string;
}

export interface UsuarioSesion {
  idUsuario?: number;
  username: string;
  nombresCompletos: string;
  rol: RolUsuario;
  idTienda?: number | null;
  nombreTienda?: string | null;
  token?: string;
  clientes?: ClienteSesion[];
}

export interface Tienda {
  idTienda: number;
  ruc: string;
  razonSocial: string;
  nombreComercial: string;
  giroNegocio: string;
  direccion: string;
  telefono?: string;
  idUsuarioAdmin: number;
  nombreAdmin?: string;
  estado: boolean;
  fechaRegistro?: string;
}

export interface Usuario {
  idUsuario: number;
  username: string;
  nombresCompletos: string;
  email: string;
  rol: RolUsuario;
  estado: boolean;
  fechaCreacion?: string;
}

export interface Producto {
  idProducto: number;
  idTienda?: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  marca?: string;
  proveedor?: string;
  unidadMedida: string;
  precioContado: number;
  precioCredito: number;
  permiteFinMes: boolean;
  permiteCuotas: boolean;
  imagenUrl?: string;
  estado: boolean;
}

export interface Cliente {
  idCliente: number;
  idTienda?: number;
  dni: string;
  nombres: string;
  apellidos: string;
  telefono?: string;
  direccion?: string;
  moneda: 'PEN' | 'USD';
  limiteCredito: number;
  creditoUtilizado: number;
  creditoDisponible: number;
  tipoTasa: 'EFECTIVA' | 'NOMINAL';
  tasaInteres: number;
  periodoTasa: string;
  capitalizacionTasa?: string | null;
  tipoTasaMora: 'EFECTIVA' | 'NOMINAL';
  tasaMora: number;
  periodoTasaMora: string;
  capitalizacionMora?: string | null;
  diaCorte: number;
  horaCorte?: string;
  diaPago: number;
  plazoMaximoMeses: number;
  username?: string;
  email?: string;
  estado: boolean;
}

export interface Cuota {
  numeroCuota: number;
  fechaVencimiento: string;
  saldoInicial: number;
  interes: number;
  amortizacion: number;
  cuotaFija: number;
  saldoInsoluto: number;
  estadoPago: string;
}

export interface DetalleCompra {
  codigo: string;
  nombreProducto: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Compra {
  idCompra?: number;
  nombreCliente?: string;
  moneda: 'PEN' | 'USD';
  modalidadPago: 'CUOTAS' | 'FIN_DE_MES';
  numeroCuotas?: number;
  fechaCompra?: string;
  tipoTasa?: string;
  periodoTasa?: string;
  tasa?: number;
  capitalizacionTasa?: string | null;
  estado?: string;
  montoTotal: number;
  fechaCorteAplicable: string;
  fechaPagoCorrespondiente: string;
  diasGracia: number;
  tasaGracia: number;
  capitalCapitalizado?: number;
  tem?: number;
  cuotaFija?: number;
  interesCompensatorio?: number;
  totalIntereses: number;
  totalAPagar: number;
  tcea: number;
  detalles?: DetalleCompra[];
  cronograma?: Cuota[];
}

export interface LineaEstadoCuenta {
  descripcion: string;
  fechaCompra: string;
  capitalExigible: number;
  interesCompensatorio: number;
  totalLinea: number;
  interesMoratorio: number;
}

export interface EstadoCuenta {
  idEstadoCuenta: number;
  nombreCliente: string;
  dniCliente?: string;
  nombreTienda?: string;
  moneda: 'PEN' | 'USD';
  fechaCorte: string;
  fechaPago: string;
  fechaConsulta?: string;
  totalCapital?: number;
  totalInteresCompensatorio?: number;
  totalExigible: number;
  diasMora?: number;
  interesMoratorio: number;
  totalAPagar: number;
  estado: string;
  idPago?: number | null;
  lineas?: LineaEstadoCuenta[];
}

export interface PrelacionLinea {
  idCompra: number;
  numeroCuota?: number | null;
  montoMora: number;
  montoCompensatorio: number;
  montoCapital: number;
  total: number;
}

export interface Liquidacion {
  idEstadoCuenta: number;
  fechaPagoPactada: string;
  diasMora: number;
  totalExigible: number;
  interesMoratorio: number;
  totalAPagar: number;
  prelacion: PrelacionLinea[];
}

export interface Pago {
  idPago: number;
  idEstadoCuenta: number;
  nombres: string;
  apellidos: string;
  fechaPagoReal: string;
  medioPago: string;
  comprobante?: string | null;
  montoMora: number;
  montoCompensatorio: number;
  montoCapital: number;
  montoPagado: number;
  estadoCuenta?: string;
}

export interface CuotaResumen {
  idCompra: number;
  numeroCuota: number;
  nombres: string;
  apellidos: string;
  fechaVencimiento: string;
  cuotaFija: number;
  diasMora?: number;
}

export interface DashboardTienda {
  nombreTienda: string;
  fecha: string;
  ventasMes: number;
  comprasVigentes: number;
  cobradoMes: number;
  estadosPagados: number;
  creditoUtilizado: number;
  lineaOtorgada: number;
  clientesActivos: number;
  estadosVencidos: number;
  estadosPorCobrar: EstadoCuenta[];
  proximasCuotas: CuotaResumen[];
  cuotasVencidas: CuotaResumen[];
}

export interface DashboardCliente {
  nombreCliente: string;
  nombreTienda: string;
  moneda: 'PEN' | 'USD';
  creditoDisponible: number;
  limiteCredito: number;
  creditoUtilizado: number;
  proximaFechaPago: string;
  comprasActivas: number;
  estadosPorPagar: EstadoCuenta[];
  proximasCuotas: CuotaResumen[];
  ultimosPagos: Pago[];
}

export interface SimulacionResultado {
  moneda: 'PEN' | 'USD';
  fechaCorte: string;
  fechaPago: string;
  diasGracia: number;
  tem: number;
  tea: number;
  tasaGracia: number;
  capitalCapitalizado?: number;
  cuotaFija?: number;
  interesCompensatorio?: number;
  totalExigible?: number;
  totalIntereses: number;
  totalPagado: number;
  tcea: number;
  diasMora?: number | null;
  interesMoratorio?: number;
  totalAPagarConMora?: number;
  pasos: string[];
  cronograma: Cuota[];
}
