# Reconstruye Cartago

**TutAIna Hackathon Cartago 2026 · Categoría: Infraestructura**

De la foto del daño a la visita del ingeniero, sin papeleo.

## El problema

El sismo de magnitud 7,4 del 10 de agosto de 2026 dejó en Cartago **5.228 familias damnificadas, 2.232 viviendas averiadas y 249 colapsadas**, según la Fundación Carvajal con corte al 30 de septiembre. Un mes después, apenas **60 familias** habían empezado a recibir ayudas para mejorar su vivienda.

- **A quién le pasa:** a las familias con la casa averiada, muchas en bahareque o mampostería sin confinar en el centro, que no saben si es seguro seguir viviendo ahí y esperan una visita técnica.
- **Por qué importa:** el censo que alimenta el Registro Único de Damnificados (RUD) se hace casa por casa y en papel. La alcaldía no tiene cómo saber **cuál casa visitar primero**, y una casa en riesgo puede quedar al final de la fila.
- **Otras soluciones posibles:** censos en papel, formularios genéricos (Google Forms) e inspección por drones o satélite. Ninguna convierte una foto ciudadana en una prioridad accionable en segundos.

## La solución

1. El ciudadano escanea un QR, **toma una foto del daño** y cuenta su situación (puede dictarla con el micrófono).
2. **La IA clasifica el daño**: elemento afectado, tipo, severidad de 0 a 4, riesgo inmediato y material probable. Además extrae los datos del censo (personas, población vulnerable, habitabilidad) y le dice al ciudadano qué hacer mientras llega la visita.
3. Los reportes cercanos (a menos de 25 m) se **consolidan en un predio**: más fotos significan más evidencia y más confianza.
4. La alcaldía ve un **mapa en vivo y una cola de visitas priorizada** con pesos explícitos e inspeccionables.

> Es un triaje que **prioriza** la visita de un ingeniero. **No la reemplaza** ni emite dictámenes estructurales.

## Datos reales del territorio: qué reconstruir, no solo qué reparar

Una panadería construida hace 20 años respondía a las condiciones de su sector en ese momento. Esas condiciones cambiaron. Por eso, al hacer clic en cualquier punto del mapa o en un predio reportado, el técnico ve **qué hay, qué falta y qué sobra en un radio de 500 m**:

- **Intensidad del sismo en ese punto:** MMI, aceleración del suelo y Vs30, desde el **USGS ShakeMap** (`us6000tjl2`, v11). Se consulta en vivo a la API de USGS y se guarda una copia local por si falla la red.
- **Servicios existentes:** **2.634 lugares de Overture Maps** (release `2026-10-21.0`) agrupados por necesidad: salud, educación, abastecimiento, parques, comunitario, bancos, comida, comercio, culto y movilidad. Se regeneran con `python scripts/overture_cartago.py`.
- **Brecha:** "Falta" si el servicio esencial más cercano está más lejos de la distancia caminable recomendada (salud ≤ 800 m, educación ≤ 600 m, abastecimiento ≤ 400 m, parques ≤ 400 m). "Sobra" si la concentración local supera 1,6 veces el promedio de la ciudad (cociente de localización).

Son reglas explícitas y explicables, no una predicción. La cobertura de Overture es parcial: un "Falta" se valida en campo.

## Cómo se usa la IA

Un modelo de visión ligero (`gemini-3.5-flash-lite` de Google; también funciona con `gpt-5.4-mini` vía OpenRouter u OpenAI) analiza la foto con visión y la descripción en lenguaje natural, y devuelve **datos estructurados validados con un esquema** (`server/analyze.ts`). Sin IA, clasificar cientos de fotos y extraer el censo de textos libres requiere que un técnico revise una por una. Con IA ocurre en segundos, desde el celular del afectado.

## Cómo probarlo

- Abre el tablero, escanea el QR con el celular y sube la foto de una grieta. Aparece en el mapa en unos segundos.
- Varios reportes del mismo punto suben la confianza y la prioridad del predio.

## Cómo correrlo

```bash
npm install
cp .env.example .env      # pon tu GEMINI_API_KEY (u OPENROUTER_API_KEY / OPENAI_API_KEY)
npm run dev               # web en :5173 (con --host), API en :8787
```

Para que el público lo use desde el celular, expón el puerto 5173 con un túnel HTTPS (por ejemplo `cloudflared tunnel --url http://localhost:5173`) y pon esa URL en `VITE_PUBLIC_URL`. El GPS del celular solo funciona sobre HTTPS. Sin él, la ubicación queda marcada como aproximada.

## Stack

React + Vite + MapLibre GL + OpenFreeMap (frontend) · Express + OpenAI SDK (API compatible: Gemini / OpenRouter / OpenAI) + Zod (API) · almacenamiento en JSON local.

## Qué aprendimos

_(Completar al final del día.)_

## Fuentes

- Fundación Carvajal, boletín "La solidaridad nos une" (cifras con corte al 30 de septiembre de 2026)
- El Norte Hoy: daños en infraestructura (12 de agosto de 2026) y ayudas para 60 viviendas
- Radio Nacional: ruta del Registro Único de Damnificados (RUD)

## Licencia

MIT (se agrega a las 4:00 p. m., según las reglas de la hackathon).
