# Roomies Cartago

**TutAIna Hackathon Cartago 2026 · Categoría: Social · Licencia MIT**

> No es encontrar roomie. Es poder convivir con él.

Roomies es una PWA que conecta a quien **tiene un lugar** con quien **busca uno** en Cartago (Valle del Cauca). Explica por qué dos personas pueden convivir y les ayuda a llevar **la plata de la casa sin peleas**.

| Modo Roomie | Modo Hogar |
|---|---|
| Busco un lugar donde vivir | Tengo el lugar y busco con quién compartirlo |
| Veo **lugares** con fotos, precio, condiciones y lo que aporta quien vive ahí | Veo **personas** que buscan, con su perfil de convivencia |

---

## 1. El problema

Arrendar solo es caro; compartir lo baja a la mitad. Pero la gente no busca roomie por algo que los anuncios no resuelven: **el miedo a convivir con un desconocido** y a pelear por la plata.

- **A quién le pasa:** a estudiantes y trabajadores jóvenes de Cartago con presupuesto limitado, y a quienes llegan desde municipios vecinos. La sede de Univalle en Cartago funciona desde el 17 de noviembre de 2026 en espacios prestados (Cotecnova y colegios).
- **Por qué importa hoy en Cartago:**
  - Después del sismo del 10 de agosto, el Gobierno puso un tope temporal a los arriendos en los municipios afectados (Decreto 1423 de 2026).
  - Desde octubre de 2026, por El Niño, en Cartago los kWh por encima del **110 % del promedio histórico** se facturan **×1,30** (estratos 1 a 3). **Un roomie nuevo puede disparar ese recargo sin que nadie lo note.**
- **Lo que ya existe:** apps para *encontrar* (CompartoApto, Buscoroomie, Badi) y apps para *dividir gastos* (Splitwise, AlgoFalta). Ninguna une el antes y el después de la mudanza, y ninguna conoce las reglas de Cartago.

## 2. La solución

```mermaid
flowchart LR
    A([Bienvenida]) --> B{¿Qué modo?}
    B -- Modo Roomie --> C[Perfil por voz o texto]
    B -- Modo Hogar --> D[Perfil + fotos del lugar]
    C --> IA1[[IA: perfil de convivencia]]
    D --> IA2[[IA: perfil + anuncio del lugar]]
    IA1 & IA2 --> E[Explorar: feed ordenado por compatibilidad]
    IA1 & IA2 --> F[Match: swipe centrado en la persona]
    E --> G{¿Los dos dijeron que sí?}
    F --> G
    G -- Sí --> H([¡Es un match!])
    H --> I[Crear hogar]
    H -. secundario .-> J[Pacto de convivencia]
    I --> K[Recibos por foto · cuentas claras · historial]
```

1. **Perfil sin formularios.** Cuentas cómo vives en 30 segundos y la IA arma tu perfil: horarios, aseo, ruido, visitas, mascotas, presupuesto, hobbies y valores. En Modo Hogar, además, subes fotos y la IA arma el anuncio con condiciones, reglas y lo que aportas.
2. **Explorar.** Un feed visual ordenado por compatibilidad. **Nunca queda vacío:** primero lo que encaja y después *"También podrían interesarte"*, con el motivo por el que no encaja. Los filtros muestran cuántos resultados tienen y solo aparecen si tienen alguno.
3. **Match.** Swipe donde la protagonista es la **persona** (su foto o un avatar ilustrado, sus rasgos y lo que no negocia); su lugar aparece dentro de la información.
4. **Hogar.** Después del match, la plata de la casa: recibo por foto, recargo de energía de Cartago, cuentas claras e historial de pagos.
5. **Pacto de convivencia** (opcional): reparto del arriendo y los servicios, reglas de la casa y puntos sensibles acordados antes de mudarse.

Cada tarjeta muestra **cuánto te sobra o te falta del presupuesto**, desde cuándo está disponible, hace cuánto se publicó y un **aviso de recargo de energía** si el lugar tiene aire acondicionado y los servicios van aparte.

Roomies **no mueve ni guarda plata**: lleva las cuentas claras y cada quien paga desde su banco. El contacto solo se comparte con **doble aceptación**.

## 3. Compatibilidad explicable

El puntaje **no lo decide la IA**: son reglas visibles. Así es explicable y sigue funcionando si la IA falla.

```mermaid
flowchart TD
    P[Dos perfiles] --> F{Filtros duros}
    F -- "precio, humo, mascotas,<br/>preferencia de con quién vivir" --> X[No encaja: se muestra aparte con el motivo]
    F -- pasan --> C[Convivencia 0-100<br/>horario 25 · aseo 20 · ruido 15<br/>visitas 15 · trabajo en casa 10<br/>zona 10 · mudanza 5]
    F -- pasan --> A[Afinidad 0-100<br/>hobbies y gustos 60 % · valores 40 %]
    C --> T["Total = 75 % convivencia + 25 % afinidad"]
    A --> T
    T --> R[Razones ✓ · Alertas ⚠ · Coincidencias ♥]
```

La convivencia pesa más porque **los conflictos entre roomies vienen de los hábitos, no de los hobbies**.

## 4. La plata de la casa: recibo por foto y recargo de Cartago

```mermaid
sequenceDiagram
    actor R as Roomie
    participant App as Roomies (PWA)
    participant IA as IA (visión)
    participant Reglas as Reglas de Cartago
    R->>App: Foto del recibo de energía
    App->>IA: Imagen
    IA-->>App: monto, fecha límite, kWh, promedio, estrato
    App->>Reglas: ¿consumo > 110 % del promedio?
    Reglas-->>App: excedente × valor kWh × (1,30 − 1) = recargo estimado
    App-->>R: "Consumieron el 140 % de su promedio: ≈ $12.015 de recargo"
    R->>App: Elige quién asume el recargo
    App-->>R: Reparto, saldos y "X le transfiere $Y a Z"
```

Ejemplo real con el recibo de prueba: 210 kWh frente a un promedio de 150; el límite es 165, así que 45 kWh × $890 × 0,30 ≈ **$12.015**. Si alguien del hogar está en el RUD como damnificado del sismo, la app avisa que el hogar podría estar exento.

## 5. Cómo se usa la IA

| Tarea | Entrada | Salida (validada con Zod) |
|---|---|---|
| Perfil de convivencia | Habla libre ("trabajo de noche, tengo una gata y odio los platos sucios") | Rol, presupuesto, horario, aseo, ruido, visitas, mascotas, hobbies, valores |
| Anuncio del lugar | Fotos + descripción | Título, tipo, precio, condiciones, reglas, lo que aporta |
| Lectura de recibos | Foto del recibo | Monto, fecha límite, kWh, promedio, estrato |
| Pacto de convivencia | Dos perfiles + alertas | Reparto, reglas y puntos sensibles (con plantilla de respaldo si la IA falla) |

## 6. Arquitectura

```mermaid
flowchart LR
    subgraph Cliente["PWA · React + Vite"]
        V1[Explorar] --- V2[Match] --- V3[Hogar] --- V4[Perfil]
        T[Tablero en vivo<br/>pantalla grande + QR]
        SW[(Service worker<br/>sin conexión)]
    end
    subgraph Servidor["API · Express"]
        M[match.ts<br/>reglas explicables]
        L[lugar.ts · perfil.ts]
        H[hogar.ts · factura.ts]
        P[pacto.ts]
        D[(JSON local<br/>+ fotos)]
    end
    LLM[[Gemini · OpenRouter · OpenAI<br/>API compatible]]
    Cliente -- /api --> Servidor
    L & H & P --> LLM
    M & L & H --> D
```

**Stack:** React 19 + Vite (PWA instalable) · Express · OpenAI SDK sobre API compatible (Gemini por defecto, OpenRouter u OpenAI) · Zod · lucide-react · boring-avatars · almacenamiento JSON local.

## 7. Cómo probarlo

| Pantalla | Ruta | Qué mirar |
|---|---|---|
| Tablero en vivo | `/` | QR, perfiles en tiempo real y parejas más compatibles |
| App móvil | `/#/explorar` | Elige un modo y usa **"Llenar con ejemplo"** para no escribir |
| Match | `/#/match` | Desliza a la derecha: los perfiles DEMO aceptan y aparece "¡Es un match!" |
| Hogar | `/#/hogar/hogar-demo` | **"Usar recibo de ejemplo"** y mira la detección del recargo |

Los perfiles y lugares marcados **(DEMO)** son ficticios. Las fotos de los lugares DEMO tienen licencia Creative Commons; los créditos están en `public/demo-lugares/CREDITOS.md`.

## 8. Cómo correrlo

```bash
npm install
cp .env.example .env      # GEMINI_API_KEY (gratis en aistudio.google.com), u OPENROUTER_API_KEY / OPENAI_API_KEY
npm run dev               # web en :5173, API en :8787
```

Para usarlo desde el celular: `cloudflared tunnel --url http://localhost:5173` y poner esa URL en `VITE_PUBLIC_URL` (el QR del tablero se actualiza solo).

## 9. Qué aprendimos

- **Enamorarse del problema, no de la solución.** Exploramos varias ideas para Cartago y descartamos las que no tenían un problema vigente; la investigación de mercado (`PLAN.md` §10) mostró que el *matching* por sí solo ya existe, y que el diferencial está en **convivir**: el antes y el después de la mudanza.
- **La IA rinde más donde quita fricción real:** convertir habla libre y fotos en datos estructurados. Las decisiones que deben ser justas y explicables (compatibilidad, recargo) van con **reglas visibles**.
- **Lo local importa:** el recargo de energía de Cartago o los estudiantes que llegan de municipios vecinos convierten una app genérica en una herramienta para esta ciudad.

## 10. Fuentes

- Recargo de energía en Cartago: Ciudad Región, 5 de octubre de 2026 (programa transitorio de la CREG; falta verificar el número de la resolución).
- Univalle sede Cartago en espacios prestados: El Norte Hoy, 16 de noviembre de 2026.
- Decretos 1422 y 1423 de 2026 (MinVivienda): subsidio de arrendamiento temporal y tope a los arriendos.
- Investigación de mercado (Roomi, DadaRoom, Roomster, Badi y competidores en Colombia): `PLAN.md` §10.

## Licencia

[MIT](LICENSE).
