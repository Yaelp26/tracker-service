# tracker-service

Microservicio de captura y persistencia de interacciones de estudiantes para el LMS adaptativo **prototipoSS**.

No contiene lógica de adaptación ni procesamiento — su única responsabilidad es recibir eventos del frontend y persistirlos en base de datos.

## Stack

- **Next.js 16** (App Router, solo rutas API — sin UI)
- **TypeScript** (strict mode)
- **Prisma ORM v7** + **PostgreSQL**
- **Zod v4** (validación de todos los payloads entrantes)
- **CORS** habilitado para `http://localhost:3000` (origen de prototipoSS)

## Requisitos previos

- Node.js 20+
- PostgreSQL corriendo en `localhost:5432`

Con Docker:

```bash
docker run --name tracker_db \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_USER=usuario \
  -e POSTGRES_DB=tracker_db \
  -p 5432:5432 -d postgres
```

## Instalación y puesta en marcha

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Editar .env si tus credenciales de PostgreSQL difieren de las predeterminadas

# 3. Aplicar migración y generar cliente Prisma
npx prisma migrate dev --name init

# 4. Arrancar el servicio en el puerto 3001
npm run dev -- --port 3001
```

El servicio queda disponible en `http://localhost:3001`.

## Variables de entorno

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `DATABASE_URL` | Cadena de conexión PostgreSQL | `postgresql://usuario:password@localhost:5432/tracker_db` |
| `NEXT_PUBLIC_TRACKER_URL` | URL pública de este servicio | `http://localhost:3001` |

> La URL de conexión se configura en `prisma.config.ts` (no en `schema.prisma`) — cambio de Prisma v7.

## Estructura del proyecto

```
tracker-service/
├── prisma/
│   └── schema.prisma          # Modelos: Student, InteractionSession, ResourceInteraction
├── prisma.config.ts            # Configuración de Prisma v7 (incluye DATABASE_URL)
├── app/
│   └── api/
│       └── tracker/
│           └── sessions/
│               ├── route.ts        # POST /api/tracker/sessions
│               └── [id]/
│                   └── route.ts    # GET /api/tracker/sessions/:id
├── lib/
│   ├── prisma.ts               # Singleton PrismaClient
│   └── schemas/
│       ├── session.schema.ts   # Zod: payload completo de sesión
│       └── resource.schema.ts  # Zod: interacción por recurso
└── types/
    └── tracker.types.ts        # Tipos TypeScript compartidos
```

## API

### `POST /api/tracker/sessions`

Recibe el payload completo de una sesión al finalizarla (flush). Crea o reutiliza el registro de estudiante por `tempSessionToken`.

**Body:**

```json
{
  "tempSessionToken": "uuid-v4-generado-en-cliente",
  "topicId": "tema-01",
  "courseId": "curso-01",
  "profile": "Visual",
  "totalTime": 342.5,
  "idleTime": 45.0,
  "tabSwitches": 2,
  "missedClicks": 7,
  "scrollReversals": 3,
  "consecutiveClicks": 1,
  "resources": [
    {
      "resourceType": "Video",
      "resourceId": "video-intro-01",
      "timeOnResource": 180.0,
      "completed": true,
      "percentageWatched": 95.5,
      "timeWatched": 171.0,
      "timesPaused": 2,
      "timesReplayed": 1
    },
    {
      "resourceType": "Quiz",
      "resourceId": "quiz-tema-01",
      "timeOnResource": 120.0,
      "completed": true,
      "correctAnswers": 4,
      "incorrectAnswers": 1,
      "timePerQuestion": [
        { "questionId": "q1", "seconds": 30 },
        { "questionId": "q2", "seconds": 45 }
      ],
      "attemptsPerQuestion": [
        { "questionId": "q2", "attempts": 2 }
      ]
    }
  ]
}
```

**Respuesta `201`:**

```json
{
  "sessionId": "cuid-generado",
  "studentId": "cuid-generado",
  "sessionNumber": 1
}
```

`sessionNumber` indica cuántas veces el estudiante ha visitado ese `topicId`.

**Respuesta `422`** — validación Zod fallida:

```json
{
  "error": "Validation failed",
  "details": { ... }
}
```

---

### `GET /api/tracker/sessions/:id`

Retorna una sesión completa con todos sus recursos e información del estudiante. Útil para verificar que los datos se persistieron correctamente.

**Respuesta `200`:**

```json
{
  "id": "...",
  "topicId": "tema-01",
  "courseId": "curso-01",
  "sessionNumber": 1,
  "totalTime": 342.5,
  "idleTime": 45.0,
  "tabSwitches": 2,
  "missedClicks": 7,
  "scrollReversals": 3,
  "consecutiveClicks": 1,
  "anxietyLevel": null,
  "createdAt": "2026-04-08T...",
  "student": {
    "id": "...",
    "tempSessionToken": "uuid-v4",
    "name": "Estudiante",
    "profile": "Visual",
    "anxietyLevel": "Bajo",
    "completedDiagnostic": false,
    "createdAt": "2026-04-08T..."
  },
  "resources": [ ... ]
}
```

**Respuesta `404`:**

```json
{ "error": "Session not found" }
```

---

## Modelos de datos

### `Student`

Representa un estudiante temporal hasta que se implemente autenticación real.

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | `String` (cuid) | ID interno |
| `tempSessionToken` | `String?` | UUID generado en el cliente (identifica al estudiante sin auth) |
| `externalId` | `String?` | Reservado para cuando auth esté implementada |
| `name` | `String` | Nombre (por defecto "Estudiante") |
| `profile` | `StudyProfile` | `Visual` \| `Auditivo` \| `Kinestesico` |
| `anxietyLevel` | `AnxietyLevel` | `Bajo` \| `Medio` \| `Alto` |

### `InteractionSession`

Una sesión por visita a un topic. Contiene métricas conductuales globales.

| Campo | Tipo | Descripción |
|---|---|---|
| `topicId` | `String` | ID del tema visitado |
| `courseId` | `String` | ID del curso |
| `sessionNumber` | `Int` | Número de visita del estudiante a ese topic |
| `totalTime` | `Float` | Segundos totales en el topic |
| `idleTime` | `Float` | Segundos sin actividad |
| `tabSwitches` | `Int` | Cambios de pestaña |
| `missedClicks` | `Int` | Clics en zonas no interactivas |
| `scrollReversals` | `Int` | Veces que scrolleó hacia arriba |
| `consecutiveClicks` | `Int` | Clics rápidos consecutivos (<500 ms) |

### `ResourceInteraction`

Una fila por recurso visitado dentro de la sesión. Los campos opcionales aplican según `resourceType`.

| `resourceType` | Campos específicos |
|---|---|
| `Video`, `Audio` | `percentageWatched`, `timeWatched`, `timesPaused`, `timesReplayed` |
| `Diapositiva` | `totalSlides`, `slidesViewed`, `percentageViewed`, `timesReviewed`, `zoomUsed` |
| `Quiz` | `timePerQuestion`, `correctAnswers`, `incorrectAnswers`, `attemptsPerQuestion` |
| `JuegoInteractivo` | `gameCompleted`, `timesPlayed`, `helpUsed`, `correctResponses`, `incorrectResponses`, `completionPercent` |
| `ImagenInteractiva` | `zonesMarked`, `visualAidsUsed`, `attemptsImage`, `correctIdentifications` |
| `Simulacion` | `dataSelected`, `simulationChanges`, `attempts`, `toolsUsed`, `solutionPrecision` |
| `DiapositivaAdicional` | `modifiedCaseResolved`, `visualSupportUsed`, `reflectionTime`, `errorsIdentified`, `reflectionLevel` |

## Integración con prototipoSS

El frontend genera un UUID al montar el portal y lo almacena en `sessionStorage`. Al finalizar la visita a un topic, envía un `POST /api/tracker/sessions` con ese UUID como `tempSessionToken`.

```ts
// Ejemplo de llamada desde prototipoSS
await fetch('http://localhost:3001/api/tracker/sessions', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
})
```

CORS está configurado para aceptar peticiones desde `http://localhost:3000`.

## Notas de versiones

- **Prisma v7:** La URL de conexión no se declara en `schema.prisma` sino en `prisma.config.ts`.
- **Zod v4:** `z.record()` requiere dos argumentos (`z.record(z.string(), z.unknown())`).
