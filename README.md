# Taller 5 - Conexión IoT

## Trabajo pendiente

Los siguientes elementos aún deben incorporarse al proyecto:

1. Documentos de arquitectura del sistema y de arquitectura del software.
2. Pruebas finales: prueba de carga y verificación de cada requisito del enunciado.
3. Opcional: una tercera base de datos de tipo grafo como funcionalidad adicional.

Valores por confirmar con el profesor: el umbral de temperatura de las alertas (actualmente 30 °C) y el nivel mínimo de agua (actualmente 1, equivalente a 25 %). Ambos se modifican en el archivo `.env`, sin cambiar el código.

## Guía para colaborar

Para mantener la estructura del proyecto, cada tipo de código tiene un lugar definido:

| Qué se agrega | Dónde va |
|---|---|
| Un endpoint nuevo | `backend/src/routes/`, un archivo por grupo de endpoints, registrado en `backend/src/app.js` |
| Lógica de negocio (cálculos, reglas, alertas) | `backend/src/services/` |
| Consultas a MongoDB o Valkey | `backend/src/repositories/`; ningún otro módulo debe acceder directamente a las bases de datos |
| Validación de datos de entrada | `backend/src/validation/` |
| Funcionalidad de tiempo real | `backend/src/realtime/` |
| Valores configurables (umbrales, puertos, direcciones) | `backend/src/config.js` y `.env.example`; nunca escritos directamente en el código |
| Scripts auxiliares (utilidades, pruebas manuales) | `backend/scripts/` |
| Código del panel web | `frontend/src/`; cada sección visual en su propio archivo de `frontend/src/ui/`, y la lógica sin dibujo (como el estado de la planta) en `frontend/src/` |
| Datos del servidor mostrados en pantalla | Siempre con `textContent`, nunca con `innerHTML` |
| Pruebas | `backend/tests/` o `frontend/tests/`, con nombre `<modulo>.test.js` |
| Documentos y guías | `documentacion/` |
| Scripts de puesta en marcha (túnel, demostración) | `scripts/` |
| Solicitudes de prueba para Postman | `postman/` |

Reglas generales:

- No modificar el formato del endpoint `POST /sensor-data` ni el JSON que recibe, ya que el profesor enviará los datos con ese formato.
- Trabajar en una rama propia y no directamente en `main`.
- Antes de subir cambios, ejecutar `npm test` y `npm run lint` en `backend/` (y `npm test` en `frontend/`); ambos deben terminar sin errores.
- Toda funcionalidad nueva debe incluir sus pruebas.
- No subir el archivo `.env`, la carpeta `node_modules` ni archivos compilados.
- No cambiar la estructura de carpetas sin acordarlo con el equipo.

## Introducción

Este proyecto recibe las mediciones que un dispositivo ESP32 envía cada diez segundos en formato JSON (identificador del dispositivo, temperatura, humedad y nivel de agua) y las pone a disposición de una aplicación web.

El backend expone el endpoint `POST /sensor-data` para recibir los datos, los valida y los almacena. MongoDB conserva el historial completo de lecturas y de alertas, y Valkey (base de datos clave-valor compatible con Redis) mantiene el estado reciente: la última lectura, las diez últimas lecturas, el indicador de dispositivo en línea y la publicación de nuevas lecturas y alertas. El sistema genera alertas cuando la temperatura supera un valor máximo o cuando el nivel de agua es bajo, con un tiempo de espera para no repetirlas continuamente. Las nuevas lecturas y alertas se transmiten en tiempo real a los navegadores conectados mediante WebSocket en la ruta `/live`. Además, ofrece endpoints de consulta para las últimas lecturas, las estadísticas por hora, los dispositivos, las alertas y el estado del servicio.

El backend también entrega el panel web compilado, de modo que una única dirección pública, creada con Cloudflare Quick Tunnel, permite recibir los datos del ESP32 y visualizar el panel.

El frontend es un proyecto independiente, construido con Vite, llamado "Maceta viva". El sensor se presenta como una planta en una maceta, dibujada en SVG, que reacciona en vivo a los datos: está tranquila cuando todo es normal, se marchita con calor o falta de agua y se duerme cuando el dispositivo deja de enviar lecturas. La cantidad de agua de la maceta, el termómetro y las gotas de humedad siguen los valores reales, que también se muestran en texto. El resto de la información se presenta con la misma idea: un gráfico con la zona de calor marcada, las diez últimas lecturas como hojas, una franja de veinticuatro horas coloreada según la temperatura y las alertas contadas por la planta. Los umbrales se obtienen del backend, por lo que la planta y las alertas aplican siempre la misma regla. Recibe los datos en tiempo real por WebSocket y, si la conexión se interrumpe, consulta periódicamente los endpoints del backend hasta que la conexión se restablece.

## Librerías y dependencias

Requisitos generales: Node.js 20 o superior, npm y Docker con Docker Compose.

Backend (`backend/`), dependencias de ejecución:

- express: servidor HTTP y definición de endpoints.
- mongodb: controlador oficial para conectarse a MongoDB.
- ioredis: cliente para Valkey (compatible con el protocolo de Redis).
- ws: servidor WebSocket para la transmisión de datos en tiempo real.
- dotenv: carga de variables de entorno desde el archivo `.env`.

Backend, dependencias de desarrollo:

- vitest: ejecución de pruebas.
- supertest: pruebas de los endpoints HTTP.
- mongodb-memory-server: instancia temporal de MongoDB para las pruebas.
- ioredis-mock: simulación de Valkey para las pruebas.
- eslint: análisis estático del código.

Frontend (`frontend/`), dependencias de ejecución:

- chart.js: gráfico de tendencia de temperatura y humedad.

Frontend, dependencias de desarrollo:

- vite: servidor de desarrollo y empaquetado.
- vitest: ejecución de pruebas.
- jsdom: entorno de navegador simulado para las pruebas de la interfaz.

Infraestructura (`docker-compose.yml`):

- MongoDB 7 (imagen `mongo:7`).
- Valkey 8 (imagen `valkey/valkey:8`).

Exposición pública:

- cloudflared: cliente de Cloudflare para crear el túnel rápido (Quick Tunnel).

## Estructura del proyecto

```
.
├── docker-compose.yml        Servicios de MongoDB y Valkey
├── .env.example              Plantilla de variables de entorno
├── scripts/
│   ├── iniciar-demo.ps1      Inicio completo en Windows: bases de datos, panel, backend y túnel
│   ├── iniciar-tunel.ps1     Túnel público en Windows
│   └── iniciar-tunel.sh      Túnel público en Linux, macOS o Git Bash
├── postman/
│   └── Taller5.postman_collection.json   Solicitudes de prueba
├── documentacion/
│   └── guia-tunel.md         Guía de exposición pública con Quick Tunnel
├── backend/
│   ├── package.json
│   ├── eslint.config.js
│   ├── scripts/
│   │   ├── smoke.js          Prueba de humo contra el sistema en ejecución
│   │   ├── simulator.js      Simulador del ESP32 (línea de comandos)
│   │   └── simulatorCore.js  Generación de lecturas y lectura de opciones
│   ├── src/
│   │   ├── server.js         Punto de entrada: conexiones y arranque
│   │   ├── app.js            Construcción de la aplicación Express
│   │   ├── config.js         Lectura de variables de entorno
│   │   ├── db/               Conexiones a MongoDB y Valkey
│   │   ├── middleware/       Lectura tolerante del cuerpo JSON
│   │   ├── validation/       Validación de los datos del sensor
│   │   ├── repositories/     Acceso a MongoDB (lecturas, alertas) y a Valkey
│   │   ├── services/         Lógica de ingesta y de alertas
│   │   ├── realtime/         Servidor WebSocket y puente con Valkey
│   │   └── routes/           Endpoints: sensor-data, consultas y alertas
│   └── tests/                Pruebas automatizadas del backend
└── frontend/
    ├── package.json
    ├── vite.config.js        Configuración de Vite y redirección al backend
    ├── index.html
    ├── src/
    │   ├── main.js           Punto de entrada del panel
    │   ├── api.js            Consultas HTTP al backend
    │   ├── live.js           Conexión WebSocket con reconexión y consultas de respaldo
    │   ├── state.js          Estado de los datos mostrados
    │   ├── format.js         Formato de valores y cálculo del estado
    │   ├── plantMood.js      Estado de ánimo de la planta según la última lectura
    │   ├── styles.css        Estilos del panel y animaciones de la planta
    │   └── ui/               Componentes visuales de cada sección
    │       ├── plant.js      Dibujo SVG de la planta
    │       ├── plantPanel.js Planta, mensaje y valores actuales
    │       ├── chart.js      Gráfico con la zona de calor
    │       ├── leaves.js     Diez últimas lecturas como hojas
    │       ├── dayStrip.js   Franja de las últimas 24 horas
    │       ├── alerts.js     Aviso de alerta nueva y alertas contadas por la planta
    │       └── header.js     Encabezado y selección de dispositivo
    └── tests/                Pruebas del frontend (lógica y componentes)
```

## Instrucciones de ejecución

1. Iniciar las bases de datos desde la raíz del proyecto:

   ```
   docker compose up -d
   ```

2. Configurar y ejecutar el backend:

   ```
   cd backend
   npm install
   cp ../.env.example .env
   npm start
   ```

   Las variables de entorno tienen valores por defecto, por lo que el archivo `.env` es opcional para una ejecución local. El servidor queda disponible en `http://localhost:3000` y el canal de tiempo real en `ws://localhost:3000/live`.

3. Ejecutar las pruebas y el análisis de código del backend:

   ```
   npm test
   npm run lint
   ```

4. Con el servidor en ejecución, probar el sistema completo con datos reales:

   ```
   npm run smoke
   ```

5. Enviar una lectura de ejemplo:

   ```
   curl -X POST http://localhost:3000/sensor-data -H "Content-Type: application/json" -d '{"deviceId":"esp32_1","temperatura":"24.50","humedad":"60.00","nivelAgua":2}'
   ```

6. Simular el ESP32 (desde `backend/`, con el servidor en ejecución). Por defecto envía una lectura fija cada diez segundos al dispositivo `esp32_1` hasta que se detiene con Ctrl+C:

   ```
   npm run simulate
   ```

   Opciones disponibles:

   - `--mode fixed|random|alert`: lectura fija, valores aleatorios realistas o un ciclo que provoca alertas.
   - `--interval MS`: intervalo entre envíos en milisegundos (mínimo 100).
   - `--count N`: cantidad de envíos (0 para enviar sin límite).
   - `--url URL`: dirección del backend, por ejemplo la URL pública del túnel.
   - `--device ID`: identificador del dispositivo.
   - `--numbers`: envía temperatura y humedad como números en lugar de texto.

   Ejemplo: `npm run simulate -- --mode alert --interval 2000 --count 8`

7. Ejecutar el frontend (con el backend en ejecución en el puerto 3000):

   ```
   cd frontend
   npm install
   npm run dev
   ```

   El panel queda disponible en `http://localhost:5173`. El servidor de desarrollo redirige las consultas y el WebSocket al backend, por lo que no es necesario configurar direcciones. Las pruebas del frontend se ejecutan con `npm test`.

   Para que el backend entregue el panel en `http://localhost:3000/`, compilarlo con `npm run build` y reiniciar el backend.

8. Exponer el sistema en internet para el ESP32 del profesor. En Windows, desde la raíz del proyecto, el siguiente comando inicia las bases de datos, compila el panel, abre el backend y crea el túnel:

   ```
   powershell -ExecutionPolicy Bypass -File scripts/iniciar-demo.ps1
   ```

   El script muestra la dirección pública y la dirección que debe enviarse al profesor. Los pasos manuales, la verificación con Postman y la solución de problemas se describen en `documentacion/guia-tunel.md`.

9. Detener las bases de datos:

   ```
   docker compose down
   ```
