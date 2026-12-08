import type { HeroAnalysis } from "@/lib/types";

/** Analyses of the assassins. Factual data: see the sync. */
export const assassins: HeroAnalysis[] = [
  {
    slug: "lancelot",
    summary:
      "Assassin de jungle bâti sur l'enchaînement de dashs, avec une fenêtre d'invulnérabilité pendant l'ultime.",
    analysis:
      "Lancelot traverse un combat plutôt qu'il n'y entre. Sa compétence 1 marque le premier ennemi non marqué qu'elle traverse, et chaque nouvelle marque réinitialise sa recharge : bien enchaîné, il peut dasher presque sans interruption tant qu'il trouve une cible à marquer. Sa compétence 2 le rend intouchable pendant ses trois frappes.\n\nSon ultime le rend invulnérable pendant l'animation, ce qui en fait aussi un outil défensif pour esquiver un contrôle ou une exécution. Le héros est puni par tout ce qui bloque le déplacement — Khufra en tête — et par les zones qui l'empêchent d'enchaîner.",
    skills: [
      {
        type: "Passive",
        name: "Soul Cutter",
        description:
          "Chaque charge augmente ses dégâts pendant quelques secondes, en se cumulant.",
      },
      {
        type: "Skill 1",
        name: "Puncture",
        description:
          "Charge dans une direction en frappant les ennemis traversés et marque le premier ennemi non marqué touché. Chaque nouvelle marque réinitialise la recharge.",
      },
      {
        type: "Skill 2",
        name: "Thorned Rose",
        description:
          "Frappe trois fois dans une direction en restant intouchable. Les ennemis au centre de la zone subissent les trois coups et sont ralentis.",
      },
      {
        type: "Ultimate",
        name: "Phantom Execution",
        description:
          "Enchaîne une série de frappes dans une zone en restant invulnérable pendant l'animation.",
      },
    ],
    strengths: [
      "Mobilité quasi continue en combat",
      "Invulnérabilité exploitable de façon défensive",
      "Nettoyage de jungle rapide",
    ],
    weaknesses: [
      "Totalement neutralisé par le blocage de déplacement",
      "Fragile si l'enchaînement s'interrompt",
      "Courbe d'apprentissage longue",
    ],
    strongAgainst: ["layla", "pharsa", "cecilion", "estes", "gord"],
    weakAgainst: ["khufra", "franco", "phoveus", "minsitthar"],
    builds: [
      {
        name: "Jungle standard",
        context:
          "Le build de référence : pénétration puis un objet de survie pour tenir la deuxième rotation.",
        items: [
          "Swift Boots",
          "Bloodlust Axe",
          "Queen's Wings",
          "Malefic Roar",
          "Blade of Despair",
          "Immortality",
        ],
        emblem: "Emblème d'assassin",
        talent: "Seasoned Hunter",
        spell: "Execution",
      },
    ],
  },
  {
    slug: "gusion",
    summary:
      "Assassin magique à combo : il lance ses dagues, se glisse derrière la cible marquée, et les rappelle pour infliger tous ses dégâts d'un coup.",
    analysis:
      "Gusion est le héros de combo le plus exigeant du jeu après Fanny. Toutes ses compétences peuvent être relancées, et l'ordre comme le timing des relances déterminent entièrement ses dégâts. Le combo standard consiste à poser les dagues, se rapprocher par l'ultime, puis déclencher la récupération pour que tout arrive simultanément.\n\nUn Gusion maîtrisé supprime n'importe quelle cible fragile en moins d'une seconde, souvent avant que l'écran adverse n'ait affiché quoi que ce soit. Un Gusion approximatif fait un tiers des dégâts et meurt sur place. Peu de héros ont un écart aussi grand entre les deux.",
    skills: [
      {
        type: "Passive",
        name: "Dagger Specialist",
        description:
          "Chaque compétence lancée ajoute une rune à sa dague, jusqu'à quatre : chacune renforce sa prochaine attaque de base, qui inflige des dégâts supplémentaires selon les PV de la cible et le soigne.",
      },
      {
        type: "Skill 1",
        name: "Sword Spike",
        description:
          "Lance une dague qui blesse et marque le premier ennemi touché. Relancée, elle le fait passer derrière la cible marquée en la frappant à nouveau, sans pouvoir être interrompu.",
      },
      {
        type: "Skill 2",
        name: "Shadowblade Slaughter",
        description:
          "Lance une salve de dagues qui blessent et ralentissent les ennemis touchés. Relancée, elle rappelle les dagues, qui frappent à nouveau sur leur trajet.",
      },
      {
        type: "Ultimate",
        name: "Incandescence",
        description:
          "Se propulse vers une zone et réinitialise la recharge de ses deux compétences ; relancée, elle le fait dasher sur une courte distance. Le point de départ de tout combo.",
      },
    ],
    strengths: [
      "Un des plus hauts pics de dégâts du jeu",
      "Mobilité extrême entre les dagues",
      "Impose une pression permanente sur la Mid lane",
    ],
    weaknesses: [
      "Exécution parmi les plus difficiles du jeu",
      "Consommation de mana très élevée",
      "Sans son ultime, ses dégâts s'effondrent",
    ],
    strongAgainst: ["layla", "lesley", "gord", "cecilion", "estes"],
    weakAgainst: ["khufra", "franco", "belerick", "esmeralda"],
    builds: [
      {
        name: "Jungle magique",
        context:
          "Pénétration magique en priorité : Gusion vise les cibles fragiles, pas les tanks.",
        items: [
          "Arcane Boots",
          "Enchanted Talisman",
          "Glowing Wand",
          "Concentrated Energy",
          "Winter Crown",
          "Divine Glaive",
        ],
        emblem: "Emblème d'assassin",
        talent: "Seasoned Hunter",
        spell: "Execution",
      },
    ],
  },
  {
    slug: "ling",
    summary:
      "Assassin qui se déplace sur les murs, hors de portée, et choisit son moment pour tomber sur une cible.",
    analysis:
      "Ling change la géométrie de la carte. Tant qu'il est sur un mur, il est intouchable par la plupart des compétences au sol, ce qui lui permet d'attendre indéfiniment l'ouverture. Il n'utilise pas de mana mais une ressource d'énergie, ce qui limite le nombre de sauts consécutifs.\n\nSon ultime le rend invulnérable pendant le bond, puis ralentit et projette en l'air les ennemis à l'atterrissage. Le héros est excellent en escarmouche mobile et faible face à une équipe groupée qui garde ses contrôles pour lui. Khufra reste sa réponse la plus nette.",
    skills: [
      {
        type: "Passive",
        name: "Cloud Walker",
        description:
          "Ling bondit de mur en mur et regagne de l'énergie sur un mur comme en infligeant des dégâts. Il tire 1,6 fois plus de chance de critique de toutes ses sources, mais ses dégâts critiques sont réduits.",
      },
      {
        type: "Skill 1",
        name: "Finch Poise",
        description:
          "Saute sur un mur et passe en semi-camouflage, plus rapide. Sauter d'un mur à l'autre ne déclenche pas la recharge ; un contrôle le fait tomber au sol.",
      },
      {
        type: "Skill 2",
        name: "Defiant Sword",
        description:
          "Charge dans une direction et frappe les ennemis proches. Lancée depuis un mur, sans coût en énergie, elle le fait plonger au sol en ralentissant les ennemis de la zone.",
      },
      {
        type: "Ultimate",
        name: "Tempest of Blades",
        description:
          "Bondit dans les airs en restant invulnérable, puis retombe en ralentissant les ennemis de la zone et en projetant en l'air ceux du centre. Le champ d'épées laissé au sol recharge ses autres compétences.",
      },
    ],
    strengths: [
      "Déplacement sur les murs, hors de portée au sol",
      "Choisit librement le moment de l'engagement",
      "Excellent en escarmouche et en vol d'objectif",
    ],
    weaknesses: [
      "Dépend entièrement de son énergie",
      "Début de partie lent avant deux objets",
      "Puni sévèrement par les blocages de déplacement",
    ],
    strongAgainst: ["pharsa", "cecilion", "layla", "estes", "kimmy"],
    weakAgainst: ["khufra", "franco", "minsitthar", "phoveus"],
    builds: [
      {
        name: "Jungle critique",
        context:
          "Son passif multiplie la chance de critique qu'il obtient : le taux de critique vaut plus que la pénétration brute.",
        items: [
          "Swift Boots",
          "Bloodlust Axe",
          "Berserker's Fury",
          "Windtalker",
          "Demon Hunter Sword",
          "Immortality",
        ],
        emblem: "Emblème d'assassin",
        talent: "Seasoned Hunter",
        spell: "Execution",
      },
    ],
  },
  {
    slug: "yi-sun-shin",
    summary:
      "Jungleur hybride qui passe de l'arc au glaive selon la distance, et dont l'ultime révèle toute la carte.",
    analysis:
      "Yi Sun-shin change d'arme tout seul : il tire à l'arc de loin et frappe au glaive au contact, et chaque changement renforce ses deux attaques suivantes. Sa compétence 1 le propulse vers l'avant en le rendant brièvement insensible aux contrôles, et sa recharge diminue à chaque changement d'arme réussi. L'ultime lui donne d'abord la vision de toute la carte et une accélération, puis, relancé, envoie un navire qui étourdit le centre de la zone avant un tir de barrage qui ralentit : c'est autant un outil d'information qu'un engagement à distance.\n\n" +
      "Son rendement mesuré se concentre en début de partie : son taux de victoire est nettement plus élevé dans les parties terminées avant la douzième minute, puis revient autour de la moyenne. Il vit donc de l'avance prise en jungle plutôt que de la fin de partie, et sa seule protection contre les contrôles ne dure qu'un instant. Les mesures le placent en difficulté face à Karina, Uranus, Aamon, Johnson et Hayabusa, du rang Mythique au rang Gloire mythique.",
    skills: [
      {
        type: "Passive",
        name: "Heavenly Vow",
        description:
          "Il attaque à l'arc ou au glaive selon la distance de sa cible. Après chaque changement d'arme, ses deux attaques suivantes gagnent en cadence et en dégâts critiques, avec un court gain de vitesse.",
      },
      {
        type: "Skill 1",
        name: "Traceless",
        description:
          "Ruée vers l'avant au glaive, qui le rend insensible aux contrôles un court instant. Chaque changement d'arme déclenché raccourcit sa recharge : c'est sa principale mobilité en combat.",
      },
      {
        type: "Skill 2",
        name: "Blood Floods",
        description:
          "Appui court : un coup de glaive rapide. Appui long : une flèche dont les dégâts augmentent avec le temps de charge. Dans les deux cas, elle déclenche immédiatement le bonus de changement d'arme.",
      },
      {
        type: "Ultimate",
        name: "Mountain Shocker",
        description:
          "Révèle toute la carte quelques secondes et accélère Yi Sun-shin. Relancée, elle envoie un navire percuter une zone en étourdissant le centre, puis plusieurs salves de canon qui ralentissent sur une zone plus large.",
      },
    ],
    strengths: [
      "Vision de toute la carte au lancement de l'ultime",
      "Insensible aux contrôles pendant la ruée de la compétence 1",
      "Dégâts à distance comme au contact, sans changer de build",
      "Taux de victoire mesuré élevé dans les parties courtes",
    ],
    weaknesses: [
      "Taux de victoire mesuré qui revient à la moyenne passé les premières minutes",
      "Une protection contre les contrôles qui ne dure qu'un instant",
      "En difficulté face à Karina, Uranus et Aamon selon les mesures",
    ],
    strongAgainst: ["khufra", "benedetta", "thamuz", "melissa"],
    weakAgainst: ["karina", "uranus", "aamon", "johnson", "hayabusa"],
    builds: [
      {
        name: "Jungle standard",
        context:
          "Le build le plus joué, à tous les rangs : Hunter Strike et War Axe, puis Endless Battle, qui renforce l'attaque de base suivant chaque compétence et le soigne au passage.",
        items: ["Hunter Strike", "War Axe", "Endless Battle"],
        emblem: "Emblème d'assassin",
        talent: "Killing Spree",
        spell: "Retribution",
      },
      {
        name: "Exécution",
        context:
          "Sky Piercer à la place de War Axe : moins joué, avec un meilleur taux de victoire mesuré. Son seuil d'exécution grandit avec les éliminations et diminue à chaque mort, ce qui convient à un jungleur qui prend son avance tôt.",
        items: ["Hunter Strike", "Sky Piercer", "Endless Battle"],
        emblem: "Emblème d'assassin",
        talent: "Killing Spree",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "selena",
    summary:
      "Héroïne à deux formes : pièges et flèche d'étourdissement à distance, puis assassinat au contact après l'ultime.",
    analysis:
      "Selena se joue en deux temps. Sous sa forme elfique, elle pose des démons qui guettent un emplacement et s'accrochent aux ennemis de passage, et elle tire une flèche dont l'étourdissement s'allonge avec la distance parcourue ; ses compétences laissent des marques sur les cibles. L'ultime la fait passer en forme abyssale, où ses compétences deviennent une attaque bondissante avec bouclier et une charge, qui consomment ces marques pour des dégâts supplémentaires ; elle peut ensuite revenir en forme elfique.\n\n" +
      "Cette polyvalence a un coût : tout son engagement repose sur la flèche, qui doit partir de loin pour étourdir longtemps. Son taux de victoire mesuré reste sous la moyenne à tous les rangs, avec un point bas dans les parties de moins de douze minutes. Elle est jouée en Mid lane comme en roam, avec des objets différents selon la position. Les mesures la placent en difficulté face à Gloo, Popol and Kupa, Chip et Lolita.",
    skills: [
      {
        type: "Passive",
        name: "Symbiosis",
        description:
          "Elle passe librement d'une forme à l'autre. En forme elfique, ses compétences posent des marques cumulables ; en forme abyssale, ses dégâts consomment ces marques pour frapper plus fort. Le jeu consiste à marquer de loin, puis à conclure de près.",
      },
      {
        type: "Skill 1",
        name: "Abyssal Trap",
        description:
          "Place un démon qui attend à un endroit, s'attache au premier ennemi qui approche, le ralentit puis explose sur lui et ses voisins. Plusieurs pièges peuvent coexister, et chaque piège supplémentaire renforce l'explosion.",
      },
      {
        type: "Skill 2",
        name: "Abyssal Arrow",
        description:
          "Tire une flèche qui étourdit le premier héros touché, d'autant plus longtemps qu'elle a voyagé loin. En traversant un piège, elle l'emporte avec elle et applique son effet à la cible. Son vrai outil d'engagement.",
      },
      {
        type: "Ultimate",
        name: "Primal Darkness",
        description:
          "La fait passer en forme abyssale avec un bref gain de vitesse et remet à zéro la recharge de ses compétences de cette forme. Ses attaques de base infligent alors des dégâts magiques supplémentaires.",
      },
    ],
    strengths: [
      "Étourdissement long quand la flèche part de loin",
      "Pièges posés à l'avance, plusieurs à la fois",
      "Deux formes : contrôle à distance, puis dégâts au contact",
      "Jouable en Mid lane comme en roam",
    ],
    weaknesses: [
      "Tout son engagement dépend d'une flèche à viser de loin",
      "Taux de victoire mesuré sous la moyenne à tous les rangs",
      "Plus faible dans les parties très courtes selon les mesures",
      "En difficulté face à Gloo, Popol and Kupa et Chip",
    ],
    strongAgainst: ["benedetta", "beatrix", "x-borg", "ixia", "yve"],
    weakAgainst: ["gloo", "popol-and-kupa", "chip", "lolita"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué au milieu : Starlium Scythe ajoute des dégâts à l'attaque de base qui suit une compétence, ce qui sert sa forme abyssale, Lightning Truncheon un écho de dégâts et Divine Glaive la pénétration magique.",
        items: ["Starlium Scythe", "Lightning Truncheon", "Divine Glaive"],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Flicker",
      },
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam : Enchanted Talisman mise sur la recharge et la mana plutôt que sur les dégâts bruts, pour relancer pièges et flèches plus souvent avec le revenu plus faible de cette position.",
        items: ["Enchanted Talisman", "Glowing Wand", "Lightning Truncheon"],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "aamon",
    summary:
      "Assassin magique camouflé par chaque compétence qui touche ; son ultime achève d'autant mieux que la cible est blessée.",
    analysis:
      "Aamon alterne camouflage et attaques renforcées. Chaque compétence qui touche un ennemi le camoufle : il ne peut plus être ciblé, récupère des PV et gagne de la vitesse ; en sortant de cet état, ses attaques de base des secondes suivantes sont renforcées, infligent des dégâts magiques et réduisent ses recharges. Ses attaques renforcées chargent des éclats. L'ultime les lance tous sur une cible : plus il a d'éclats en réserve et au sol, plus la salve est longue, et ses dégâts montent à mesure que la cible perd ses PV.\n\n" +
      "Ses chiffres mesurés sont légèrement sous la moyenne à tous les rangs, sans grand écart selon la durée de partie ; son taux de sélection a en revanche monté sur les trente derniers jours. Les mesures le placent en difficulté face à Gloo, Lolita, Silvanna, Hayabusa et Masha, et à l'aise face à Cici, Marcel, Claude et Bruno.",
    skills: [
      {
        type: "Passive",
        name: "Invisible Armor",
        description:
          "Chaque compétence qui touche le camoufle : impossible à cibler, il récupère des PV et gagne une vitesse qui décroît vite. En sortant du camouflage, ses attaques de base sont renforcées quelques secondes, infligent des dégâts magiques et réduisent ses recharges.",
      },
      {
        type: "Skill 1",
        name: "Soul Shards",
        description:
          "En passif, ses attaques renforcées et le camouflage chargent son armure ; à cinq charges, sa prochaine attaque lance une volée d'éclats qui restent ensuite au sol autour de la cible. En actif, lance un éclat sur un ennemi proche.",
      },
      {
        type: "Skill 2",
        name: "Slayer Shards",
        description:
          "Lance un éclat vers l'avant qui ralentit les ennemis touchés, puis revient vers lui et le camoufle ; il revient aussitôt s'il touche autre chose qu'un sbire. La compétence pour contourner l'ennemi sous camouflage.",
      },
      {
        type: "Ultimate",
        name: "Endless Shards",
        description:
          "Lance tous ses éclats sur un ennemi et le ralentit ; leur nombre dépend de ses charges et des éclats au sol. Les dégâts augmentent avec les PV perdus de la cible, au maximum sous trente pour cent de ses PV.",
      },
    ],
    strengths: [
      "Impossible à cibler sous camouflage, et soigné pendant ce temps",
      "Un ultime qui gagne en dégâts sur une cible blessée",
      "Recharges réduites par ses attaques renforcées",
    ],
    weaknesses: [
      "Taux de victoire mesuré légèrement sous la moyenne à tous les rangs",
      "Un camouflage qui dépend de compétences qui touchent",
      "En difficulté face à Gloo, Lolita et Silvanna selon les mesures",
    ],
    strongAgainst: ["cici", "marcel", "claude", "bruno", "xavier"],
    weakAgainst: ["gloo", "lolita", "silvanna", "hayabusa", "masha"],
    builds: [
      {
        name: "Jungle magique",
        context:
          "Le build le plus joué en jungle : Genius Wand réduit la défense magique des héros touchés et ajoute de la pénétration, Holy Crystal maximise la puissance magique et Divine Glaive la pénétration magique, pour des attaques renforcées et un ultime qui achèvent.",
        items: ["Genius Wand", "Holy Crystal", "Divine Glaive"],
        emblem: "Emblème de mage",
        talent: "Killing Spree",
        spell: "Retribution",
      },
      {
        name: "Exécution",
        context:
          "Sky Piercer en premier objet, qui exécute un héros tombé très bas et dont le seuil monte avec les éliminations : le deuxième build le plus joué, avec un taux de victoire mesuré proche.",
        items: ["Sky Piercer", "Genius Wand", "Holy Crystal"],
        emblem: "Emblème de mage",
        talent: "Killing Spree",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "nolan",
    summary:
      "Assassin de jungle qui découpe des failles avec chaque compétence : deux failles qui se touchent attirent les ennemis, explosent et lui rendent des PV.",
    analysis:
      "Nolan joue sur ses failles. Chaque compétence en laisse une, qui ralentit les ennemis ; quand deux failles se touchent, elles attirent les ennemis vers leur centre puis explosent, et chaque héros ou monstre touché lui rend de l'énergie et des PV. Ses deux premières compétences ont des recharges très courtes, l'une frappe une zone devant lui, l'autre le fait charger, et s'enchaînent pour faire se croiser les failles. L'ultime taillade trois fois une zone, y laisse trois failles et les déclenche pendant qu'il recule. Après quelques secondes sans infliger ni subir de dégâts, sa prochaine attaque de base le fait bondir sur la cible en ouvrant une faille.\n\n" +
      "Il est très disputé : cinquième taux de sélection de tous les héros, et un bannissement qui a presque doublé sur les trente derniers jours et grimpe avec le rang. Son taux de victoire mesuré, lui, reste autour de la moyenne, au-dessus dans les parties de moins de douze minutes puis en dessous au-delà de la quatorzième. Les mesures le placent nettement en difficulté face à Saber et Natalia, puis face à Jawhead et Hayabusa.",
    skills: [
      {
        type: "Passive",
        name: "Dimensional Rift",
        description:
          "Ses compétences laissent des failles qui ralentissent. Deux failles qui se touchent attirent les ennemis vers leur centre puis explosent ; chaque héros ou monstre touché lui rend énergie et PV. Après quelques secondes hors combat, sa prochaine attaque de base le fait bondir sur la cible.",
      },
      {
        type: "Skill 1",
        name: "Expansion",
        description:
          "Tranche une zone rectangulaire devant lui et laisse une faille sur le premier ennemi touché. Recharge très courte.",
      },
      {
        type: "Skill 2",
        name: "Gauge",
        description:
          "Charge dans une direction en blessant les ennemis sur son trajet et laisse une faille : son déplacement, et le moyen de croiser deux failles.",
      },
      {
        type: "Ultimate",
        name: "Fracture",
        description:
          "Taillade trois fois une zone, ralentit la cible touchée et laisse trois failles, qui se déclenchent d'elles-mêmes pendant qu'il recule.",
      },
    ],
    strengths: [
      "Des recharges très courtes sur ses deux premières compétences",
      "Des explosions de failles qui lui rendent des PV",
      "Un ultime qui frappe puis le fait reculer",
      "Fort taux de victoire mesuré dans les parties courtes",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne au-delà de la quatorzième minute",
      "Des dégâts réduits quand une même cible subit plusieurs explosions",
      "Nettement en difficulté face à Saber et Natalia selon les mesures",
    ],
    strongAgainst: ["estes", "yve", "zhuxin", "x-borg", "baxia"],
    weakAgainst: ["saber", "natalia", "jawhead", "hayabusa", "arlott"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Hunter Strike apporte attaque, réduction de recharge, pénétration et une accélération après plusieurs coups sur la même cible, Blade of the Heptaseas renforce la première attaque après quelques secondes hors combat, comme le bond de son passif, et Malefic Roar ajoute la pénétration physique. Lethal Ignition est choisi aussi souvent qu'Impure Rage.",
        items: ["Hunter Strike", "Blade of the Heptaseas", "Malefic Roar"],
        emblem: "Emblème d'assassin",
        talent: "Impure Rage",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "saber",
    summary:
      "Assassin à cible unique : son ultime soulève un héros ennemi et le frappe trois fois, sans que la résilience n'y change rien.",
    analysis:
      "Saber est construit pour éliminer un héros précis. Ses dégâts réduisent l'armure physique de la cible, en se cumulant. Sa compétence 1 fait tourner cinq épées autour de lui ; pendant leur durée, chaque coup d'épée frappe sa cible et réduit ses deux recharges. Sa compétence 2 le fait foncer puis renforce sa prochaine attaque de base, qui le lance sur la cible et la ralentit fortement. L'ultime le fait charger un héros ennemi, le projette en l'air un peu plus d'une seconde sans que la résilience ne réduise l'effet, et le frappe trois fois.\n\n" +
      "Ses chiffres mesurés changent nettement avec le rang : taux de victoire sous la moyenne en Épique, au-dessus en Gloire mythique, et bannissement au plus haut en Légende et en Mythique. Il est surtout fort dans les parties courtes, au-dessus de cinquante-cinq pour cent avant la quatorzième minute. En roam, ses builds les plus joués ont un taux de victoire mesuré sous la moyenne ; ses meilleurs partenaires mesurés sont Diggie et Marcel. Les mesures le placent en difficulté face à Balmond, Leomord, Baxia, Miya et Sun.",
    skills: [
      {
        type: "Passive",
        name: "Enemy's Bane",
        description:
          "Chaque fois qu'il inflige des dégâts, il réduit l'armure physique de la cible, en se cumulant jusqu'à cinq fois.",
      },
      {
        type: "Skill 1",
        name: "Orbiting Swords",
        description:
          "Cinq épées tournent autour de lui et blessent les ennemis proches. Pendant leur durée, chaque coup d'épée frappe la cible et réduit les recharges de ses compétences 1 et 2.",
      },
      {
        type: "Skill 2",
        name: "Charge",
        description:
          "Fonce dans une direction ; sa prochaine attaque de base le lance ensuite sur la cible, la blesse et la ralentit fortement. Sert autant à rattraper qu'à engager.",
      },
      {
        type: "Ultimate",
        name: "Triple Sweep",
        description:
          "Charge un héros ennemi, le projette en l'air un peu plus d'une seconde, sans que la résilience ne réduise l'effet, et le frappe trois fois, le dernier coup plus fort.",
      },
    ],
    strengths: [
      "Un ultime de cible unique que la résilience ne raccourcit pas",
      "Réduction d'armure cumulée sur la cible",
      "Fort taux de victoire mesuré dans les parties courtes",
      "Recharges réduites par ses épées",
    ],
    weaknesses: [
      "Builds de roam les plus joués sous la moyenne selon les mesures",
      "Très banni en Légende et en Mythique",
      "En difficulté face à Balmond, Leomord et Baxia selon les mesures",
    ],
    strongAgainst: ["ling", "nolan", "natalia", "lunox", "yve"],
    weakAgainst: ["balmond", "leomord", "baxia", "miya", "sun"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué, en jungle : Hunter Strike apporte attaque, réduction de recharge et pénétration physique, War Axe de l'attaque cumulée en combat, des PV et du vol de vie, Endless Battle des dégâts bruts sur l'attaque qui suit chaque compétence.",
        items: ["Hunter Strike", "War Axe", "Endless Battle"],
        emblem: "Emblème d'assassin",
        talent: "Temporal Reign",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "hirara",
    summary:
      "Assassin de jungle à deux éventails : deux compétences seulement, qu'elle combine en les faisant glisser l'une sur l'autre. L'héroïne la plus bannie du jeu.",
    analysis:
      "Hirara n'a que deux compétences, une par éventail. Meisen-e lui permet jusqu'à deux bonds dirigés au joystick qui blessent les ennemis traversés ; Kaerazu frappe une zone en éventail, puis frappe à nouveau l'emplacement visé après un court délai, pour le double des dégâts initiaux. Faire glisser une compétence sur l'autre lance une compétence combinée, qui consomme une de ses deux charges d'énergie ; ces charges se rechargent au rythme de Meisen-e. Elle n'inflige qu'une partie de ses dégâts aux sbires.\n\n" +
      "C'est l'héroïne la plus bannie de tout le jeu : dans les deux tiers des parties tous rangs confondus, et dans plus de quatre parties sur cinq en Gloire mythique, alors qu'elle n'est bannie qu'une fois sur dix en Épique. Son taux de victoire mesuré reste pourtant dans la moyenne, meilleur dans les parties de moins de douze minutes qu'au-delà de la seizième. Le patch 2.2.16a a allongé la recharge de Meisen-e et augmenté les dégâts de Kaerazu en milieu et fin de partie. Les mesures la placent en difficulté face à Saber, Phoveus, Bruno, Fanny et Valentina ; son meilleur partenaire mesuré, et de loin, est Angela.",
    skills: [
      {
        type: "Passive",
        name: "Twin Fans: Ukifune",
        description:
          "Ses deux compétences sont ses deux éventails. En faire glisser une sur l'autre lance une compétence combinée, qui consomme une de ses deux charges d'énergie ; une charge revient au rythme de la recharge de Meisen-e. Ses dégâts contre les sbires sont fortement réduits, un peu moins à chaque niveau.",
      },
      {
        type: "Skill 1",
        name: "Meisen-e",
        description:
          "Jusqu'à deux bonds dirigés au joystick, le premier dans la direction où elle regarde, qui blessent les ennemis traversés : son engagement et sa fuite.",
      },
      {
        type: "Skill 2",
        name: "Kaerazu",
        description:
          "Frappe les ennemis dans une zone en éventail, puis, après un court délai, frappe à nouveau l'emplacement visé pour le double des dégâts initiaux. Sa recharge est courte.",
      },
    ],
    strengths: [
      "Deux bonds pour entrer et ressortir",
      "Une seconde frappe de Kaerazu deux fois plus forte que la première",
      "Plus efficace dans les parties courtes selon les mesures",
      "Très forte en duo avec Angela selon les mesures",
    ],
    weaknesses: [
      "Bannie dans plus de quatre parties sur cinq en Gloire mythique",
      "Des dégâts très réduits contre les sbires",
      "En difficulté face à Saber, Phoveus et Bruno selon les mesures",
    ],
    strongAgainst: ["karina", "hanzo", "x-borg", "yin", "sun"],
    weakAgainst: ["saber", "phoveus", "bruno", "fanny", "valentina"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Hunter Strike apporte attaque physique et réduction de recharge, Sky Piercer exécute un héros tombé très bas et War Axe ajoute PV et dégâts bruts dans les combats qui durent. Il est associé à l'emblème d'assassin, au talent Impure Rage et au sort Retribution.",
        items: ["Hunter Strike", "Sky Piercer", "War Axe"],
        emblem: "Emblème d'assassin",
        talent: "Impure Rage",
        spell: "Retribution",
      },
      {
        name: "Jungle Killing Spree",
        context:
          "Les mêmes objets avec le talent Killing Spree, qui soigne et accélère après une élimination : moins joué, pour un taux de victoire mesuré un peu plus élevé.",
        items: ["Hunter Strike", "Sky Piercer", "War Axe"],
        emblem: "Emblème d'assassin",
        talent: "Killing Spree",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "suyou",
    summary:
      "Assassin de jungle à deux formes : chaque compétence, touchée ou maintenue, le fait passer de la vitesse de la forme mortelle à la résistance de la forme immortelle.",
    analysis:
      "Chaque compétence de Suyou se lance de deux façons. Touchée, elle le met en forme mortelle, plus rapide et qui attaque plus vite ; maintenue, elle le met en forme immortelle, qui renforce ses attaques de base et réduit les dégâts physiques subis, d'autant plus qu'il a d'attaque physique supplémentaire. Sa compétence 1 lance son arme et le fait apparaître à son point d'arrivée pour une seconde entaille, ou, maintenue, le fait charger jusqu'au premier héros touché pour étourdir la zone devant lui. Sa compétence 2 balaie en éventail avec des dégâts qui montent avec les PV perdus de la cible, ou, maintenue, enchaîne trois coups dont le dernier le soigne. L'ultime le fait glisser en arrière en ralentissant les ennemis, ou, maintenu, tire une flèche dont la portée grandit avec la durée de maintien.\n\n" +
      "Il est très joué : sixième taux de sélection de tous les héros, et le plus sélectionné de tous en Gloire mythique, avec une sélection et un bannissement en hausse sur les trente derniers jours. Son taux de victoire mesuré est pourtant sous la moyenne et baisse à mesure que le rang monte. Il est surtout fort tôt : au-dessus de la moyenne dans les parties de moins de douze minutes, en dessous au-delà de la quatorzième. Le patch 2.1.88 a réduit les dégâts de sa compétence 2. Les mesures le placent en difficulté face à Harith, Harley, Joy, Gusion et Natan.",
    skills: [
      {
        type: "Passive",
        name: "Transient Immortal",
        description:
          "Toucher une compétence le met en forme mortelle : vitesse de déplacement accrue et attaques de base plus rapprochées. La maintenir le met en forme immortelle : attaques de base renforcées et dégâts physiques subis réduits, davantage avec son attaque physique supplémentaire.",
      },
      {
        type: "Skill 1",
        name: "Blade Surge",
        description:
          "Touchée : lance son arme, apparaît à son point d'arrivée et frappe dans l'autre sens. Maintenue : charge d'autant plus loin qu'elle est maintenue, s'arrête sur le premier héros touché et étourdit les ennemis dans une zone devant lui ; la charge ne peut pas être interrompue.",
      },
      {
        type: "Skill 2",
        name: "Soul Sever",
        description:
          "Touchée : un balayage en éventail dont les dégâts augmentent avec les PV perdus de la cible, pour achever. Maintenue : trois entailles en éventail, dont la dernière frappe plus fort et le soigne.",
      },
      {
        type: "Ultimate",
        name: "Evil Queller",
        description:
          "Touché : glisse en arrière en frappant devant lui et sur son trajet, et ralentit les ennemis touchés. Maintenu : tire une flèche sur le premier héros touché, dont la portée grandit avec la durée de maintien ; le tir ne peut pas être interrompu.",
      },
    ],
    strengths: [
      "Chaque compétence a deux usages, mobilité ou résistance",
      "Un étourdissement sur la charge maintenue de la compétence 1",
      "Au-dessus de la moyenne dans les parties de moins de douze minutes selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne, et plus bas à mesure que le rang monte",
      "Rendement mesuré en baisse dans les parties longues",
      "En difficulté face à Harith, Harley et Joy selon les mesures",
    ],
    strongAgainst: ["natalia", "sun", "x-borg", "lapu-lapu", "balmond"],
    weakAgainst: ["harith", "harley", "joy", "gusion", "natan"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Hunter Strike apporte attaque physique et réduction de recharge, War Axe PV et dégâts bruts dans les combats qui durent, et Queen's Wings réduit les dégâts subis quand ses PV sont bas. Il est associé à l'emblème d'assassin, au talent Impure Rage et au sort Retribution.",
        items: ["Hunter Strike", "War Axe", "Queen's Wings"],
        emblem: "Emblème d'assassin",
        talent: "Impure Rage",
        spell: "Retribution",
      },
      {
        name: "Jungle offensive",
        context:
          "Sky Piercer à la place de Queen's Wings, pour exécuter un héros tombé très bas : moins joué, pour un taux de victoire mesuré plus élevé.",
        items: ["Hunter Strike", "Sky Piercer", "War Axe"],
        emblem: "Emblème d'assassin",
        talent: "Impure Rage",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "hayabusa",
    summary:
      "Ninja de jungle qui marque ses cibles, se téléporte sur ses ombres et finit par une série de frappes qui visent d'abord les ennemis marqués.",
    analysis:
      "Hayabusa construit ses dégâts sur la durée d'un combat. Chacune de ses attaques pose une Shadow Mark, jusqu'à quatre, qui augmente ses dégâts contre l'ennemi marqué. Sa compétence 1, à recharge très courte, lance trois shurikens qui reviennent et ralentissent les ennemis touchés, et lui donne en permanence un peu de vol de vie des sorts. Sa compétence 2 le fait bondir en lâchant quatre ombres qui s'accrochent au premier héros touché ; relancée, elle le téléporte sur l'une d'elles. L'ultime enchaîne six frappes sur les ennemis de la zone, en visant d'abord ceux qui portent une marque, qu'il consomme pour des dégâts supplémentaires.\n\n" +
      "Ses chiffres mesurés sont sous la moyenne à chaque rang, sans grand écart selon la durée de partie : son taux de victoire est au plus bas entre la quatorzième et la seizième minute, et au plus haut dans les parties de plus de vingt minutes. Le patch 2.1.95a a augmenté les dégâts de sa compétence 1 et élargi ses ombres, mais réduit les dégâts de son ultime. Son meilleur partenaire mesuré est Joy. Les mesures le placent en difficulté face à Fredrinn, Saber, Cyclops, Yin et Obsidia.",
    skills: [
      {
        type: "Passive",
        name: "Ninjutsu: Trace of Shadow",
        description:
          "Chacune de ses attaques pose une marque sur l'ennemi touché, jusqu'à quatre ; chaque marque augmente ses dégâts contre lui pendant quelques secondes.",
      },
      {
        type: "Skill 1",
        name: "Ninjutsu: Phantom Shuriken",
        description:
          "Lance trois shurikens qui reviennent vers lui, blessent et ralentissent les ennemis touchés ; un ennemi touché plusieurs fois subit beaucoup moins de dégâts. Lui donne en permanence un peu de vol de vie des sorts. Sa recharge est très courte.",
      },
      {
        type: "Skill 2",
        name: "Ninjutsu: Quad Shadow",
        description:
          "Bondit en libérant quatre ombres qui partent dans des directions différentes et s'accrochent au premier héros touché, qu'elles blessent et ralentissent. Relancée, le téléporte sur une ombre et réduit un peu la recharge de sa compétence 1.",
      },
      {
        type: "Ultimate",
        name: "Ougi: Shadow Kill",
        description:
          "Se fond dans l'ombre et enchaîne six frappes sur les ennemis de la zone, en visant d'abord ceux qui portent une marque ; chaque marque consommée ajoute des dégâts. L'ultime ne pose pas de marque.",
      },
    ],
    strengths: [
      "Une compétence 1 à recharge très courte qui ralentit",
      "Des ombres sur lesquelles se téléporter pour entrer ou fuir",
      "Un ultime qui vise d'abord les ennemis marqués",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Des dégâts d'ultime réduits au patch 2.1.95a",
      "En difficulté face à Fredrinn, Saber et Cyclops selon les mesures",
    ],
    strongAgainst: ["aamon", "yve", "x-borg", "nolan", "granger"],
    weakAgainst: ["fredrinn", "saber", "cyclops", "yin", "obsidia"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Hunter Strike apporte attaque physique et réduction de recharge, War Axe PV et dégâts bruts dans les combats qui durent, et Malefic Roar de la pénétration physique contre les cibles bien protégées. Il est associé à l'emblème d'assassin, au talent War Cry et au sort Retribution.",
        items: ["Hunter Strike", "War Axe", "Malefic Roar"],
        emblem: "Emblème d'assassin",
        talent: "War Cry",
        spell: "Retribution",
      },
      {
        name: "Jungle exécution",
        context:
          "Sky Piercer à la place de Malefic Roar, pour exécuter un héros tombé très bas : presque aussi joué, pour un taux de victoire mesuré nettement plus élevé.",
        items: ["Hunter Strike", "Sky Piercer", "War Axe"],
        emblem: "Emblème d'assassin",
        talent: "War Cry",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "benedetta",
    summary:
      "Épéiste de l'EXP lane qui charge son intention d'épée en maintenant l'attaque, pare les dégâts et les contrôles, puis traverse les ennemis.",
    analysis:
      "Benedetta charge son intention d'épée en maintenant le bouton d'attaque, et la gagne aussi en infligeant des dégâts ; une fois la jauge pleine, relâcher le bouton la fait bondir en avant dans une entaille qui blesse tout le trajet. Sa compétence 1 la fait reculer en laissant une ombre qui frappe en éventail et ralentit fortement, pendant qu'elle repart à l'attaque, deux fois plus fort sur une cible touchée par l'ombre. Sa compétence 2 la met en garde un instant : insensible aux contrôles, elle bloque tous les dégâts, puis porte un coup d'estoc ; parer des dégâts remplit sa jauge, et parer un contrôle fait étourdir la cible par l'estoc. L'ultime la fait bondir, impossible à cibler pendant la course, puis fait exploser l'intention d'épée le long de son trajet, ce qui blesse et ralentit les ennemis.\n\n" +
      "Elle est peu jouée et presque jamais bannie, pour un taux de victoire mesuré au-dessus de la moyenne, plus haut aux rangs Épique et Légende qu'en Gloire mythique. Elle est surtout redoutable tôt : son taux de victoire est au plus haut dans les parties de moins de douze minutes et redescend près de la moyenne au-delà de la quatorzième. Les mesures la placent à l'aise face à Alpha, X.Borg, Silvanna, Atlas et Ixia, et en difficulté face à Phoveus, Obsidia, Mathilda, Saber et Bruno ; son meilleur partenaire mesuré est Alice.",
    skills: [
      {
        type: "Passive",
        name: "Elapsed Daytime",
        description:
          "Maintenir l'attaque charge son intention d'épée, qu'elle gagne aussi en infligeant des dégâts. Jauge pleine, relâcher le bouton la fait bondir dans une entaille qui blesse tous les ennemis traversés et compte comme une compétence.",
      },
      {
        type: "Skill 1",
        name: "Phantom Slash",
        description:
          "Recule en laissant une ombre qui frappe en éventail et ralentit fortement les ennemis, pendant qu'elle repart à l'attaque ; ses propres dégâts doublent sur une cible touchée par l'ombre.",
      },
      {
        type: "Skill 2",
        name: "An Eye for An Eye",
        description:
          "Une garde très courte : insensible aux contrôles, elle bloque les dégâts de toute source, puis porte un estoc. Parer des dégâts remplit son intention d'épée ; parer un contrôle fait étourdir la cible par l'estoc.",
      },
      {
        type: "Ultimate",
        name: "Alecto: Final Blow",
        description:
          "Bondit en avant, impossible à cibler pendant la course, puis tranche après un court délai : l'intention d'épée explose le long du trajet, blesse les ennemis pendant quelques secondes et les ralentit.",
      },
    ],
    strengths: [
      "Une garde qui bloque dégâts et contrôles",
      "Impossible à cibler pendant la course de l'ultime",
      "Taux de victoire mesuré au-dessus de la moyenne, surtout dans les parties courtes",
      "Rarement bannie",
    ],
    weaknesses: [
      "Rendement mesuré en baisse après la quatorzième minute",
      "Une garde qui demande de bien anticiper",
      "En difficulté face à Phoveus, Obsidia et Mathilda selon les mesures",
    ],
    strongAgainst: ["alpha", "x-borg", "silvanna", "atlas", "ixia"],
    weakAgainst: ["phoveus", "obsidia", "mathilda", "saber", "bruno"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Ses builds ne sont mesurés qu'en Honneur mythique, et les trois plus joués partagent ces objets. Le plus joué : Blade of the Heptaseas renforce la première attaque de base portée après quelques secondes hors combat, Malefic Roar ajoute de la pénétration physique contre les cibles bien protégées, et Hunter Strike attaque physique et réduction de recharge. Il est associé à l'emblème de combattant, au talent Lethal Ignition et au sort Petrify.",
        items: ["Blade of the Heptaseas", "Malefic Roar", "Hunter Strike"],
        emblem: "Emblème de combattant",
        talent: "Lethal Ignition",
        spell: "Petrify",
      },
    ],
  },
  {
    slug: "fanny",
    summary:
      "Assassin de jungle qui vole de mur en mur grâce à ses câbles, au prix d'une énergie à gérer : l'un des taux de victoire les plus bas du jeu.",
    analysis:
      "Fanny se déplace en lançant des câbles qui la tirent jusqu'au premier obstacle touché ; elle peut les relancer tant qu'elle a de l'énergie, chaque lancer successif coûtant un peu moins. En vol, elle inflige davantage de dégâts selon sa vitesse et marque les ennemis touchés ; ses compétences suivantes sur un héros marqué lui rendent de l'énergie. Sa compétence 1 la fait tournoyer en blessant les ennemis autour d'elle, et se lance d'elle-même quand elle percute un ennemi en vol, si son énergie le permet. L'ultime la fait bondir sur un héros ou un monstre, avec des dégâts qui augmentent pour chaque marque qu'il porte.\n\n" +
      "Ses chiffres mesurés sont parmi les plus bas du jeu : avant-dernier taux de victoire de tous les héros, très bas à chaque rang. L'écart est le plus net dans les parties courtes, où son taux de victoire est très faible avant la douzième minute ; il remonte ensuite à chaque tranche de durée sans revenir à la moyenne. Les builds mesurés sont très dispersés, aucun ne dépasse une partie sur quarante. Les mesures la placent en difficulté face à Moskov, Bruno, Badang, Kalea et Franco, et à l'aise face à Yve, Gloo, Granger, Clint et Atlas.",
    skills: [
      {
        type: "Passive",
        name: "Air Superiority",
        description:
          "En vol, elle inflige des dégâts supplémentaires selon sa vitesse et marque les ennemis touchés, jusqu'à deux marques. Ses compétences suivantes sur un héros marqué lui rendent de l'énergie, moins si elle touche plusieurs héros coup sur coup.",
      },
      {
        type: "Skill 1",
        name: "Tornado Strike",
        description:
          "Tournoie en blessant les ennemis autour d'elle. Sa recharge est courte, et elle se lance d'elle-même quand Fanny percute un ennemi en vol.",
      },
      {
        type: "Skill 2",
        name: "Steel Cable",
        description:
          "Un câble qui la tire jusqu'au premier obstacle touché. Relançable pendant deux secondes tant qu'elle a de l'énergie, chaque lancer successif coûtant un peu moins : tout son jeu repose sur l'enchaînement des câbles.",
      },
      {
        type: "Ultimate",
        name: "Cut Throat",
        description:
          "Bondit sur un héros ou un monstre ennemi et le frappe ; chaque marque portée par la cible augmente nettement les dégâts.",
      },
    ],
    strengths: [
      "Une mobilité qui ne dépend que de son énergie",
      "Un ultime renforcé par chaque marque",
      "À l'aise face à Yve, Gloo et Granger selon les mesures",
    ],
    weaknesses: [
      "Avant-dernier taux de victoire mesuré de tous les héros",
      "Très faible dans les parties courtes selon les mesures",
      "Une énergie à gérer à chaque câble",
      "En difficulté face à Moskov, Bruno et Badang selon les mesures",
    ],
    strongAgainst: ["yve", "gloo", "granger", "clint", "atlas"],
    weakAgainst: ["moskov", "bruno", "badang", "kalea", "franco"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle, de peu : Blade of the Heptaseas renforce la première attaque de base portée après quelques secondes hors combat, Malefic Roar ajoute de la pénétration physique et Rose Gold Meteor un bouclier quand ses PV tombent bas. Il est associé à l'emblème d'assassin, au talent Lethal Ignition et au sort Retribution.",
        items: ["Blade of the Heptaseas", "Malefic Roar", "Rose Gold Meteor"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Retribution",
      },
      {
        name: "Jungle exécution",
        context:
          "Sky Piercer à la place de Rose Gold Meteor, pour exécuter un héros tombé très bas : à peine moins joué, c'est la version au meilleur taux de victoire mesuré.",
        items: ["Blade of the Heptaseas", "Sky Piercer", "Malefic Roar"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "hanzo",
    summary:
      "Assassin de jungle qui quitte son corps pendant l'ultime : son esprit Hanekage combat à sa place pendant que son corps reste invulnérable, mais perdre Hanekage coûte cher.",
    analysis:
      "Hanzo prépare ses cibles : ses attaques de base et ses compétences posent des charges de Dark Ninjutsu, jusqu'à cinq, et sa compétence 1 ne peut viser qu'une cible qui les porte toutes. Sur un monstre, il le dévore et récupère peu à peu une part de ses PV ; sur un héros, la Tortue ou le Seigneur, il inflige des dégâts physiques, se soigne et récupère une bonne part de la recharge. Sa compétence 2 le fait foncer en laissant devant lui une brume qui blesse plusieurs fois les ennemis, comme des attaques de base, les ralentit et l'accélère. L'ultime envoie Hanekage au combat : l'esprit traverse les obstacles, gagne vitesse de déplacement et vitesse d'attaque et consomme de l'énergie chaque seconde, qu'il regagne avec les éliminations proches et ses attaques sur les héros, la Tortue et le Seigneur, pendant que le corps de Hanzo est invulnérable. Relancer l'ultime ramène l'esprit, qui rend des PV au corps ; si Hanekage est tué, Hanzo est ralenti et révélé six secondes, et la recharge double.\n\n" +
      "Ses chiffres mesurés sont proches de la moyenne à chaque rang, pour un taux de sélection parmi les plus bas du jeu. Il est faible dans les parties de moins de douze minutes, au-dessus de la moyenne entre la douzième et la vingtième, puis revient dans la moyenne. Le patch 2.1.95a a fait dépendre ses soins de son attaque physique, pour réduire l'intérêt des builds à moitié tanks ; ses deux builds les plus joués restent l'un offensif, l'autre avec Thunder Belt et Brute Force Breastplate. Les mesures le placent nettement en difficulté face à Natalia, puis face à Ling, Sun, Aldous et Hirara, et à l'aise face à Diggie, Ixia, Franco, Balmond et Alpha ; ses meilleurs partenaires mesurés sont Angela et Hilda.",
    skills: [
      {
        type: "Passive",
        name: "Ame no Habakiri",
        description:
          "Ses attaques de base et ses compétences posent des charges de Dark Ninjutsu, jusqu'à cinq. Sa compétence 1 ne peut viser qu'une cible qui porte les cinq.",
      },
      {
        type: "Skill 1",
        name: "Ninjutsu: Demon Feast",
        description:
          "Sur un monstre, Hanzo le dévore et récupère peu à peu une part de ses PV. Sur un héros, la Tortue ou le Seigneur, il inflige des dégâts physiques, se soigne et récupère une bonne part de la recharge.",
      },
      {
        type: "Skill 2",
        name: "Ninjutsu: Dark Mist",
        description:
          "Fonce dans la direction visée en laissant une brume qui blesse plusieurs fois les ennemis, comme des attaques de base qui ne peuvent pas être critiques, les ralentit et accélère Hanzo.",
      },
      {
        type: "Ultimate",
        name: "Kinjutsu: Pinnacle Ninja",
        description:
          "Hanekage part au combat, traverse les obstacles et gagne vitesse de déplacement et vitesse d'attaque, en consommant de l'énergie regagnée par les éliminations et les attaques sur les héros, la Tortue et le Seigneur ; le corps de Hanzo est invulnérable. Relancé, l'esprit revient et rend des PV ; s'il est tué, Hanzo est ralenti, révélé, et la recharge double.",
      },
    ],
    strengths: [
      "Un corps invulnérable pendant que Hanekage combat",
      "Une compétence 1 qui frappe et soigne, utilisable sur la Tortue et le Seigneur",
      "Au-dessus de la moyenne entre la douzième et la vingtième minute",
      "À l'aise face à Diggie, Ixia et Franco selon les mesures",
    ],
    weaknesses: [
      "Ralenti, révélé et privé plus longtemps de son ultime si Hanekage est tué",
      "Faible dans les parties de moins de douze minutes",
      "Nettement en difficulté face à Natalia selon les mesures",
    ],
    strongAgainst: ["diggie", "ixia", "franco", "balmond", "alpha"],
    weakAgainst: ["natalia", "ling", "sun", "aldous", "hirara"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle tous rangs confondus, de peu : Sky Piercer apporte attaque, vitesse et une exécution des héros tombés très bas, Golden Staff de la vitesse d'attaque et des attaques qui déclenchent plusieurs fois leurs effets, et Corrosion Scythe des dégâts et un ralentissement sur chaque attaque de base. Il est associé à l'emblème de soutien, au talent War Cry et au sort Retribution.",
        items: ["Sky Piercer", "Golden Staff", "Corrosion Scythe"],
        emblem: "Emblème de soutien",
        talent: "War Cry",
        spell: "Retribution",
      },
      {
        name: "Jungle robuste",
        context:
          "Thunder Belt et Brute Force Breastplate à la place de Sky Piercer et Corrosion Scythe, pour des PV, des résistances et des dégâts bruts toutes les quatre secondes : presque aussi joué, le plus joué en Gloire mythique, pour un taux de victoire mesuré équivalent.",
        items: ["Thunder Belt", "Golden Staff", "Brute Force Breastplate"],
        emblem: "Emblème de soutien",
        talent: "Concussive Blast",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "julian",
    summary:
      "Assassin de jungle sans véritable ultime : après deux compétences différentes, la troisième est renforcée, et chaque compétence rend ses attaques de base magiques pendant deux secondes.",
    analysis:
      "Julian n'a que trois compétences, à la même recharge, et c'est leur ordre qui compte : après en avoir lancé deux différentes, la troisième est renforcée, puis toutes repartent en recharge. Après chaque compétence, ses attaques de base pendant deux secondes infligent des dégâts magiques et attirent la cible vers lui, et chaque compétence qui touche un héros lui donne du vol de vie hybride, cumulable trois fois. Sa compétence 1 lance une faux qui blesse et ralentit les ennemis sur sa trajectoire, et disparaît sur le premier ennemi qui n'est pas un sbire. Sa compétence 2 le fait foncer derrière une épée volante qui blesse les ennemis sur son passage. Sa troisième compétence, Chain, abat des chaînes sur une zone qui, après un court délai, blessent et immobilisent les ennemis.\n\n" +
      "Son taux de victoire mesuré est dans la moyenne, mais dépend très fortement de la durée de partie : très élevé dans les parties de moins de douze minutes, il baisse jusqu'à la quatorzième puis reste un peu sous la moyenne. Il est plus joué aux premiers rangs, sa sélection baissant à chaque rang de l'Épique à la Gloire mythique, et meilleur en Épique qu'en Gloire mythique, où il passe sous la moyenne ; il est rarement banni. Son dernier changement, au patch 1.9.47, a allongé la portée de Chain pour faciliter l'enchaînement compétence 2, Chain, compétence 1. Les mesures le placent à l'aise face à Faramis, Esmeralda, Alice, Phoveus et X.Borg, et légèrement en difficulté face à Guinevere, Minsitthar, Tigreal, Beatrix et Kimmy ; ses meilleurs partenaires mesurés sont Sora et Benedetta.",
    skills: [
      {
        type: "Passive",
        name: "Smith's Legacy",
        description:
          "Après deux compétences différentes, la troisième est renforcée, puis toutes repartent en recharge. Après chaque compétence, ses attaques de base infligent des dégâts magiques et attirent la cible pendant deux secondes ; ses compétences qui touchent un héros lui donnent du vol de vie hybride.",
      },
      {
        type: "Skill 1",
        name: "Scythe",
        description:
          "Une faux volante qui blesse et ralentit les ennemis sur sa trajectoire, et disparaît sur le premier ennemi qui n'est pas un sbire.",
      },
      {
        type: "Skill 2",
        name: "Sword",
        description: "Julian fonce dans la direction visée derrière une épée volante qui blesse les ennemis sur son passage.",
      },
      {
        type: "Ultimate",
        name: "Chain",
        description:
          "Sa troisième compétence, à la place d'un ultime : des chaînes s'abattent sur la zone visée et, après un court délai, blessent et immobilisent les ennemis touchés.",
      },
    ],
    strengths: [
      "Taux de victoire mesuré très élevé dans les parties de moins de douze minutes",
      "Une compétence renforcée après deux compétences différentes",
      "Des attaques de base magiques qui attirent la cible après chaque compétence",
      "Aucun adversaire ne le met nettement en difficulté selon les mesures",
    ],
    weaknesses: [
      "Un peu sous la moyenne après la quatorzième minute",
      "Taux de victoire mesuré sous la moyenne en Gloire mythique",
      "Toutes ses compétences en recharge après la compétence renforcée",
    ],
    strongAgainst: ["faramis", "esmeralda", "alice", "phoveus", "x-borg"],
    weakAgainst: ["guinevere", "minsitthar", "tigreal", "beatrix", "kimmy"],
    builds: [
      {
        name: "Jungle",
        context:
          "De loin le build le plus joué en jungle, dans plus d'un tiers des parties mesurées à cette position : Feather of Heaven ajoute des dégâts magiques à chaque attaque de base, avec vitesse d'attaque et vol de vie, Concentrated Energy accumule de la puissance magique en infligeant des dégâts magiques, et Windtalker fait toucher périodiquement jusqu'à trois ennemis à une attaque de base. Il est associé à l'emblème de mage, au talent Lethal Ignition et au sort Retribution.",
        items: ["Feather of Heaven", "Concentrated Energy", "Windtalker"],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Retribution",
      },
      {
        name: "EXP lane",
        context: "Les trois mêmes objets en EXP lane, avec le sort Inspire : c'est la version la plus jouée à cette position.",
        items: ["Feather of Heaven", "Concentrated Energy", "Windtalker"],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Inspire",
      },
    ],
  },
  {
    slug: "harley",
    summary:
      "Assassin mage à distance qui joue en jungle : des cartes en rafale, un chapeau pour revenir sur ses pas et un anneau de feu qui ajoute à l'explosion une part des dégâts subis par sa cible.",
    analysis:
      "Harley use ses cibles : ses attaques de base, qui infligent des dégâts magiques, et ses compétences réduisent la défense magique de l'ennemi touché et augmentent sa propre vitesse d'attaque, jusqu'à dix fois. Sa compétence 1 lance trois vagues de cartes ; une même cible touchée plus de trois fois subit ensuite des dégâts réduits. Sa compétence 2 le téléporte en laissant un chapeau à son point de départ et l'accélère ; relancée, elle le ramène au chapeau. L'ultime pose un anneau de feu sur un héros ennemi, qui le blesse et le ralentit ; pendant quatre secondes, frapper l'anneau blesse la cible, puis il explose en ajoutant une part des dégâts qu'elle a subis entre-temps.\n\n" +
      "Ses chiffres mesurés sont faibles : taux de victoire sous la moyenne à chaque rang, parmi les plus bas de l'Épique à l'Honneur mythique, alors qu'il est assez joué et surtout banni en Épique et en Légende. Il est meilleur dans les parties courtes, au-dessus de la moyenne avant la quatorzième minute, sous la moyenne après la seizième. Les patchs 2.1.67a et 2.1.88 l'ont affaibli, avec des cartes moins fortes puis une compétence 2 plus longue à recharger et plus coûteuse. Son build le plus joué en jungle a un taux de victoire mesuré correct, mais le même en Mid lane, bien moins joué, est nettement plus faible. Les mesures le placent en difficulté face à Lolita, Sun, Roger, Hilda et Gloo, et à l'aise face à Joy, Alice, Valir, Melissa et Suyou ; ses meilleurs partenaires mesurés sont Zhask et Lylia.",
    skills: [
      {
        type: "Passive",
        name: "Magic Master",
        description:
          "Ses attaques de base infligent des dégâts magiques. Ses attaques et compétences réduisent la défense magique de l'ennemi touché et augmentent sa vitesse d'attaque, jusqu'à dix fois.",
      },
      {
        type: "Skill 1",
        name: "Poker Trick",
        description:
          "Trois vagues de cartes ; une même cible touchée plus de trois fois subit des dégâts réduits sur les cartes suivantes.",
      },
      {
        type: "Skill 2",
        name: "Space Escape",
        description:
          "Téléporte Harley dans la direction voulue en laissant un chapeau à son point de départ, et l'accélère. Relancée, le ramène au chapeau.",
      },
      {
        type: "Ultimate",
        name: "Deadly Magic",
        description:
          "Un anneau de feu sur un héros ennemi, qui le blesse et le ralentit. Pendant quatre secondes, frapper l'anneau blesse la cible ; il explose ensuite en ajoutant une part des dégâts subis entre-temps.",
      },
    ],
    strengths: [
      "Une compétence 2 qui le téléporte et le ramène à son chapeau",
      "Un ultime qui ajoute une part des dégâts subis par sa cible",
      "Au-dessus de la moyenne dans les parties de moins de quatorze minutes",
      "À l'aise face à Joy, Alice et Valir selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Affaibli aux patchs 2.1.67a et 2.1.88",
      "En difficulté face à Lolita, Sun et Roger selon les mesures",
    ],
    strongAgainst: ["joy", "alice", "valir", "melissa", "suyou"],
    weakAgainst: ["lolita", "sun", "roger", "hilda", "gloo"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Concentrated Energy accumule de la puissance magique en infligeant des dégâts magiques, Sky Piercer apporte attaque, vitesse et une exécution des héros tombés très bas, et Brute Force Breastplate des PV, des résistances et de l'attaque cumulée en combat. Il est associé à l'emblème d'assassin, au talent Impure Rage et au sort Retribution.",
        items: ["Concentrated Energy", "Sky Piercer", "Brute Force Breastplate"],
        emblem: "Emblème d'assassin",
        talent: "Impure Rage",
        spell: "Retribution",
      },
      {
        name: "Jungle magique",
        context:
          "Genius Wand, Concentrated Energy et Glowing Wand : moins joué, pour un taux de victoire mesuré un peu plus élevé. Genius Wand réduit la défense magique des héros touchés, Glowing Wand les brûle et réduit leurs soins et boucliers.",
        items: ["Genius Wand", "Concentrated Energy", "Glowing Wand"],
        emblem: "Emblème d'assassin",
        talent: "Impure Rage",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "natalia",
    summary:
      "Assassin qui guette dans les buissons : camouflée, elle surgit derrière sa cible et la réduit au silence, et sa bombe fumigène la met hors de portée des attaques de base.",
    analysis:
      "Natalia attaque depuis les buissons : après une seconde dans un buisson sans subir de dégâts, elle se camoufle et accélère, et sa prochaine attaque de base la téléporte derrière sa cible, la blesse et la réduit brièvement au silence. Ses coups critiques sont moins forts que la normale, ses dégâts sur les monstres plus élevés. Sa compétence 1 la fait foncer en blessant les ennemis sur son passage, et peut être relancée si elle touche. Sa compétence 2 lâche une bombe fumigène qui ralentit les ennemis dans la fumée, pendant que Natalia ne peut plus être touchée par leurs attaques de base. L'ultime lui donne passivement des chances de coup critique ; lancé, il la place aussitôt dans l'état d'Assassin Instinct, sans buisson, avec deux charges dont la recharge baisse quand elle tue des monstres.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne à chaque rang et monte très fortement avec la durée de partie : faible avant la douzième minute, il devient très élevé après la seizième. Elle est peu jouée. Le serveur avancé teste aux patchs 2.2.30 et 2.2.32 une refonte de Natalia. Les mesures la placent nettement à l'aise face à Ling, Hanzo et Xavier, puis face à Nolan et Minsitthar, et nettement en difficulté face à Cyclops, Mathilda et Karina, puis face à Paquito et Saber ; ses meilleurs partenaires mesurés sont Floryn, Khufra et Hylos.",
    skills: [
      {
        type: "Passive",
        name: "Assassin Instinct",
        description:
          "Après une seconde dans un buisson sans subir de dégâts, elle se camoufle et accélère ; sa prochaine attaque de base la téléporte derrière la cible, la blesse et la réduit brièvement au silence. Coups critiques moins forts, dégâts accrus sur les monstres.",
      },
      {
        type: "Skill 1",
        name: "Claw Dash",
        description: "Fonce en blessant les ennemis sur son passage ; peut être relancée dans les cinq secondes si elle touche.",
      },
      {
        type: "Skill 2",
        name: "Smoke Bomb",
        description:
          "Une bombe fumigène qui ralentit les ennemis dans la fumée ; pendant quatre secondes, Natalia ne peut pas être touchée par les attaques de base ennemies.",
      },
      {
        type: "Ultimate",
        name: "The Hunt",
        description:
          "Passif : des chances de coup critique. Actif : la place aussitôt dans l'état d'Assassin Instinct, sans buisson. Deux charges, dont la recharge baisse quand elle tue des monstres.",
      },
    ],
    strengths: [
      "Un camouflage dans les buissons qui la téléporte derrière sa cible",
      "Une compétence 2 qui la protège des attaques de base",
      "Taux de victoire mesuré très élevé après la seizième minute",
      "Nettement à l'aise face à Ling, Hanzo et Xavier selon les mesures",
    ],
    weaknesses: [
      "Faible dans les parties de moins de douze minutes",
      "Des coups critiques moins forts que la normale",
      "Nettement en difficulté face à Cyclops, Mathilda et Karina selon les mesures",
    ],
    strongAgainst: ["ling", "hanzo", "xavier", "nolan", "minsitthar"],
    weakAgainst: ["cyclops", "mathilda", "karina", "paquito", "saber"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Blade of the Heptaseas apporte attaque et PV et renforce l'attaque qui suit cinq secondes sans combat, qui blesse davantage et ralentit, Berserker's Fury des coups critiques qui infligent en plus des dégâts bruts, et Malefic Roar une forte pénétration physique. Il est associé à l'emblème d'assassin, au talent Lethal Ignition et au sort Retribution.",
        items: ["Blade of the Heptaseas", "Berserker's Fury", "Malefic Roar"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Retribution",
      },
      {
        name: "Roam",
        context:
          "Les mêmes objets en roam, avec le sort Execute : mesuré seulement en Gloire mythique, où c'est le build le plus joué à cette position.",
        items: ["Blade of the Heptaseas", "Berserker's Fury", "Malefic Roar"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Execute",
      },
    ],
  },
  {
    slug: "karina",
    summary:
      "Assassin de jungle aux dégâts magiques qui bloque les attaques de base, achève les cibles blessées et relance son ultime à chaque élimination : très faible en début de partie, forte en fin de partie.",
    analysis:
      "Karina finit ses cibles : à chaque troisième attaque consécutive sur un même ennemi, son passif inflige des dégâts bruts selon les PV qu'il a perdus et, sur un héros, réduit la recharge de ses compétences 1 et 2. Sa compétence 1 la plonge jusqu'à trois secondes et demie dans la danse des lames : elle s'accélère, bloque toutes les attaques de base et riposte à chacune ; l'état prend fin dès qu'elle attaque ou lance son ultime, et sa prochaine attaque de base, renforcée, inflige des dégâts magiques critiques et ralentit la cible. Sa compétence 2 la fait tournoyer en blessant les ennemis proches. L'ultime la projette sur un héros ennemi, le blesse, lui pose un Shadow Sigil et laisse derrière lui une ombre ; si la cible meurt dans les cinq secondes, la recharge de l'ultime est aussitôt remise à zéro, et relancé, il la ramène à l'ombre en blessant les ennemis sur le trajet.\n\n" +
      "Son taux de victoire mesuré est dans la moyenne, mais dépend énormément de la durée de partie : très faible avant la douzième minute, il passe au-dessus de la moyenne à partir de la quatorzième minute, nettement après la seizième. Elle est assez jouée et souvent bannie à chaque rang. Le patch 2.2.16 a raccourci la recharge de sa compétence 1 et renforcé l'attaque de base qui suit. Son build le plus joué en jungle associe Sky Piercer, Starlium Scythe et Holy Crystal ; un build bien moins joué, avec Clock of Destiny, Queen's Wings et Concentrated Energy, a un taux de victoire mesuré très élevé. Les mesures la placent nettement à l'aise face à Natalia, puis face à Kimmy, Helcurt, Ling et Lolita, et nettement en difficulté face à Granger et Brody, puis face à Lunox, Clint et Hirara ; ses meilleurs partenaires mesurés sont Joy et Chip.",
    skills: [
      {
        type: "Passive",
        name: "Shadow Combo",
        description:
          "Sa troisième attaque consécutive sur un même ennemi inflige des dégâts bruts selon ses PV perdus ; sur un héros, elle réduit la recharge de ses compétences 1 et 2.",
      },
      {
        type: "Skill 1",
        name: "Dance of Blades",
        description:
          "Jusqu'à trois secondes et demie, Karina s'accélère, bloque toutes les attaques de base et riposte à chacune. En sortant de cet état, sa prochaine attaque de base inflige des dégâts magiques critiques et ralentit la cible.",
      },
      {
        type: "Skill 2",
        name: "Dance of Death",
        description: "Karina tournoie en blessant les ennemis proches.",
      },
      {
        type: "Ultimate",
        name: "Shadow Assault",
        description:
          "Fond sur un héros ennemi, le blesse, lui pose un Shadow Sigil et laisse une ombre derrière lui. Si la cible meurt dans les cinq secondes, la recharge est remise à zéro ; relancé, l'ultime la ramène à l'ombre en blessant les ennemis sur le trajet.",
      },
    ],
    strengths: [
      "Des attaques de base bloquées et renvoyées pendant sa compétence 1",
      "Un ultime remis à zéro à chaque élimination",
      "Nettement au-dessus de la moyenne après la seizième minute",
      "À l'aise face à Natalia, Kimmy et Helcurt selon les mesures",
    ],
    weaknesses: [
      "Très faible dans les parties de moins de douze minutes",
      "Un ultime à longue recharge si la cible survit",
      "Nettement en difficulté face à Granger et Brody selon les mesures",
    ],
    strongAgainst: ["natalia", "kimmy", "helcurt", "ling", "lolita"],
    weakAgainst: ["granger", "brody", "lunox", "clint", "hirara"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle, à chaque rang : Sky Piercer apporte attaque, vitesse et une exécution des héros tombés très bas, Starlium Scythe puissance magique, vol de vie et des dégâts bruts sur l'attaque de base qui suit une compétence, et Holy Crystal maximise la puissance magique. Il est associé à l'emblème de mage, au talent Killing Spree et au sort Retribution.",
        items: ["Sky Piercer", "Starlium Scythe", "Holy Crystal"],
        emblem: "Emblème de mage",
        talent: "Killing Spree",
        spell: "Retribution",
      },
      {
        name: "Jungle robuste",
        context:
          "Clock of Destiny, Queen's Wings et Concentrated Energy, avec l'emblème de soutien : des PV, de la réduction de recharge et du vol de vie. Bien moins joué, mais le meilleur taux de victoire mesuré de ses builds, tous rangs confondus comme en Gloire mythique.",
        items: ["Clock of Destiny", "Queen's Wings", "Concentrated Energy"],
        emblem: "Emblème de soutien",
        talent: "Killing Spree",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "joy",
    summary:
      "Assassin de jungle qui danse en rythme : enchaîner sa compétence 2 sur le tempo double ses dégâts, lui donne un bouclier et charge un ultime qui frappe tout autour d'elle.",
    analysis:
      "Joy se joue au tempo. Son passif inflige des dégâts magiques et l'accélère fortement chaque fois qu'une de ses compétences touche un ennemi autre qu'un sbire, et ses attaques de base infligent des dégâts magiques. Sa compétence 1 invoque un cristal léonin qui blesse et ralentit les ennemis proches. Sa compétence 2 la fait foncer dans la direction visée en blessant les ennemis sur son passage ; toucher un ennemi ou le cristal lui permet de la relancer aussitôt, jusqu'à quatre fois de suite, et chaque lancer en rythme double ses dégâts, lui donne un bouclier et une charge d'énergie de rythme. L'ultime, débloqué par cette énergie, l'accélère, augmente ses défenses et inflige huit pulsations de dégâts autour d'elle en trois secondes, plus fortes à chaque compétence 2 lancée en rythme ; un rythme parfait lui donne du vol de sort, et lancé avec assez d'énergie, il retire ses effets négatifs et la rend insensible aux ralentissements.\n\n" +
      "Ses chiffres mesurés sont dans la moyenne tous rangs confondus, mais irréguliers : dans la moyenne en Épique et en Gloire mythique, parmi les plus bas en Légende et surtout en Mythique, et elle est l'un des héros les moins joués. Son taux de victoire monte avec la durée de partie : sous la moyenne avant la dix-huitième minute, nettement avant la douzième, il la dépasse légèrement ensuite. Le patch 1.9.47 lui a retiré son insensibilité aux contrôles pendant sa compétence 2, pour que ses adversaires puissent l'interrompre, en échange d'un ultime plus facile à débloquer. Ses deux builds les plus joués ont les mêmes objets, Genius Wand, Concentrated Energy et Holy Crystal, dans un ordre différent, et de bons taux de victoire mesurés. Les mesures la placent à l'aise face à Sun, Lolita, X.Borg, Hanabi et Lylia, et en difficulté face à Moskov, Melissa, Fredrinn, Cyclops et Bruno ; ses meilleurs partenaires mesurés sont Leomord, Hayabusa et Nolan.",
    skills: [
      {
        type: "Passive",
        name: "Humph, Joy's Angry!",
        description:
          "Chaque fois qu'une de ses compétences touche un ennemi autre qu'un sbire, Joy inflige des dégâts magiques et s'accélère fortement. Ses attaques de base infligent des dégâts magiques.",
      },
      {
        type: "Skill 1",
        name: "Look, Leonin Crystal!",
        description: "Invoque un cristal léonin qui blesse et ralentit les ennemis proches.",
      },
      {
        type: "Skill 2",
        name: "Meow, Rhythm of Joy!",
        description:
          "Fonce en blessant les ennemis sur son passage ; toucher un ennemi ou le cristal permet de la relancer, jusqu'à quatre fois. En rythme, ses dégâts doublent, elle gagne un bouclier et une charge d'énergie de rythme.",
      },
      {
        type: "Ultimate",
        name: "Ha, Electrifying Beats!",
        description:
          "Débloqué par l'énergie de rythme : Joy s'accélère, gagne des défenses et inflige huit pulsations de dégâts autour d'elle, plus fortes à chaque compétence 2 en rythme. Un rythme parfait donne du vol de sort ; avec assez d'énergie, elle se libère de ses effets négatifs et devient insensible aux ralentissements.",
      },
    ],
    strengths: [
      "Une compétence 2 relançable jusqu'à quatre fois, avec un bouclier en rythme",
      "Une forte accélération à chaque compétence qui touche",
      "Un ultime qui la libère de ses effets négatifs une fois assez chargé",
      "À l'aise face à Sun et Lolita selon les mesures",
    ],
    weaknesses: [
      "Sous la moyenne dans les parties de moins de dix-huit minutes",
      "Parmi les plus faibles en Légende et en Mythique",
      "Une compétence 2 interruptible par les contrôles depuis le patch 1.9.47",
      "En difficulté face à Moskov et Melissa selon les mesures",
    ],
    strongAgainst: ["sun", "lolita", "x-borg", "hanabi", "lylia"],
    weakAgainst: ["moskov", "melissa", "fredrinn", "cyclops", "bruno"],
    builds: [
      {
        name: "Jungle",
        context:
          "Ses deux builds les plus joués en jungle, à chaque rang, ont ces trois objets, dans un ordre ou dans l'autre : Genius Wand réduit la défense magique des héros touchés et ajoute de la pénétration, Concentrated Energy accumule de la puissance magique et donne du vol de vie, et Holy Crystal maximise la puissance magique. Ils sont associés à l'emblème de mage, au talent Temporal Reign et au sort Retribution.",
        items: ["Genius Wand", "Concentrated Energy", "Holy Crystal"],
        emblem: "Emblème de mage",
        talent: "Temporal Reign",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "helcurt",
    summary:
      "Assassin de jungle qui rôde hors de vue : tant que l'ennemi ne le repère pas, il régénère ses PV et accumule des dards, et son ultime plonge l'équipe adverse dans la nuit.",
    analysis:
      "Helcurt chasse sans être vu : tant que l'équipe ennemie ne l'a pas repéré, son passif le garde en état de rôdeur, plus rapide et régénérant ses PV s'il n'inflige pas de dégâts ; une fois repéré, il gagne quatre secondes de vitesse d'attaque et de déplacement. Un héros tué après avoir été touché par Helcurt laisse un brouillard sombre qui explose et se répand, et dans lequel il se dissimule. Sa compétence 1 le fait apparaître sur la zone visée, où il blesse et ralentit fortement les ennemis ; en état de rôdeur, elle terrifie aussi les héros touchés, les révèle brièvement, et se recharge trois fois plus vite. Sa compétence 2 accumule des dards, un toutes les secondes et demie en état de rôdeur ou un à chaque attaque de base, jusqu'à cinq, puis les tire tous d'un coup ; chacun compte comme une attaque de base. L'ultime fait tomber la nuit : pendant trois secondes, la vision de tous les ennemis est réduite et ils ne la partagent plus entre eux, et Helcurt, plus rapide, sort plus facilement de leur champ de vision.\n\n" +
      "Ses chiffres mesurés sont faibles : taux de victoire sous la moyenne à chaque rang, parmi les plus bas en Gloire mythique, alors qu'il est assez souvent banni de l'Épique à l'Honneur mythique. Il est faible dans les parties de moins de quatorze minutes et légèrement au-dessus de la moyenne après la seizième. Son build de jungle le plus joué associe Corrosion Scythe, Blade of the Heptaseas et Demon Hunter Sword ; en roam, où il est aussi joué, son build le plus courant a un taux de victoire mesuré dans la moyenne. Les mesures le placent à l'aise face à X.Borg, Valir, Xavier, Gord et Hanzo, et en difficulté face à Obsidia, Karina, Hilda, Chip et Mathilda ; ses meilleurs partenaires mesurés sont Akai, Hylos et Belerick.",
    skills: [
      {
        type: "Passive",
        name: "Shadow of Styx",
        description:
          "Tant que l'ennemi ne l'a pas repéré, il est plus rapide et régénère ses PV s'il n'inflige pas de dégâts ; repéré, il gagne de la vitesse d'attaque et de déplacement. Un héros tué après avoir été touché laisse un brouillard sombre où Helcurt se dissimule.",
      },
      {
        type: "Skill 1",
        name: "Hidden Terror",
        description:
          "Apparaît sur la zone visée, blesse et ralentit fortement les ennemis. En état de rôdeur, elle terrifie aussi les héros touchés, les révèle brièvement, et se recharge trois fois plus vite.",
      },
      {
        type: "Skill 2",
        name: "Deadly Stinger",
        description:
          "Accumule jusqu'à cinq dards, avec le temps passé hors de vue ou à chaque attaque de base, puis les tire tous d'un coup ; chacun compte comme une attaque de base.",
      },
      {
        type: "Ultimate",
        name: "Dark Night Falls",
        description:
          "Pendant trois secondes, la vision de tous les ennemis est réduite et ils ne la partagent plus ; Helcurt, plus rapide, sort plus facilement de leur champ de vision.",
      },
    ],
    strengths: [
      "Régénère ses PV hors de vue des ennemis",
      "Une compétence 1 qui se recharge trois fois plus vite en état de rôdeur",
      "Un ultime qui réduit la vision de toute l'équipe ennemie",
      "À l'aise face à X.Borg et Valir selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Faible dans les parties de moins de quatorze minutes",
      "En difficulté face à Obsidia et Karina selon les mesures",
    ],
    strongAgainst: ["x-borg", "valir", "xavier", "gord", "hanzo"],
    weakAgainst: ["obsidia", "karina", "hilda", "chip", "mathilda"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle tous rangs confondus et de la Mythique à la Gloire mythique : Corrosion Scythe ralentit la cible à chaque attaque de base, Blade of the Heptaseas renforce et fait ralentir la première attaque après quelques secondes hors combat, et Demon Hunter Sword ajoute des dégâts selon les PV actuels de la cible et rend des PV. Il est associé à l'emblème d'assassin, au talent Lethal Ignition et au sort Retribution.",
        items: ["Corrosion Scythe", "Blade of the Heptaseas", "Demon Hunter Sword"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Retribution",
      },
      {
        name: "Roam",
        context:
          "Blade of the Heptaseas, Hunter Strike et Demon Hunter Sword, avec Petrify : le build le plus joué en roam, à chaque rang, et, avec Retribution, en jungle en Épique et en Légende ; son taux de victoire mesuré en roam est dans la moyenne, sous la moyenne en Gloire mythique.",
        items: ["Blade of the Heptaseas", "Hunter Strike", "Demon Hunter Sword"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Petrify",
      },
    ],
  },
];
