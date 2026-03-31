# VittaCare — Guía de Instalación para Mac (Terminal)
## Backend: Flask (Puerto 8080) | Frontend: Vite React (Puerto 3000)

---

## ESTRUCTURA DEL PROYECTO
```
vittalcare/
├── backend/
│   ├── app.py              ← API Flask (puerto 8080)
│   ├── requirements.txt
│   └── .env                ← Tus credenciales de MySQL
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── index.css
│   │   └── assets/
│   │       └── logo.png    ◄── AQUÍ VA TU LOGO
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
└── database/
    └── vittalcare_db.sql
```

---

## PASO 1 — REQUISITOS PREVIOS EN MAC

### Instalar Homebrew (si no lo tienes)
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

### Instalar MySQL
```bash
brew install mysql
brew services start mysql
# Configurar contraseña root (primera vez):
mysql_secure_installation
```

### Instalar Python 3 (si no lo tienes)
```bash
brew install python3
python3 --version   # debe ser 3.10 o superior
```

### Instalar Node.js (para el frontend)
```bash
brew install node
node --version      # debe ser v18 o superior
npm --version
```

---

## PASO 2 — BASE DE DATOS

```bash
# Entrar a MySQL con tu usuario root
mysql -u root -p

# Dentro de MySQL, ejecutar el script:
SOURCE /ruta/a/tu/carpeta/vittalcare/database/vittalcare_db.sql;

# Verificar que se creó:
SHOW DATABASES;
USE VittaCareDB;
SHOW TABLES;

# Salir de MySQL
exit;
```

**Alternativa (desde terminal, sin entrar a MySQL):**
```bash
mysql -u root -p VittaCareDB < /ruta/vittalcare/database/vittalcare_db.sql
```

---

## PASO 3 — CONFIGURAR EL BACKEND (Flask)

### 3.1 Ir a la carpeta backend
```bash
cd vittalcare/backend
```

### 3.2 Crear entorno virtual de Python
```bash
python3 -m venv venv
```

### 3.3 Activar el entorno virtual
```bash
source venv/bin/activate
# Verás (venv) al inicio de tu terminal — eso confirma que está activo
```

### 3.4 Instalar dependencias Python
```bash
pip install -r requirements.txt
```

### 3.5 Editar tus credenciales en .env
```bash
nano .env
```
Cambia esta línea con tu contraseña real de MySQL:
```
DB_HOST=localhost
DB_USER=root
DB_PASS=TU_CONTRASEÑA_AQUI
DB_NAME=VittaCareDB
```
Guardar: Ctrl+O → Enter → Ctrl+X

### 3.6 Arrancar el backend Flask (puerto 8080)
```bash
python app.py
```
Debes ver:
```
 * Running on http://0.0.0.0:8080
 * Debug mode: on
```

---

## PASO 4 — TU LOGO

```bash
# En Mac, convierte HEIC a PNG con sips (sin instalar nada extra):
sips -s format png /ruta/a/logo.HEIC --out /ruta/vittalcare/frontend/src/assets/logo.png
```

---

## PASO 5 — FRONTEND (React + Vite)

### Abrir UNA NUEVA PESTAÑA en Terminal (deja Flask corriendo en la otra)

```bash
cd vittalcare/frontend
```

### 5.1 Instalar dependencias de Node
```bash
npm install
```

### 5.2 Arrancar el frontend (puerto 3000)
```bash
npm run dev
```
Verás:
```
  VITE v5.x.x  ready in XXX ms
  ➜  Local:   http://localhost:3000/
```

---

## PASO 6 — ABRIR EL SISTEMA

Abre tu navegador en:
```
http://localhost:3000
```

---

## COMANDOS DIARIOS (para cuando quieras retomar el proyecto)

### Terminal 1 — Backend Flask:
```bash
cd vittalcare/backend
source venv/bin/activate
python app.py
```

### Terminal 2 — Frontend:
```bash
cd vittalcare/frontend
npm run dev
```

---

## SOLUCIÓN DE PROBLEMAS COMUNES

### Error: "Address already in use" en puerto 8080
```bash
lsof -ti:8080 | xargs kill -9
```

### Error: "Address already in use" en puerto 3000
```bash
lsof -ti:3000 | xargs kill -9
```

### Error de conexión a MySQL
```bash
brew services restart mysql
mysql -u root -p   # probar conexión manual
```

### Olvidaste activar el venv
```bash
# Siempre antes de correr Flask:
source venv/bin/activate
```

### Instalar dependencia faltante de Python
```bash
source venv/bin/activate
pip install nombre-del-paquete
```

---

## PUERTOS USADOS
| Servicio | Puerto | URL |
|----------|--------|-----|
| Flask API | 8080 | http://localhost:8080/api |
| React Frontend | 3000 | http://localhost:3000 |
| MySQL | 3306 | (interno) |
