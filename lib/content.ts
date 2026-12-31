// Todo el contenido de la landing vive acá.
// Lo que está entre [corchetes] es PROVISORIO: hay que reemplazarlo con datos reales de Agus
// (ver el documento «Pedido para Agus»). No publicar con corchetes.

export const site = {
  brand: "Agus Martín Academy",
  // Dirección pública de la web. Cambiar acá cuando se conecte agusmartinacademy.com.ar.
  url: "https://agus-martin-academy.onrender.com",
  instagram: "https://www.instagram.com/agusmartiin_/",
  checkoutUrl: "/comprar/", // pide sesión iniciada y ahí se paga con Mercado Pago
  // Minutos de la cuenta regresiva: arranca de nuevo en cada visita (pedido de Agus).
  offerMinutes: 5,
};

// Datos del vendedor para las páginas legales y el pie. PROVISORIO: los completa Agus.
export const legal = {
  owner: "Agus Martín",
  cuit: "20-43400940-6",
  address: "Calle 509 entre 9 bis y 10, Ringuelet, La Plata, Buenos Aires",
  email: "agustinbarbero12345@gmail.com",
  updated: "27 de octubre de 2026",
};

export const sections = [
  { id: "inicio", label: "Inicio" },
  { id: "trabajo", label: "El trabajo" },
  { id: "curso", label: "El curso" },
  { id: "productos", label: "Tienda" },
  { id: "extras", label: "Extras" },
  { id: "agus", label: "Quién enseña" },
  { id: "alumnos", label: "Alumnos" },
  { id: "inscripcion", label: "Inscripción" },
  { id: "preguntas", label: "Preguntas" },
] as const;

// Seis datos fijos de la oferta: se repiten igual junto a cada botón de compra.
export const offerFacts = [
  "$42.500 pago único",
  "Acceso de por vida",
  "Grupo de WhatsApp",
  "6 módulos",
  "Certificado",
  "Desde el celular",
];

export const hero = {
  kicker: "Curso online de barbería",
  title: ["Cortá con método,", "no de oído."],
  lead: "El método completo de Agus Martín para dominar el fade, la tijera y la terminación, filmado corte por corte.",
  cta: "Inscribirme",
  secondary: "Ver los 6 módulos",
  countdownLabel: "Reservá tu lugar en los próximos",
  // Dato público del afiche de su gira en Instagram (visto el 2026-10-15). Confirmar con Agus.
  proof: "Formador en 21 provincias",
};

export const work = {
  title: "El trabajo habla.",
  lead: "Cada técnica del curso, filmada en la silla de principio a fin. Esto es lo que vas a aprender a hacer.",
  // Nombres de técnica descriptos a partir de la foto: revisar con Agus.
  // `focus` es el object-position: deja fuera textos quemados del reel.
  cuts: [
    { n: "01", technique: "Burst Fade + textura", src: "/provisorio/corte-01.jpg", focus: "50% 45%" },
    { n: "02", technique: "Taper Fade + movimiento", src: "/provisorio/corte-02.jpg", focus: "50% 22%", video: { src: "/provisorio/corte-02.mp4" } },
    { n: "03", technique: "Mullet + textura", src: "/provisorio/corte-03.jpg", focus: "50% 40%" },
  ],
  more: "Más cortes en Instagram",
};

// Nombres de módulo ILUSTRATIVOS hasta que Agus confirme el temario.
export const course = {
  title: "El método, paso a paso.",
  lead: "Seis módulos en orden. Cada uno arranca donde termina el anterior, así no hay huecos: cuando completás los seis, sabés hacer un corte completo de punta a punta.",
  forWho: [
    "Arrancás de cero.",
    "Cortás amigos, pero el fade te sale a ojo.",
    "Ya trabajás y querés cobrar más.",
  ],
  modules: [
    // `src` provisorio: fotos del Instagram. Sin `src`, la pieza se arma tipográfica.
    { n: "01", name: "Burst fade", detail: "El burst fade completo, paso a paso, filmado en la silla.", src: "/modulos/modulo-01.jpg", focus: "45% 40%" },
    { n: "02", name: "Low fade", detail: "La transición limpia desde cero, sin escalones." },
    { n: "03", name: "Mid y high fade", detail: "Subir la línea sin perder la forma.", src: "/provisorio/corte-03.jpg", focus: "50% 40%" },
    { n: "04", name: "Tijera y textura", detail: "Conectar arriba con los costados.", src: "/provisorio/corte-02.jpg", focus: "50% 22%" },
    { n: "05", name: "Perfilado y barba", detail: "Líneas, contornos y simetría." },
    { n: "06", name: "Terminación", detail: "Detalle final, styling y foto para tus redes." },
  ] as { n: string; name: string; detail: string; src?: string; focus?: string }[],
};

// Productos Forma Essent (datos tomados de los afiches que pasó el cliente). Precios y link de compra: a confirmar.
export const products = {
  title: "Productos.",
  lead: "Texturizadores, ceras y cremas Forma Essent para terminar cada corte.",
  // Precio en pesos para el carrito. 0 = todavía sin precio (se muestra `price`, que va entre corchetes).
  pickup: "Coordinamos el lugar y el horario por WhatsApp después de la compra.",
  shippingNote: "El costo del envío se calcula según tu zona y te lo confirmamos antes de pagar.",
  items: [
    {
      id: "polvo-texturizador",
      name: "Polvo texturizador",
      kind: "Volumen · Textura · Control",
      text: "El aliado perfecto para un look con más actitud.",
      specs: ["Volumen natural", "Textura mate", "Fijación fuerte"],
      price: "[$XX.XXX]",
      amount: 0,
      image: "/productos/polvo-texturizador.jpg",
    },
    {
      id: "agua-marina",
      name: "Agua Marina",
      kind: "Sea salt spray · Texturizador de sal marina",
      text: "Textura, volumen y movimiento natural. Con romero, argán y provitamina B5.",
      specs: ["Efecto playero", "Acabado natural", "Para peinados texturizados"],
      price: "[$XX.XXX]",
      amount: 0,
      image: "/productos/agua-marina.jpg",
    },
    {
      id: "cera-mate",
      name: "Cera mate",
      kind: "Fijación media · Acabado natural",
      text: "Estilo natural todo el día, sin brillo. 100 g.",
      specs: ["Fijación media", "Sin brillo", "Textura flexible"],
      price: "[$XX.XXX]",
      amount: 0,
      image: "/productos/cera-mate.jpg",
    },
    {
      id: "crema-rizos",
      name: "Crema de peinar rizos",
      kind: "2 en 1 · Crema de peinar y acondicionador",
      text: "Hidratación, definición y fuerza. Almendra, romero, ricino, ortiga, jojoba y argán.",
      specs: ["Apto vegano", "Libre de parabenos", "Apto cowash"],
      price: "[$XX.XXX]",
      amount: 0,
      image: "/productos/crema-rizos.jpg",
    },
  ],
};

// Todo lo de esta sección está SIN CONFIRMAR con Agus: por eso los corchetes.
export const extras = {
  title: "Lo que te llevás.",
  lead: "Además de los seis módulos, el curso suma esto. Al completar el método, el certificado lleva tu nombre.",
  items: [
    { name: "Grupo de WhatsApp", detail: "Grupo de alumnos con Agus para mostrar tus avances y sacarte dudas." },
    { name: "Material de estudio", detail: "Material para repasar lo que ves en cada clase y tenerlo a mano en la silla." },
    { name: "Certificado", detail: "Cuando terminás todas las clases, recibís el certificado con tu nombre." },
  ],
  certificate: {
    kind: "Certificado de finalización",
    placeholder: "Tu nombre",
    body: "completó todas las clases del Método Agus Martín.",
    signer: "Agus Martín",
    signerRole: "Formador",
    seal: "Método completo",
    inputLabel: "Probá con tu nombre",
  },
};

export const agus = {
  title: "Quién te enseña.",
  story: [
    "Arranqué a cortar a los 14 años.",
    "Uno de los momentos más duros de mi vida fue atravesar muchas necesidades: llegar al punto de no tener para comer y tener que salir a luchar día a día para ganarme el pan. También sufrí mucho cuando me quebré el brazo. Fueron etapas muy difíciles que me marcaron y me hicieron más fuerte.",
    "Empecé a enseñar porque quería compartir lo que fui aprendiendo en el camino y ayudar a otros a crecer. Me gusta ver cómo alguien empieza desde cero, aprende y encuentra en esta profesión una oportunidad para salir adelante, tal como lo hice yo.",
  ],
  quote: "Crean en ustedes, que todo llega.",
  // Barbería de Agus: logo sin fondo, claro sobre oscuro.
  shop: { label: "Su barbería", name: "Prime Academia", instagram: "https://www.instagram.com/priimesalon/", logo: "/brand/prime-academia.webp", w: 951, h: 332 },
  // Datos públicos de su Instagram (vistos el 2026-10-15): confirmar con Agus antes de publicar.
  tour: {
    title: "De gira.",
    lead: "Seminarios en vivo por Argentina. La gira 2026 ya está completa.",
    // Provincias de la gira (pedido de Agus: todas menos Tierra del Fuego y Entre Ríos).
    cities: [
      "Buenos Aires", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Formosa",
      "Jujuy", "La Pampa", "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro",
      "Salta", "San Juan", "San Luis", "Santa Cruz", "Santa Fe", "Santiago del Estero", "Tucumán",
    ],
    facts: [
      { value: "21", label: "provincias en la gira de seminarios" },
      { value: "15,8 mil", label: "personas siguen su trabajo en Instagram" },
      { value: "14", label: "años tenía cuando empezó a cortar" },
    ],
  },
};

export const students = {
  title: "Alumnos.",
  lead: "Así se aprende con Agus: en la silla, en vivo y en comunidad.",
  // Solo testimonios reales y con permiso. Hasta tenerlos quedan entre corchetes.
  video: { src: "/alumnos/bauti.mp4", poster: "/alumnos/bauti.jpg", name: "Bauti", role: "Alumno de la academia" },
  items: [
    { name: "Bauti", city: "Alumno de la academia", text: "Arranqué hace dos semanas y estoy cortando de lo mejor. La verdad, me está saliendo todo." },
  ],
  // Fotos reales de seminarios, del portfolio de Agus.
  photos: [
    { src: "/portfolio/p08.jpeg", w: 1365, h: 2048, n: "S1", name: "Demostración en vivo" },
    { src: "/portfolio/p06.jpeg", w: 1152, h: 1536, n: "S2", name: "Seminario" },
  ],
};

export const enrollment = {
  title: "Inscripción.",
  priceNow: "$42.500",
  priceBefore: "$80.000",
  includesLabel: "Qué incluye",
  // Qué se puede ver hoy: actualizar a medida que se suben módulos (y sacar cuando estén los 6).
  available: "El módulo 1 ya está disponible. Los otros 5 se suman a tu cuenta a medida que salen, incluidos en el precio.",
  guarantee: "Tenés 10 días corridos para arrepentirte de la compra, como marca la ley.",
  payment: "Pagás con Mercado Pago: tarjeta de crédito o débito, o dinero en cuenta.",
  cta: "Inscribirme ahora",
};

export const faq = {
  title: "Preguntas.",
  more: "¿Otra duda? Escribile a Agus",
  items: [
    { q: "¿Necesito experiencia previa?", a: "No. El curso arranca desde cero: herramientas, cómo se agarra cada una y el paso a paso de cada corte." },
    { q: "¿Qué herramientas necesito?", a: "Para arrancar, peine y tijera. Lo demás lo vas sumando a medida que avanzás." },
    { q: "¿Cuánto tiempo tengo acceso?", a: "De por vida. Pagás una sola vez y entrás con tu cuenta cuando quieras, desde el celular o la compu (hasta dos dispositivos)." },
    { q: "¿Cómo se paga?", a: "Con Mercado Pago: tarjeta de crédito o débito, o dinero en tu cuenta. Con crédito podés pagar en cuotas, según lo que ofrezca Mercado Pago para tu tarjeta. Para comprar creás una cuenta en la web, así el curso queda a tu nombre." },
    { q: "¿Lo puedo ver desde el celular?", a: "Sí, las clases se ven desde cualquier dispositivo con internet." },
    { q: "¿Hay garantía?", a: "No hay garantía de satisfacción. Lo que sí tenés, por ley, son 10 días corridos desde la compra para arrepentirte con el botón de arrepentimiento, y te devolvemos el total." },
  ],
};
