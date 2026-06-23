export type TextToolBlock = {
	type: "text";
	text: string;
};

export type TextToolPayload<
	TDetails extends Record<string, unknown> = Record<string, unknown>,
> = {
	content: TextToolBlock[];
	details: TDetails;
};

export function textBlock(text: string): TextToolBlock {
	return { type: "text", text };
}

export function textResult<
	TDetails extends Record<string, unknown> = Record<string, unknown>,
>(text: string, details?: TDetails): TextToolPayload<TDetails> {
	return {
		content: [textBlock(text)],
		details: (details ?? {}) as TDetails,
	};
}
