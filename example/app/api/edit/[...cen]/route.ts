import editorConfig from "@/editor.config";
import { createEditRouteHandlers } from "content-editor-next/server";

// Monte TOUTE l'API de l'éditeur en une ligne :
//   /api/edit/unlock · /login · /logout · /save · /versions
export const { GET, POST } = createEditRouteHandlers(editorConfig);
