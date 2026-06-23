import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type, type Static } from "typebox";
import { renderPlainResult } from "../rendering.ts";
import { textResult } from "../tool-output.ts";
import { createZenodoClient } from "../zenodo-client.ts";
import {
	assertPageSize,
	normalizeOptionalQuery,
	type ZenodoDeposition,
	type ZenodoToolOptions,
} from "./shared.ts";

export const ZENODO_LIST_DEPOSITIONS_PARAMS = Type.Object({
	environment: Type.Optional(
		Type.Union([Type.Literal("sandbox"), Type.Literal("production")], {
			description: "Zenodo environment. Defaults to sandbox.",
		}),
	),
	status: Type.Optional(
		Type.Union([
			Type.Literal("draft"),
			Type.Literal("published"),
		], {
			description: "Optional deposition status filter.",
		}),
	),
	q: Type.Optional(
		Type.String({ description: "Optional Zenodo deposition search query." }),
	),
	sort: Type.Optional(
		Type.Union([
			Type.Literal("bestmatch"),
			Type.Literal("mostrecent"),
			Type.Literal("-mostrecent"),
		], {
			description: "Optional Zenodo sort order.",
		}),
	),
	page: Type.Optional(Type.Integer({ minimum: 1, description: "Page number." })),
	size: Type.Optional(
		Type.Integer({
			minimum: 1,
			maximum: 100,
			description: "Page size, maximum 100.",
		}),
	),
	all_versions: Type.Optional(
		Type.Boolean({ description: "Whether to include all record versions." }),
	),
});

export type ZenodoListDepositionsParams = Static<
	typeof ZENODO_LIST_DEPOSITIONS_PARAMS
>;

export async function listZenodoDepositions(
	params: ZenodoListDepositionsParams,
	signal?: AbortSignal,
	options: ZenodoToolOptions = {},
): Promise<{ environment: "sandbox" | "production"; depositions: ZenodoDeposition[] }> {
	assertPageSize(params.page, params.size);
	const environment = params.environment ?? "sandbox";
	const client = (options.createClient ?? createZenodoClient)({ environment });
	const searchParams = new URLSearchParams();
	if (params.status) searchParams.set("status", params.status);
	const q = normalizeOptionalQuery(params.q, "q");
	if (q) searchParams.set("q", q);
	if (params.sort) searchParams.set("sort", params.sort);
	if (params.page !== undefined) searchParams.set("page", String(params.page));
	if (params.size !== undefined) searchParams.set("size", String(params.size));
	if (params.all_versions !== undefined) {
		searchParams.set("all_versions", params.all_versions ? "true" : "false");
	}

	const query = searchParams.toString();
	const endpoint = `/deposit/depositions${query ? `?${query}` : ""}`;
	const depositions = await client.request<ZenodoDeposition[]>(
		{ method: "GET", url: endpoint, signal },
		{ endpoint: "/deposit/depositions", method: "GET" },
	);

	return { environment, depositions };
}

export function createZenodoListDepositionsTool(options: ZenodoToolOptions = {}) {
	return {
		name: "zenodo_list_depositions",
		label: "Zenodo List Depositions",
		description:
			"List Zenodo depositions for the authenticated user. Defaults to sandbox and supports draft/published filtering.",
		parameters: ZENODO_LIST_DEPOSITIONS_PARAMS,
		async execute(
			_toolCallId: string,
			params: ZenodoListDepositionsParams,
			signal?: AbortSignal,
		): Promise<ReturnType<typeof textResult>> {
			const result = await listZenodoDepositions(params, signal, options);
			return textResult(
				`Found ${result.depositions.length} Zenodo ${result.environment} deposition${result.depositions.length === 1 ? "" : "s"}.`,
				result,
			);
		},
		renderResult: renderPlainResult,
	};
}

export function registerZenodoListDepositionsTool(
	pi: ExtensionAPI,
	options: ZenodoToolOptions = {},
): void {
	pi.registerTool(createZenodoListDepositionsTool(options));
}
