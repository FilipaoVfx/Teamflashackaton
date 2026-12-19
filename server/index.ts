import { AI_INFO } from "./ai.js";
import { app } from "./app.js";

const port = Number(process.env.PORT ?? 8787);
app.listen(port, "0.0.0.0", () => console.log(`API Roomies en http://localhost:${port} · IA: ${AI_INFO.provider}/${AI_INFO.model}`));
