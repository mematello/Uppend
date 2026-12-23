import type { MetadataRoute } from "next";
import { HOME_URL } from "../lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: HOME_URL }];
}
