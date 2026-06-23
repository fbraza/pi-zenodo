import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type, type Static } from "typebox";
import { renderPlainResult } from "../rendering.ts";
import { textResult } from "../tool-output.ts";
import { createZenodoClient } from "../zenodo-client.ts";
import {
	assertPositiveInteger,
	type ZenodoDeposition,
	type ZenodoToolOptions,
} from "./shared.ts";

export const ZENODO_GET_DEPOSITION_PARAMS = Type.Object({
	environment: Type.Optional(
		Type.Union([Type.Literal("sandbox"), Type.Literal("production")], {
			description: "Zenodo environment. Defaults to sandbox.",
		}),
	),
	deposition_id: Type.Integer({
		minimum: 1,
		description: "Zenodo deposition draft/version id.",
	}),
});

export type ZenodoGetDepositionParams = Static<
	typeof ZENODO_GET_DEPOSITION_PARAMS
>;

export async function getZenodoDeposition(
	params: ZenodoGetDepositionParams,
	signal?: AbortSignal,
	options: ZenodoToolOptions = {},
): Promise<{ environment: "sandbox" | "production"; deposition: ZenodoDeposition }> {
	assertPositiveInteger(params.deposition_id, "deposition_id");
	const environment = params.environment ?? "sandbox";
	const client = (options.createClient ?? createZenodoClient)({ environment });
	const endpoint = `/deposit/depositions/${params.deposition_id}`;
	const deposition = await client.request<ZenodoDeposition>(
		{ method: "GET", url: endpoint, signal },
		{ endpoint, method: "GET", deposition_id: params.deposition_id },
	);

	return { environment, deposition };
}

export function createZenodoGetDepositionTool(options: ZenodoToolOptions = {}) {
	return {
		name: "zenodo_get_deposition",
		label: "Zenodo Get Deposition",
		description:
			"Retrieve a Zenodo deposition draft/version by id for recovery, verification, and preflight checks.",
		parameters: ZENODO_GET_DEPOSITION_PARAMS,
		async execute(
			_toolCallId: string,
			params: ZenodoGetDepositionParams,
			signal?: AbortSignal,
		): Promise<ReturnType<typeof textResult>> {
			const result = await getZenodoDeposition(params, signal, options);
			const id = result.deposition.id ?? params.deposition_id;
			return textResult(
				`Retrieved Zenodo ${result.environment} deposition ${id}.`,
				result,
			);
		},
		renderResult: renderPlainResult,
	};
}

export function registerZenodoGetDepositionTool(
	pi: ExtensionAPI,
	options: ZenodoToolOptions = {},
): void {
	pi.registerTool(createZenodoGetDepositionTool(options));
}
