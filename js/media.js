/* ==========================================================================
   WAVE AUDIO — contenido editable
   --------------------------------------------------------------------------
   Videos: copie el .mp4 a  assets/video/wave/  y una imagen de portada a
   assets/img/wave/ , y agregue una línea en "gallery" (abajo).
   size: "tall" = vertical. Use una cantidad par de videos para que la
   cuadrícula cierre sin huecos en teléfono.
   ========================================================================== */

window.WAVE = {
  whatsapp: '50670134029',            // número sin "+" ni espacios
  instagram: 'https://www.instagram.com/waveaudio_cr/',

  /* Video de portada: uno horizontal (computadora) y uno vertical (teléfono).
     heroSpeed: 1 = velocidad original, 0.5 = mitad. */
  hero: {
    landscape: { src: 'assets/video/wave/dj-bw.mp4', poster: 'assets/img/wave/dj-bn.jpg' },
    portrait:  { src: 'assets/video/wave/gusto-santa-ana.mp4', poster: 'assets/img/wave/gusto-led-pista.jpg' }
  },
  heroSpeed: 0.85,

  /* Música de fondo: reemplace el archivo en assets/audio/ o cambie la ruta.
     volume = volumen inicial (0 a 1) para quien visita por primera vez. */
  music: { src: 'assets/audio/wave-house.mp3', volume: 0.45 },

  /* Galería: solo videos de trabajo. "start" y "end" (segundos) recortan el tramo
     que se muestra, para dejar fuera presentaciones a cámara o cierres con logo. */
  /* Catálogo de equipo (sección "Nuestro equipo"). Fotos en assets/img/equipo/.
     cat: sonido | iluminacion | dj | pantallas | efectos | estructura */
  equipment: [
    { cat: 'sonido', name: 'QSC K.2 Series', type: 'Parlante activo', desc: 'Sonido de alta fidelidad y diseño elegante.', img: 'qsc-k2' },
    { cat: 'sonido', name: 'QSC KS118', type: 'Subwoofer activo de 18"', desc: 'Graves profundos para pistas de baile y escenarios.', img: 'qsc-ks118' },
    { cat: 'sonido', name: 'Electro-Voice ELX200', type: 'Subwoofer activo de 18"', desc: 'Refuerzo de graves potente y controlado.', img: 'ev-elx200' },
    { cat: 'sonido', name: 'QSC K8.2', type: 'Monitor de escenario', desc: 'Retorno claro para DJ, artistas y presentadores.', img: 'qsc-k8-2' },
    { cat: 'sonido', name: 'Bose S1 Pro', type: 'PA portátil', desc: 'Para monitoreo y eventos pequeños, con Bluetooth.', img: 'bose-s1-pro' },
    { cat: 'sonido', name: 'Yamaha MG12XU', type: 'Consola de 12 canales', desc: 'Mezcla de micrófonos, música e instrumentos.', img: 'yamaha-mg12xu' },
    { cat: 'sonido', name: 'Shure BLX', type: 'Micrófono inalámbrico', desc: 'Para discursos, brindis, presentaciones y animación.', img: 'shure-blx' },
    { cat: 'dj', name: 'Pioneer XDJ-AZ', type: 'Sistema de DJ todo en uno', desc: 'Cabina profesional para sets en vivo.', img: 'pioneer-xdj-az' },
    { cat: 'iluminacion', name: 'Chauvet Maverick Storm', type: 'Cabeza móvil beam / wash', desc: 'Haces y bañados de color para escenario y pista.', img: 'maverick-storm' },
    { cat: 'iluminacion', name: 'Beam 230 7R', type: 'Cabeza móvil beam de 230 W', desc: 'Haces definidos y efectos en movimiento.', img: 'beam-230' },
    { cat: 'iluminacion', name: 'Retro Light', type: 'Efecto de luz', desc: 'Efectos multicolor dinámicos de estilo retro.', img: 'retro-light' },
    { cat: 'iluminacion', name: 'PAR LED 34', type: 'Iluminación ambiental', desc: 'Ideal para salones, columnas y decoración.', img: 'par-led-34' },
    { cat: 'iluminacion', name: 'Tubos RGB', type: 'Efectos LED', desc: 'Líneas de luz a todo color para escenografía.', img: 'tubos-rgb' },
    { cat: 'iluminacion', name: 'Lightkey', type: 'Control de iluminación DMX', desc: 'Programación y control de luces desde MacBook Pro.', img: 'lightkey' },
    { cat: 'pantallas', name: 'Pantalla de 68"', type: 'Pantalla de gran formato', desc: 'Para videos, presentaciones y contenido de marca.', img: 'pantalla-68' },
    { cat: 'pantallas', name: 'Epson EpiqVision Flex', type: 'Proyector portátil 3LCD', desc: 'Modelo CO-W01, para proyecciones y presentaciones.', img: 'epson-epiqvision' },
    { cat: 'efectos', name: 'DJPower DSK-3000', type: 'Máquina de humo de 3000 W', desc: 'Humo de alto rendimiento para resaltar las luces.', img: 'djpower-dsk3000' },
    { cat: 'estructura', name: 'Truss negro', type: 'Estructura', desc: 'Tramos de hasta 5 metros para luces y pantallas.', img: 'truss-negro' },
    { cat: 'estructura', name: 'Forros para truss y cabina', type: 'Escenografía', desc: 'Pared de follaje, cortina blanca, cortina negra o césped, según el estilo del evento.', img: 'forros-truss' }
  ],

  gallery: [
    { type: 'video', src: 'assets/video/wave/jaco-pool-party.mp4', poster: 'assets/img/wave/jaco-noche.jpg', end: 36, alt: 'Montaje, cabina de DJ e iluminación junto a la piscina en Jacó', label: 'Jacó', size: 'tall' },
    { type: 'video', src: 'assets/video/wave/gusto-santa-ana.mp4', poster: 'assets/img/wave/gusto-pista.jpg', alt: 'Montaje con pantallas LED y pista iluminada en restaurante Gusto, Santa Ana', label: 'Gusto, Santa Ana', size: 'tall' },
    { type: 'video', src: 'assets/video/wave/dj-led-screen.mp4', poster: 'assets/img/wave/led-columnas.jpg', alt: 'Montaje con columnas LED, pantalla y cabina de DJ', label: 'Montaje LED', size: 'tall' },
    { type: 'video', src: 'assets/video/wave/montaje-hangar.mp4', poster: 'assets/img/wave/hangar-aeronave.jpg', start: 18, end: 32.5, alt: 'Iluminación ambiental para la inauguración de una aeronave', label: 'Inauguración de aeronave', size: 'tall' }
  ]
};
