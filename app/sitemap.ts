import type { MetadataRoute } from "next";
import { siteUrl } from "./data";
export const dynamic="force-static";
export default function sitemap():MetadataRoute.Sitemap{return ["","about/","chairman/","businesses/","technology/","social-impact/","careers/","contact/","privacy/","terms/"].map(path=>({url:`${siteUrl}/${path}`}));}
