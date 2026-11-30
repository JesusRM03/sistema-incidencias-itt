import { randomBytes } from "node:crypto";
import { query, transaction } from "./db.js";

// Coordenadas normalizadas (0–1) medidas directamente sobre src/assets/mapa-itt.jpg.
export const CAMPUS_ITT = [
  [
    "A",
    "Edificio Administrativo",
    0.814,
    0.596,
    [
      ["A-01", "Dirección y Subdirecciones"],
      ["A-02", "Recursos Humanos y Financieros"],
      ["A-03", "Sala de Juntas Administrativa"],
    ],
  ],
  [
    "A-1",
    "Sanitarios de Alumnos (Zona Sur)",
    0.653,
    0.568,
    [
      ["A1-01", "Sanitarios Hombres Zona Sur"],
      ["A1-02", "Sanitarios Mujeres Zona Sur"],
    ],
  ],
  [
    "B",
    "Centro de Información",
    0.76,
    0.525,
    [
      ["B-01", "Sala de lectura"],
      ["B-02", "Área de consulta"],
      ["B-03", "Sala de cómputo"],
    ],
  ],
  [
    "B-1",
    "Centro de Cómputo",
    0.852,
    0.292,
    [
      ["B1-01", "Sala General de Cómputo"],
      ["B1-02", "Laboratorio de Redes y Servidores"],
      ["B1-03", "Soporte Técnico y Telecomunicaciones"],
    ],
  ],
  [
    "B-2",
    "Aulas de Ingeniería Industrial",
    0.72,
    0.328,
    [
      ["B2-01", "Aula B2-01"],
      ["B2-02", "Aula B2-02"],
      ["B2-03", "Sala de Ingeniería Industrial"],
    ],
  ],
  [
    "B-3",
    "Posgrado e Investigación",
    0.795,
    0.222,
    [
      ["B3-01", "Aula de Seminarios de Posgrado"],
      ["B3-02", "Laboratorio de Investigación"],
      ["B3-03", "Coordinación de Posgrado"],
    ],
  ],
  [
    "B-4",
    "Ingeniería Logística y Subdirección Académica",
    0.666,
    0.328,
    [
      ["B4-01", "Aula de Logística 1"],
      ["B4-02", "Aula de Logística 2"],
      ["B4-03", "Subdirección Académica"],
    ],
  ],
  [
    "B-5",
    "Laboratorio de Ingeniería Ambiental",
    0.718,
    0.225,
    [
      ["B5-01", "Laboratorio de Calidad del Agua"],
      ["B5-02", "Laboratorio de Análisis Ambiental"],
    ],
  ],
  [
    "C-1",
    "Unidad de Apoyo Tutorial (UAT) y Orientación Educativa",
    0.826,
    0.476,
    [
      ["C1-01", "Cubículos de Tutorías (UAT)"],
      ["C1-02", "Orientación Educativa y Psicología"],
    ],
  ],
  [
    "C-2",
    "Desarrollo Académico y División de Estudios Profesionales",
    0.754,
    0.49,
    [
      ["C2-01", "Coordinación de Carreras"],
      ["C2-02", "Desarrollo Académico"],
    ],
  ],
  [
    "C-3",
    "Centro de Lenguas Extranjeras y Sala de Titulación",
    0.735,
    0.466,
    [
      ["C3-01", "Aula de Idiomas 1"],
      ["C3-02", "Laboratorio Multimedia de Idiomas"],
      ["C3-03", "Sala de Titulación"],
    ],
  ],
  [
    "D",
    "Jefatura y Cubículos de Ingeniería Química",
    0.482,
    0.622,
    [
      ["D-01", "Jefatura de Ingeniería Química"],
      ["D-02", "Cubículos de Profesores de Química"],
    ],
  ],
  [
    "D-1",
    "Jefatura y Laboratorio de Ingeniería Electrónica",
    0.114,
    0.58,
    [
      ["D1-01", "Jefatura de Ingeniería Electrónica"],
      ["D1-02", "Laboratorio de Instrumentación"],
      ["D1-03", "Laboratorio de Control y Potencia"],
    ],
  ],
  [
    "D-3",
    "Ingeniería Mecatrónica",
    0.145,
    0.52,
    [
      ["D3-01", "Aula de Mecatrónica 1"],
      ["D3-02", "Laboratorio de Robótica y PLC"],
      ["D3-03", "Taller de Automatización"],
    ],
  ],
  [
    "DA",
    "Artes, Cultura y Comunicación",
    0.272,
    0.612,
    [
      ["DA-01", "Aula de expresión"],
      ["DA-02", "Sala audiovisual"],
      ["DA-03", "Taller de fotografía"],
      ["DA-04", "Sala de ensayo"],
    ],
  ],
  [
    "DC",
    "Ciencias Aplicadas y Proyectos",
    0.675,
    0.415,
    [
      ["DC-01", "Aula de cálculo"],
      ["DC-02", "Aula de física"],
      ["DC-03", "Laboratorio de medición"],
      ["DC-04", "Sala de proyectos"],
    ],
  ],
  [
    "DT",
    "Talleres Tecnológicos",
    0.805,
    0.332,
    [
      ["DT-01", "Taller de circuitos"],
      ["DT-02", "Taller de prototipos"],
      ["DT-03", "Aula de dibujo"],
      ["DT-04", "Sala de herramientas"],
    ],
  ],
  [
    "E",
    "Aulas de Electrónica",
    0.638,
    0.526,
    [
      ["E-01", "Aula E-01"],
      ["E-02", "Aula E-02"],
      ["E-03", "Aula E-03"],
    ],
  ],
  [
    "F",
    "Ciencias Básicas y Aulas de Sistemas",
    0.57,
    0.53,
    [
      ["F-01", "Aula F-01"],
      ["F-02", "Aula F-02"],
      ["F-03", "Aula F-03"],
    ],
  ],
  [
    "G",
    "Laboratorio de Análisis, Sindicato y Sanitarios",
    0.526,
    0.512,
    [
      ["G-01", "Laboratorio de Análisis"],
      ["G-02", "Oficinas de Delegación Sindical"],
      ["G-03", "Sanitarios Edificio G"],
    ],
  ],
  [
    "G-1",
    "Gradas y Vestidores Poniente",
    0.356,
    0.328,
    [
      ["G1-01", "Gradas Poniente"],
      ["G1-02", "Vestidores y Sanitarios Deportivos"],
    ],
  ],
  [
    "G-2",
    "Gradas Oriente y Actividades Extraescolares",
    0.422,
    0.328,
    [
      ["G2-01", "Gradas Oriente"],
      ["G2-02", "Coordinación de Actividades Extraescolares"],
    ],
  ],
  [
    "H",
    "Cafetería",
    0.445,
    0.525,
    [
      ["H-01", "Comedor"],
      ["H-02", "Área de mesas"],
      ["H-03", "Área de servicio"],
    ],
  ],
  [
    "I",
    "Módulo Académico Interdisciplinario",
    0.435,
    0.575,
    [
      ["I-01", "Aula I-01"],
      ["I-02", "Cubículos de Asesoría Académica"],
    ],
  ],
  [
    "J",
    "Laboratorio de Química",
    0.208,
    0.58,
    [
      ["J-01", "Laboratorio de Química Inorgánica"],
      ["J-02", "Laboratorio de Química Orgánica"],
      ["J-03", "Almacén de Reactivos"],
    ],
  ],
  [
    "K",
    "Gestión Tecnológica, Taller Mecánico y Centro de Convenciones",
    0.348,
    0.598,
    [
      ["K-01", "Gestión Tecnológica y Vinculación"],
      ["K-02", "Taller Mecánico y Lab. de Métodos"],
      ["K-03", "Centro de Convenciones y Sala Audiovisual"],
    ],
  ],
  [
    "L",
    "Edificio de Vinculación y Aulas Multidisciplinarias",
    0.745,
    0.58,
    [
      ["L-01", "Aula L-01"],
      ["L-02", "Sala de Capacitación Continua"],
    ],
  ],
  [
    "M",
    "Aulas de Electromecánica",
    0.506,
    0.585,
    [
      ["M-01", "Aula M-01"],
      ["M-02", "Aula M-02"],
      ["M-03", "Aula M-03"],
    ],
  ],
  [
    "N",
    "Laboratorio de Análisis y Microbiología",
    0.558,
    0.608,
    [
      ["N-01", "Laboratorio de Microbiología"],
      ["N-02", "Laboratorio de Fisicoquímica"],
    ],
  ],
  [
    "O",
    "Jefatura de Ingeniería Electromecánica y Extraescolares",
    0.338,
    0.518,
    [
      ["O-01", "Jefatura de Ingeniería Electromecánica"],
      ["O-02", "Cubículos y Actividades Extraescolares"],
      ["O-03", "Sanitarios Edificio O"],
    ],
  ],
  [
    "P",
    "Aulas de Ing. Química, CESA y Cubículos de Sistemas",
    0.598,
    0.592,
    [
      ["P-01", "Aula P-01"],
      ["P-02", "Sala CESA (Comité Ejecutivo Estudiantil)"],
      ["P-03", "Cubículos de Sistemas Computacionales"],
    ],
  ],
  [
    "Q",
    "Aulas de Sistemas Computacionales",
    0.652,
    0.602,
    [
      ["Q-01", "Aula Q-01"],
      ["Q-02", "Aula Q-02"],
      ["Q-03", "Aula Q-03"],
    ],
  ],
  [
    "R",
    "Almacén General y Departamento de Mantenimiento",
    0.198,
    0.61,
    [
      ["R-01", "Departamento de Mantenimiento de Equipo"],
      ["R-02", "Almacén General"],
    ],
  ],
  [
    "S",
    "Laboratorios de Ingeniería Electromecánica (LIEM)",
    0.258,
    0.542,
    [
      ["S-01", "Laboratorio de Máquinas Eléctricas (LIEM)"],
      ["S-02", "Laboratorio de Térmica y Fluidos"],
    ],
  ],
  [
    "T",
    "Laboratorio de Redes, Gimnasio, Auditorio y Alberca",
    0.8,
    0.39,
    [
      ["T-01", "Laboratorio de cómputo 1"],
      ["T-02", "Laboratorio de cómputo 2"],
      ["T-03", "Laboratorio de redes"],
    ],
  ],
  [
    "U",
    "Aulas de Electrónica (Módulo Norte)",
    0.675,
    0.48,
    [
      ["U-01", "Aula U-01"],
      ["U-02", "Aula U-02"],
    ],
  ],
  [
    "V",
    "Ciencias Económico-Administrativas y Cubículos",
    0.592,
    0.495,
    [
      ["V-01", "Jefatura de Ciencias Económico-Administrativas"],
      ["V-02", "Cubículos de Profesores Edificio V"],
    ],
  ],
  [
    "X",
    "Servicios Escolares, Servicio Médico y Estudiantiles",
    0.71,
    0.615,
    [
      ["X-01", "Ventanillas de Servicios Escolares"],
      ["X-02", "Consultorio de Servicio Médico"],
      ["X-03", "Servicios Estudiantiles y Becas"],
    ],
  ],
  [
    "Y",
    "Aulas de Administración y Sanitarios",
    0.575,
    0.47,
    [
      ["Y-01", "Aula Y-01"],
      ["Y-02", "Sanitarios Edificio Y"],
    ],
  ],
  [
    "Z",
    "Aulas de Administración",
    0.625,
    0.463,
    [
      ["Z-01", "Aula Z-01"],
      ["Z-02", "Aula Z-02"],
    ],
  ],
  [
    "C.D1",
    "Campo Deportivo Principal y Pista de Atletismo",
    0.435,
    0.388,
    [
      ["CD1-01", "Cancha Empastada Principal"],
      ["CD1-02", "Pista de Atletismo"],
      ["CD1-03", "Cancha Norte (C.D 1a)"],
    ],
  ],
  [
    "C.D2",
    "Campo Deportivo Norte (Béisbol)",
    0.845,
    0.126,
    [
      ["CD2-01", "Campo de Béisbol"],
      ["CD2-02", "Área de Entrenamiento Exterior"],
    ],
  ],
];

const DEFAULT_FAULT_TYPES = [
  ["TF1", "Proyector"],
  ["TF2", "Mobiliario"],
  ["TF3", "Instalación eléctrica"],
  ["TF4", "Sanitarios"],
  ["TF5", "Red o conectividad"],
  ["TF6", "Otro"],
];

const LEGACY_COORDS = new Map([
  ["DC", [0.33, 0.56]],
  ["DT", [0.68, 0.6]],
  ["DA", [0.18, 0.6]],
]);

export async function asegurarCatalogoCampus(c, { seedBaseCatalogs = false } = {}) {
  const [actor] = await query(
    c,
    "SELECT id FROM usuario WHERE rol_id=3 ORDER BY estado_cuenta='Activa' DESC, id ASC LIMIT 1",
  );
  if (!actor) return { omitido: true, edificiosCreados: 0, espaciosCreados: 0 };

  let tiposCreados = 0;
  let periodoCreado = false;
  if (seedBaseCatalogs) {
    const existingTypes = await query(c, "SELECT id FROM tipo_falla LIMIT 1");
    if (!existingTypes.length) {
      for (const [clave, nombre] of DEFAULT_FAULT_TYPES) {
        await query(c, "INSERT INTO tipo_falla(clave,nombre,activo) VALUES(?,?,1)", [
          clave,
          nombre,
        ]);
        tiposCreados++;
      }
    }
    const existingPeriods = await query(c, "SELECT id FROM periodo_escolar LIMIT 1");
    if (!existingPeriods.length) {
      const year = new Intl.DateTimeFormat("en", {
        timeZone: "America/Mexico_City",
        year: "numeric",
      }).format(new Date());
      await query(
        c,
        "INSERT INTO periodo_escolar(clave,nombre,fecha_inicio,fecha_fin,activo) VALUES(?,?,?,?,1)",
        [`ITT-${year}`, `Periodo institucional ${year}`, `${year}-01-01`, `${year}-12-31`],
      );
      periodoCreado = true;
    }
  }

  const buildingRows = await query(c, "SELECT id, clave FROM edificio");
  const buildingsByKey = new Map(buildingRows.map((b) => [b.clave.toUpperCase(), b]));

  const spaceRows = await query(
    c,
    "SELECT id, edificio_id, clave, mapa_x, mapa_y FROM espacio",
  );
  const spacesByPair = new Map(
    spaceRows.map((s) => [`${s.edificio_id}:${s.clave.toUpperCase()}`, s]),
  );

  const qrRows = await query(
    c,
    "SELECT espacio_id FROM codigo_qr WHERE revocado_en IS NULL",
  );
  const activeQrSpaces = new Set(qrRows.map((r) => r.espacio_id));

  let edificiosCreados = 0;
  let espaciosCreados = 0;
  let coordenadasActualizadas = 0;
  let qrsEmitidos = 0;

  for (const [buildingKey, buildingName, x, y, rooms] of CAMPUS_ITT) {
    let building = buildingsByKey.get(buildingKey.toUpperCase());
    if (!building) {
      const inserted = await query(
        c,
        "INSERT INTO edificio(clave,nombre,activo) VALUES(?,?,1)",
        [buildingKey, buildingName],
      );
      building = { id: inserted.insertId, clave: buildingKey };
      buildingsByKey.set(buildingKey.toUpperCase(), building);
      edificiosCreados++;
    }

    const legacy = LEGACY_COORDS.get(buildingKey);
    for (const [roomKey, roomName] of rooms) {
      const compositeKey = `${building.id}:${roomKey.toUpperCase()}`;
      let space = spacesByPair.get(compositeKey);
      if (!space) {
        const inserted = await query(
          c,
          "INSERT INTO espacio(edificio_id,clave,nombre,mapa_x,mapa_y,activo) VALUES(?,?,?,?,?,1)",
          [building.id, roomKey, roomName, x, y],
        );
        space = {
          id: inserted.insertId,
          edificio_id: building.id,
          clave: roomKey,
          mapa_x: x,
          mapa_y: y,
        };
        spacesByPair.set(compositeKey, space);
        espaciosCreados++;
      } else if (
        (space.mapa_x == null && space.mapa_y == null) ||
        (legacy &&
          Math.abs(Number(space.mapa_x) - legacy[0]) < 0.0005 &&
          Math.abs(Number(space.mapa_y) - legacy[1]) < 0.0005)
      ) {
        await query(c, "UPDATE espacio SET mapa_x=?, mapa_y=? WHERE id=?", [
          x,
          y,
          space.id,
        ]);
        coordenadasActualizadas++;
      }

      if (!activeQrSpaces.has(space.id)) {
        const [lastQr] = await query(
          c,
          "SELECT COALESCE(MAX(version),0) n FROM codigo_qr WHERE espacio_id=?",
          [space.id],
        );
        await query(
          c,
          "INSERT INTO codigo_qr(espacio_id,version,token,emitido_por,emitido_en) VALUES(?,?,?,?,UTC_TIMESTAMP(6))",
          [space.id, lastQr.n + 1, randomBytes(32).toString("hex"), actor.id],
        );
        activeQrSpaces.add(space.id);
        qrsEmitidos++;
      }
    }
  }

  if (
    edificiosCreados > 0 ||
    espaciosCreados > 0 ||
    coordenadasActualizadas > 0 ||
    tiposCreados > 0 ||
    periodoCreado
  ) {
    await query(
      c,
      "INSERT INTO auditoria_admin(actor_id,entidad,recurso_id,accion,motivo,despues,creada_en) VALUES(?,'catalogo_campus','mapa-itt-v2','Sincronización','Carga idempotente del catálogo de edificios y espacios del mapa oficial ITT',?,UTC_TIMESTAMP(6))",
      [
        actor.id,
        JSON.stringify({
          edificiosCreados,
          espaciosCreados,
          coordenadasActualizadas,
          qrsEmitidos,
          tiposCreados,
          periodoCreado,
        }),
      ],
    );
  }

  return {
    omitido: false,
    edificiosCreados,
    espaciosCreados,
    coordenadasActualizadas,
    qrsEmitidos,
    tiposCreados,
    periodoCreado,
  };
}

export async function sincronizarCatalogoInicial() {
  if (process.env.SKIP_CAMPUS_SYNC === "true") return null;
  return transaction(
    (c) => asegurarCatalogoCampus(c, { seedBaseCatalogs: true }),
    "catalogos",
  );
}
