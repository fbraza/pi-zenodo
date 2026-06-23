import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { registerZenodoCreateDraftTool } from "./tools/create-draft.ts";
import { registerZenodoGetDepositionTool } from "./tools/get-deposition.ts";

export default function zenodoExtension(pi: ExtensionAPI): void {
	registerZenodoCreateDraftTool(pi);
	registerZenodoGetDepositionTool(pi);
}
