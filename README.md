# Parque de Diversiones de Agustín — Invitación Web Interactiva

Invitación web interactiva y mobile-first en formato vertical (`9:16`) para celebrar el **Primer Añito de Agustín**. Reproduce un video continuo optimizado (`story.mp4`, 5 clips sin audio, `26 s`) acompañado de música de feria en bucle (`bg-music.mp3`).

## Flujo interactivo (3 escenas)

1. **Portada / Preloader**: descarga `story.mp4`, `bg-music.mp3` y recursos visuales con barra de progreso y muestra el telón cerrado con el botón **Entrar al parque**.
2. **Escena 1 (`0s – 4s`, clip 1)**: apertura del telón (*"Parque de Diversiones de Agustín"*).
3. **Escena 2 (`4s – 16s`, clips 2 y 3)**: transición hacia el parque y bucle continuo (`8s – 16s`) junto con el botón **Ver invitación**.
4. **Escena 3 (`16s – 26s`, clips 4 y 5)**: al pulsar **Ver invitación**, aparece la tarjeta ilustrada **ENTRADA VIP** (*27 de Diciembre · 3:00 pm · Parcela de los abuelos*) y queda en bucle (`20s – 26s`) con los botones **Confirmar asistencia** y **Repetir**.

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
- **Barra superior**: números `1`–`3`, botón de silencio de música y botón de **Vista limpia** (oculta los controles para ver o capturar la entrada VIP completa).
- **Teclado**: `→` / `Espacio` / `Enter` (avanzar o continuar desde la escena 2), `←` (anterior), `R` (repetir escena), `M` (silenciar/activar música), `Esc` (cerrar modal o salir de vista limpia).
