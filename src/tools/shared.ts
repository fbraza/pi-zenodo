import type { CreateZenodoClientOptions, ZenodoClient } from "../zenodo-client.ts";

export type ZenodoToolOptions = {
	createClient?: (options?: CreateZenodoClientOptions) => ZenodoClient;
};

export type ZenodoDeposition = Record<string, unknown> & {
	id?: number;
	links?: Record<string, unknown>;
	metadata?: Record<string, unknown>;
	state?: string;
	submitted?: boolean;
};

export function assertPositiveInteger(value: number, field: string): void {
	if (!Number.isInteger(value) || value < 1) {
		throw new Error(`${field} must be a positive integer.`);
	}
}
