import Link from "next/link";
import { PageHero } from "./components";
export default function NotFound(){return <><PageHero title="Page not found" description="The page you requested is not available."/><section className="section"><div className="shell"><Link className="button navy-button" href="/">Return home</Link></div></section></>}
