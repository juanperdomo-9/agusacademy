import { course } from "@/lib/content";

// Clases del curso. Los módulos en DEMO son PROVISORIOS hasta que Agus pase el temario real.
// Los videos NO van acá (este archivo es público): están en Supabase, tabla lesson_videos, por id de clase.
export type Lesson = { id: string; title: string; length: string; vertical: boolean };
export type Module = { n: string; name: string; lessons: Lesson[] };

const DEMO: Record<string, string[]> = {
  "02": ["La guía cero", "Primera transición", "Borrar escalones", "Corte completo low fade"],
  "03": ["Subir la línea", "Mid fade paso a paso", "High fade paso a paso", "Errores comunes"],
  "04": ["Tijera sobre peine", "Texturizado", "Conectar arriba con los costados"],
  "05": ["Perfilado de contorno", "Barba: forma y simetría", "Navaja y terminación"],
  "06": ["Detalle final", "Styling con producto", "La foto para tus redes"],
};

// Clases ya confirmadas por Agus: título y duración real del video (min:seg). Son verticales salvo `wide`.
const REAL: Record<string, { title: string; length: string; wide?: boolean }[]> = {
  "01": [
    { title: "Estructura con tijera de pulir", length: "0:56" },
    { title: "Fade", length: "6:41", wide: true },
    { title: "Pulido con tijera", length: "2:06" },
    { title: "Navajeo sobre mi blanco", length: "0:41" },
    { title: "Shaver sobre mi blanco", length: "0:59" },
    { title: "Maquillaje en el corte", length: "1:13" },
    { title: "Diseño en corte", length: "1:27" },
  ],
};

const lessonId = (n: string, i: number) => `${n}-${String(i + 1).padStart(2, "0")}`;

export const modules: Module[] = course.modules.map((m) => ({
  n: m.n,
  name: m.name,
  lessons: REAL[m.n]
    ? REAL[m.n].map((l, i) => ({ id: lessonId(m.n, i), title: l.title, length: l.length, vertical: !l.wide }))
    : (DEMO[m.n] ?? []).map((title, i) => ({ id: lessonId(m.n, i), title, length: `${8 + ((i * 7 + Number(m.n) * 3) % 14)} min`, vertical: false })),
}));

export const allLessons = modules.flatMap((m) => m.lessons.map((l) => ({ ...l, module: m })));
