import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type, type Static } from "typebox";
import { renderPlainResult } from "../rendering.ts";
import { textResult } from "../tool-output.ts";
import { createZenodoClient } from "../zenodo-client.ts";
import {
	assertPageSize,
	normalizeOptionalQuery,
	type ZenodoToolOptions,
} from "./shared.ts";

export const ZENODO_LIST_LICENSES_PARAMS = Type.Object({
	environment: Type.Optional(
		Type.Union([Type.Literal("sandbox"), Type.Literal("production")], {
			description: "Zenodo environment. Defaults to sandbox.",
		}),
	),
	q: Type.Optional(Type.String({ description: "Optional license search query." })),
	page: Type.Optional(Type.Integer({ minimum: 1, description: "Page number." })),
	size: Type.Optional(
		Type.Integer({
			minimum: 1,
			maximum: 100,
			description: "Page size, maximum 100.",
		}),
	),
});

export type ZenodoListLicensesParams = Static<typeof ZENODO_LIST_LICENSES_PARAMS>;

export type ZenodoLicense = Record<string, unknown> & {
	id?: string;
	title?: string;
};

export async function listZenodoLicenses(
	params: ZenodoListLicensesParams,
	signal?: AbortSignal,
	options: ZenodoToolOptions = {},
): Promise<{ environment: "sandbox" | "production"; licenses: ZenodoLicense[] }> {
	assertPageSize(params.page, params.size);
	const environment = params.environment ?? "sandbox";
	const client = (options.createClient ?? createZenodoClient)({ environment });
	const searchParams = new URLSearchParams();
	const q = normalizeOptionalQuery(params.q, "q");
	if (q) searchParams.set("q", q);
	if (params.page !== undefined) searchParams.set("page", String(params.page));
	if (params.size !== undefined) searchParams.set("size", String(params.size));

	const query = searchParams.toString();
	const endpoint = `/licenses/${query ? `?${query}` : ""}`;
	const licenses = await client.request<ZenodoLicense[]>(
		{ method: "GET", url: endpoint, signal },
		{ endpoint: "/licenses/", method: "GET" },
	);

	return { environment, licenses };
}

export function createZenodoListLicensesTool(options: ZenodoToolOptions = {}) {
	return {
		name: "zenodo_list_licenses",
		label: "Zenodo List Licenses",
		description:
			"List Zenodo license identifiers for selecting article access/license metadata. Defaults to sandbox.",
		parameters: ZENODO_LIST_LICENSES_PARAMS,
		async execute(
			_toolCallId: string,
			params: ZenodoListLicensesParams,
			signal?: AbortSignal,
		): Promise<ReturnType<typeof textResult>> {
			const result = await listZenodoLicenses(params, signal, options);
			return textResult(
				`Found ${result.licenses.length} Zenodo ${result.environment} license${result.licenses.length === 1 ? "" : "s"}.`,
				result,
			);
		},
		renderResult: renderPlainResult,
	};
}

export function registerZenodoListLicensesTool(
	pi: ExtensionAPI,
	options: ZenodoToolOptions = {},
): void {
	pi.registerTool(createZenodoListLicensesTool(options));
}
