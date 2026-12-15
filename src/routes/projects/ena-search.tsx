import { createFileRoute } from "@tanstack/react-router";
import { EnaSearch } from "@/components/dashboard/ena-search";
import { SiteHeader } from "@/components/dashboard/site-header";

export const Route = createFileRoute("/projects/ena-search")({
	component: EnaSearchPage,
});

function EnaSearchPage() {
	return (
		<div className="w-full min-w-0">
			<SiteHeader items={[{ label: "Search ENA" }]} />
			<EnaSearch />
		</div>
	);
}
