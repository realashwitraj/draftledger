import * as cheerio from "cheerio";

/** Reads the title and the main text out of a web page. */
export function readPage(html: string): { title: string; text: string } {
  const $ = cheerio.load(html);
  $("script, style, noscript, nav, footer, aside, svg, iframe").remove();

  const title =
    $('meta[property="og:title"]').attr("content")?.trim() ||
    $("title").first().text().trim() ||
    $("h1").first().text().trim();
  const metaDesc =
    $('meta[name="description"]').attr("content")?.trim() ||
    $('meta[property="og:description"]').attr("content")?.trim() ||
    "";

  const readBlocks = (selector: string) => {
    const blocks = new Set<string>();
    $(selector)
      .first()
      .find("h1, h2, h3, p, li, blockquote")
      .each((_, el) => {
        const text = $(el).text().replace(/\s+/g, " ").trim();
        if (text.length >= 24) blocks.add(text);
      });
    return [...blocks];
  };
  const size = (blocks: string[]) => blocks.join("").length;

  // The first <article> is often a small teaser card, so only trust a container holding most of the text.
  const body = readBlocks("body");
  const main =
    [readBlocks("article"), readBlocks("main")].find(
      (blocks) => size(blocks) > size(body) / 2
    ) ?? body;

  return {
    title,
    text: Array.from(new Set(metaDesc ? [metaDesc, ...main] : main)).join("\n\n"),
  };
}
