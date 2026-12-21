# Parque de Diversiones de Agustín — Invitación Web Interactiva

Invitación web interactiva y mobile-first en formato vertical (`9:16`) para celebrar el **Primer Añito de Agustín**. Reproduce un video continuo optimizado (`story.mp4`, 6 escenas sin audio) acompañado de música de feria en bucle (`bg-music.mp3`).

## Flujo interactivo

1. **Portada / Preloader**: descarga `story.mp4`, `bg-music.mp3` y recursos visuales con barra de progreso y muestra el telón cerrado con el botón **Entrar al parque**.
2. **Escenas 1 → 3 (`0s – 15s`)**: apertura del telón (*"Bienvenido al Parque de Diversiones de Agustín"*) y entrada hacia el parque.
3. **Escena 4 en bucle (`15s – 25s`)**: la plaza del parque se reproduce en ciclo continuo junto con el botón **Ver invitación**.
4. **Escenas 5 → 6 (`25s – 41s`)**: al pulsar **Ver invitación**, se revela el boleto luminoso con los datos de la fiesta (*27 Diciembre · 3:00 pm · Parcela de los abuelos*) y la escena 6 queda en bucle con los botones **Confirmar asistencia**, **Google Maps** y **Repetir**.

## Datos configurables

Al inicio de [app.js](app.js), en `EVENT_CONFIG`:

- `momPhone`: `'573218463629'` (WhatsApp de Mamá ya activo).
- `dadPhone`: `''` (pendiente — coloca el número con indicativo, p. ej. `'573001234567'`, y el botón **Papá** se activará automáticamente).
- `mapsUrl`: `''` (pendiente — coloca la URL exacta de Google Maps de *Parcela de los abuelos*; mientras esté vacío, abre una búsqueda en Google Maps).

## Cómo ejecutarlo localmente

```powershell
python -m http.server 8080
```

Luego abre `http://localhost:8080` en tu navegador.

## Controles y atajos

- **Táctil**: desliza hacia la izquierda o derecha para navegar entre escenas.
- **Barra superior**: números `1`–`6`, botón de silencio de música y botón de **Vista limpia** (oculta los controles manteniendo visible el boleto).
- **Teclado**: `→` / `Espacio` / `Enter` (avanzar o continuar desde la escena 4), `←` (anterior), `R` (repetir escena), `M` (silenciar/activar música), `Esc` (cerrar modal o salir de vista limpia).
