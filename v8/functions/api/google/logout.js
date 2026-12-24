// "התנתקות" in the panel: ends the Google session on this device.
import { endSession } from "../../_lib/panel.js";

export const onRequestPost = () => new Response(null, { status: 204, headers: { "Set-Cookie": endSession, "Cache-Control": "no-store" } });
