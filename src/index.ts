import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { registerZenodoCreateDraftTool } from "./tools/create-draft.ts";
import { registerZenodoDeleteDraftTool } from "./tools/delete-draft.ts";
import { registerZenodoGetDepositionTool } from "./tools/get-deposition.ts";
import { registerZenodoListDepositionsTool } from "./tools/list-depositions.ts";
import { registerZenodoListLicensesTool } from "./tools/list-licenses.ts";
import { registerZenodoUploadFileTool } from "./tools/upload-file.ts";
import { registerZenodoUpdateMetadataTool } from "./tools/update-metadata.ts";

export default function zenodoExtension(pi: ExtensionAPI): void {
	registerZenodoCreateDraftTool(pi);
	registerZenodoGetDepositionTool(pi);
	registerZenodoListDepositionsTool(pi);
	registerZenodoListLicensesTool(pi);
	registerZenodoUploadFileTool(pi);
	registerZenodoUpdateMetadataTool(pi);
	registerZenodoDeleteDraftTool(pi);
}
