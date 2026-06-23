import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type, type Static } from "typebox";
import { assertValidArticleMetadata } from "../metadata.ts";
import { renderPlainResult } from "../rendering.ts";
import { textResult } from "../tool-output.ts";
import { createZenodoClient } from "../zenodo-client.ts";
import {
	assertPositiveInteger,
	assertUnsubmittedDraft,
	type ZenodoDeposition,
	type ZenodoToolOptions,
} from "./shared.ts";

export const ZENODO_UPDATE_METADATA_PARAMS = Type.Object({
	environment: Type.Optional(
		Type.Union([Type.Literal("sandbox"), Type.Literal("production")], {
			description: "Zenodo environment. Defaults to sandbox.",
		}),
	),
	deposition_id: Type.Integer({
		minimum: 1,
		description: "Zenodo deposition draft/version id.",
	}),
	metadata: Type.Any({
		description:
			"Validated Zenodo journal article metadata. Must use upload_type publication and publication_type article.",
	}),
});

export type ZenodoUpdateMetadataParams = Static<
	typeof ZENODO_UPDATE_METADATA_PARAMS
>;

export async function updateZenodoMetadata(
	params: ZenodoUpdateMetadataParams,
	signal?: AbortSignal,
	options: ZenodoToolOptions = {},
): Promise<{ environment: "sandbox" | "production"; deposition: ZenodoDeposition }> {
	assertPositiveInteger(params.deposition_id, "deposition_id");
	assertValidArticleMetadata(params.metadata);

	const environment = params.environment ?? "sandbox";
	const client = (options.createClient ?? createZenodoClient)({ environment });
	const endpoint = `/deposit/depositions/${params.deposition_id}`;
	const existingDeposition = await client.request<ZenodoDeposition>(
		{ method: "GET", url: endpoint, signal },
		{ endpoint, method: "GET", deposition_id: params.deposition_id },
	);
	assertUnsubmittedDraft(existingDeposition, "update metadata for");

	const deposition = await client.request<ZenodoDeposition>(
		{
			method: "PUT",
			url: endpoint,
			data: { metadata: params.metadata },
			headers: { "Content-Type": "application/json" },
			signal,
		},
		{ endpoint, method: "PUT", deposition_id: params.deposition_id },
	);

	return { environment, deposition };
}

export function createZenodoUpdateMetadataTool(options: ZenodoToolOptions = {}) {
	return {
		name: "zenodo_update_metadata",
		label: "Zenodo Update Metadata",
		description:
			"Validate and update metadata for a Zenodo journal article draft deposition. Defaults to sandbox.",
		parameters: ZENODO_UPDATE_METADATA_PARAMS,
		async execute(
			_toolCallId: string,
			params: ZenodoUpdateMetadataParams,
			signal?: AbortSignal,
		): Promise<ReturnType<typeof textResult>> {
			const result = await updateZenodoMetadata(params, signal, options);
			const id = result.deposition.id ?? params.deposition_id;
			return textResult(
				`Updated Zenodo ${result.environment} deposition ${id} metadata.`,
				result,
			);
		},
		renderResult: renderPlainResult,
	};
}

export function registerZenodoUpdateMetadataTool(
	pi: ExtensionAPI,
	options: ZenodoToolOptions = {},
): void {
	pi.registerTool(createZenodoUpdateMetadataTool(options));
}
