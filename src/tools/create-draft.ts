import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type, type Static } from "typebox";
import { assertValidArticleMetadata } from "../metadata.ts";
import { renderPlainResult } from "../rendering.ts";
import { textResult } from "../tool-output.ts";
import { createZenodoClient } from "../zenodo-client.ts";
import type { ZenodoDeposition, ZenodoToolOptions } from "./shared.ts";

export const ZENODO_CREATE_DRAFT_PARAMS = Type.Object({
	environment: Type.Optional(
		Type.Union([Type.Literal("sandbox"), Type.Literal("production")], {
			description: "Zenodo environment. Defaults to sandbox.",
		}),
	),
	metadata: Type.Optional(
		Type.Any({
			description:
				"Optional Zenodo journal article metadata. If provided, it must validate as upload_type publication and publication_type article.",
		}),
	),
});

export type ZenodoCreateDraftParams = Static<typeof ZENODO_CREATE_DRAFT_PARAMS>;

export async function createZenodoDraft(
	params: ZenodoCreateDraftParams,
	signal?: AbortSignal,
	options: ZenodoToolOptions = {},
): Promise<{ environment: "sandbox" | "production"; deposition: ZenodoDeposition }> {
	if (params.metadata !== undefined) {
		assertValidArticleMetadata(params.metadata);
	}

	const environment = params.environment ?? "sandbox";
	const client = (options.createClient ?? createZenodoClient)({ environment });
	const deposition = await client.request<ZenodoDeposition>(
		{
			method: "POST",
			url: "/deposit/depositions",
			data: params.metadata === undefined ? {} : { metadata: params.metadata },
			headers: { "Content-Type": "application/json" },
			signal,
		},
		{ endpoint: "/deposit/depositions", method: "POST" },
	);

	return { environment, deposition };
}

export function createZenodoCreateDraftTool(options: ZenodoToolOptions = {}) {
	return {
		name: "zenodo_create_draft",
		label: "Zenodo Create Draft",
		description:
			"Create an unpublished Zenodo deposition draft. Defaults to sandbox and optionally accepts validated journal article metadata.",
		parameters: ZENODO_CREATE_DRAFT_PARAMS,
		async execute(
			_toolCallId: string,
			params: ZenodoCreateDraftParams,
			signal?: AbortSignal,
		): Promise<ReturnType<typeof textResult>> {
			const result = await createZenodoDraft(params, signal, options);
			const id = result.deposition.id ?? "unknown";
			return textResult(
				`Created Zenodo ${result.environment} draft deposition ${id}.`,
				result,
			);
		},
		renderResult: renderPlainResult,
	};
}

export function registerZenodoCreateDraftTool(
	pi: ExtensionAPI,
	options: ZenodoToolOptions = {},
): void {
	pi.registerTool(createZenodoCreateDraftTool(options));
}
