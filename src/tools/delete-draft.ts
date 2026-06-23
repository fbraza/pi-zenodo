import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type, type Static } from "typebox";
import { renderPlainResult } from "../rendering.ts";
import { textResult } from "../tool-output.ts";
import { createZenodoClient } from "../zenodo-client.ts";
import {
	assertPositiveInteger,
	assertUnsubmittedDraft,
	type ZenodoDeposition,
	type ZenodoToolOptions,
} from "./shared.ts";

export const ZENODO_DELETE_DRAFT_PARAMS = Type.Object({
	environment: Type.Optional(
		Type.Union([Type.Literal("sandbox"), Type.Literal("production")], {
			description: "Zenodo environment. Defaults to sandbox.",
		}),
	),
	deposition_id: Type.Integer({
		minimum: 1,
		description: "Zenodo unpublished draft deposition id.",
	}),
});

export type ZenodoDeleteDraftParams = Static<typeof ZENODO_DELETE_DRAFT_PARAMS>;

export async function deleteZenodoDraft(
	params: ZenodoDeleteDraftParams,
	signal?: AbortSignal,
	options: ZenodoToolOptions = {},
): Promise<{ environment: "sandbox" | "production"; deposition_id: number }> {
	assertPositiveInteger(params.deposition_id, "deposition_id");
	const environment = params.environment ?? "sandbox";
	const client = (options.createClient ?? createZenodoClient)({ environment });
	const endpoint = `/deposit/depositions/${params.deposition_id}`;
	const deposition = await client.request<ZenodoDeposition>(
		{ method: "GET", url: endpoint, signal },
		{ endpoint, method: "GET", deposition_id: params.deposition_id },
	);

	assertUnsubmittedDraft(deposition, "delete");

	await client.request<unknown>(
		{ method: "DELETE", url: endpoint, signal },
		{ endpoint, method: "DELETE", deposition_id: params.deposition_id },
	);

	return { environment, deposition_id: params.deposition_id };
}

export function createZenodoDeleteDraftTool(options: ZenodoToolOptions = {}) {
	return {
		name: "zenodo_delete_draft",
		label: "Zenodo Delete Draft",
		description:
			"Delete an unpublished Zenodo draft deposition after verifying it has not been submitted or published. Defaults to sandbox.",
		parameters: ZENODO_DELETE_DRAFT_PARAMS,
		async execute(
			_toolCallId: string,
			params: ZenodoDeleteDraftParams,
			signal?: AbortSignal,
		): Promise<ReturnType<typeof textResult>> {
			const result = await deleteZenodoDraft(params, signal, options);
			return textResult(
				`Deleted Zenodo ${result.environment} draft deposition ${result.deposition_id}.`,
				result,
			);
		},
		renderResult: renderPlainResult,
	};
}

export function registerZenodoDeleteDraftTool(
	pi: ExtensionAPI,
	options: ZenodoToolOptions = {},
): void {
	pi.registerTool(createZenodoDeleteDraftTool(options));
}
