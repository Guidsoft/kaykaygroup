import type { MetadataRoute } from "next";
import { siteUrl } from "./data";
export const dynamic="force-static";
export default function sitemap():MetadataRoute.Sitemap{return ["","about/","chairman/","businesses/","technology/","social-impact/","careers/","contact/","privacy/","terms/","connect/privacy-policy/","connect/terms-of-service/","connect/data-deletion/"].map(path=>({url:`${siteUrl}/${path}`}));}
