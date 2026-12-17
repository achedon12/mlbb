/** Catalog-free translation function: client components get only their language's tree from the server. */
export type Tree = { [key: string]: string | Tree };

export type T = (key: string, variables?: Record<string, string | number>) => string;

function resolve(tree: Tree, key: string): string | undefined {
  let current: string | Tree | undefined = tree;
  for (const match of key.split(".")) {
    if (typeof current !== "object" || current === null) return undefined;
    current = current[match];
  }
  return typeof current === "string" ? current : undefined;
}

export function createTFrom(messages: Tree, fallback?: Tree, options: { elide?: boolean } = {}): T {
  return (key, variables) => {
    const raw = resolve(messages, key) ?? (fallback ? resolve(fallback, key) : undefined) ?? key;
    if (!variables) return raw;
    return raw.replace(/(\b(?:[Dd]e|[Qq]ue) )?\{(\w+)\}/g, (_, before: string | undefined, name: string) => {
      if (!(name in variables)) return `${before ?? ""}{${name}}`;
      const value = String(variables[name]);
      // French elides before a vowel ("d'Aamon"), where the template can only write "de {name}".
      if (before && options.elide && ELIDED.test(value)) return `${before.slice(0, -2)}'${value}`;
      return `${before ?? ""}${value}`;
    });
  };
}

/** Opens on a vowel; h and y aside ("de Yu Zhong"; h aspiré is too irregular to guess). */
const ELIDED = /^[aeiouàâäéèêëîïôöùûüœ]/i;
