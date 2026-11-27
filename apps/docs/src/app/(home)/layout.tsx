import { HomeLayout } from "@wrksz/docs/home";
import { site } from "../../site";

export default function Layout({ children }: LayoutProps<"/">) {
	return <HomeLayout site={site}>{children}</HomeLayout>;
}
