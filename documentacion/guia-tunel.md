# Guía de exposición pública con Cloudflare Quick Tunnel

Esta guía explica cómo publicar el backend en internet para que el ESP32 del profesor pueda enviar sus lecturas y para que el panel de monitoreo pueda abrirse desde cualquier navegador.

## Funcionamiento

Cloudflare Quick Tunnel crea una dirección pública del tipo `https://<nombre-aleatorio>.trycloudflare.com` que redirige todas las solicitudes hacia el backend que se ejecuta en el computador local (`http://localhost:3000`). No requiere cuenta ni configuración de red.

Una misma dirección pública atiende:

- `POST <URL>/sensor-data`: recepción de lecturas del ESP32.
- `<URL>/`: panel de monitoreo.
- `<URL>/live`: canal de tiempo real (WebSocket), utilizado automáticamente por el panel.

La dirección cambia cada vez que el túnel se reinicia. Por este motivo, el túnel debe iniciarse una sola vez antes de la prueba o presentación, y la ventana donde se ejecuta no debe cerrarse.

## Requisitos

1. Node.js 20 o superior y npm.
2. Docker Desktop en ejecución.
3. cloudflared instalado. En Windows:

   ```
   winget install --id Cloudflare.cloudflared
   ```

   En Linux o macOS, seguir las instrucciones de instalación publicadas por Cloudflare para cloudflared.

## Inicio rápido en Windows

Desde la raíz del proyecto, en PowerShell:

```
powershell -ExecutionPolicy Bypass -File scripts/iniciar-demo.ps1
```

El script realiza los siguientes pasos:

1. Inicia MongoDB y Valkey con Docker.
2. Compila el panel web si aún no está compilado (agregar `-Rebuild` para forzar una nueva compilación).
3. Abre una nueva ventana con el backend en ejecución.
4. Inicia el túnel y muestra la dirección pública.

Al finalizar, la ventana muestra un recuadro con tres direcciones:

- URL pública.
- URL para el docente (termina en `/sensor-data`).
- URL del panel web.

La dirección también queda guardada en el archivo `tunel-url.txt`.

## Inicio manual

1. Iniciar las bases de datos: `docker compose up -d`
2. Compilar el panel: `cd frontend`, `npm install`, `npm run build`
3. Iniciar el backend: `cd backend`, `npm install`, `npm start`
4. En otra terminal, desde la raíz del proyecto, iniciar el túnel:
   - Windows: `powershell -ExecutionPolicy Bypass -File scripts/iniciar-tunel.ps1`
   - Linux, macOS o Git Bash: `bash scripts/iniciar-tunel.sh`

## Entrega de la dirección al profesor

1. Copiar la "URL para el docente" que muestra el script, por ejemplo `https://ejemplo-aleatorio.trycloudflare.com/sensor-data`.
2. Enviarla por correo al profesor para que la cargue en el ESP32.
3. Mantener abierta la ventana del túnel y la del backend durante toda la prueba.

## Verificación

Antes de enviar la dirección, comprobar que el sistema responde desde internet:

1. Abrir `<URL>/health` en el navegador. Debe responder con `"status":"ok"`.
2. Abrir `<URL>/` y confirmar que se muestra el panel.
3. Enviar una lectura de prueba con Postman: importar `postman/Taller5.postman_collection.json`, cambiar la variable `baseUrl` por la URL pública y ejecutar "Envío de lecturas". La respuesta esperada es `201`.
4. Alternativamente, ejecutar el simulador contra la dirección pública desde `backend/`:

   ```
   npm run simulate -- --url https://ejemplo-aleatorio.trycloudflare.com --mode alert --interval 2000 --count 8
   ```

## Si la dirección cambia

Si el túnel se detiene (cierre de la ventana, reinicio del computador o pérdida de conexión), al iniciarlo de nuevo se genera una dirección distinta. En ese caso se debe enviar la nueva dirección al profesor para que la actualice en el ESP32.

## Detener el sistema

1. Presionar Ctrl+C en la ventana del túnel.
2. Cerrar la ventana del backend o presionar Ctrl+C en ella.
3. Detener las bases de datos: `docker compose down`

## Problemas frecuentes

| Situación | Solución |
|---|---|
| "no se encontro cloudflared en el PATH" | Instalar cloudflared y abrir una nueva terminal. |
| El script advierte que el servidor local no responde | Verificar que el backend esté en ejecución en el puerto 3000. |
| `/health` muestra `"status":"degraded"` | Valkey no está disponible. El sistema sigue recibiendo y guardando datos; revisar que Docker esté en ejecución. |
| `/health` responde con error 503 | MongoDB no está disponible. Revisar Docker con `docker compose ps`. |
| La dirección pública no responde durante los primeros segundos | Esperar entre 10 y 30 segundos tras su creación y volver a intentar. |
| El panel muestra "Panel no compilado" en la consola del backend | Ejecutar `npm run build` en `frontend/` y reiniciar el backend. |
