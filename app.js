(function () {
  'use strict';

  /* -------------------- Configuración del Evento (Edita aquí) -------------------- */
  var EVENT_CONFIG = {
    childName: 'Agustín',
    milestone: 'Primer Añito',
    title: 'Parque de Diversiones de Agustín',
    dateLabel: 'Domingo, 27 de Diciembre',
    timeLabel: '3:00 pm',
    placeLabel: 'Parcela de los abuelos',
    momPhone: '573218463629', // +57 321 8463629 (confirmado)
    dadPhone: '', // TODO: Agrega aquí el WhatsApp del papá con indicativo (ej. '573001234567')
    mapsUrl: '', // TODO: Agrega aquí la URL exacta de Google Maps de Parcela de los abuelos
    mapsFallbackUrl: 'https://www.google.com/maps/search/?api=1&query=Parcela+de+los+abuelos'
  };

  var CACHE_QS = window.location.protocol === 'file:' ? '' : '?v=2';
  var STORY_VIDEO_SRC = 'story.mp4' + CACHE_QS;
  var BG_MUSIC_SRC = 'bg-music.mp3' + CACHE_QS;
  var COVER_IMG_SRC = 'cover.jpg' + CACHE_QS;

  // Pesos exactos generados en disco
  var VIDEO_ESTIMATED_BYTES = 15538507;
  var AUDIO_ESTIMATED_BYTES = 2307177;

  var SCENES = [
    { index: 0, start: 0.0, end: 4.0, title: 'Se abre el telón' },
    { index: 1, start: 4.0, end: 7.0, title: 'Bienvenidos al parque' },
    { index: 2, start: 7.0, end: 15.0, title: 'Entrada al parque' },
    { index: 3, start: 15.0, end: 25.0, title: 'Plaza de diversiones', loop: true },
    { index: 4, start: 25.0, end: 33.0, title: 'El boleto mágico' },
    { index: 5, start: 33.0, end: 41.0, title: 'Invitación', loop: true }
  ];

  // Momentos exactos en story.mp4 dentro de la Escena 5 (25.0s - 33.0s)
  var TICKET_REVEAL_TIME = 28.45;
  var FINAL_HUD_REVEAL_TIME = 29.2;

  var ACTIVE_MAPS_URL = (EVENT_CONFIG.mapsUrl || '').trim() || EVENT_CONFIG.mapsFallbackUrl;
  var WA_MESSAGE = encodeURIComponent(
    '¡Hola! Confirmo mi asistencia al Primer Añito de Agustín en el Parque de Diversiones 🎡🎉'
  );

  var INVITATION_TEXT = [
    '¡Estás invitado al PARQUE DE DIVERSIONES DE ' + EVENT_CONFIG.childName.toUpperCase() + '!',
    'Acompáñanos a celebrar su ' + EVENT_CONFIG.milestone + ' 🎡🎉',
    '',
    'Fecha: ' + EVENT_CONFIG.dateLabel,
    'Hora: ' + EVENT_CONFIG.timeLabel,
    'Lugar: ' + EVENT_CONFIG.placeLabel,
    'Ubicación: ' + ACTIVE_MAPS_URL,
    '',
    '¡Te esperamos para vivir una tarde llena de diversión!'
  ].join('\n');

  var BG_MUSIC_VOLUME = 0.42;
  var VIDEO_ASPECT = 9 / 16;
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* -------------------- DOM Refs -------------------- */
  var stage = document.getElementById('stage');
  var storyVideo = document.getElementById('story-video');
  var coverPoster = document.getElementById('cover-poster');
  var ticketOverlay = document.getElementById('ticket-overlay');
  var bgMusic = document.getElementById('bg-music');
  var dots = Array.prototype.slice.call(document.querySelectorAll('#scene-dots .scene-dot'));
  var sceneCounter = document.getElementById('scene-counter');
  var introOverlay = document.getElementById('intro-overlay');
  var btnStart = document.getElementById('btn-start');
  var scene4Cta = document.getElementById('scene4-cta');
  var btnViewInvitation = document.getElementById('btn-view-invitation');
  var bottomHud = document.getElementById('bottom-hud');
  var btnRsvp = document.getElementById('btn-rsvp');
  var btnReplayAll = document.getElementById('btn-replay-all');
  var btnMute = document.getElementById('btn-mute');
  var iconSoundOn = document.getElementById('icon-sound-on');
  var iconSoundOff = document.getElementById('icon-sound-off');
  var btnCleanView = document.getElementById('btn-clean-view');
  var btnRestoreHud = document.getElementById('btn-restore-hud');
  var sceneLoader = document.getElementById('scene-loader');
  var rsvpModal = document.getElementById('rsvp-modal');
  var btnCloseModal = document.getElementById('btn-close-modal');
  var btnWaMom = document.getElementById('btn-wa-mom');
  var btnWaDad = document.getElementById('btn-wa-dad');
  var btnCopyDetails = document.getElementById('btn-copy-details');
  var btnDownloadIcs = document.getElementById('btn-download-ics');
  var mapLinks = Array.prototype.slice.call(document.querySelectorAll('[data-map-link="true"]'));
  var toastEl = document.getElementById('toast');

  var preloader = document.getElementById('preloader');
  var preloaderBarFill = document.getElementById('preloader-bar-fill');
  var preloaderProgressbar = document.getElementById('preloader-progressbar');
  var preloaderStatus = document.getElementById('preloader-status');
  var preloaderPercent = document.getElementById('preloader-percent');
  var btnPreloaderRetry = document.getElementById('btn-preloader-retry');

  var state = {
    ready: false,
    started: false,
    currentIndex: 0,
    maxReached: 0,
    inParkLoop: false,
    ticketVisible: false,
    finalHudVisible: false,
    isMuted: false,
    cleanView: false,
    coverHidden: false,
    pendingSeekTime: null,
    seekTargetIndex: null,
    syncRaf: null,
    toastTimer: null,
    videoBlobUrl: null,
    audioBlobUrl: null
  };

  /* -------------------- Configure Contact & Maps Links -------------------- */
  function normalizePhone(raw) {
    return String(raw || '').replace(/\D+/g, '');
  }

  function configureLinks() {
    mapLinks.forEach(function (a) {
      a.setAttribute('href', ACTIVE_MAPS_URL);
    });

    var momDigits = normalizePhone(EVENT_CONFIG.momPhone);
    if (btnWaMom && momDigits) {
      btnWaMom.setAttribute('href', 'https://wa.me/' + momDigits + '?text=' + WA_MESSAGE);
      btnWaMom.setAttribute('target', '_blank');
      btnWaMom.setAttribute('rel', 'noopener noreferrer');
      btnWaMom.classList.remove('is-pending');
      btnWaMom.removeAttribute('data-pending');
    }

    var dadDigits = normalizePhone(EVENT_CONFIG.dadPhone);
    if (btnWaDad) {
      if (dadDigits) {
        btnWaDad.setAttribute('href', 'https://wa.me/' + dadDigits + '?text=' + WA_MESSAGE);
        btnWaDad.setAttribute('target', '_blank');
        btnWaDad.setAttribute('rel', 'noopener noreferrer');
        btnWaDad.classList.remove('is-pending');
        btnWaDad.removeAttribute('data-pending');
      } else {
        btnWaDad.setAttribute('href', '#');
        btnWaDad.removeAttribute('target');
        btnWaDad.classList.add('is-pending');
        btnWaDad.setAttribute('data-pending', 'true');
      }
    }
  }

  /* -------------------- Carnival Sparkle & Confetti Canvas -------------------- */
  var SparkleEngine = (function () {
    var ambientCanvas = document.getElementById('ambient-canvas');
    var sparkleCanvas = document.getElementById('sparkle-canvas');
    var ambientCtx = ambientCanvas ? ambientCanvas.getContext('2d') : null;
    var sparkleCtx = sparkleCanvas ? sparkleCanvas.getContext('2d') : null;
    var bokeh = [];
    var bursts = [];
    var ambientRafId = null;
    var sparkleRafId = null;
    var BURST_COLORS = [
      'rgba(255, 212, 102, ',
      'rgba(255, 92, 102, ',
      'rgba(92, 190, 255, ',
      'rgba(255, 244, 200, ',
      'rgba(125, 217, 74, '
    ];

    function isAmbientVisible() {
      return !!(ambientCanvas && stage && window.innerWidth > 540 && stage.clientWidth < window.innerWidth);
    }

    function resizeCanvases() {
      if (ambientCanvas) {
        ambientCanvas.width = window.innerWidth;
        ambientCanvas.height = window.innerHeight;
      }
      if (sparkleCanvas && stage) {
        sparkleCanvas.width = stage.clientWidth;
        sparkleCanvas.height = stage.clientHeight;
      }
      syncAmbientLoop();
    }

    function initBokeh() {
      bokeh = [];
      var count = Math.min(30, Math.max(14, Math.floor(window.innerWidth / 52)));
      for (var i = 0; i < count; i++) {
        bokeh.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          r: 1.4 + Math.random() * 2.8,
          vx: (Math.random() - 0.5) * 0.22,
          vy: -0.10 - Math.random() * 0.22,
          phase: Math.random() * Math.PI * 2,
          color: BURST_COLORS[i % 4]
        });
      }
    }

    function tickAmbient() {
      if (reducedMotion || document.hidden || !isAmbientVisible() || !ambientCtx || !ambientCanvas) {
        ambientRafId = null;
        return;
      }
      ambientCtx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
      for (var i = 0; i < bokeh.length; i++) {
        var b = bokeh[i];
        b.x += b.vx;
        b.y += b.vy;
        b.phase += 0.025;
        if (b.y < -12) b.y = ambientCanvas.height + 12;
        if (b.x < -12) b.x = ambientCanvas.width + 12;
        if (b.x > ambientCanvas.width + 12) b.x = -12;
        var alpha = 0.20 + 0.36 * (0.5 + 0.5 * Math.sin(b.phase));
        ambientCtx.beginPath();
        ambientCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ambientCtx.fillStyle = b.color + alpha.toFixed(3) + ')';
        ambientCtx.fill();
      }
      ambientRafId = window.requestAnimationFrame(tickAmbient);
    }

    function syncAmbientLoop() {
      if (reducedMotion || document.hidden || !isAmbientVisible()) {
        if (ambientRafId !== null) {
          window.cancelAnimationFrame(ambientRafId);
          ambientRafId = null;
        }
        if (ambientCtx && ambientCanvas) {
          ambientCtx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
        }
        return;
      }
      if (ambientRafId === null) {
        ambientRafId = window.requestAnimationFrame(tickAmbient);
      }
    }

    function tickSparkles() {
      if (!sparkleCtx || !sparkleCanvas) {
        sparkleRafId = null;
        return;
      }
      sparkleCtx.clearRect(0, 0, sparkleCanvas.width, sparkleCanvas.height);
      for (var j = bursts.length - 1; j >= 0; j--) {
        var p = bursts[j];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.035;
        p.life -= p.decay;
        if (p.life <= 0) {
          bursts.splice(j, 1);
          continue;
        }
        sparkleCtx.beginPath();
        sparkleCtx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
        sparkleCtx.fillStyle = p.color + (p.life * 0.9).toFixed(3) + ')';
        sparkleCtx.fill();
      }

      if (bursts.length > 0 && !document.hidden) {
        sparkleRafId = window.requestAnimationFrame(tickSparkles);
      } else {
        if (bursts.length === 0) {
          sparkleCtx.clearRect(0, 0, sparkleCanvas.width, sparkleCanvas.height);
        }
        sparkleRafId = null;
      }
    }

    function spawnBurst(originX, originY, count) {
      if (reducedMotion || !sparkleCanvas || !sparkleCtx) return;
      if (sparkleCanvas.width === 0 && stage) {
        sparkleCanvas.width = stage.clientWidth;
        sparkleCanvas.height = stage.clientHeight;
      }
      var cx = typeof originX === 'number' ? originX : sparkleCanvas.width * 0.5;
      var cy = typeof originY === 'number' ? originY : sparkleCanvas.height * 0.5;
      var n = count || 26;
      for (var i = 0; i < n; i++) {
        var angle = Math.random() * Math.PI * 2;
        var speed = 0.9 + Math.random() * 2.9;
        bursts.push({
          x: cx + (Math.random() - 0.5) * 38,
          y: cy + (Math.random() - 0.5) * 32,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.7,
          r: 1.6 + Math.random() * 2.8,
          life: 1,
          decay: 0.014 + Math.random() * 0.018,
          color: BURST_COLORS[i % BURST_COLORS.length]
        });
      }
      if (sparkleRafId === null && !document.hidden) {
        sparkleRafId = window.requestAnimationFrame(tickSparkles);
      }
    }

    function start() {
      if (reducedMotion) return;
      resizeCanvases();
      initBokeh();
      window.addEventListener('resize', resizeCanvases);
      document.addEventListener('visibilitychange', function () {
        syncAmbientLoop();
        if (!document.hidden && bursts.length > 0 && sparkleRafId === null) {
          sparkleRafId = window.requestAnimationFrame(tickSparkles);
        }
      });
      syncAmbientLoop();
    }

    return {
      start: start,
      spawnBurst: spawnBurst
    };
  })();

  /* -------------------- Ticket Overlay Geometry Alignment -------------------- */
  function syncTicketOverlayBounds() {
    if (!stage || !storyVideo || !ticketOverlay) return;
    var cw = stage.clientWidth;
    var ch = stage.clientHeight;
    if (cw <= 0 || ch <= 0) return;

    var containerAspect = cw / ch;
    var fit = window.getComputedStyle(storyVideo).objectFit || 'cover';
    var rw, rh, ox, oy;

    if (fit === 'contain') {
      if (containerAspect > VIDEO_ASPECT) {
        rh = ch;
        rw = ch * VIDEO_ASPECT;
      } else {
        rw = cw;
        rh = cw / VIDEO_ASPECT;
      }
    } else {
      // cover
      if (containerAspect > VIDEO_ASPECT) {
        rw = cw;
        rh = cw / VIDEO_ASPECT;
      } else {
        rh = ch;
        rw = ch * VIDEO_ASPECT;
      }
    }

    ox = (cw - rw) * 0.5;
    oy = (ch - rh) * 0.5;

    // Cream interior measured from frame 0 of Scene 6 (720x1280):
    // x: ~25.7%..74.2% (narrower at ornate corners ~32.4%..67.5%), y: ~26.6%..73.8%
    ticketOverlay.style.left = (ox + rw * 0.268) + 'px';
    ticketOverlay.style.top = (oy + rh * 0.270) + 'px';
    ticketOverlay.style.width = (rw * 0.464) + 'px';
    ticketOverlay.style.height = (rh * 0.458) + 'px';
    ticketOverlay.style.fontSize = Math.max(9.5, rw * 0.0355).toFixed(2) + 'px';
  }

  /* -------------------- UI Helpers -------------------- */
  function showToast(message) {
    if (!toastEl) return;
    window.clearTimeout(state.toastTimer);
    toastEl.textContent = message;
    toastEl.hidden = false;
    state.toastTimer = window.setTimeout(function () {
      toastEl.hidden = true;
    }, 2800);
  }

  function updateMuteUI() {
    btnMute.setAttribute('aria-pressed', state.isMuted ? 'true' : 'false');
    btnMute.setAttribute('aria-label', state.isMuted ? 'Activar música' : 'Silenciar música');
    if (iconSoundOn) iconSoundOn.hidden = state.isMuted;
    if (iconSoundOff) iconSoundOff.hidden = !state.isMuted;
  }

  function startBgMusic(resetToStart) {
    if (!bgMusic) return;
    bgMusic.volume = BG_MUSIC_VOLUME;
    bgMusic.muted = state.isMuted;
    if (resetToStart) {
      try {
        bgMusic.currentTime = 0;
      } catch (e) {}
    }
    if (bgMusic.paused) {
      var p = bgMusic.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function (err) {
          if (!state.isMuted && err && err.name === 'NotAllowedError') {
            state.isMuted = true;
            bgMusic.muted = true;
            updateMuteUI();
            showToast('Música silenciada — toca el icono de sonido para activar');
          }
        });
      }
    }
  }

  function setCleanView(enabled) {
    state.cleanView = enabled;
    stage.classList.toggle('clean-view', enabled);
    btnCleanView.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    btnRestoreHud.hidden = !enabled;
  }

  function setTicketVisible(visible) {
    if (state.ticketVisible === visible) return;
    state.ticketVisible = visible;
    if (visible) {
      syncTicketOverlayBounds();
      ticketOverlay.classList.add('is-visible');
      ticketOverlay.setAttribute('aria-hidden', 'false');
      if (sparkleCanvasReady()) {
        SparkleEngine.spawnBurst(stage.clientWidth * 0.5, stage.clientHeight * 0.44, 34);
      }
    } else {
      ticketOverlay.classList.remove('is-visible');
      ticketOverlay.setAttribute('aria-hidden', 'true');
    }
  }

  function updateHud() {
    var idx = state.currentIndex;
    var isFinal = idx === SCENES.length - 1;
    var isScene4 = idx === 3;

    dots.forEach(function (dot, i) {
      dot.classList.toggle('is-active', i === idx);
      dot.classList.toggle('is-completed', i < state.maxReached && i !== idx);
      if (i === idx) {
        dot.setAttribute('aria-current', 'step');
      } else {
        dot.removeAttribute('aria-current');
      }
    });

    sceneCounter.textContent = isFinal ? 'Invitación' : (idx + 1) + ' / ' + SCENES.length;

    if (scene4Cta) {
      scene4Cta.hidden = !(state.started && isScene4 && state.inParkLoop);
    }

    if (state.finalHudVisible) {
      bottomHud.hidden = false;
      btnCleanView.hidden = false;
    } else {
      bottomHud.hidden = true;
      btnCleanView.hidden = true;
      if (state.cleanView) setCleanView(false);
    }
  }

  function sparkleCanvasReady() {
    return stage && stage.clientWidth > 0;
  }

  function hideCoverPoster() {
    if (state.coverHidden || !coverPoster) return;
    state.coverHidden = true;
    coverPoster.classList.add('is-hidden');
  }

  function scheduleCoverHideOnFirstFrame() {
    if (state.coverHidden || !storyVideo) return;
    if (typeof storyVideo.requestVideoFrameCallback === 'function') {
      storyVideo.requestVideoFrameCallback(function () {
        hideCoverPoster();
      });
      window.setTimeout(hideCoverPoster, 350);
    } else {
      window.setTimeout(hideCoverPoster, 220);
    }
  }

  /* -------------------- Preloader Engine -------------------- */
  function preloadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      var finished = false;
      function done() {
        if (finished) return;
        finished = true;
        resolve();
      }
      img.onload = function () {
        if (typeof img.decode === 'function') {
          img.decode().then(done).catch(done);
        } else {
          done();
        }
      };
      img.onerror = done;
      img.src = src;
      window.setTimeout(done, 2500);
    });
  }

  function preloadFonts() {
    if (!document.fonts || !document.fonts.ready) {
      return Promise.resolve();
    }
    return Promise.race([
      document.fonts.ready.catch(function () {}),
      new Promise(function (resolve) {
        window.setTimeout(resolve, 1600);
      })
    ]);
  }

  function fetchWithProgress(url, mimeType, estimatedBytes, onProgress) {
    return fetch(url).then(function (response) {
      if (!response.ok) {
        throw new Error('HTTP ' + response.status + ' al cargar ' + url);
      }
      var headerLen = parseInt(response.headers.get('content-length') || '0', 10);
      var total = headerLen > 0 ? headerLen : estimatedBytes;

      if (!response.body || typeof response.body.getReader !== 'function') {
        return response.blob().then(function (blob) {
          onProgress(1);
          return blob;
        });
      }

      var reader = response.body.getReader();
      var chunks = [];
      var received = 0;

      function readChunk() {
        return reader.read().then(function (result) {
          if (result.done) {
            onProgress(1);
            return new Blob(chunks, { type: mimeType });
          }
          chunks.push(result.value);
          received += result.value.byteLength;
          if (total > 0) {
            onProgress(Math.min(0.99, received / total));
          }
          return readChunk();
        });
      }

      return readChunk();
    });
  }

  function waitForMediaReady(mediaEl, timeoutMs) {
    return new Promise(function (resolve) {
      if (!mediaEl || mediaEl.readyState >= 2) {
        resolve();
        return;
      }
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        mediaEl.removeEventListener('loadeddata', finish);
        mediaEl.removeEventListener('canplay', finish);
        mediaEl.removeEventListener('error', finish);
        resolve();
      }
      mediaEl.addEventListener('loadeddata', finish);
      mediaEl.addEventListener('canplay', finish);
      mediaEl.addEventListener('error', finish);
      window.setTimeout(finish, timeoutMs);
    });
  }

  function revokeBlobUrls() {
    if (state.videoBlobUrl) {
      URL.revokeObjectURL(state.videoBlobUrl);
      state.videoBlobUrl = null;
    }
    if (state.audioBlobUrl) {
      URL.revokeObjectURL(state.audioBlobUrl);
      state.audioBlobUrl = null;
    }
  }

  function preloadExperience() {
    if (!preloader) {
      state.ready = true;
      return;
    }

    var buckets = { cover: 0, video: 0, audio: 0, fonts: 0 };
    var maxPct = 0;
    btnPreloaderRetry.hidden = true;

    function updateProgress(customStatus) {
      var rawPct = Math.round(
        buckets.cover * 6 +
        buckets.video * 78 +
        buckets.audio * 13 +
        buckets.fonts * 3
      );
      if (rawPct > maxPct) maxPct = rawPct;
      var pct = Math.min(100, Math.max(0, maxPct));

      if (preloaderBarFill) preloaderBarFill.style.width = pct + '%';
      if (preloaderProgressbar) preloaderProgressbar.setAttribute('aria-valuenow', String(pct));
      if (preloaderPercent) preloaderPercent.textContent = pct + '%';

      if (preloaderStatus) {
        if (customStatus) {
          preloaderStatus.textContent = customStatus;
        } else if (pct < 25) {
          preloaderStatus.textContent = 'Encendiendo las luces de la feria...';
        } else if (pct < 65) {
          preloaderStatus.textContent = 'Cargando las atracciones...';
        } else if (pct < 92) {
          preloaderStatus.textContent = 'Preparando la música del parque...';
        } else if (pct < 100) {
          preloaderStatus.textContent = '¡Ya casi abre el telón!';
        } else {
          preloaderStatus.textContent = '¡Todo listo!';
        }
      }
    }

    function finishPreload() {
      buckets.cover = 1;
      buckets.video = 1;
      buckets.audio = 1;
      buckets.fonts = 1;
      updateProgress('¡Todo listo!');
      state.ready = true;
      syncTicketOverlayBounds();

      window.setTimeout(function () {
        preloader.classList.add('is-hidden');
        window.setTimeout(function () {
          preloader.hidden = true;
        }, 480);
      }, 240);
    }

    updateProgress('Preparando la feria...');

    if (window.location.protocol === 'file:') {
      storyVideo.src = STORY_VIDEO_SRC;
      storyVideo.load();
      if (bgMusic) {
        bgMusic.src = BG_MUSIC_SRC;
        bgMusic.load();
      }
      Promise.all([
        preloadImage(COVER_IMG_SRC).then(function () {
          buckets.cover = 1;
          buckets.video = 0.35;
          updateProgress();
        }),
        preloadFonts().then(function () {
          buckets.fonts = 1;
          updateProgress();
        }),
        waitForMediaReady(storyVideo, 2500).then(function () {
          buckets.video = 1;
          buckets.audio = 1;
          updateProgress();
        })
      ]).then(finishPreload);
      return;
    }

    revokeBlobUrls();

    var coverTask = preloadImage(COVER_IMG_SRC).then(function () {
      buckets.cover = 1;
      updateProgress();
    });

    var fontsTask = preloadFonts().then(function () {
      buckets.fonts = 1;
      updateProgress();
    });

    var videoTask = fetchWithProgress(STORY_VIDEO_SRC, 'video/mp4', VIDEO_ESTIMATED_BYTES, function (ratio) {
      buckets.video = ratio;
      updateProgress();
    }).then(function (blob) {
      state.videoBlobUrl = URL.createObjectURL(blob);
      storyVideo.src = state.videoBlobUrl;
      storyVideo.load();
      return waitForMediaReady(storyVideo, 1200);
    });

    var audioTask = fetchWithProgress(BG_MUSIC_SRC, 'audio/mpeg', AUDIO_ESTIMATED_BYTES, function (ratio) {
      buckets.audio = ratio;
      updateProgress();
    }).then(function (blob) {
      if (bgMusic) {
        state.audioBlobUrl = URL.createObjectURL(blob);
        bgMusic.src = state.audioBlobUrl;
        bgMusic.load();
      }
    }).catch(function () {
      if (bgMusic) {
        bgMusic.src = BG_MUSIC_SRC;
        bgMusic.load();
      }
      buckets.audio = 1;
      updateProgress();
    });

    Promise.all([coverTask, fontsTask, videoTask, audioTask])
      .then(finishPreload)
      .catch(function () {
        if (preloaderStatus) {
          preloaderStatus.textContent = 'No se pudo cargar la invitación. Revisa tu conexión.';
        }
        if (btnPreloaderRetry) {
          btnPreloaderRetry.hidden = false;
        }
      });
  }

  /* -------------------- Playback & Seamless Loop Engine -------------------- */
  function getSceneIndexForTime(t) {
    var checkTime = t + 0.06;
    for (var i = SCENES.length - 1; i >= 0; i--) {
      if (checkTime >= SCENES[i].start) {
        return i;
      }
    }
    return 0;
  }

  function stopTimelineSync() {
    if (state.syncRaf !== null) {
      window.cancelAnimationFrame(state.syncRaf);
      state.syncRaf = null;
    }
  }

  function syncSceneFromTime() {
    if (!storyVideo || !state.started) return;
    if (storyVideo.seeking) return;

    var currentT = storyVideo.currentTime || 0;

    // 1. Guard loop wraps FIRST so playback never spills past Scene 4 or Scene 6
    if (state.inParkLoop && currentT >= SCENES[3].end - 0.08) {
      try {
        storyVideo.currentTime = SCENES[3].start;
      } catch (e) {}
      if (storyVideo.paused) playStoryVideo();
      return;
    }

    if (state.currentIndex === 5 && currentT >= SCENES[5].end - 0.08) {
      try {
        storyVideo.currentTime = SCENES[5].start;
      } catch (e) {}
      if (storyVideo.paused) playStoryVideo();
      return;
    }

    // 2. Skip transient seek window
    if (state.seekTargetIndex !== null) {
      var targetStart = SCENES[state.seekTargetIndex].start;
      if (Math.abs(currentT - targetStart) > 0.35) {
        return;
      }
      state.seekTargetIndex = null;
    }

    // 3. Detect scene transition
    var detected = getSceneIndexForTime(currentT);
    var hudDirty = false;

    if (detected !== state.currentIndex) {
      state.currentIndex = detected;
      if (detected > state.maxReached) {
        state.maxReached = detected;
      }
      if (detected === 3) {
        state.inParkLoop = true;
      }
      hudDirty = true;

      if (sparkleCanvasReady() && detected !== 4) {
        SparkleEngine.spawnBurst(
          stage.clientWidth * 0.5,
          stage.clientHeight * 0.45,
          detected === 5 ? 30 : 20
        );
      }
    }

    // 4. Sync ticket card & final bottom HUD reveal during Scenes 5 & 6
    var shouldShowTicket = state.currentIndex === 5 || (state.currentIndex === 4 && currentT >= TICKET_REVEAL_TIME);
    if (shouldShowTicket !== state.ticketVisible) {
      setTicketVisible(shouldShowTicket);
    }

    var shouldShowFinalHud = state.currentIndex === 5 || (state.currentIndex === 4 && currentT >= FINAL_HUD_REVEAL_TIME);
    if (shouldShowFinalHud !== state.finalHudVisible) {
      state.finalHudVisible = shouldShowFinalHud;
      hudDirty = true;
    }

    if (hudDirty) {
      updateHud();
    }
  }

  function startTimelineSync() {
    stopTimelineSync();
    function loop() {
      if (!storyVideo || storyVideo.paused || !state.started) {
        state.syncRaf = null;
        return;
      }
      syncSceneFromTime();
      state.syncRaf = window.requestAnimationFrame(loop);
    }
    state.syncRaf = window.requestAnimationFrame(loop);
  }

  function playStoryVideo() {
    if (!storyVideo) return;
    // Video audio is always muted — only background MP3 plays
    storyVideo.muted = true;
    storyVideo.volume = 0;

    var playPromise;
    try {
      playPromise = storyVideo.play();
    } catch (err) {
      playPromise = Promise.reject(err);
    }

    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(function () {});
    }
  }

  function goToScene(targetIndex, options) {
    if (!state.ready) return;
    if (targetIndex < 0 || targetIndex >= SCENES.length) return;
    var opts = options || {};

    if (!state.started) {
      state.started = true;
      startBgMusic(false);
      introOverlay.classList.add('is-hiding');
      window.setTimeout(function () {
        introOverlay.hidden = true;
      }, 320);
    }

    var targetTime = SCENES[targetIndex].start;
    state.seekTargetIndex = targetIndex;
    state.currentIndex = targetIndex;
    state.inParkLoop = targetIndex === 3;
    if (targetIndex > state.maxReached) {
      state.maxReached = targetIndex;
    }

    if (targetIndex < 4) {
      setTicketVisible(false);
      state.finalHudVisible = false;
    } else if (targetIndex === 4) {
      setTicketVisible(false);
      state.finalHudVisible = false;
    } else {
      setTicketVisible(true);
      state.finalHudVisible = true;
    }

    updateHud();

    if (storyVideo.readyState >= 1) {
      try {
        storyVideo.currentTime = targetTime;
      } catch (e) {
        state.pendingSeekTime = targetTime;
      }
    } else {
      state.pendingSeekTime = targetTime;
    }

    sceneLoader.hidden = storyVideo.readyState >= 3;
    playStoryVideo();
    startTimelineSync();

    if (opts.triggerSparkles !== false && sparkleCanvasReady()) {
      SparkleEngine.spawnBurst(
        stage.clientWidth * 0.5,
        stage.clientHeight * 0.46,
        targetIndex === 5 ? 32 : 22
      );
    }
  }

  function continueFromScene4() {
    if (!state.ready) return;
    state.inParkLoop = false;
    if (scene4Cta) scene4Cta.hidden = true;
    goToScene(4, { triggerSparkles: true });
  }

  function nextScene() {
    if (!state.ready) return;
    if (!state.started) {
      goToScene(0, { triggerSparkles: true });
      return;
    }
    if (state.currentIndex === 3) {
      continueFromScene4();
      return;
    }
    if (state.currentIndex < SCENES.length - 1) {
      goToScene(state.currentIndex + 1, { triggerSparkles: true });
    }
  }

  function prevScene() {
    if (!state.ready || !state.started) return;
    if (state.currentIndex > 0) {
      goToScene(state.currentIndex - 1, { triggerSparkles: true });
    }
  }

  function replayCurrentScene() {
    if (!state.ready) return;
    goToScene(state.currentIndex, { triggerSparkles: true });
  }

  /* -------------------- Video Events -------------------- */
  if (storyVideo) {
    storyVideo.muted = true;
    storyVideo.volume = 0;

    storyVideo.addEventListener('loadedmetadata', function () {
      syncTicketOverlayBounds();
      if (state.pendingSeekTime !== null) {
        var seekTo = state.pendingSeekTime;
        state.pendingSeekTime = null;
        try {
          storyVideo.currentTime = seekTo;
        } catch (e) {}
      }
    });

    storyVideo.addEventListener('seeked', function () {
      state.seekTargetIndex = null;
      syncSceneFromTime();
    });

    storyVideo.addEventListener('waiting', function () {
      if (state.started) {
        sceneLoader.hidden = false;
      }
    });

    storyVideo.addEventListener('canplay', function () {
      sceneLoader.hidden = true;
    });

    storyVideo.addEventListener('playing', function () {
      sceneLoader.hidden = true;
      scheduleCoverHideOnFirstFrame();
      startTimelineSync();
    });

    storyVideo.addEventListener('pause', function () {
      stopTimelineSync();
    });

    storyVideo.addEventListener('timeupdate', function () {
      if (!state.coverHidden && state.started && storyVideo.currentTime > 0.02) {
        hideCoverPoster();
      }
      syncSceneFromTime();
    });

    storyVideo.addEventListener('ended', function () {
      // Seamless loop fallback for Scene 6 end
      if (state.started) {
        state.currentIndex = 5;
        state.inParkLoop = false;
        setTicketVisible(true);
        state.finalHudVisible = true;
        updateHud();
        try {
          storyVideo.currentTime = SCENES[5].start;
        } catch (e) {}
        playStoryVideo();
        startTimelineSync();
      }
    });

    storyVideo.addEventListener('error', function () {
      sceneLoader.hidden = true;
      if (state.started) {
        showToast('No se pudo reproducir el video');
      }
    });
  }

  /* -------------------- Modal, Clipboard & ICS -------------------- */
  function openModal() {
    rsvpModal.hidden = false;
    btnCloseModal.focus();
  }

  function closeModal() {
    rsvpModal.hidden = true;
  }

  function copyInvitation() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(INVITATION_TEXT).then(function () {
        showToast('Invitación copiada al portapapeles');
      }).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  function fallbackCopy() {
    var ta = document.createElement('textarea');
    ta.value = INVITATION_TEXT;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Invitación copiada al portapapeles');
    } catch (e) {
      showToast('No se pudo copiar automáticamente');
    }
    document.body.removeChild(ta);
  }

  function downloadICS() {
    var ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Parque de Diversiones de Agustin//Invitacion//ES',
      'BEGIN:VEVENT',
      'UID:agustin-primer-anito@parquediversiones',
      'SUMMARY:Primer Añito de Agustín — Parque de Diversiones',
      'DESCRIPTION:¡Estás invitado al Primer Añito de Agustín en el Parque de Diversiones! Ubicación: ' + ACTIVE_MAPS_URL,
      'LOCATION:' + EVENT_CONFIG.placeLabel,
      'URL:' + ACTIVE_MAPS_URL,
      'DTSTART:20261227T150000',
      'DTEND:20261227T190000',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'Parque_Diversiones_Agustin.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    showToast('Evento guardado para tu calendario');
  }

  /* -------------------- Controls & Gestures -------------------- */
  if (btnPreloaderRetry) {
    btnPreloaderRetry.addEventListener('click', preloadExperience);
  }

  btnStart.addEventListener('click', function () {
    if (!state.ready) return;
    startBgMusic(false);
    goToScene(0, { triggerSparkles: true });
  });

  if (btnViewInvitation) {
    btnViewInvitation.addEventListener('click', continueFromScene4);
  }

  btnReplayAll.addEventListener('click', function () {
    if (!state.ready) return;
    startBgMusic(true);
    goToScene(0, { triggerSparkles: true });
  });

  dots.forEach(function (dot) {
    dot.addEventListener('click', function () {
      if (!state.ready) return;
      var target = parseInt(dot.getAttribute('data-scene'), 10);
      if (!isNaN(target)) {
        goToScene(target, { triggerSparkles: true });
      }
    });
  });

  btnMute.addEventListener('click', function () {
    state.isMuted = !state.isMuted;
    if (bgMusic) {
      bgMusic.muted = state.isMuted;
      if (!state.isMuted && state.started && bgMusic.paused) {
        startBgMusic(false);
      }
    }
    updateMuteUI();
  });

  btnCleanView.addEventListener('click', function () {
    setCleanView(!state.cleanView);
  });

  btnRestoreHud.addEventListener('click', function () {
    setCleanView(false);
  });

  btnRsvp.addEventListener('click', openModal);
  btnCloseModal.addEventListener('click', closeModal);
  rsvpModal.addEventListener('click', function (e) {
    if (e.target && e.target.getAttribute('data-close-modal') === 'true') {
      closeModal();
    }
  });

  if (btnWaDad) {
    btnWaDad.addEventListener('click', function (e) {
      if (btnWaDad.getAttribute('data-pending') === 'true') {
        e.preventDefault();
        showToast('Número de Papá pendiente por configurar');
      }
    });
  }

  btnCopyDetails.addEventListener('click', copyInvitation);
  btnDownloadIcs.addEventListener('click', downloadICS);

  // Resume playback cleanly if iOS paused video or music after backgrounding
  stage.addEventListener('click', function (e) {
    if (!state.ready || !state.started || !rsvpModal.hidden) return;
    if (e.target && e.target.closest && e.target.closest('button, a')) return;
    if (storyVideo && storyVideo.paused) {
      playStoryVideo();
    }
    if (!state.isMuted && bgMusic && bgMusic.paused) {
      startBgMusic(false);
    }
  });

  // Touch swipe navigation
  var touchStartX = 0;
  var touchStartY = 0;
  stage.addEventListener('touchstart', function (e) {
    if (!e.touches || e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  stage.addEventListener('touchend', function (e) {
    if (!state.ready || !rsvpModal.hidden || !e.changedTouches || e.changedTouches.length !== 1) return;
    var dx = e.changedTouches[0].clientX - touchStartX;
    var dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        nextScene();
      } else {
        prevScene();
      }
    }
  }, { passive: true });

  // Keyboard navigation
  document.addEventListener('keydown', function (e) {
    if (!rsvpModal.hidden) {
      if (e.key === 'Escape') closeModal();
      return;
    }

    if (e.key === 'Escape' && state.cleanView) {
      setCleanView(false);
      return;
    }

    if (!state.ready) return;

    var tag = document.activeElement ? document.activeElement.tagName : '';
    var onControl = tag === 'BUTTON' || tag === 'A';

    if (e.key === 'ArrowRight' || ((e.key === ' ' || e.key === 'Enter') && !onControl)) {
      e.preventDefault();
      nextScene();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevScene();
    } else if (e.key === 'r' || e.key === 'R') {
      replayCurrentScene();
    } else if (e.key === 'm' || e.key === 'M') {
      btnMute.click();
    }
  });

  window.addEventListener('resize', syncTicketOverlayBounds);
  window.addEventListener('orientationchange', function () {
    window.setTimeout(syncTicketOverlayBounds, 120);
  });
  window.addEventListener('pagehide', revokeBlobUrls);

  // Init
  configureLinks();
  if (bgMusic) {
    bgMusic.volume = BG_MUSIC_VOLUME;
  }
  updateMuteUI();
  updateHud();
  syncTicketOverlayBounds();
  SparkleEngine.start();
  preloadExperience();
})();
