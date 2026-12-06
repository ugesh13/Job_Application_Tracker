// @ts-expect-error — dist/app.mjs is bundled by @workspace/api-server during build
import app from "../../api-server/dist/app.mjs";

export default app;
