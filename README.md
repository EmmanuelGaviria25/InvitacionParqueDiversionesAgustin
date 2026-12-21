# Parque de Diversiones de Agustín — Invitación Web Interactiva

Invitación web interactiva y mobile-first en formato vertical (`9:16`) para celebrar el **Primer Añito de Agustín**. Reproduce un video continuo optimizado (`story.mp4`, 6 escenas sin audio) acompañado de música de feria en bucle (`bg-music.mp3`).

## Flujo interactivo (3 escenas)

1. **Portada / Preloader**: descarga `story.mp4`, `bg-music.mp3` y recursos visuales con barra de progreso y muestra el telón cerrado con el botón **Entrar al parque**.
2. **Escena 1 (`0s – 7s`, clips 1 y 2)**: apertura del telón (*"Bienvenido al Parque de Diversiones de Agustín"*).
3. **Escena 2 (`7s – 25s`, clips 3 y 4)**: entrada al parque y bucle continuo en la plaza (`15s – 25s`) junto con el botón **Ver invitación**.
4. **Escena 3 (`25s – 41s`, clips 5 y 6)**: al pulsar **Ver invitación**, se revela el boleto luminoso con los datos de la fiesta (*27 Diciembre · 3:00 pm · Parcela de los abuelos*) y queda en bucle (`33s – 41s`) con los botones **Confirmar asistencia** y **Repetir**.

## Datos configurables

Al inicio de [app.js](app.js), en `EVENT_CONFIG`:

- `momPhone`: `'573218463629'` (WhatsApp de Mamá ya activo).
- `dadPhone`: `''` (pendiente — coloca el número con indicativo, p. ej. `'573001234567'`, y el botón **Papá** se activará automáticamente).

## Cómo ejecutarlo localmente

```powershell
python -m http.server 8080
```

Luego abre `http://localhost:8080` en tu navegador.

## Controles y atajos

- **Táctil**: desliza hacia la izquierda o derecha para navegar entre escenas.
- **Barra superior**: números `1`–`3` (cada uno agrupa dos clips: `1–2`, `3–4`, `5–6`), botón de silencio de música y botón de **Vista limpia** (oculta los controles manteniendo visible el boleto).
- **Teclado**: `→` / `Espacio` / `Enter` (avanzar o continuar desde la escena 2), `←` (anterior), `R` (repetir escena), `M` (silenciar/activar música), `Esc` (cerrar modal o salir de vista limpia).
