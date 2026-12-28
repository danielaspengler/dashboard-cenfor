import {
  ChartColumn,
  Landmark,
  LayoutDashboard,
  Star,
  ClipboardCheck,
  Truck,
  ListChecks,
  FileText,
  Activity,
  Target,
  Gauge,
  ChartLine,
  type LucideIcon,
} from "lucide-react";

// El ÍNDICE del dashboard, en un solo lugar. Todo el menú lateral se dibuja
// recorriendo esta lista: sumar un área o una sección es agregar acá, sin
// tocar el componente del menú.
//
//   "activo"       → se puede entrar
//   "proximamente" → se ve en gris, no es link

export type NavStatus = "activo" | "proximamente";

export type NavSection = {
  label: string;
  href: string;
  icon: LucideIcon;
  status: NavStatus;
};

export type NavArea = {
  label: string;
  slug: string;
  icon: LucideIcon;
  status: NavStatus;
  sections: NavSection[];
};

export const NAVIGATION: NavArea[] = [
  {
    label: "Operaciones",
    slug: "operaciones",
    icon: LayoutDashboard,
    status: "activo",
    sections: [
      {
        label: "Resumen",
        href: "/operaciones/resumen",
        icon: LayoutDashboard,
        status: "activo",
      },
      {
        label: "Puntuaciones y reseñas",
        href: "/operaciones/resenas",
        icon: Star,
        status: "activo",
      },
      {
        label: "MS y Auditorías",
        href: "/operaciones/ms-auditorias",
        icon: ClipboardCheck,
        status: "activo",
      },
      {
        // Se construye última: hoy hay 2 visitas de delivery cargadas, una
        // de ellas marcada para revisar. Una pantalla entera sobre una
        // visita válida no dice nada todavía.
        label: "Delivery",
        href: "/operaciones/delivery",
        icon: Truck,
        status: "activo",
      },
      {
        // El documento que se le entrega a cada sucursal. Va después de las
        // pantallas que lo alimentan: primero se mira el tablero, después se
        // baja el informe de un local.
        label: "Informe por local",
        href: "/operaciones/informe",
        icon: FileText,
        status: "activo",
      },
      {
        // El lugar está reservado y la pantalla explica qué va a ir adentro.
        // El contenido se define con el cliente: hasta saber si son tareas
        // que carga el equipo o una lista que sale sola de los puntajes
        // bajos, cualquier cosa que se construya se tira.
        label: "Plan de acción",
        href: "/operaciones/plan-accion",
        icon: ListChecks,
        status: "activo",
      },
    ],
  },
  {
    // Los números económicos de cada local. Va en un área aparte y no dentro
    // de Operaciones: habla de plata, no de calidad, y sale de otra planilla.
    label: "Administración",
    slug: "administracion",
    icon: Landmark,
    status: "activo",
    sections: [
      {
        label: "Resumen Censurado",
        href: "/administracion/resumen",
        icon: ChartColumn,
        status: "activo",
      },
    ],
  },
  {
    // Los indicadores de todas las áreas y los OKR del ciclo. Área propia y no
    // una sección de Operaciones: cruza marketing, fábrica, administración.
    label: "Indicadores",
    slug: "indicadores",
    icon: Gauge,
    status: "activo",
    sections: [
      { label: "Pulso del ciclo", href: "/indicadores/pulso", icon: Activity, status: "activo" },
      { label: "Avance de OKR", href: "/indicadores/okr", icon: Target, status: "activo" },
      { label: "Indicadores por área", href: "/indicadores/areas", icon: Gauge, status: "activo" },
      { label: "Ficha de indicador", href: "/indicadores/ficha", icon: ChartLine, status: "activo" },
    ],
  },
  // Marketing y Administración estaban acá en gris, copiadas del esqueleto del
  // maestro, y salieron el 04/09/2026: un menú que anuncia áreas vacías promete
  // trabajo que no está comprometido. Administración volvió el 11/09/2026 con
  // la planilla económica. Marketing sigue afuera hasta que tenga una fuente.
];
