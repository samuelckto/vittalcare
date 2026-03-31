"""
VittaCare — Backend Flask
Puerto: 8080
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector
from mysql.connector import pooling
from datetime import date, datetime
import os
from dotenv import load_dotenv
import decimal

load_dotenv()

app = Flask(__name__)
CORS(app)

db_config = {
    "host":     os.getenv("DB_HOST", "localhost"),
    "user":     os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASS", ""),
    "database": os.getenv("DB_NAME", "VittaCareDB"),
    "charset":  "utf8mb4",
}

pool = pooling.MySQLConnectionPool(pool_name="vittalcare_pool", pool_size=10, **db_config)

def get_conn():
    return pool.get_connection()

def serial(obj):
    if isinstance(obj, decimal.Decimal): return float(obj)
    if isinstance(obj, (datetime, date)): return obj.isoformat()
    raise TypeError(f"Type {type(obj)} not serializable")

def rows_to_json(cursor):
    cols = [d[0] for d in cursor.description]
    return [dict(zip(cols, row)) for row in cursor.fetchall()]

def ok(data, status=200):
    import json
    return app.response_class(response=json.dumps(data, default=serial), status=status, mimetype="application/json")

def err(msg, status=400):
    return jsonify({"error": msg}), status

def generar_folio(prefijo, tabla, conn):
    anio = date.today().year
    cur = conn.cursor()
    cur.execute(f"SELECT COUNT(*) FROM {tabla} WHERE YEAR(created_at) = %s", (anio,))
    total = cur.fetchone()[0]
    cur.close()
    return f"{prefijo}-{anio}-{str(total + 1).zfill(4)}"

# PACIENTES
@app.route("/api/pacientes", methods=["GET"])
def get_pacientes():
    q = request.args.get("q", "")
    conn = get_conn(); cur = conn.cursor()
    if q:
        cur.execute("SELECT * FROM pacientes WHERE nombre LIKE %s OR folio LIKE %s ORDER BY created_at DESC LIMIT 50", (f"%{q}%", f"%{q}%"))
    else:
        cur.execute("SELECT * FROM pacientes ORDER BY created_at DESC LIMIT 100")
    data = rows_to_json(cur); cur.close(); conn.close()
    return ok(data)

@app.route("/api/pacientes", methods=["POST"])
def crear_paciente():
    body = request.get_json()
    nombre, edad = body.get("nombre","").strip(), body.get("edad")
    if not nombre or not edad: return err("Nombre y edad son requeridos")
    conn = get_conn()
    try:
        folio = generar_folio("VC", "pacientes", conn)
        cur = conn.cursor()
        cur.execute("INSERT INTO pacientes (folio, nombre, edad, sexo, telefono, email) VALUES (%s,%s,%s,%s,%s,%s)",
                    (folio, nombre, edad, body.get("sexo","Otro"), body.get("telefono"), body.get("email")))
        conn.commit()
        cur.execute("SELECT * FROM pacientes WHERE folio = %s", (folio,))
        data = rows_to_json(cur)[0]; cur.close()
        return ok(data, 201)
    except Exception as e: conn.rollback(); return err(str(e))
    finally: conn.close()

# ESTUDIOS
@app.route("/api/estudios", methods=["GET"])
def get_estudios():
    conn = get_conn(); cur = conn.cursor()
    cur.execute("""SELECT e.*, c.nombre AS categoria, i.nombre AS insumo, i.stock_actual
        FROM estudios e
        JOIN categorias_estudio c ON c.id = e.categoria_id
        JOIN inventario i ON i.id = e.insumo_id
        WHERE e.activo = 1 ORDER BY c.nombre, e.nombre""")
    data = rows_to_json(cur); cur.close(); conn.close()
    return ok(data)

# INVENTARIO
@app.route("/api/inventario", methods=["GET"])
def get_inventario():
    conn = get_conn(); cur = conn.cursor()
    cur.execute("SELECT * FROM inventario ORDER BY nombre")
    data = rows_to_json(cur); cur.close(); conn.close()
    return ok(data)

@app.route("/api/inventario/alertas", methods=["GET"])
def get_alertas():
    conn = get_conn(); cur = conn.cursor()
    cur.execute("SELECT * FROM inventario WHERE stock_actual <= stock_minimo ORDER BY stock_actual ASC")
    data = rows_to_json(cur); cur.close(); conn.close()
    return ok(data)

@app.route("/api/inventario/<int:item_id>", methods=["PUT"])
def update_inventario(item_id):
    body = request.get_json(); conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("UPDATE inventario SET stock_actual=%s, stock_minimo=%s, costo_unitario=%s WHERE id=%s",
                    (body["stock_actual"], body["stock_minimo"], body["costo_unitario"], item_id))
        conn.commit()
        cur.execute("SELECT * FROM inventario WHERE id=%s", (item_id,))
        data = rows_to_json(cur)[0]; cur.close()
        return ok(data)
    except Exception as e: conn.rollback(); return err(str(e))
    finally: conn.close()

@app.route("/api/inventario/<int:item_id>/entrada", methods=["POST"])
def entrada_inventario(item_id):
    body = request.get_json()
    cantidad = int(body.get("cantidad", 0))
    referencia = body.get("referencia", "Entrada manual")
    if cantidad <= 0: return err("Cantidad inválida")
    conn = get_conn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT stock_actual FROM inventario WHERE id=%s FOR UPDATE", (item_id,))
        row = cur.fetchone()
        if not row: return err("Insumo no encontrado", 404)
        stock_antes = row[0]; nuevo_stock = stock_antes + cantidad
        cur.execute("UPDATE inventario SET stock_actual=%s WHERE id=%s", (nuevo_stock, item_id))
        cur.execute("INSERT INTO movimientos_inventario (insumo_id, tipo, cantidad, stock_antes, stock_despues, referencia) VALUES (%s,'entrada',%s,%s,%s,%s)",
                    (item_id, cantidad, stock_antes, nuevo_stock, referencia))
        conn.commit(); cur.close()
        return ok({"mensaje": "Stock actualizado", "stock_actual": nuevo_stock})
    except Exception as e: conn.rollback(); return err(str(e))
    finally: conn.close()

# VENTAS / POS
@app.route("/api/ventas", methods=["POST"])
def crear_venta():
    body = request.get_json()
    paciente_id = body.get("paciente_id")
    estudios_ids = body.get("estudios_ids", [])
    pago = float(body.get("pago_cliente", 0))
    metodo = body.get("metodo_pago", "efectivo")
    cajero = body.get("cajero", "Recepción")
    notas = body.get("notas")
    conn = get_conn()
    try:
        cur = conn.cursor()
        fmt_ids = ",".join(["%s"] * len(estudios_ids))
        cur.execute(f"SELECT id, precio, insumo_id, cantidad_insumo FROM estudios WHERE id IN ({fmt_ids})", estudios_ids)
        estudios = rows_to_json(cur)
        total = sum(float(e["precio"]) for e in estudios)
        if pago < total: return err("Pago insuficiente")
        folio = generar_folio("VTA", "ventas", conn)
        cur.execute("INSERT INTO ventas (folio_venta, paciente_id, total_venta, pago_cliente, metodo_pago, cajero, notas) VALUES (%s,%s,%s,%s,%s,%s,%s)",
                    (folio, paciente_id, total, pago, metodo, cajero, notas))
        venta_id = cur.lastrowid
        for est in estudios:
            cur.execute("INSERT INTO detalle_ventas (venta_id, estudio_id, precio_unit, cantidad) VALUES (%s,%s,%s,1)", (venta_id, est["id"], est["precio"]))
        for est in estudios:
            cur.execute("SELECT stock_actual FROM inventario WHERE id=%s FOR UPDATE", (est["insumo_id"],))
            stock_antes = cur.fetchone()[0]; nuevo = stock_antes - est["cantidad_insumo"]
            cur.execute("UPDATE inventario SET stock_actual=%s WHERE id=%s", (nuevo, est["insumo_id"]))
            cur.execute("INSERT INTO movimientos_inventario (insumo_id, venta_id, tipo, cantidad, stock_antes, stock_despues, referencia) VALUES (%s,%s,'salida',%s,%s,%s,%s)",
                        (est["insumo_id"], venta_id, est["cantidad_insumo"], stock_antes, nuevo, f"Venta {folio}"))
        conn.commit()
        cur.execute("SELECT v.*, p.nombre AS paciente, p.folio AS folio_paciente, p.edad FROM ventas v JOIN pacientes p ON p.id=v.paciente_id WHERE v.id=%s", (venta_id,))
        venta = rows_to_json(cur)[0]
        cur.execute("SELECT dv.*, e.nombre AS estudio, e.color_tubo, e.hex_tubo, e.tiempo_entrega FROM detalle_ventas dv JOIN estudios e ON e.id=dv.estudio_id WHERE dv.venta_id=%s", (venta_id,))
        venta["detalle"] = rows_to_json(cur); cur.close()
        return ok(venta, 201)
    except Exception as e: conn.rollback(); return err(str(e))
    finally: conn.close()

@app.route("/api/ventas/<int:venta_id>", methods=["GET"])
def get_venta(venta_id):
    conn = get_conn(); cur = conn.cursor()
    cur.execute("SELECT v.*, p.nombre AS paciente, p.folio AS folio_paciente, p.edad FROM ventas v JOIN pacientes p ON p.id=v.paciente_id WHERE v.id=%s", (venta_id,))
    rows = rows_to_json(cur)
    if not rows: return err("Venta no encontrada", 404)
    venta = rows[0]
    cur.execute("SELECT dv.*, e.nombre AS estudio, e.color_tubo, e.hex_tubo, e.tiempo_entrega FROM detalle_ventas dv JOIN estudios e ON e.id=dv.estudio_id WHERE dv.venta_id=%s", (venta_id,))
    venta["detalle"] = rows_to_json(cur); cur.close(); conn.close()
    return ok(venta)

# REPORTES
@app.route("/api/reportes/resumen", methods=["GET"])
def reporte_resumen():
    hoy = date.today().isoformat()
    desde = request.args.get("desde", hoy)
    hasta = request.args.get("hasta", hoy)
    conn = get_conn(); cur = conn.cursor()
    cur.execute("""SELECT DATE(created_at) AS fecha, COUNT(*) AS num_ventas, SUM(total_venta) AS ingresos,
               SUM(cambio) AS cambio_entregado, AVG(total_venta) AS ticket_promedio
        FROM ventas WHERE DATE(created_at) BETWEEN %s AND %s AND status='completada'
        GROUP BY DATE(created_at) ORDER BY fecha ASC""", (desde, hasta))
    por_dia = rows_to_json(cur)
    cur.execute("""SELECT COUNT(*) AS total_ventas, SUM(total_venta) AS ingresos_totales,
               SUM(cambio) AS cambio_total, AVG(total_venta) AS ticket_promedio
        FROM ventas WHERE DATE(created_at) BETWEEN %s AND %s AND status='completada'""", (desde, hasta))
    totales = rows_to_json(cur)[0]
    cur.execute("""SELECT e.nombre, COUNT(*) AS veces, SUM(dv.subtotal) AS total_generado
        FROM detalle_ventas dv JOIN estudios e ON e.id=dv.estudio_id JOIN ventas v ON v.id=dv.venta_id
        WHERE DATE(v.created_at) BETWEEN %s AND %s AND v.status='completada'
        GROUP BY e.nombre ORDER BY veces DESC LIMIT 5""", (desde, hasta))
    top_estudios = rows_to_json(cur); cur.close(); conn.close()
    return ok({"fechaDesde": desde, "fechaHasta": hasta, "totales": totales, "porDia": por_dia, "topEstudios": top_estudios})

@app.route("/api/reportes/ventas", methods=["GET"])
def reporte_ventas():
    desde = request.args.get("desde"); hasta = request.args.get("hasta")
    paciente = request.args.get("paciente"); folio = request.args.get("folio")
    where, params = ["1=1"], []
    if desde:    where.append("DATE(v.created_at) >= %s"); params.append(desde)
    if hasta:    where.append("DATE(v.created_at) <= %s"); params.append(hasta)
    if paciente: where.append("p.nombre LIKE %s");         params.append(f"%{paciente}%")
    if folio:    where.append("v.folio_venta LIKE %s");    params.append(f"%{folio}%")
    conn = get_conn(); cur = conn.cursor()
    cur.execute(f"""SELECT v.id, v.folio_venta, p.nombre AS paciente, v.total_venta,
               v.pago_cliente, v.cambio, v.metodo_pago, v.status, v.created_at
        FROM ventas v JOIN pacientes p ON p.id=v.paciente_id
        WHERE {" AND ".join(where)} ORDER BY v.created_at DESC LIMIT 200""", params)
    data = rows_to_json(cur); cur.close(); conn.close()
    return ok(data)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8080, debug=True)
