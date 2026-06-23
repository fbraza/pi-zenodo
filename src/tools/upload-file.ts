import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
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

const MAX_ZENODO_FILE_SIZE_BYTES = 50 * 1024 * 1024 * 1024;
const MAX_ZENODO_FILES_PER_DEPOSITION = 100;

export const ZENODO_UPLOAD_FILE_PARAMS = Type.Object({
	environment: Type.Optional(
		Type.Union([Type.Literal("sandbox"), Type.Literal("production")], {
			description: "Zenodo environment. Defaults to sandbox.",
		}),
	),
	deposition_id: Type.Integer({
		minimum: 1,
		description: "Zenodo deposition draft/version id.",
	}),
	local_path: Type.String({ description: "Path to the local file to upload." }),
	remote_filename: Type.Optional(
		Type.String({
			description:
				"Optional filename to use on Zenodo. Defaults to the local file basename.",
		}),
	),
	content_type: Type.Optional(
		Type.String({
			description:
				"Optional upload content type. Defaults to application/octet-stream, as required by Zenodo bucket uploads.",
		}),
	),
});

export type ZenodoUploadFileParams = Static<typeof ZENODO_UPLOAD_FILE_PARAMS>;

export type ZenodoUploadedFile = Record<string, unknown> & {
	key?: string;
	size?: number;
	checksum?: string;
};

export async function uploadZenodoFile(
	params: ZenodoUploadFileParams,
	signal?: AbortSignal,
	options: ZenodoToolOptions = {},
): Promise<{
	environment: "sandbox" | "production";
	deposition_id: number;
	remote_filename: string;
	file: ZenodoUploadedFile;
}> {
	assertPositiveInteger(params.deposition_id, "deposition_id");
	const localPath = params.local_path.trim();
	if (!localPath) throw new Error("local_path must be non-empty.");
	const contentType = params.content_type?.trim() || "application/octet-stream";
	if (params.content_type !== undefined && !params.content_type.trim()) {
		throw new Error("content_type must be non-empty when provided.");
	}
	if (contentType !== "application/octet-stream") {
		throw new Error(
			"Zenodo bucket uploads require content_type application/octet-stream.",
		);
	}
	const remoteFilename = normalizeRemoteFilename(
		params.remote_filename ?? path.basename(localPath),
	);
	const fileStat = await stat(localPath);
	if (!fileStat.isFile()) {
		throw new Error(`local_path must point to a regular file: ${localPath}`);
	}
	if (fileStat.size > MAX_ZENODO_FILE_SIZE_BYTES) {
		throw new Error("Zenodo file uploads are limited to 50 GB per file.");
	}

	const environment = params.environment ?? "sandbox";
	const client = (options.createClient ?? createZenodoClient)({ environment });
	const depositionEndpoint = `/deposit/depositions/${params.deposition_id}`;
	const deposition = await client.request<ZenodoDeposition>(
		{ method: "GET", url: depositionEndpoint, signal },
		{
			endpoint: depositionEndpoint,
			method: "GET",
			deposition_id: params.deposition_id,
		},
	);
	assertUnsubmittedDraft(deposition, "upload files to");
	const files = Array.isArray(deposition.files) ? deposition.files : [];
	if (files.length >= MAX_ZENODO_FILES_PER_DEPOSITION) {
		throw new Error("Zenodo depositions are limited to 100 files.");
	}
	const bucketUrl = getBucketUrl(deposition);
	const uploadUrl = `${bucketUrl}/${encodeURIComponent(remoteFilename)}`;
	const uploadedFile = await client.request<ZenodoUploadedFile>(
		{
			method: "PUT",
			url: uploadUrl,
			data: createReadStream(localPath),
			headers: {
				"Content-Type": contentType,
				"Content-Length": fileStat.size,
			},
			maxBodyLength: Infinity,
			maxContentLength: Infinity,
			signal,
		},
		{
			endpoint: "deposition.links.bucket",
			method: "PUT",
			deposition_id: params.deposition_id,
		},
	);
	assertUploadedFileMatchesLocalFile(uploadedFile, fileStat.size, remoteFilename);

	return {
		environment,
		deposition_id: params.deposition_id,
		remote_filename: remoteFilename,
		file: uploadedFile,
	};
}

export function createZenodoUploadFileTool(options: ZenodoToolOptions = {}) {
	return {
		name: "zenodo_upload_file",
		label: "Zenodo Upload File",
		description:
			"Upload a local PDF or file to a Zenodo draft deposition bucket. Defaults to sandbox and derives the bucket URL from the deposition id.",
		parameters: ZENODO_UPLOAD_FILE_PARAMS,
		async execute(
			_toolCallId: string,
			params: ZenodoUploadFileParams,
			signal?: AbortSignal,
		): Promise<ReturnType<typeof textResult>> {
			const result = await uploadZenodoFile(params, signal, options);
			return textResult(
				`Uploaded ${result.remote_filename} to Zenodo ${result.environment} deposition ${result.deposition_id}.`,
				result,
			);
		},
		renderResult: renderPlainResult,
	};
}

export function registerZenodoUploadFileTool(
	pi: ExtensionAPI,
	options: ZenodoToolOptions = {},
): void {
	pi.registerTool(createZenodoUploadFileTool(options));
}

function assertUploadedFileMatchesLocalFile(
	uploadedFile: ZenodoUploadedFile,
	localSize: number,
	remoteFilename: string,
): void {
	if (typeof uploadedFile.size !== "number") return;
	if (uploadedFile.size === localSize) return;
	throw new Error(
		`Zenodo reported ${uploadedFile.size} bytes for uploaded file ${remoteFilename}, but local file size is ${localSize} bytes.`,
	);
}

function normalizeRemoteFilename(filename: string): string {
	const trimmed = filename.trim();
	if (!trimmed || trimmed === "." || trimmed === "..") {
		throw new Error("remote_filename must be a non-empty filename.");
	}
	if (trimmed.includes("/") || trimmed.includes("\\")) {
		throw new Error("remote_filename must not contain path separators.");
	}
	return trimmed;
}

function getBucketUrl(deposition: ZenodoDeposition): string {
	const bucket = deposition.links?.bucket;
	if (typeof bucket !== "string" || !bucket) {
		throw new Error("Zenodo deposition response did not include links.bucket.");
	}
	return bucket.replace(/\/+$/, "");
}
