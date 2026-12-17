/** Licensed artwork: shown only as the small shop portrait with a credit to both owners, never full size. */
export const COLLABORATIONS: Record<string, string> = {
  KOF: "The King of Fighters",
  "Saint Seiya": "Saint Seiya",
  Transformers: "Transformers",
  Naruto: "NARUTO",
  // Liquipedia's label for the skins the module lacks.
  "Naruto Shippuden": "NARUTO",
  "Street Fighter": "Street Fighter",
  "Star Wars": "Star Wars",
  Sanrio: "Sanrio",
  "HUNTER×HUNTER": "HUNTER×HUNTER",
  "Jujutsu Kaisen": "Jujutsu Kaisen",
  "Kung Fu Panda": "Kung Fu Panda",
  "Attack on Titan": "Attack on Titan",
  Ducati: "Ducati",
  "Neymar Jr": "Neymar Jr",
  SpongeBob: "SpongeBob SquarePants",
  "Pacquiao Licensed": "Manny Pacquiao",
};

const byKey = new Map(Object.entries(COLLABORATIONS).map(([label, franchise]) => [key(label), franchise]));

function key(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9×]/g, "");
}

export function collaborationOf(skin: { label: string | null }): string | null {
  return skin.label ? (byKey.get(key(skin.label)) ?? null) : null;
}
