# PLAN: Roomies Cartago (nombre provisional)

> TutAIna Hackathon Cartago · sábado 19 de diciembre de 2026 · categoría **Social** (alternativa: Economía)
> Inicio del plan: 11:30 · **Cierre de construcción: 16:00** (licencia MIT y repo público) · Semifinal: 16:00 · Final: 17:25
> Horas en hora de Colombia (UTC−5). El reloj del computador está en hora de China (UTC+8): restar 13 h.

---

## 1. Qué vendemos (una frase)

**Encontrar roomie no falla por falta de anuncios: falla por miedo a convivir con un desconocido.**
Roomies Cartago convierte una entrevista de voz de 30 segundos en un **perfil de convivencia**, encuentra personas **compatibles**, **explica por qué** (y qué podría generar conflicto) y genera un **pacto de convivencia** listo para firmar.

## 2. Problema (lo que hay que poder sostener frente al jurado)

| Afirmación | Evidencia | Estado |
|---|---|---|
| Arrendar solo es caro; compartir lo baja a la mitad | Aritmética directa | ✅ |
| Hubo presión sobre los arriendos después del sismo | **Decreto 1423 de 2026**: tope temporal a los cánones en municipios afectados | ⚠️ Verificar que Cartago esté incluido |
| Hay hogares damnificados con subsidio de arriendo buscando vivienda | **Decreto 1422 de 2026**: subsidio de arrendamiento temporal hasta 12 meses | ✅ Existe; el uso en Cartago no está verificado |
| La gente no busca roomie por **miedo y desconfianza**, no por falta de oferta | **Encuesta del equipo hoy** (ver §8) | ⏳ Pendiente: esta es LA evidencia |
| El público objetivo existe en Cartago | Estudiantes (Cotecnova, Univalle sede Cartago, etc.) y trabajadores jóvenes | ⏳ Encuesta |

**Usuario principal:** estudiante o trabajador joven en Cartago con presupuesto limitado.
**Usuario secundario (visión):** hogares damnificados con subsidio de arriendo.

### ¿Por qué no un grupo de Facebook o Badi?
Esas plataformas muestran **anuncios**. Nosotros mostramos **compatibilidad explicada** y entregamos un **acuerdo** que previene el conflicto. Lo que frena la decisión es el miedo, y eso no se resuelve con más anuncios.

### Lo que NO hacemos (decirlo antes de que lo pregunten)
- **No es un contrato de arrendamiento.** El pacto es entre roomies. Subarrendar requiere autorización del arrendador (Ley 820 de 2003).
- **No verificamos identidad** en el prototipo. En producción: validación de identidad y referencias. Hoy no pedimos cédula ni datos sensibles.
- **No mostramos el contacto** hasta que **ambos acepten** (doble aceptación).

## 3. Por qué la IA es indispensable (criterio de innovación)

1. **Habla libre → perfil estructurado.** "Trabajo de noche, tengo un gato, odio los platos sucios, máximo 400 mil" pasa a horario, mascotas, aseo, presupuesto y no negociables. Un formulario de 20 preguntas es justo lo que la gente no llena.
2. **Detecta incompatibilidades sutiles** que un filtro no ve: "trabaja desde casa" frente a "recibe visitas entre semana".
3. **Explica la compatibilidad** en lenguaje humano: no es un porcentaje opaco.
4. **Redacta el pacto** a la medida de los dos perfiles: reparto de arriendo y servicios, aseo, visitas y salida.

El puntaje base es **por reglas explícitas** (explicable). La IA extrae, explica y redacta. Así, si la IA falla, el matching sigue funcionando.

## 4. Arquitectura (reutiliza lo que ya funciona)

```
Celular (QR) ──► /#/perfil ──► POST /api/perfiles ──► IA (Gemini) extrae el perfil ──► store JSON
                                                                │
Pantalla grande ◄── GET /api/tablero (polling 3 s) ◄── matching por reglas (server/match.ts)
      │
      └─► clic en una pareja ──► POST /api/pacto ──► IA redacta el pacto + reparto de gastos
```

- **Se reutiliza:** Express, cliente de IA con Gemini/OpenRouter/OpenAI (`server/analyze.ts` → `server/ai.ts`), QR, túnel Cloudflare, Vite + React.
- **Se retira de main:** mapa, ShakeMap, Overture y triage de daños. Quedan preservados en la rama `reconstruye`.

### Modelo de datos (Zod)
```ts
Perfil {
  id, alias, createdAt, demo: boolean,
  rol: "tengo_lugar" | "busco_lugar" | "buscamos_juntos",
  presupuestoMax: number (COP/mes), zona: string | null, mudanza: "ya" | "1_mes" | "3_meses" | "flexible",
  ocupacion: "estudiante" | "trabaja" | "ambos" | "otro",
  horario: "madrugador" | "nocturno" | "variable",
  trabajaDesdeCasa: boolean,
  ruido: 1-5, aseo: 1-5, visitas: 1-5, fuma: boolean,
  mascotas: { tiene: boolean, acepta: boolean },
  genero: "mujer" | "hombre" | "otro" | null, prefiereGenero: "mujer" | "hombre" | "indiferente",
  noNegociables: string[], resumen: string,
  // Afinidad (capa "red social / app de citas")
  hobbies: string[], gustos: string[] (música, comida, series…), valores: string[] (respeto, puntualidad, orden…),
  contacto: string (WhatsApp; oculto hasta doble aceptación)
}
```

### Matching (server/match.ts): reglas explicables
- **Filtros duros** (si fallan, no hay pareja): roles compatibles (tengo↔busco, buscamos↔buscamos), preferencia de género mutua, fuma vs. no acepta humo, mascota vs. no acepta mascotas, **presupuesto compatible** (el arriendo del lugar cabe en el presupuesto del otro).
- **Puntaje total = 75 % convivencia + 25 % afinidad.**
  - **Convivencia (0–100):** horario (25), aseo (20), ruido (15), visitas (15), trabajo en casa vs. ruido/visitas (10), zona (10), mudanza (5).
  - **Afinidad (0–100):** coincidencias en hobbies, gustos y valores (similitud de conjuntos). Suma puntos y da **tema de conversación**; nunca crea un match por sí sola.
- **Mecánica tipo app de citas:** "Me interesa / Paso" y doble aceptación para ver el contacto. **Sin feed, chat ni fotos** (fuera de alcance).
- **Conflictos:** lista de alertas (por ejemplo, "aseo 5 vs. 2").
- La IA solo **redacta** la explicación sobre esos números: no inventa el puntaje.

## 5. Fases y tiempos

| Fase | Hora | Entregable | Criterio de "hecho" |
|---|---|---|---|
| **0. Preparación** | 11:35–11:50 | Rama `reconstruye` con lo anterior; `main` limpio con la infraestructura reutilizable; PLAN.md | `git push` de las dos ramas; la app arranca |
| **1. Perfil con IA** | 11:50–12:40 | `POST /api/perfiles`: texto libre → perfil validado con Zod; pantalla móvil `/#/perfil` | 3 textos distintos producen perfiles correctos |
| **2. Matching** | 12:40–13:20 | `server/match.ts` + `GET /api/matches/:id` + pantalla "Tus compatibles" | Pruebas con 6 perfiles semilla: los filtros duros funcionan |
| **3. Tablero en vivo** | 13:20–14:10 | Pantalla grande: QR, contador de personas, lista de mejores parejas con puntaje, explicación y alertas | Un perfil nuevo desde el celular aparece en menos de 5 s |
| **4. Pacto de convivencia** | 14:10–14:50 | `POST /api/pacto` + vista imprimible: reparto, aseo, visitas, ruido, mascotas, depósito y salida | El pacto se genera en menos de 10 s y respeta los dos perfiles |
| **5. Doble aceptación y robustez** | 14:50–15:20 | Botón "Me interesa"; el contacto se ve solo si ambos aceptan; respaldo sin IA (reglas) | Si la IA falla, la demo sigue |
| **6. Datos DEMO, pruebas y README** | 15:20–15:50 | 8 perfiles semilla marcados DEMO; prueba con 3 celulares por el túnel; README con la rúbrica | Recorrido completo sin errores |
| **7. Cierre** | 15:50–16:00 | Congelar código, `LICENSE` MIT, repo **público** a las 16:00 | Repo público con licencia |

**Regla de recorte:** si a las 14:10 no está la Fase 3, se elimina la Fase 5 (doble aceptación) y el pacto se hace más simple. **La demo de principio a fin es prioridad sobre las funciones.**

## 6. Guion de la demo

### Semifinal en la mesa (3 min de demo y 2 de preguntas)
1. (20 s) Problema: "¿Por qué no tienes roomie? Porque te da miedo vivir con un desconocido."
2. (60 s) El jurado escanea el QR y habla 20 segundos: aparece su perfil de convivencia.
3. (40 s) Ve sus compatibles, con la explicación y las alertas.
4. (40 s) Pacto generado para la pareja: reparto de gastos y reglas.
5. (20 s) Cierre: Cartago, sismo (Decreto 1423) y qué aprendimos.

### Final en el auditorio (10 min de pitch y 5 de preguntas)
- Hasta 50 personas del público crean su perfil por QR → el tablero en vivo muestra las parejas formándose.
- Momento wow: "Las 2 personas más compatibles del auditorio son… [alias]". Se genera su pacto en pantalla.
- Datos de la encuesta del equipo (§8).

## 7. Preguntas del jurado y respuestas

| Pregunta | Respuesta |
|---|---|
| ¿Por qué no Facebook o Badi? | Esas plataformas dan anuncios; el freno es la confianza. Damos compatibilidad explicada y un pacto que previene peleas. |
| ¿Cómo garantizan la seguridad? | Contacto solo con doble aceptación y sin datos sensibles. En producción: verificación de identidad y referencias. |
| ¿Es legal? | El pacto no es un contrato de arriendo; subarrendar requiere permiso del dueño (Ley 820). |
| ¿Y la IA qué hace que un formulario no? | Convierte habla libre en un perfil, detecta conflictos sutiles y redacta el pacto a la medida. El puntaje es por reglas visibles. |
| ¿Cómo arrancan sin usuarios? | Por nicho: estudiantes de Cartago, con las universidades como canal. Hoy el auditorio ya lo probó. |
| ¿Relación con Cartago? | Arriendos presionados después del sismo (Decreto 1423), subsidio de arriendo (Decreto 1422) y población estudiantil. |

## 8. Tareas del equipo (sin código), en paralelo

1. **Encuesta en la sala (antes de las 13:30):** 15 a 20 personas, con 3 preguntas:
   - ¿Has buscado o vivido con roomie? (sí/no)
   - ¿Qué te frenó o qué salió mal? (respuesta libre)
   - ¿Usarías algo que te muestre la compatibilidad y te dé un acuerdo firmado? (1–5)
2. **Verificar** que Cartago esté en el ámbito del **Decreto 1423 de 2026** (tope a los arriendos).
3. **Nombre final** del producto y una frase de cierre.
4. Probar desde 3 celulares distintos cuando la Fase 3 esté lista.

## 9. Riesgos

| Riesgo | Mitigación |
|---|---|
| Se cae la IA o se acaba la cuota gratuita de Gemini | Matching por reglas sin IA y pacto con plantilla de respaldo; clave de OpenRouter como respaldo si cargan saldo |
| Se cae el internet del auditorio | Datos del celular como respaldo; video de respaldo grabado a las 15:40 |
| El túnel cambia de URL | `VITE_PUBLIC_URL` en `.env`; el QR se regenera solo |
| Datos personales del público | Solo alias; el contacto es opcional y oculto; se borran los datos después del evento |
| Arranque en frío en la demo | 8 perfiles DEMO marcados |

## 10. Investigación de mercado: quién lo intentó y por qué fracasó

| Caso | Qué hacía | Qué pasó | Lección |
|---|---|---|---|
| **Roomi** (NYC, 2015–2018) | App de roomies con verificación; **US$17 M** levantados, 2,4 M de usuarios, 20 ciudades | Despidió a la mayoría del equipo en 2018 al no conseguir más capital: gasto de **~US$9 M/año**, más de US$1 M en publicidad en el metro, denuncias de nepotismo | Cobrar por mudanza (1–10 % del primer mes) da poco ingreso; el modelo exige escala cara |
| **DadaRoom** (LatAm, incluida Colombia) | Clasificados de cuartos y roomies; 250–800 mil usuarios; **US$50 mil** de Wayra | **Adquirida por Roomi**; en 2019 el sector ya se describía como **saturado** en LatAm | La región ya vio este modelo |
| **Roomster** | Plataforma pagada de cuartos y roomies | **FTC y 6 estados (2022)**: reseñas falsas compradas (más de 2.500 cuentas) y anuncios "verificados" llenos de estafas; acuerdo de **US$1,6 M** (2023) | **La confianza es el problema central**; las estafas se mueven fuera de la plataforma |
| **Badi** (Barcelona) | Roomies con **"matching asistido por IA"**; unos **US$50 M** levantados | Sigue activa (no encontré reportes de cierre) | **"Matching con IA" no es una idea nueva** |
| **HomeShare** (San Francisco) | Pares por compatibilidad y apartamentos divididos | Cerró al caerse una ronda de financiación | Modelo intensivo en capital |
| **Roommates de Apartment List** (2013–2014) | "Tinder de roomies" | Cerró en poco más de un año | El swipe no basta |
| **En Colombia hoy** | Buscoroomie (dice hacer compatibilidad), CompartoApto, Roomi, RoomEasy | Activos | Competencia directa existente |
| **GitHub** | Decenas de proyectos estudiantiles de "roommate matching" por cuestionario (11–15★) | Prototipos | El matching por cuestionario es un ejercicio común |

**Por qué fallan (patrón):**
1. **Abandono estructural:** el usuario se va en cuanto encuentra roomie, así que no hay retención.
2. **Mercado de dos lados:** sin densidad local no hay parejas (arranque en frío).
3. **Confianza y estafas:** anuncios falsos y reseñas compradas; el fraude sale de la app.
4. **Monetización débil:** cobrar por contacto frustra y cobrar por mudanza da poco.

**Implicación para nuestro posicionamiento:**
- **No vender "matching con IA"**: Badi ya lo hizo con US$50 M. El matching es la puerta de entrada, no el producto.
- **El producto es la convivencia**, lo que pasa *después* del match: **pacto de convivencia + reparto de gastos + acuerdos actualizables**. Esto ataca el patrón 1 (el usuario se queda mientras convive) y el miedo real (conflictos, plata).
- **Confianza local en vez de anuncios abiertos:** comunidad cerrada (por ejemplo, estudiantes de una institución), contacto solo con doble aceptación y sin pagos dentro de la app. Ataca el patrón 3.
- **Nicho Cartago:** densidad en una sola ciudad y una sola comunidad, contra el patrón 2.

## 11. Expansión: la plata de la casa sin peleas (pagos en conjunto)

Ideas tomadas (solo como inspiración, **sin copiar código**, por la regla de construir desde cero) de `FilipaoVfx/projectwin` (Pulso, hackathon Belo, 28 de noviembre): la app **no custodia plata** (lleva el libro, concilia y recuerda), la IA interpreta y las reglas deciden, discreción en los atrasos, liquidación que cuadra y aportes según capacidad.

**Qué se paga en conjunto:** fijos (arriendo, administración, internet, streaming), servicios variables (energía de Energía de Pereira, agua, gas), mercado común, fondo de la casa (imprevistos, depósito) y metas (lavadora, ventilador o aire acondicionado, muebles).

| # | Función | Estado |
|---|---|---|
| 1 | **Factura por foto con IA**: monto, fecha límite, kWh vs. promedio → **detecta el recargo de Cartago** (>110 % del promedio, ×1,30 en estratos 1–3) y lo reparte según el pacto | **Hoy (prioridad 1)** |
| 2 | Reparto inteligente: igual, por habitación, **por uso** (aire acondicionado), por días en casa, por capacidad con tope | Hoy (dentro de 1) |
| 3 | **Libro del hogar** y cuentas claras (mínimo de transferencias) | **Hoy (prioridad 2)**. Ya existe en AlgoFalta y Splitwise; aquí se conecta con el pacto |
| 4 | Promesas de pago privadas (el grupo solo ve "pendiente") | Visión |
| 5 | Fondo de la casa con reglas de uso | Visión |
| 6 | Metas compartidas con proyección | Visión |
| 7 | Salida limpia: depósito, fondo y bienes comprados juntos | Visión |
| 8 | **Historial de convivencia** (cumplimiento de pagos, con consentimiento) visible en el próximo match: ataca **confianza y retención** | **Hoy (prioridad 3)**, versión simple |
| 9 | Enlaces de pago Bre-B, Nequi o Daviplata (la app nunca toca la plata) | Visión |
| 10 | Exención del recargo para damnificados del RUD y subsidio de arriendo (Decreto 1422) en el reparto | Hoy: aviso dentro de 1 |

**Fuentes de Cartago:** recargo de energía de la CREG por El Niño, desde octubre de 2026 (Ciudad Región, 5 de octubre; **falta verificar el número de la resolución**); Univalle sede Cartago sin reabrir, con clases en Cotecnova y colegios desde el 17 de noviembre (El Norte Hoy, 16 de noviembre).

## 12. Registro de decisiones

- 11:30: Pivot de Reconstruye a Roomies. Motivo: la Fase 1 de inspección del sismo ya ocurrió y el reporte ciudadano de grietas no es un problema vigente. Roomies tiene un problema presente, una demo con el público como usuario y un vínculo con el sismo (Decretos 1422 y 1423).
- El código de Reconstruye se conserva en la rama `reconstruye`.
- 11:55: El perfil se enriquece con una capa de afinidad (hobbies, gustos y valores) con filosofía de red social o app de citas. La convivencia pesa 75 % y la afinidad 25 %, porque los conflictos entre roomies vienen de los hábitos, no de los hobbies. Las explicaciones de compatibilidad salen de las reglas (rápidas y sin gastar IA); la IA extrae el perfil y redacta el pacto.
