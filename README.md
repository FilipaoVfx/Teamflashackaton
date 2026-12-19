# Roomies Cartago

**TutAIna Hackathon Cartago 2026 · Categoría: Social**

> No es encontrar roomie. Es poder convivir con él.

## El problema

Arrendar solo es caro; compartir lo baja a la mitad. Pero la gente no busca roomie por un motivo que los anuncios no resuelven: **el miedo a convivir con un desconocido** y a pelear por la plata de la casa.

- **A quién le pasa:** a estudiantes y trabajadores jóvenes de Cartago con presupuesto limitado, y a quienes llegan a estudiar desde municipios vecinos. La sede de Univalle en Cartago funciona desde el 17 de noviembre de 2026 en espacios prestados (Cotecnova y colegios).
- **Por qué importa hoy en Cartago:**
  - Después del sismo del 10 de agosto, el Gobierno puso un tope temporal a los arriendos en los municipios afectados (Decreto 1423 de 2026).
  - Desde octubre de 2026, por El Niño, en Cartago se cobra un **recargo a la energía**: los kWh por encima del 110 % del promedio histórico se facturan ×1,30 en estratos 1 a 3. **Un roomie nuevo puede disparar ese recargo sin que nadie lo note.**
- **Otras soluciones:** clasificados y apps de roomies (CompartoApto, Buscoroomie, Badi) para *encontrar*, y apps para dividir gastos (Splitwise, AlgoFalta) para *pagar*. Ninguna une el antes y el después de la mudanza, y ninguna conoce las reglas de Cartago.

## La solución

1. **Perfil de convivencia por voz o texto.** Cuentas cómo vives en 30 segundos y la IA arma tu perfil: horarios, aseo, ruido, visitas, mascotas, presupuesto, hobbies y valores.
2. **Compatibilidad explicada.** 75 % convivencia (lo que causa peleas) + 25 % afinidad (lo que da conversación), con **razones y alertas** concretas, no un porcentaje opaco. Contacto solo con **doble aceptación**.
3. **Pacto de convivencia** redactado a la medida de los dos: reparto del arriendo y los servicios, reglas de la casa y puntos sensibles acordados antes de mudarse.
4. **La plata de la casa sin peleas:**
   - **Recibo por foto:** la IA lee el monto, la fecha límite y el consumo frente al promedio, **detecta el recargo de energía de Cartago** y deja decidir quién lo asume.
   - **Libro del hogar y cuentas claras:** quién pagó qué y el mínimo de transferencias para quedar a paz y salvo.
   - **Historial de convivencia:** los pagos a tiempo, con tu consentimiento, aparecen en tu próximo match.

Roomies **no mueve ni guarda plata**: lleva las cuentas claras y cada quien paga desde su banco.

## Cómo se usa la IA

- **Habla libre → perfil estructurado** (validado con esquema Zod): entiende "trabajo de noche, tengo una gata y odio los platos sucios".
- **Lectura de recibos con visión:** monto, fecha, kWh, promedio y estrato.
- **Redacción del pacto** a partir de los dos perfiles y de las alertas detectadas.

El puntaje de compatibilidad y el cálculo del recargo son **reglas explícitas**, no la IA: así son explicables y la app sigue funcionando si la IA falla (el pacto tiene plantilla de respaldo).

## Cómo probarlo

- **Tablero en vivo** (`/`): QR, perfiles en tiempo real, parejas más compatibles y su pacto.
- **App móvil** (`/#/perfil`): crea tu perfil, marca "Me interesa", abre el pacto y crea el hogar.
- **Hogar** (`/#/hogar/hogar-demo`): sube `public/demo/factura-energia-demo.jpg` (recibo ficticio) y mira la detección del recargo.

Los perfiles marcados **(DEMO)** son ficticios.

## Cómo correrlo

```bash
npm install
cp .env.example .env      # GEMINI_API_KEY (gratis en aistudio.google.com), u OPENROUTER_API_KEY / OPENAI_API_KEY
npm run dev               # web en :5173, API en :8787
```

Para usarlo desde el celular: `cloudflared tunnel --url http://localhost:5173` y poner esa URL en `VITE_PUBLIC_URL` (el QR se actualiza solo).

## Stack

React + Vite (PWA) · Express · OpenAI SDK sobre API compatible (Gemini, OpenRouter u OpenAI) · Zod · almacenamiento JSON local.

## Qué aprendimos

_(Completar al cierre.)_

## Fuentes

- Recargo de energía en Cartago: Ciudad Región, 5 de octubre de 2026 (programa transitorio de la CREG; falta verificar el número de la resolución).
- Univalle sede Cartago en espacios prestados: El Norte Hoy, 16 de noviembre de 2026.
- Decretos 1422 y 1423 de 2026 (MinVivienda): subsidio de arrendamiento temporal y tope a los arriendos.
- Investigación de mercado (Roomi, DadaRoom, Roomster, Badi, competidores en Colombia): ver `PLAN.md` §10.

## Licencia

MIT (se agrega a las 4:00 p. m., según las reglas de la hackathon).
