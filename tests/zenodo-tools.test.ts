import assert from "node:assert/strict";
import test from "node:test";

import zenodoExtension from "../src/index.ts";
import {
	createZenodoCreateDraftTool,
	createZenodoDraft,
} from "../src/tools/create-draft.ts";
import {
	createZenodoGetDepositionTool,
	getZenodoDeposition,
} from "../src/tools/get-deposition.ts";
import type { CreateZenodoClientOptions } from "../src/zenodo-client.ts";

function validArticleMetadata(overrides: Record<string, unknown> = {}) {
	return {
		upload_type: "publication",
		publication_type: "article",
		title: "Prime role of IL-17A in neutrophilia",
		publication_date: "2015-01-15",
		creators: [{ name: "Chesné, Julie" }],
		description: "Article abstract.",
		access_right: "open",
		license: "cc-by-4.0",
		...overrides,
	};
}

function fakeClient(response: Record<string, unknown>) {
	const calls: Array<{
		clientOptions?: CreateZenodoClientOptions;
		requestConfig: Record<string, unknown>;
		requestContext: Record<string, unknown>;
	}> = [];

	return {
		calls,
		createClient(clientOptions?: CreateZenodoClientOptions) {
			return {
				environment: clientOptions?.environment ?? "sandbox",
				baseURL: "https://sandbox.zenodo.org/api",
				tokenEnvVar: "ZENODO_SANDBOX_TOKEN",
				axios: {} as never,
				async request(
					requestConfig: Record<string, unknown>,
					requestContext: Record<string, unknown>,
				) {
					calls.push({ clientOptions, requestConfig, requestContext });
					return response;
				},
			};
		},
	};
}

test("extension registers the implemented Zenodo tools", () => {
	const tools: Array<{ name: string }> = [];
	const fakePi = {
		registerTool(tool: { name: string }) {
			tools.push(tool);
		},
	} as any;

	zenodoExtension(fakePi);

	assert.deepEqual(
		tools.map((tool) => tool.name),
		["zenodo_create_draft", "zenodo_get_deposition"],
	);
});

test("createZenodoDraft defaults to sandbox and posts an empty body", async () => {
	const fake = fakeClient({ id: 123, links: { bucket: "bucket-url" } });
	const result = await createZenodoDraft({}, undefined, {
		createClient: fake.createClient,
	});

	assert.equal(result.environment, "sandbox");
	assert.equal(result.deposition.id, 123);
	assert.equal(fake.calls[0]?.clientOptions?.environment, "sandbox");
	assert.deepEqual(fake.calls[0]?.requestConfig, {
		method: "POST",
		url: "/deposit/depositions",
		data: {},
		headers: { "Content-Type": "application/json" },
		signal: undefined,
	});
});

test("createZenodoDraft validates and sends article metadata", async () => {
	const fake = fakeClient({ id: 456 });
	const metadata = validArticleMetadata();

	await createZenodoDraft(
		{ environment: "production", metadata },
		undefined,
		{ createClient: fake.createClient },
	);

	assert.equal(fake.calls[0]?.clientOptions?.environment, "production");
	assert.deepEqual(fake.calls[0]?.requestConfig.data, { metadata });
});

test("create draft tool throws a metadata validation error without making a request", async () => {
	const fake = fakeClient({ id: 456 });
	const tool = createZenodoCreateDraftTool({ createClient: fake.createClient });

	await assert.rejects(
		() =>
			tool.execute("call", {
				metadata: validArticleMetadata({ publication_type: "preprint" }),
			}),
		/publication_type/,
	);
	assert.equal(fake.calls.length, 0);
});

test("getZenodoDeposition retrieves a deposition by id", async () => {
	const fake = fakeClient({ id: 789, state: "unsubmitted" });
	const controller = new AbortController();
	const result = await getZenodoDeposition(
		{ deposition_id: 789 },
		controller.signal,
		{ createClient: fake.createClient },
	);

	assert.equal(result.environment, "sandbox");
	assert.equal(result.deposition.id, 789);
	assert.deepEqual(fake.calls[0]?.requestConfig, {
		method: "GET",
		url: "/deposit/depositions/789",
		signal: controller.signal,
	});
	assert.deepEqual(fake.calls[0]?.requestContext, {
		endpoint: "/deposit/depositions/789",
		method: "GET",
		deposition_id: 789,
	});
});

test("getZenodoDeposition rejects non-positive integer ids before making a request", async () => {
	const fake = fakeClient({ id: 789 });

	await assert.rejects(
		() =>
			getZenodoDeposition(
				{ deposition_id: 1.5 },
				undefined,
				{ createClient: fake.createClient },
			),
		/deposition_id must be a positive integer/,
	);
	assert.equal(fake.calls.length, 0);
});

test("tool output includes text content, structured details, and simple rendering", async () => {
	const fake = fakeClient({ id: 789, state: "unsubmitted" });
	const tool = createZenodoGetDepositionTool({ createClient: fake.createClient });
	const result = await tool.execute("call", { deposition_id: 789 });

	assert.deepEqual(result.content, [
		{ type: "text", text: "Retrieved Zenodo sandbox deposition 789." },
	]);
	assert.deepEqual(result.details, {
		environment: "sandbox",
		deposition: { id: 789, state: "unsubmitted" },
	});

	const rendered = tool
		.renderResult(result as never, { expanded: false, isPartial: false }, undefined as never, undefined as never)
		.render(80)
		.join("\n")
		.trimEnd();
	assert.equal(rendered, "Retrieved Zenodo sandbox deposition 789.");
});
