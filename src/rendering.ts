import type { AgentToolResult } from "@earendil-works/pi-coding-agent";
import { Text } from "@earendil-works/pi-tui";

export function renderPlainResult(result: AgentToolResult<unknown>): Text {
	const text = result.content
		.filter((block) => block.type === "text")
		.map((block) => block.text)
		.join("\n")
		.trim();

	return new Text(text || "Zenodo tool completed.", 0, 0);
}
