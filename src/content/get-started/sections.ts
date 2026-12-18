import beforeYouStart from "./01-before-you-start.md?raw";
import login from "./02-login.md?raw";

export const sections = [
	{
		id: "before-you-start",
		title: "Before you start",
		content: beforeYouStart,
	},
	{
		id: "login",
		title: "Log in to MetaTrack",
		content: login,
	},
	{
		id: "create-project",
		title: "Create a project",
		content: "",
	},
	{
		id: "register-samples",
		title: "Register samples",
		content: "",
	},
	{
		id: "manage-metadata",
		title: "Manage sample metadata",
		content: "",
	},
	{
		id: "upload-data",
		title: "Upload sequencing data",
		content: "",
	},
	{
		id: "collaborators",
		title: "Invite collaborators",
		content: "",
	},
	{
		id: "share-archive",
		title: "Share and archive",
		content: "",
	},
] as const;

export type DocumentationSectionId = (typeof sections)[number]["id"];

export function getDocumentationSection(id: DocumentationSectionId) {
	return sections.find((section) => section.id === id);
}

export function isDocumentationSectionId(
	value: unknown
): value is DocumentationSectionId {
	return sections.some((section) => section.id === value);
}
