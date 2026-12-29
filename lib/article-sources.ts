/**
 * News sites whose articles we neither copy images from nor read in full: readers
 * get the title and teaser from the feed, and a link to the article itself.
 */
const FEED_ONLY_DOMAINS = ["techcrunch.com"];

export const isFeedOnly = (domain: string | null | undefined) => FEED_ONLY_DOMAINS.includes((domain ?? "").replace(/^www\./, ""));

/** Sources that write about the labs' news. The weekly digest is about the labs' own posts, so it leaves them out. */
export const SECONDARY_SOURCE_IDS = ["aiweekly", "techcrunch"];
