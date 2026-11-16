type EndpointErrorConfig = {
	method: string;
	pattern: RegExp;
	errors: Record<number, string>;
};

const endpointErrors: EndpointErrorConfig[] = [
	// DELETE /projects/{projectId}
	{
		method: "DELETE",
		pattern: /^projects\/[^/]+\/?$/,
		errors: {
			403: "Project OWNER required",
			404: "Project not found",
			409: "Project has sub-projects",
		},
	},
];

export function getApiErrorFallback(
	status: number,
	endpoint: string,
	method = "GET"
): string {
	const normalizedEndpoint = endpoint.replace(/^\/+/, "");
	const normalizedMethod = method.toUpperCase();

	const matchingEndpoint = endpointErrors.find(
		(config) =>
			config.method === normalizedMethod &&
			config.pattern.test(normalizedEndpoint)
	);

	const endpointMessage = matchingEndpoint?.errors[status];

	if (endpointMessage) {
		return endpointMessage;
	}

	const httpErrors: Record<number, string> = {
		400: "Invalid request.",
		401: "Authentication required.",
		403: "You do not have permission to perform this action.",
		404: "Resource not found.",
		409: "The request could not be completed due to a conflict.",
		422: "The submitted data is invalid.",
		500: "An internal server error occurred.",
		502: "The server is temporarily unavailable.",
		503: "Service unavailable. Please try again later.",
	};

	return httpErrors[status] ?? `API error (${status})`;
}
