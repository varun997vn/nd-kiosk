/**
 * How a centre's name is shown on the map (owner decision). The stored name
 * stays exactly as printed ("Atlanta (USA)"); where the screen already names
 * the country (the breadcrumb or panel headline is "USA", or the row sits
 * under a "USA" heading) the trailing "(USA)" would say it twice, so it is
 * left off: "Atlanta". Anywhere without that context (the globe, a list of
 * centres from several countries) the stored name is shown whole.
 *
 * Only a trailing parenthesis that names the item's own country is dropped;
 * any other parenthesis is part of the name.
 */
export function shownName(item: { name: string; country: string }, country: string | null | undefined): string {
  if (!country || !item.country || item.country !== country) return item.name;
  const match = /^(.*\S)\s*\(\s*([^()]+?)\s*\)$/.exec(item.name);
  if (!match || match[2]!.toLowerCase() !== item.country.toLowerCase()) return item.name;
  return match[1]!;
}
