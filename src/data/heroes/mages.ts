import type { HeroAnalysis } from "@/lib/types";

/** Analyses of the mages. Factual data: see the sync. */
export const mages: HeroAnalysis[] = [
  {
    slug: "kagura",
    summary:
      "Mage à deux états : ses compétences changent complètement selon qu'elle tient son ombrelle ou l'a posée.",
    analysis:
      "Kagura a en pratique huit compétences pour trois touches. Chaque sort a une version avec ombrelle et une version sans, et savoir dans quel état on se trouve est l'essentiel du héros. Le combo signature enchaîne l'envoi de l'ombrelle, sa récupération qui étourdit autour d'elle, puis l'ultime pour repousser.\n\nElle est aussi l'un des rares mages capables de se sortir seule d'un mauvais positionnement, puisque sa compétence 2 la libère de tous ses effets négatifs en la faisant bondir. En contrepartie, une erreur d'état la laisse sans mobilité au milieu de l'équipe adverse.",
    skills: [
      {
        type: "Passive",
        name: "Yin Yang Gathering",
        description:
          "Quand elle récupère son ombrelle, Kagura gagne un bouclier, étourdit brièvement les ennemis proches et les ralentit. L'effet a un court temps de recharge.",
      },
      {
        type: "Skill 1",
        name: "Seimei Umbrella Open",
        description:
          "Envoie l'ombrelle à un endroit, en blessant et ralentissant les ennemis sur son trajet. L'ombrelle revient seule si Kagura s'en éloigne trop.",
      },
      {
        type: "Skill 2",
        name: "Rasho Umbrella Flee",
        description:
          "Retire tous ses effets négatifs et bondit dans une direction, en laissant l'ombrelle derrière elle.",
      },
      {
        type: "Ultimate",
        name: "Yin Yang Overturn",
        description:
          "Libère le pouvoir de l'ombrelle : blesse les ennemis proches, les repousse et les ralentit.",
      },
    ],
    strengths: [
      "Dégâts de zone très élevés en milieu de partie",
      "Mobilité défensive rare pour un mage",
      "Contrôle de zone permanent autour de l'ombrelle",
    ],
    weaknesses: [
      "Gestion d'état exigeante, punitive à l'erreur",
      "Coût en mana élevé avant le premier objet",
      "Sans ombrelle à proximité, elle est immobile",
    ],
    strongAgainst: ["layla", "miya", "balmond", "alucard"],
    weakAgainst: ["gusion", "natalia", "helcurt", "hayabusa"],
    builds: [
      {
        name: "Mid lane explosif",
        context:
          "Le build standard : pénétration magique pour conserver des dégâts face aux premiers objets défensifs.",
        items: [
          "Arcane Boots",
          "Winter Crown",
          "Enchanted Talisman",
          "Glowing Wand",
          "Concentrated Energy",
          "Divine Glaive",
        ],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "pharsa",
    summary:
      "Mage d'artillerie : son ultime frappe à travers la carte, sans jamais entrer dans le combat.",
    analysis:
      "Pharsa joue sur la portée. Son ultime est un bombardement canalisé couvrant une zone énorme à longue distance, ce qui lui permet de participer à un combat qu'elle ne voit qu'à peine. Bien placé, ce sort seul peut décider d'un affrontement autour du Seigneur.\n\nSa compétence 1 marque les ennemis touchés, que sa prochaine attaque ou compétence étourdit ; sa compétence 2, une décharge en ligne, fait l'essentiel de ses dégâts entre deux ultimes. Elle n'a aucun déplacement propre. Le point faible est évident : pendant l'ultime elle est immobile et sans défense, et n'importe quel assassin qui la trouve la tue.",
    skills: [
      {
        type: "Passive",
        name: "Spiritual Unity",
        description:
          "À intervalle régulier, Verri passe en chasse : la prochaine attaque de Pharsa sur un héros ennemi inflige des dégâts magiques supplémentaires selon ses PV et le ralentit.",
      },
      {
        type: "Skill 1",
        name: "Curse of Crow",
        description:
          "Une explosion magique sur une zone, qui marque les ennemis touchés. Toucher une cible marquée avec une attaque ou une compétence l'étourdit.",
      },
      {
        type: "Skill 2",
        name: "Energy Impact",
        description:
          "Libère une décharge d'énergie magique en ligne droite.",
      },
      {
        type: "Ultimate",
        name: "Feathered Air Strike",
        description:
          "S'envole quelques secondes et bombarde la zone choisie, jusqu'à quatre fois pendant le vol.",
      },
    ],
    strengths: [
      "Portée d'ultime parmi les plus grandes du jeu",
      "Participe aux combats sans s'exposer",
      "Repositionnement libre grâce à la forme volante",
    ],
    weaknesses: [
      "Immobile et sans défense pendant la canalisation",
      "Aucun contrôle fiable en cas d'engagement sur elle",
      "Dépend beaucoup de la vision de son équipe",
    ],
    strongAgainst: ["balmond", "hylos", "belerick", "uranus"],
    weakAgainst: ["ling", "fanny", "gusion", "hayabusa", "natalia"],
    builds: [
      {
        name: "Mid lane artillerie",
        context:
          "Portée et dégâts bruts, avec un objet défensif tardif pour survivre à une plongée.",
        items: [
          "Arcane Boots",
          "Enchanted Talisman",
          "Glowing Wand",
          "Concentrated Energy",
          "Divine Glaive",
          "Winter Crown",
        ],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "cecilion",
    summary:
      "Mage à cumul : il accumule du sang toute la partie et devient une menace de zone impossible à ignorer en fin de partie.",
    analysis:
      "Cecilion est un pari sur la durée. Chaque compétence lancée ajoute une charge permanente qui augmente ses dégâts et sa mana maximale — un Cecilion qui a farmé tranquillement pendant quinze minutes n'a plus rien à voir avec celui du début.\n\nEn contrepartie, il est extrêmement fragile avant d'avoir cumulé, et ses compétences ont une zone large mais lente. Face à une équipe qui l'attaque tôt et souvent, il n'atteint jamais son palier. C'est le héros type où le résultat dépend du rythme de la partie plus que du duel.",
    skills: [
      {
        type: "Passive",
        name: "Overflowing",
        description:
          "Chaque compétence touchant un ennemi accumule des charges permanentes qui augmentent ses dégâts et sa mana maximale.",
      },
      {
        type: "Skill 1",
        name: "Bat Impact",
        description:
          "Libère une vague de chauves-souris dans une direction, infligeant des dégâts de zone.",
      },
      {
        type: "Skill 2",
        name: "Sanguine Claws",
        description:
          "Fait surgir des griffes qui immobilisent brièvement les ennemis dans la zone.",
      },
      {
        type: "Ultimate",
        name: "Bats Feast",
        description:
          "Gagne de la vitesse et l'immunité aux ralentissements, et tire des dizaines de traits de sang sur les ennemis proches, qui les ralentissent et le soignent à chaque touche.",
      },
    ],
    strengths: [
      "Dégâts de zone illimités en fin de partie",
      "Excellent contrôle de vague et poussée de lane",
      "Un des meilleurs mages pour tenir un objectif",
    ],
    weaknesses: [
      "Très fragile et sans mobilité",
      "Dépend entièrement de son cumul précoce",
      "Cible prioritaire de tous les assassins",
    ],
    strongAgainst: ["balmond", "hylos", "belerick", "sun", "uranus"],
    weakAgainst: ["ling", "fanny", "gusion", "lancelot", "natalia"],
    builds: [
      {
        name: "Mid lane cumul",
        context:
          "Mana et recharge d'abord pour cumuler vite, dégâts ensuite. Enchanted Talisman n'est pas optionnel.",
        items: [
          "Arcane Boots",
          "Enchanted Talisman",
          "Glowing Wand",
          "Winter Crown",
          "Concentrated Energy",
          "Divine Glaive",
        ],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "novaria",
    summary:
      "Mage de harcèlement à distance, dont l'ultime agrandit la silhouette des cibles pour rendre ses tirs plus faciles à placer.",
    analysis:
      "Novaria se joue de loin. Sa compétence 1 pose une sphère qui blesse et ralentit autour d'elle avant d'exploser ; sa compétence 2 fait revenir une sphère vers elle en lui donnant de la vitesse et la capacité de traverser les murs, puis la relance vers un héros, avec des dégâts qui augmentent avec la distance parcourue. Ses sphères révèlent les ennemis proches, et son ultime agrandit la zone d'impact des héros touchés tout en dévoilant leurs alentours : c'est ce qui rend ses tirs lointains fiables.\n\n" +
      "Elle n'a aucun étourdissement ni immobilisation, seulement des ralentissements. Son taux de victoire mesuré reste sous la moyenne à tous les rangs, mais progresse avec la durée de la partie et passe au-dessus de cinquante pour cent après la dix-huitième minute. Les mesures la placent nettement en difficulté face à Natalia, puis face à Zilong, Aldous, Ling et Estes.",
    skills: [
      {
        type: "Passive",
        name: "Star Trail",
        description:
          "Les sphères qu'elle invoque ralentissent en continu les ennemis proches et les rendent visibles. Chaque sphère posée est donc aussi une source de vision.",
      },
      {
        type: "Skill 1",
        name: "Astral Meteor",
        description:
          "Pose une sphère qui blesse plusieurs fois les ennemis autour d'elle, puis explose et renforce nettement son ralentissement. Sert à tenir une zone ou à préparer un tir de la compétence 2.",
      },
      {
        type: "Skill 2",
        name: "Astral Recall",
        description:
          "Fait apparaître une sphère au loin et la ramène vers elle, en gagnant de la vitesse et en traversant le décor. Elle peut ensuite la relancer : la sphère explose sur le premier héros touché, d'autant plus fort qu'elle a parcouru de distance.",
      },
      {
        type: "Ultimate",
        name: "Astral Echo",
        description:
          "Une vague qui ralentit brièvement les héros touchés et les marque quelques secondes : leur zone d'impact devient bien plus grande et leurs alentours sont révélés. À lancer juste avant les tirs lointains.",
      },
    ],
    strengths: [
      "Dégâts qui augmentent avec la distance du tir",
      "Vision sur les ennemis proches de ses sphères",
      "Traverse les murs pendant la compétence 2",
      "Taux de victoire mesuré en hausse dans les parties longues",
    ],
    weaknesses: [
      "Aucun étourdissement ni immobilisation, seulement des ralentissements",
      "Taux de victoire mesuré sous la moyenne à tous les rangs",
      "Plus faible dans les parties courtes selon les mesures",
      "Nettement en difficulté face à Natalia",
    ],
    strongAgainst: ["diggie", "luo-yi", "valir", "bane", "atlas"],
    weakAgainst: ["natalia", "zilong", "aldous", "ling", "estes"],
    builds: [
      {
        name: "Harcèlement",
        context:
          "Le build le plus joué : Lightning Truncheon ajoute un écho de dégâts à ses compétences, Glowing Wand une brûlure qui réduit aussi les soins, et Wishing Lantern des dégâts sur les PV actuels de la cible à force de la toucher.",
        items: ["Lightning Truncheon", "Glowing Wand", "Wishing Lantern"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "eudora",
    summary:
      "Mage d'explosion : chaque compétence électrise la cible et renforce la suivante, jusqu'à un étourdissement de zone.",
    analysis:
      "Eudora fonctionne par enchaînement. Chacune de ses compétences électrise les cibles touchées, et la compétence suivante gagne un effet contre une cible électrisée : la compétence 1 crée une chaîne qui l'accélère et peut réduire sa recharge de moitié, la compétence 2 passe d'un étourdissement sur une cible à un étourdissement de zone, et l'ultime déclenche une explosion supplémentaire autour de chaque cible électrisée. Le bon ordre transforme une rotation de compétences en élimination et en contrôle groupé.\n\n" +
      "Sans électrisation posée, ses compétences perdent leurs effets supplémentaires : une première compétence ratée casse l'enchaînement. Son taux de victoire mesuré est plus haut dans les parties courtes et redescend vers la moyenne au-delà de dix-huit minutes. Le patch 2.1.88 la range parmi les héros renforcés, sans que le wiki ne détaille la modification. Les mesures la placent en difficulté face à Atlas, Masha, Barats et Leomord.",
    skills: [
      {
        type: "Passive",
        name: "Superconductor",
        description:
          "Ses compétences électrisent quelques secondes les héros et monstres touchés, et chacune de ses compétences gagne un effet supplémentaire contre une cible électrisée. Tout son jeu tient dans l'ordre de lancement.",
      },
      {
        type: "Skill 1",
        name: "Forked Lightning",
        description:
          "Un éclair en éventail, renforcé contre les sbires. Sur une cible électrisée, il crée une chaîne qui l'accélère un instant et inflige des dégâts continus ; si la chaîne tient jusqu'au bout, la recharge est réduite de moitié.",
      },
      {
        type: "Skill 2",
        name: "Ball Lightning",
        description:
          "Un orbe qui réduit la défense magique de la cible et l'étourdit. Sur une cible électrisée, l'effet s'étend à tous les ennemis autour d'elle : c'est son contrôle de groupe.",
      },
      {
        type: "Ultimate",
        name: "Thunder’s Wrath",
        description:
          "La foudre frappe une zone, plus fort au centre qu'en périphérie. Chaque cible électrisée touchée déclenche une seconde explosion autour d'elle après un court délai.",
      },
    ],
    strengths: [
      "Étourdissement de zone quand la cible est électrisée",
      "Recharge de la compétence 1 réduite de moitié quand la chaîne tient",
      "Un ultime qui explose une seconde fois autour des cibles électrisées",
      "Taux de victoire mesuré élevé dans les parties courtes",
    ],
    weaknesses: [
      "Une première compétence ratée prive les suivantes de leurs effets",
      "Taux de victoire mesuré qui redescend vers la moyenne dans les parties longues",
      "En difficulté face à Atlas, Masha et Barats selon les mesures",
    ],
    strongAgainst: ["zilong", "irithel", "natalia", "floryn"],
    weakAgainst: ["atlas", "masha", "barats", "leomord"],
    builds: [
      {
        name: "Explosion",
        context:
          "Le build le plus joué, très loin devant les autres : Genius Wand réduit la défense magique des cibles, Sky Piercer achève les héros à très bas PV, Lightning Truncheon ajoute un écho de dégâts. L'emblème d'assassin est le choix de la grande majorité des joueurs qui la prennent.",
        items: ["Genius Wand", "Sky Piercer", "Lightning Truncheon"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Flicker",
      },
      {
        name: "Pénétration et brûlure",
        context:
          "Glowing Wand et Divine Glaive à la place de Sky Piercer et Lightning Truncheon : bien moins joué, avec un taux de victoire mesuré équivalent. Utile contre des cibles résistantes à la magie ou qui se soignent.",
        items: ["Genius Wand", "Glowing Wand", "Divine Glaive"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "zetian",
    summary:
      "Mage dont l'ultime blesse et étourdit tous les héros adverses, où qu'ils soient sur la carte.",
    analysis:
      "Zetian combine harcèlement et présence globale. Sa compétence 1 lance une vague qui en relance une autre à chaque touche, jusqu'à trois, et elle peut se déplacer et lancer d'autres compétences pendant ce temps ; sa compétence 2 installe un esprit qui ralentit, réduit la défense magique et peut être redirigé. Son ultime accélère toute son équipe, blesse et étourdit brièvement chaque héros ennemi et révèle leur position : il pèse sur un combat même lancé de l'autre côté de la carte. Son passif la protège aussi, à intervalle long, en repoussant et en étourdissant les héros qui s'approchent d'elle.\n\n" +
      "Son rendement mesuré est régulier plutôt que spectaculaire : taux de victoire proche de la moyenne, sans écart marqué selon la durée de partie, et taux de bannissement en léger recul sur trente jours. Le vol de vie de son passif ne se charge qu'en touchant des héros avec ses deux premières compétences. Les mesures la placent en difficulté face à Valentina, Floryn, Mathilda, Uranus et Gloo.",
    skills: [
      {
        type: "Passive",
        name: "Celestial Armament",
        description:
          "Toucher des héros avec ses compétences 1 et 2 lui donne un vol de vie qui se cumule. À intervalle long, une protection repousse et étourdit les héros qui s'approchent d'elle et lui accorde un bouclier.",
      },
      {
        type: "Skill 1",
        name: "Phoenix Strike",
        description:
          "Une vague qui, si elle touche, en déclenche une autre, jusqu'à trois ; la dernière est plus large et attire légèrement. Elle peut se déplacer et utiliser ses autres compétences pendant la séquence.",
      },
      {
        type: "Skill 2",
        name: "Phoenix Descent",
        description:
          "Invoque un esprit qui ralentit la zone, blesse en continu et réduit la défense magique des ennemis présents. Relancée, elle l'envoie charger vers un autre point, avec un nouveau ralentissement à l'arrivée.",
      },
      {
        type: "Ultimate",
        name: "Fury of the Phoenix",
        description:
          "Accélère tous les héros alliés, blesse et étourdit brièvement tous les héros adverses et les révèle, sans limite de distance. Elle peut lancer ses autres compétences pendant la canalisation.",
      },
    ],
    strengths: [
      "Un ultime global qui étourdit chaque héros adverse",
      "Révèle toute l'équipe ennemie au lancement de l'ultime",
      "Une protection automatique contre un assaillant grâce au passif",
      "Peut se déplacer pendant sa compétence 1",
    ],
    weaknesses: [
      "Une protection du passif disponible seulement toutes les deux minutes",
      "Un vol de vie qui dépend de compétences qui touchent des héros",
      "En difficulté face à Valentina, Floryn et Mathilda selon les mesures",
    ],
    strongAgainst: ["lolita", "natalia", "tigreal", "helcurt"],
    weakAgainst: ["valentina", "floryn", "mathilda", "uranus", "gloo"],
    builds: [
      {
        name: "Brûlure et écho",
        context:
          "Le build le plus joué : Glowing Wand pour la brûlure et la réduction de soins, Lightning Truncheon pour l'écho de dégâts, Divine Glaive pour la pénétration magique.",
        items: ["Glowing Wand", "Lightning Truncheon", "Divine Glaive"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
      {
        name: "Recharge d'ultime",
        context:
          "Fleeting Time à la place de Divine Glaive réduit la recharge de l'ultime à chaque élimination ou assistance, pour relancer plus souvent son étourdissement global. Deuxième build le plus joué, avec un taux de victoire mesuré proche du premier.",
        items: ["Glowing Wand", "Fleeting Time", "Lightning Truncheon"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "vexana",
    summary:
      "Mage de contrôle qui invoque un gardien combattant, bien plus efficace, selon les mesures, dans les parties courtes que dans les longues.",
    analysis:
      "Vexana harcèle à distance et contrôle à l'impact. Sa compétence 1 est un projectile qui s'arrête sur le premier héros touché, l'effraie et le repousse avant d'exploser sur ses voisins ; sa compétence 2 frappe une zone après un court délai. Son ultime projette en l'air les ennemis à l'arrivée d'un gardien qui combat ensuite à ses côtés pendant plusieurs secondes et frappe de larges zones. Son passif maudit les cibles touchées, qui explosent sur leurs alliés si elles meurent.\n\n" +
      "Les mesures la situent dans la moyenne tous rangs confondus, mais avec une pente nette : taux de victoire élevé dans les parties courtes, sous cinquante pour cent au-delà de la seizième minute. Sa compétence 2 à retardement laisse à la cible le temps de sortir de la zone. Elle est en difficulté face à Alice, X.Borg, Marcel, Natalia et Benedetta.",
    skills: [
      {
        type: "Passive",
        name: "Nether Touch",
        description:
          "Vexana et son gardien maudissent les ennemis touchés pendant quelques secondes. Une cible maudite qui meurt explose et blesse ses alliés proches : utile quand les adversaires combattent groupés.",
      },
      {
        type: "Skill 1",
        name: "Deathly Grasp",
        description:
          "Un projectile qui blesse sur son trajet et s'arrête sur le premier héros touché : celui-ci est effrayé et repoussé, puis l'explosion effraie aussi les ennemis proches. Son principal outil pour interrompre un engagement.",
      },
      {
        type: "Skill 2",
        name: "Cursed Blast",
        description:
          "Marque une zone qui est frappée après un court délai. Des dégâts simples, à placer sur une cible déjà contrôlée, par exemple juste après la compétence 1.",
      },
      {
        type: "Ultimate",
        name: "Eternal Guard",
        description:
          "Invoque un gardien qui projette en l'air les ennemis à son arrivée, puis combat à ses côtés pendant plusieurs secondes en frappant de larges zones.",
      },
    ],
    strengths: [
      "Deux contrôles : peur à la compétence 1, projection à l'ultime",
      "Un gardien qui combat à ses côtés pendant plusieurs secondes",
      "Dégâts de zone sur les groupes serrés",
      "Taux de victoire mesuré élevé dans les parties courtes",
    ],
    weaknesses: [
      "Taux de victoire mesuré en baisse dans les parties longues",
      "Une compétence 2 à retardement, facile à anticiper",
      "Un projectile de compétence 1 arrêté par le premier héros qu'il rencontre",
      "En difficulté face à Alice, X.Borg et Marcel selon les mesures",
    ],
    strongAgainst: ["gloo", "zhask", "chip", "sun"],
    weakAgainst: ["alice", "x-borg", "marcel", "natalia", "benedetta"],
    builds: [
      {
        name: "Brûlure et écho",
        context:
          "Le build le plus joué : Glowing Wand pour la brûlure et la réduction de soins, Lightning Truncheon pour l'écho de dégâts, Divine Glaive pour la pénétration magique.",
        items: ["Glowing Wand", "Lightning Truncheon", "Divine Glaive"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
      {
        name: "Réduction de défense",
        context:
          "Deuxième build le plus joué : Genius Wand en premier pour réduire la défense magique des héros touchés, avec l'emblème d'assassin. Taux de victoire mesuré légèrement inférieur au premier.",
        items: ["Genius Wand", "Glowing Wand", "Lightning Truncheon"],
        emblem: "Emblème d'assassin",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "nana",
    summary:
      "Mage de harcèlement qui neutralise une cible en la transformant, et survit une fois à un coup fatal.",
    analysis:
      "Nana use ses adversaires de loin avec un boomerang qui touche à l'aller et au retour. Sa compétence 2 lance Molina sur une zone : les héros touchés sont transformés un court instant, ralentis et fragilisés face aux dégâts magiques ; si elle ne touche personne, Molina reste au sol et poursuit le premier héros qui s'approche. L'ultime frappe une zone trois fois et étourdit les ennemis touchés plusieurs fois de suite. Son passif lui accorde, une fois toutes les deux minutes et demie, une transformation invulnérable au moment où elle devrait mourir.\n\n" +
      "Ses chiffres mesurés sont faibles : taux de victoire sous la moyenne à tous les rangs, plus bas encore en Gloire mythique, sans vraie amélioration dans les parties longues. Pendant la transformation de son passif, elle ne peut lancer aucune compétence, et une Molina tombée à côté choisit elle-même sa cible parmi les héros qui s'approchent. Les écarts de contres restent modestes ; les plus nets la placent en difficulté face à Gloo, puis face à Akai et Hylos.",
    skills: [
      {
        type: "Passive",
        name: "Molina's Gift",
        description:
          "Face à un coup fatal, elle se débarrasse des effets négatifs et se transforme : invulnérable, plus rapide, elle récupère un peu de PV mais ne peut lancer aucune compétence. L'effet a une longue recharge.",
      },
      {
        type: "Skill 1",
        name: "Magic Boomerang",
        description:
          "Un boomerang qui touche à l'aller comme au retour. Ses dégâts baissent pour chaque ennemi supplémentaire traversé : il vaut mieux viser une cible isolée.",
      },
      {
        type: "Skill 2",
        name: "Molina Smooch",
        description:
          "Lance Molina sur une zone : les héros touchés sont transformés un court instant, ralentis, privés d'attaques et de compétences, et leur défense magique est réduite. Si elle ne touche aucun héros, Molina reste au sol et poursuit le premier qui s'approche.",
      },
      {
        type: "Ultimate",
        name: "Molina Blitz",
        description:
          "Molina frappe une zone trois fois de suite, en ralentissant à chaque impact. Un ennemi touché par des impacts consécutifs est étourdi.",
      },
    ],
    strengths: [
      "Une transformation qui neutralise un héros adverse",
      "Survit une fois à un coup fatal grâce au passif",
      "Réduction de défense magique sur la cible de Molina",
      "Étourdissement de zone à l'ultime sur les cibles qui y restent",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à tous les rangs",
      "Aucune compétence utilisable pendant la transformation du passif",
      "Molina poursuit le héros le plus proche, pas celui qu'on choisit",
      "En difficulté face à Gloo selon les mesures",
    ],
    strongAgainst: ["odette", "lolita", "estes", "alucard"],
    weakAgainst: ["gloo", "akai", "hylos"],
    builds: [
      {
        name: "Brûlure et pénétration",
        context:
          "Le build le plus joué, de loin : Glowing Wand et Divine Glaive pour la brûlure et la pénétration magique, puis Wishing Lantern pour des dégâts sur les PV actuels de la cible à force de la toucher. Il est associé au sort Flameshot plutôt qu'à Flicker.",
        items: ["Glowing Wand", "Divine Glaive", "Wishing Lantern"],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Flameshot",
      },
    ],
  },
  {
    slug: "valir",
    summary:
      "Mage de contrôle qui repousse et étourdit à répétition, et dont les boules de feu se rechargent à chaque héros touché.",
    analysis:
      "Valir enchaîne les contrôles plus qu'il n'explose ses cibles. Chaque compétence qui touche pose une brûlure sur la cible ; à trois brûlures, le feu explose et l'étourdit, au plus une fois toutes les sept secondes sur une même cible. Sa compétence 1 tient sur deux charges et en récupère une aussitôt qu'elle touche un héros, ce qui permet de la relancer presque sans pause tant qu'il vise juste ; sa compétence 2 repousse les ennemis jusqu'au bout de son jet de flammes. L'ultime le libère de ses effets négatifs, l'accélère et renforce ses deux compétences quelques secondes : portée accrue pour la boule de feu, mur de flammes qui ralentit pour la compétence 2.\n\n" +
      "Ses chiffres mesurés sont réguliers : taux de victoire au-dessus de la moyenne à chaque rang, bannissement faible. Il est le plus efficace dans les parties courtes, et son avantage se réduit à mesure que la partie s'allonge. En Mid lane, un même build domine nettement les autres. Les mesures le placent en difficulté face à Rafaela, Helcurt, Kaja, Mathilda et Natalia, et à l'aise face à Fredrinn, Alice, Balmond et Leomord.",
    skills: [
      {
        type: "Passive",
        name: "Ashing",
        description:
          "Chaque compétence qui touche pose une brûlure qui inflige des dégâts selon les PV de la cible. À trois brûlures, le feu explose et étourdit, au plus une fois toutes les sept secondes sur une même cible.",
      },
      {
        type: "Skill 1",
        name: "Burst Fireball",
        description:
          "Une boule de feu qui explose sur la première cible et la ralentit, puis les flammes au sol explosent à leur tour. Deux charges ; toucher un héros ou un monstre légendaire en rend une aussitôt, toucher un sbire accélère la suivante.",
      },
      {
        type: "Skill 2",
        name: "Searing Torrent",
        description:
          "Un jet de flammes qui repousse les ennemis jusqu'au bout de sa course : l'outil pour écarter un assaillant. Sous l'ultime, il laisse un mur de flammes qui blesse et ralentit.",
      },
      {
        type: "Ultimate",
        name: "Vengeance Flame",
        description:
          "Retire tous ses effets négatifs, l'accélère brièvement et renforce ses deux compétences pendant quelques secondes. À garder pour se libérer d'un effet négatif autant que pour attaquer.",
      },
    ],
    strengths: [
      "Des contrôles répétés : repoussement, ralentissements et étourdissement",
      "Des boules de feu relancées presque sans pause quand elles touchent",
      "Un ultime qui le libère de ses effets négatifs",
      "Taux de victoire mesuré au-dessus de la moyenne à chaque rang",
    ],
    weaknesses: [
      "Un avantage mesuré qui se réduit dans les parties longues",
      "Un étourdissement limité sur une même cible",
      "En difficulté face à Rafaela, Helcurt et Kaja selon les mesures",
    ],
    strongAgainst: ["fredrinn", "alice", "balmond", "leomord", "hylos"],
    weakAgainst: ["rafaela", "helcurt", "kaja", "mathilda", "natalia"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane, et de loin : Glowing Wand brûle les cibles et réduit leurs soins et boucliers, Ice Queen Wand ajoute un ralentissement à chaque compétence qui touche et du vol de vie des sorts, et Wishing Lantern punit les cibles à beaucoup de PV. Il est associé à l'emblème commun et aux talents Festival of Blood et Impure Rage.",
        items: ["Glowing Wand", "Ice Queen Wand", "Wishing Lantern"],
        emblem: "All",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "xavier",
    summary:
      "Mage de Mid lane qui fait rebondir ses tirs sur sa barrière mystique, et dont la transcendance raccourcit fortement toutes ses recharges.",
    analysis:
      "Xavier enchaîne ses compétences pour entrer en transcendance. Chaque compétence qui touche un héros l'accélère un instant et lui donne une charge ; à trois charges, sa compétence suivante déclenche la transcendance, qui réduit nettement les recharges de ses compétences 1 et 2 et très fortement celle de son ultime, et que chaque compétence qui touche prolonge. Sa compétence 1 tire une balle mystique qui traverse les ennemis et porte plus loin à chaque ennemi ou barrière touchés. Sa compétence 2 dresse une barrière qui ralentit les ennemis qui la touchent et accélère les alliés ; touchée par ses autres compétences, elle s'étend en un champ qui blesse et immobilise les ennemis à l'intérieur. L'ultime est un long rayon qui blesse tous les ennemis traversés et le fait entrer directement en transcendance.\n\n" +
      "Il est très joué, parmi les dix héros les plus sélectionnés, et son taux de victoire mesuré est au-dessus de la moyenne. Les deux montent avec le rang : sous la moyenne en Épique, il compte en Gloire mythique parmi les vingt meilleurs taux de victoire et y est le troisième héros le plus sélectionné. Il est surtout fort tôt, avec un taux de victoire très élevé dans les parties de moins de douze minutes. Le patch 2.2.23 l'a renforcé : la vitesse donnée par son passif est plus forte et décroît plus lentement, et les dégâts de sa compétence 2 passent tous sur le champ, qui frappe deux fois plus fort. Les mesures le placent nettement en difficulté face à Natalia, puis face à Lolita, Helcurt, Aldous et Angela ; ses meilleurs partenaires mesurés sont Zhuxin et Valentina.",
    skills: [
      {
        type: "Passive",
        name: "Transcendence",
        description:
          "Chaque compétence qui touche un héros l'accélère un instant et lui donne une charge. À trois charges, sa compétence suivante déclenche la transcendance : recharges des compétences 1 et 2 nettement réduites, celle de l'ultime très fortement, pendant cinq secondes prolongées à chaque compétence qui touche.",
      },
      {
        type: "Skill 1",
        name: "Infinite Extension",
        description:
          "Une balle mystique qui traverse et blesse les ennemis ; sa portée augmente chaque fois qu'elle touche un ennemi ou sa barrière, jusqu'à cinq fois.",
      },
      {
        type: "Skill 2",
        name: "Mystic Field",
        description:
          "Une barrière de cinq secondes qui ralentit les ennemis qui la touchent et accélère les alliés. Touchée par ses autres compétences, elle s'étend en un champ qui blesse et immobilise les ennemis à l'intérieur.",
      },
      {
        type: "Ultimate",
        name: "Dawning Light",
        description:
          "Un long rayon qui blesse tous les ennemis sur sa trajectoire ; le lancer le fait entrer directement en transcendance et en relance la durée.",
      },
    ],
    strengths: [
      "Des recharges très courtes en transcendance",
      "Une barrière qui ralentit, puis un champ qui immobilise",
      "Troisième héros le plus sélectionné en Gloire mythique",
      "Taux de victoire mesuré très élevé dans les parties courtes",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne en Épique",
      "Un champ qui demande de toucher la barrière avec ses autres compétences",
      "Nettement en difficulté face à Natalia selon les mesures",
    ],
    strongAgainst: ["belerick", "atlas", "barats", "uranus", "gloo"],
    weakAgainst: ["natalia", "lolita", "helcurt", "aldous", "angela"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane : Enchanted Talisman apporte réduction de recharge et régénération de mana, Glowing Wand brûle les cibles et réduit leurs soins et boucliers, et Lightning Truncheon fait résonner une compétence toutes les six secondes en dégâts de zone. Il est associé à l'emblème de mage, au talent Impure Rage et au sort Flicker, avec un taux de victoire mesuré très élevé.",
        items: ["Enchanted Talisman", "Glowing Wand", "Lightning Truncheon"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
      {
        name: "Mid lane pénétration",
        context:
          "Genius Wand réduit la résistance magique des cibles et Sky Piercer exécute un héros tombé très bas, avec l'emblème d'assassin : le deuxième build le plus joué, pour un taux de victoire mesuré nettement plus bas.",
        items: ["Genius Wand", "Sky Piercer", "Lightning Truncheon"],
        emblem: "Emblème d'assassin",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "aurora",
    summary:
      "Mage de glace qui gèle les ennemis par zones, d'autant plus longtemps qu'elle a de puissance magique, et qui survit une fois à un coup fatal.",
    analysis:
      "Aurora contrôle par zones. Sa compétence 1, à recharge courte, fait tomber une météorite qui blesse et ralentit, suivie de grêlons. Sa compétence 2 souffle en éventail puis crée au bout une zone gelée qui blesse et gèle les ennemis, plus longtemps à mesure que sa puissance magique augmente. L'ultime trace un chemin de givre qui ralentit très fortement, puis grandit en un glacier qui éclate, blesse tous les ennemis de la zone et les gèle, là encore plus longtemps avec sa puissance magique. Son passif la sauve une fois toutes les deux minutes et demie : un coup fatal la gèle, invulnérable, le temps de récupérer une partie de ses PV. Ses gels touchent aussi les tourelles.\n\n" +
      "Ses chiffres mesurés sont sous la moyenne à chaque rang, sans grand écart selon la durée de partie. Elle est surtout jouée aux premiers rangs, et de moins en moins à mesure qu'on monte, pour un bannissement presque nul. Le patch 2.1.88 a réduit les recharges de ses compétences 1 et 2 en début et milieu de partie. Les mesures la placent nettement à l'aise face à Lolita, puis face à Odette, Saber, Estes et Eudora, et légèrement en difficulté face à Benedetta, Yin, Yve, Belerick et Atlas ; ses meilleurs partenaires mesurés sont Kaja et Cyclops.",
    skills: [
      {
        type: "Passive",
        name: "Pride of Ice",
        description:
          "Un coup fatal la gèle un instant : invulnérable, elle récupère une partie de ses PV. L'effet revient toutes les deux minutes et demie. Ses gels touchent aussi les tourelles.",
      },
      {
        type: "Skill 1",
        name: "Hailstone Blast",
        description:
          "Une météorite de glace qui blesse et ralentit les ennemis sur la zone visée, suivie de cinq grêlons. Sa recharge est courte : c'est son outil de harcèlement.",
      },
      {
        type: "Skill 2",
        name: "Frosty Breeze",
        description:
          "Un souffle en éventail qui blesse les ennemis touchés et crée au bout une zone gelée, qui blesse et gèle les ennemis à l'intérieur ; le gel dure plus longtemps avec sa puissance magique.",
      },
      {
        type: "Ultimate",
        name: "Frigid Glacier",
        description:
          "Un chemin de givre qui blesse et ralentit très fortement, puis grandit en un glacier qui éclate : il blesse tous les ennemis de la zone et les gèle, plus longtemps avec sa puissance magique.",
      },
    ],
    strengths: [
      "Des gels de zone qui durent plus longtemps avec la puissance magique",
      "Survit une fois à un coup fatal",
      "Nettement à l'aise face à Lolita selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Ni bond ni téléportation pour se dégager",
      "Un passif qui ne revient que toutes les deux minutes et demie",
    ],
    strongAgainst: ["lolita", "odette", "saber", "estes", "eudora"],
    weakAgainst: ["benedetta", "yin", "yve", "belerick", "atlas"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane : Glowing Wand brûle les cibles et réduit leurs soins et boucliers, Lightning Truncheon fait résonner une compétence en dégâts de zone, et Wishing Lantern punit les cibles à beaucoup de PV. Il est associé à l'emblème de mage, au talent Impure Rage et au sort Flicker.",
        items: ["Glowing Wand", "Lightning Truncheon", "Wishing Lantern"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "lunox",
    summary:
      "Mage qui alterne puissance de l'Ordre et puissance du Chaos : soin et invulnérabilité d'un côté, dégâts selon les PV maximum et bond de l'autre.",
    analysis:
      "Lunox bascule entre deux puissances selon la dernière compétence lancée, et ses compétences 1 et 2 partagent une même recharge très courte. Sa compétence 1 fait pleuvoir la lumière des étoiles sur les ennemis proches, qui revient la soigner, deux fois plus sur un héros ; elle lui donne la puissance de l'Ordre et, par son passif, du vol de vie des sorts. Sa compétence 2 lance l'énergie du Chaos sur une cible, avec des dégâts qui comptent un pourcentage de ses PV maximum ; elle donne la puissance du Chaos et de la pénétration magique. L'ultime dépend de la puissance dominante : côté Ordre, elle devient invulnérable et blesse les ennemis proches ; côté Chaos, elle bondit et réduit fortement la recharge de sa compétence 2 pendant un court instant.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne, et elle est de plus en plus jouée à mesure que le rang monte, peu en Épique et bien davantage en Gloire mythique. Elle est meilleure dans les parties longues : dans la moyenne avant la douzième minute, nettement au-dessus après la quatorzième. Le patch 2.2.23 l'a renforcée : son passif donne désormais ses bonus dès la bascule, sa compétence 2 frappe plus fort en début de partie, et le bond de l'ultime part plus vite. Les mesures la placent à l'aise face à Gloo, Wanwan, Kaja, Karina et Esmeralda, et en difficulté face à Saber, Argus, Fredrinn, Guinevere et Ruby ; ses meilleurs partenaires mesurés sont Zhuxin et Chip.",
    skills: [
      {
        type: "Passive",
        name: "Dreamland Twist",
        description:
          "La puissance de l'Ordre lui donne du vol de vie des sorts, celle du Chaos de la pénétration magique.",
      },
      {
        type: "Skill 1",
        name: "Starlight Pulse",
        description:
          "Fait pleuvoir la lumière des étoiles sur les ennemis proches ; elle revient la soigner, deux fois plus sur un héros. Donne la puissance de l'Ordre et partage sa recharge très courte avec la compétence 2.",
      },
      {
        type: "Skill 2",
        name: "Chaos Assault",
        description:
          "Lance l'énergie du Chaos sur un ennemi, pour des dégâts qui comptent un pourcentage de ses PV maximum. Donne la puissance du Chaos et partage sa recharge très courte avec la compétence 1.",
      },
      {
        type: "Ultimate",
        name: "Order & Chaos",
        description:
          "Côté Ordre, la rend invulnérable et blesse en continu les ennemis proches. Côté Chaos, la fait bondir dans la direction choisie et réduit fortement la recharge de sa compétence 2 pendant un court instant.",
      },
    ],
    strengths: [
      "Un ultime qui rend invulnérable ou fait bondir, selon la puissance",
      "Des dégâts selon les PV maximum de la cible",
      "Taux de victoire mesuré en hausse dans les parties longues",
      "À l'aise face à Gloo, Wanwan et Kaja selon les mesures",
    ],
    weaknesses: [
      "Dans la moyenne seulement avant la douzième minute selon les mesures",
      "Deux compétences sur une même recharge : il faut choisir",
      "En difficulté face à Saber, Argus et Fredrinn selon les mesures",
    ],
    strongAgainst: ["gloo", "wanwan", "kaja", "karina", "esmeralda"],
    weakAgainst: ["saber", "argus", "fredrinn", "guinevere", "ruby"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane : Sky Piercer exécute un héros tombé très bas, Glowing Wand brûle les cibles et réduit leurs soins et boucliers, et Divine Glaive apporte une forte pénétration magique. Il est associé à l'emblème d'assassin, au talent Impure Rage et au sort Flicker.",
        items: ["Sky Piercer", "Glowing Wand", "Divine Glaive"],
        emblem: "Emblème d'assassin",
        talent: "Impure Rage",
        spell: "Flicker",
      },
      {
        name: "Mid lane mage",
        context:
          "Les mêmes objets avec l'emblème de mage : nettement moins joué, pour le meilleur taux de victoire mesuré des trois versions les plus jouées.",
        items: ["Sky Piercer", "Glowing Wand", "Divine Glaive"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "cyclops",
    summary:
      "Mage de Mid lane dont chaque compétence qui touche raccourcit les autres, avec un ultime à tête chercheuse qui immobilise : faible tôt, fort en fin de partie.",
    analysis:
      "Cyclops vit de ses recharges : chaque fois qu'une compétence touche un ennemi, toutes ses recharges baissent d'une demi-seconde. Sa compétence 1 lance deux disques qui blessent les ennemis sur leur trajectoire. Sa compétence 2 fait apparaître autour de lui des sphères qui cherchent d'elles-mêmes les ennemis proches, en priorité les héros, et explosent au contact, moins fort sur une cible déjà touchée ; elle l'accélère aussi un instant. L'ultime lance une sphère qui suit un héros ennemi ou un monstre, le blesse et l'immobilise, d'autant plus longtemps qu'elle a parcouru de distance.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne à chaque rang, et monte nettement avec la durée de partie : faible avant la douzième minute, il dépasse la moyenne à partir de la quatorzième et reste élevé au-delà de la vingtième. Il est rarement banni. Le patch 2.1.61 a raccourci la recharge de sa compétence 1 en baissant ses dégâts de base. Les mesures le placent très nettement en difficulté face à Lolita, puis face à Estes, Minotaur, Ixia et Atlas, et nettement à l'aise face à Natalia, puis face à Marcel, Wanwan, Mathilda et Akai ; ses meilleurs partenaires mesurés sont Novaria, Kagura et Nana.",
    skills: [
      {
        type: "Passive",
        name: "Starlit Hourglass",
        description: "Chaque fois qu'une de ses compétences touche un ennemi, toutes ses recharges baissent d'une demi-seconde.",
      },
      {
        type: "Skill 1",
        name: "Stardust Shock",
        description: "Deux disques lancés dans la direction visée, qui blessent chacun les ennemis sur leur trajectoire.",
      },
      {
        type: "Skill 2",
        name: "Planets Attack",
        description:
          "Des sphères apparaissent autour de lui, cherchent les ennemis proches, en priorité les héros, et explosent au contact, moins fort sur une cible déjà touchée. Cyclops accélère un instant.",
      },
      {
        type: "Ultimate",
        name: "Star Power Lockdown",
        description:
          "Une sphère qui suit un héros ennemi ou un monstre, le blesse et l'immobilise, d'autant plus longtemps qu'elle a parcouru de distance.",
      },
    ],
    strengths: [
      "Recharges réduites à chaque compétence qui touche",
      "Un ultime à tête chercheuse qui immobilise",
      "Au-dessus de la moyenne à chaque rang, et élevé après la seizième minute",
      "Nettement à l'aise face à Natalia selon les mesures",
    ],
    weaknesses: [
      "Faible dans les parties de moins de douze minutes",
      "Très nettement en difficulté face à Lolita selon les mesures",
      "En difficulté face à Estes et Minotaur selon les mesures",
    ],
    strongAgainst: ["natalia", "marcel", "wanwan", "mathilda", "akai"],
    weakAgainst: ["lolita", "estes", "minotaur", "ixia", "atlas"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane : Enchanted Talisman apporte puissance magique, réduction de recharge et régénération de mana, Concentrated Energy accumule de la puissance magique en infligeant des dégâts magiques, et Glowing Wand brûle les cibles et réduit leurs soins et boucliers. Il est associé à l'emblème de mage, au talent Impure Rage et au sort Flicker.",
        items: ["Enchanted Talisman", "Concentrated Energy", "Glowing Wand"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
      {
        name: "Mid lane Queen's Wings",
        context:
          "Queen's Wings à la place de Glowing Wand, pour plus de survie quand ses PV baissent : moins joué, pour un taux de victoire mesuré nettement plus élevé.",
        items: ["Enchanted Talisman", "Concentrated Energy", "Queen's Wings"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "zhuxin",
    summary:
      "Mage de Mid lane qui promène sa lanterne pour accumuler des charges sur les héros, les capture puis les projette ensemble là où elle le veut.",
    analysis:
      "Zhuxin joue avec sa lanterne et son mana : elle a beaucoup de mana dès le départ, mais il n'augmente pas avec son niveau, et le mana dépensé en canalisant sa compétence 2 devient des papillons qui, à la fin de la canalisation, lui rendent chacun une part de son mana maximum. Sa compétence 1 blesse les ennemis en éventail, pose une charge de Soul Snare, ralentit les héros touchés et l'accélère. Sa compétence 2 se maintient pour déplacer la lanterne, qui blesse en continu les ennemis à portée et pose des charges sur les héros ; à dix charges, les papillons capturent le héros et le soulèvent. Relâcher la compétence projette tous les ennemis capturés vers la zone visée, avec des dégâts selon leurs PV maximum. L'ultime la téléporte vers la zone visée, la protège d'un bouclier et crée pendant six secondes un champ qui blesse les ennemis proches et pose des charges.\n\n" +
      "Elle compte parmi les héros les moins joués, presque jamais en dessous de la Gloire mythique, pour un taux de victoire mesuré sous la moyenne à chaque rang. Elle est dans la moyenne entre la douzième et la dix-huitième minute, plus faible avant et après. Le patch 2.1.88, qui la jugeait très forte dans les hauts rangs et en compétition, a augmenté le coût en mana de sa compétence 2, et le patch 2.1.90 en a réduit la portée. Les mesures la placent très nettement à l'aise face à Lolita, puis face à Khufra, Obsidia, Gloo et Chang'e, et en difficulté face à Diggie, Arlott, Saber, Melissa et Nolan. Ses partenaires mesurés les plus favorables sont, de très loin, Kagura, Valentina et Yve, puis Odette.",
    skills: [
      {
        type: "Passive",
        name: "Crimson Butterflies",
        description:
          "Le mana dépensé en canalisant sa compétence 2 devient des papillons qui suivent la lanterne et lui rendent chacun une part de son mana maximum à la fin de la canalisation. Beaucoup de mana dès le départ, mais qui n'augmente pas avec le niveau.",
      },
      {
        type: "Skill 1",
        name: "Fluttering Grace",
        description:
          "Blesse les ennemis en éventail et pose une charge de Soul Snare ; les héros touchés sont ralentis, et Zhuxin accélère.",
      },
      {
        type: "Skill 2",
        name: "Lantern Flare",
        description:
          "Maintenue, déplace la lanterne qui blesse en continu les ennemis à portée et pose des charges sur les héros ; à dix charges, le héros est capturé et soulevé. Relâchée, projette les ennemis capturés vers la zone visée, avec des dégâts selon leurs PV maximum.",
      },
      {
        type: "Ultimate",
        name: "Crimson Beacon",
        description:
          "Téléporte Zhuxin vers la zone visée, la protège d'un bouclier et crée pendant six secondes un champ qui blesse les ennemis proches et pose des charges de Soul Snare.",
      },
    ],
    strengths: [
      "Une capture qui soulève les héros puis les projette ensemble",
      "Un ultime qui la téléporte sous bouclier",
      "Très nettement à l'aise face à Lolita selon les mesures",
      "Très forte avec Kagura, Valentina et Yve selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Un mana qui n'augmente pas avec son niveau",
      "En difficulté face à Diggie, Arlott et Saber selon les mesures",
    ],
    strongAgainst: ["lolita", "khufra", "obsidia", "gloo", "chang-e"],
    weakAgainst: ["diggie", "arlott", "saber", "melissa", "nolan"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane : Clock of Destiny apporte puissance magique, PV, mana et réduction de recharge, et lui rend PV et mana quand ils tombent sous la moitié, Glowing Wand brûle les cibles et réduit leurs soins et boucliers, et Ice Queen Wand ralentit les héros touchés par ses compétences. Il est associé à l'emblème commun, au talent Brave Smite et au sort Flicker.",
        items: ["Clock of Destiny", "Glowing Wand", "Ice Queen Wand"],
        emblem: "All",
        talent: "Brave Smite",
        spell: "Flicker",
      },
      {
        name: "Mid lane Purify",
        context: "Les mêmes objets avec Purify à la place de Flicker : moins joué, pour un taux de victoire mesuré plus élevé.",
        items: ["Clock of Destiny", "Glowing Wand", "Ice Queen Wand"],
        emblem: "All",
        talent: "Brave Smite",
        spell: "Purify",
      },
    ],
  },
  {
    slug: "zhask",
    summary:
      "Mage de Mid lane qui combat par sa créature : le Nightmaric Spawn tire seul sur les ennemis proches, et l'ultime fait fusionner Zhask avec une version renforcée, aux compétences plus fortes.",
    analysis:
      "Zhask laisse sa créature se battre. Sa compétence 1 invoque un Nightmaric Spawn qui hérite d'une part de ses PV, de ses défenses et de sa puissance magique, et tire automatiquement sur les ennemis proches des rayons qui comptent comme des attaques de base et les ralentissent ; il disparaît si Zhask s'éloigne trop. Sa compétence 2 lance un rayon psychique qui traverse les ennemis, puis le Spawn attaque ceux qui ont été touchés et les étourdit brièvement. L'ultime fait apparaître un Spawn renforcé sur la zone visée, avec lequel Zhask fusionne : la créature hérite de tous ses attributs et en gagne d'autres, et ses compétences sont renforcées, le Spawn de la compétence 1 frappant plus fort et pouvant être déplacé, le rayon de la compétence 2 infligeant bien plus de dégâts ; relancé, l'ultime le fait quitter la créature et perdre ces renforcements. À sa mort, son passif laisse sur place un Spawn enragé qui perd peu à peu ses PV.\n\n" +
      "Ses chiffres mesurés sont très bons : son taux de victoire est parmi les plus élevés du jeu à chaque rang, surtout en Mythique, un peu moins en Gloire mythique, alors qu'il est rarement joué et presque jamais banni. Il est au-dessus de la moyenne quelle que soit la durée de partie, et plus encore dans les parties de moins de douze minutes. Le patch 2.1.61 a raccourci la recharge de son ultime et réduit le coût en mana de Hive Clones, la compétence de ses clones, qui ne figure pas dans sa fiche officielle. Ses builds les plus joués, assez dispersés, reposent tous sur Glowing Wand et Holy Crystal et ont des taux de victoire mesurés très élevés. Les mesures le placent à l'aise face à Diggie, Lolita, Arlott, Yin et Kaja, et en difficulté face à Natan, Alice, Belerick, Uranus et Estes ; ses meilleurs partenaires mesurés sont Harley et Cyclops.",
    skills: [
      {
        type: "Passive",
        name: "Decimation",
        description: "À sa mort, Zhask laisse sur place un Nightmaric Spawn enragé qui perd peu à peu ses PV.",
      },
      {
        type: "Skill 1",
        name: "Nightmaric Spawn",
        description:
          "Invoque une créature qui hérite d'une part de ses PV, de ses défenses et de sa puissance magique, et tire seule sur les ennemis proches des rayons qui comptent comme des attaques de base et les ralentissent. Elle disparaît si Zhask s'éloigne trop.",
      },
      {
        type: "Skill 2",
        name: "Mind Eater",
        description:
          "Un rayon psychique qui traverse les ennemis ; le Spawn attaque ensuite les ennemis touchés et les étourdit brièvement. Bien plus de dégâts pendant la fusion.",
      },
      {
        type: "Ultimate",
        name: "Dominator's Descent",
        description:
          "Fait apparaître un Spawn renforcé sur la zone visée et fusionne avec lui : la créature hérite de tous ses attributs et ses compétences sont renforcées. Relancé, Zhask quitte la créature et perd ces renforcements.",
      },
    ],
    strengths: [
      "Taux de victoire mesuré parmi les plus élevés du jeu",
      "Une créature qui tire seule et ralentit les ennemis proches",
      "Une fusion qui renforce toutes ses compétences",
      "Au-dessus de la moyenne quelle que soit la durée de partie",
    ],
    weaknesses: [
      "Une créature qui disparaît si Zhask s'éloigne trop",
      "Rarement joué, à chaque rang",
      "En difficulté face à Natan, Alice et Belerick selon les mesures",
    ],
    strongAgainst: ["diggie", "lolita", "arlott", "yin", "kaja"],
    weakAgainst: ["natan", "alice", "belerick", "uranus", "estes"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane tous rangs confondus et de l'Épique à l'Honneur mythique : Glowing Wand brûle les cibles selon leurs PV max et réduit leurs soins et boucliers, Holy Crystal maximise la puissance magique et Divine Glaive la pénétration magique. Il est associé à l'emblème de mage, au talent Impure Rage et au sort Flameshot.",
        items: ["Glowing Wand", "Holy Crystal", "Divine Glaive"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flameshot",
      },
      {
        name: "Mid lane, Genius Wand",
        context:
          "Genius Wand à la place de Divine Glaive, avec Flicker : presque aussi joué, le plus joué en Gloire mythique, pour le meilleur taux de victoire mesuré de ses builds.",
        items: ["Glowing Wand", "Genius Wand", "Holy Crystal"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "kadita",
    summary:
      "Mage de Mid lane qui surfe sur ses vagues : insensible aux contrôles dans la vague de sa compétence 1, elle projette les ennemis en l'air avec sa compétence 2 et plonge sous terre, inciblable, pendant son ultime.",
    analysis:
      "Kadita punit ceux qui l'attaquent : toutes les trente secondes, son passif s'active quand un héros ennemi la blesse et, quatre secondes plus tard, lui rend une grande part des PV perdus entre-temps ; il l'accélère aussi dans la rivière. Sa compétence 1 la porte sur une vague qui file dans la direction visée puis revient, à travers les obstacles, en blessant et en ralentissant les ennemis touchés ; dans la vague, elle est insensible aux contrôles et subit moitié moins de dégâts, et elle peut en sortir sans arrêter la vague. Sa compétence 2 fait jaillir après un court délai une vague qui blesse les ennemis et les projette en l'air une seconde ; lancée pendant la compétence 1, la vague jaillit sous Kadita avec un délai plus court. L'ultime la fait plonger sous terre, inciblable et plus rapide, en envoyant dans toutes les directions des vagues qui blessent et ralentissent les ennemis, davantage ceux touchés par plusieurs vagues, avant de revenir vers elle ; seule une suppression peut l'interrompre.\n\n" +
      "Son taux de victoire mesuré est un peu au-dessus de la moyenne : sous la moyenne en Épique et en Légende, il s'améliore à mesure que le rang monte jusqu'à la Gloire mythique, pour un taux de bannissement modéré. Elle est au-dessus de la moyenne dans les parties courtes, surtout avant la douzième minute, puis revient dans la moyenne après la dix-huitième. Le patch 2.2.16 a réduit sa vitesse de déplacement de base, mais l'accélère dans la rivière pour faciliter ses rotations vers les lanes en début de partie. Son build le plus joué associe Genius Wand, Lightning Truncheon et Holy Crystal, avec le meilleur taux de victoire mesuré de ses builds courants. Les mesures la placent nettement à l'aise face à Lolita, puis face à Ixia, Johnson, Silvanna et Odette, et légèrement en difficulté face à Marcel, Alice, Wanwan, Zhuxin et Phoveus ; ses meilleurs partenaires mesurés sont Floryn, Mathilda et Angela.",
    skills: [
      {
        type: "Passive",
        name: "Thalassophobia",
        description:
          "Toutes les trente secondes, être blessée par un héros ennemi l'active pour quatre secondes ; à la fin, elle récupère une grande part des PV perdus entre-temps. Elle est aussi accélérée dans la rivière.",
      },
      {
        type: "Skill 1",
        name: "Ocean Ode",
        description:
          "Une vague la porte dans la direction visée puis la ramène, à travers les obstacles, en blessant et en ralentissant les ennemis. Dans la vague, elle est insensible aux contrôles et subit moitié moins de dégâts ; relancée, elle en sort sans l'arrêter.",
      },
      {
        type: "Skill 2",
        name: "Breath of the Ocean",
        description:
          "Après un court délai, une vague jaillit sur la zone visée, blesse les ennemis et les projette en l'air une seconde. Pendant la compétence 1, elle jaillit sous Kadita avec un délai plus court.",
      },
      {
        type: "Ultimate",
        name: "Rough Waves",
        description:
          "Plonge sous terre, inciblable et plus rapide, en envoyant dans toutes les directions des vagues qui blessent et ralentissent les ennemis, puis reviennent vers elle. Seule une suppression peut l'interrompre.",
      },
    ],
    strengths: [
      "Insensible aux contrôles et moins exposée aux dégâts dans la vague de sa compétence 1",
      "Inciblable pendant son ultime, que seule une suppression interrompt",
      "Une grande part des PV perdus rendue par son passif",
      "Taux de victoire mesuré qui s'améliore à mesure que le rang monte",
    ],
    weaknesses: [
      "Sous la moyenne en Épique et en Légende",
      "Une compétence 2 qui ne jaillit qu'après un délai",
      "Légèrement en difficulté face à Marcel et Alice selon les mesures",
    ],
    strongAgainst: ["lolita", "ixia", "johnson", "silvanna", "odette"],
    weakAgainst: ["marcel", "alice", "wanwan", "zhuxin", "phoveus"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane, à chaque rang : Genius Wand réduit la défense magique des héros touchés et ajoute de la pénétration, Lightning Truncheon fait résonner une compétence toutes les six secondes en dégâts magiques autour de la cible, et Holy Crystal maximise la puissance magique. Il est associé à l'emblème de mage, au talent Lethal Ignition et au sort Petrify.",
        items: ["Genius Wand", "Lightning Truncheon", "Holy Crystal"],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Petrify",
      },
    ],
  },
  {
    slug: "vale",
    summary:
      "Mage de Mid lane au burst de zone : ses tornades projettent les ennemis en l'air, et sa tempête les attire en son centre avant d'exploser.",
    analysis:
      "Vale joue sur la zone. Sa compétence 1 lance deux lames de vent, à gauche et à droite de la zone visée, qui blessent les ennemis touchés. Sa compétence 2 envoie un tourbillon qui blesse les ennemis et les projette en l'air, une seule fois chacun, puis reste un peu plus d'une seconde à destination en infligeant des dégâts continus. L'ultime invoque une tempête sur la zone visée, qui blesse, ralentit et attire les ennemis en son centre, avec les tourbillons restants, avant d'exploser au bout d'une seconde en dégâts très élevés. Son passif l'accélère à chaque élimination ou assistance, jusqu'à dix fois.\n\n" +
      "Son taux de victoire mesuré est un peu au-dessus de la moyenne, plus élevé de l'Épique à la Mythique, puis il baisse avec le rang jusqu'à passer sous la moyenne en Gloire mythique, où il est aussi bien moins joué ; il n'est presque jamais banni. Il est faible dans les parties de moins de douze minutes et au-dessus de la moyenne après la quatorzième. Le patch 2.1.61 a allongé la recharge de sa compétence 2 en début de partie et raccourci celle de l'ultime, en baissant un peu ses dégâts de base. Son build le plus joué associe Genius Wand, Glowing Wand et Divine Glaive à l'emblème d'assassin. Les mesures le placent à l'aise face à Odette, Estes, Melissa, Saber et Silvanna, et légèrement en difficulté face à Gloo, Atlas, Hylos, Lapu-Lapu et Hilda ; ses meilleurs partenaires mesurés sont Cyclops et Hilda.",
    skills: [
      {
        type: "Passive",
        name: "Windtalk",
        description: "Chaque élimination ou assistance augmente sa vitesse de déplacement, jusqu'à dix fois.",
      },
      {
        type: "Skill 1",
        name: "Wind Blade",
        description: "Deux lames de vent, à gauche et à droite de la zone visée, qui blessent les ennemis touchés.",
      },
      {
        type: "Skill 2",
        name: "Windblow",
        description:
          "Un tourbillon qui blesse les ennemis et les projette en l'air, une seule fois chacun, puis reste un peu plus d'une seconde à destination en infligeant des dégâts continus.",
      },
      {
        type: "Ultimate",
        name: "Windstorm",
        description:
          "Invoque une tempête qui blesse, ralentit et attire les ennemis en son centre, avec les tourbillons restants, puis explose au bout d'une seconde en dégâts très élevés.",
      },
    ],
    strengths: [
      "Des tourbillons qui projettent en l'air plusieurs ennemis",
      "Une tempête qui regroupe les ennemis avant d'exploser",
      "Au-dessus de la moyenne après la quatorzième minute",
      "À l'aise face à Odette et Estes selon les mesures",
    ],
    weaknesses: [
      "Faible dans les parties de moins de douze minutes",
      "Sous la moyenne en Gloire mythique",
      "Légèrement en difficulté face à Gloo, Atlas et Hylos selon les mesures",
    ],
    strongAgainst: ["odette", "estes", "melissa", "saber", "silvanna"],
    weakAgainst: ["gloo", "atlas", "hylos", "lapu-lapu", "hilda"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane, à chaque rang : Genius Wand réduit la défense magique des héros touchés et ajoute de la pénétration, Glowing Wand brûle les cibles selon leurs PV max et réduit leurs soins et boucliers, et Divine Glaive maximise la pénétration magique. Il est associé à l'emblème d'assassin, au talent Lethal Ignition et au sort Flicker.",
        items: ["Genius Wand", "Glowing Wand", "Divine Glaive"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "odette",
    summary:
      "Mage de Mid lane sans déplacement rapide : sa compétence 2 immobilise plusieurs ennemis, et son ultime la protège d'un bouclier en infligeant d'énormes dégâts de zone pendant cinq secondes.",
    analysis:
      "Odette prolonge ses compétences par ses attaques de base : pendant huit secondes après chaque compétence, son passif donne à sa prochaine attaque de base plus de portée et la fait rebondir entre les ennemis, ou entre un ennemi et elle, et ses compétences qui touchent déclenchent aussi cet effet. Sa compétence 1 lance un cygne magique qui blesse et ralentit les ennemis touchés. Sa compétence 2 envoie des orbes qui blessent et immobilisent le premier ennemi touché, chaque orbe qui touche en créant un autre qui frappe et immobilise un ennemi proche, de préférence un héros. L'ultime la fait danser cinq secondes : elle gagne un bouclier et inflige de lourds dégâts magiques aux ennemis dans une large zone autour d'elle ; depuis le patch 2.2.16, elle peut se déplacer librement pendant ce temps, un peu ralentie, et seuls les contrôles de haut niveau peuvent l'interrompre.\n\n" +
      "Son taux de victoire mesuré est dans la moyenne, mais progresse avec le rang : sous la moyenne en Épique et en Légende, où elle est plus jouée, il dépasse la moyenne en Gloire mythique ; elle est très rarement bannie. Il varie peu avec la durée de partie, légèrement au-dessus de la moyenne entre la quatorzième et la seizième minute. Le patch 2.1.61 lui a donné plus de PV et de vitesse de déplacement et a réduit le coût en mana de ses compétences, puisqu'elle n'a ni longue portée ni déplacement rapide, en réduisant les dégâts et le bouclier de l'ultime ; le 2.2.16 lui permet de bouger pendant l'ultime. Son build le plus joué associe Genius Wand, Divine Glaive et Winter Crown ; celui avec Sky Piercer et Holy Crystal, deux fois moins joué, a un taux de victoire mesuré nettement plus élevé. Les mesures la placent nettement à l'aise face à Kaja, puis face à Mathilda, Rafaela, Faramis et Bruno, et en difficulté face à Gatotkaca, Vale, Nana, Alpha et Atlas ; ses meilleurs partenaires mesurés sont Zhuxin et Chip, avec de très grands écarts.",
    skills: [
      {
        type: "Passive",
        name: "Lakeshore Ambience",
        description:
          "Pendant huit secondes après chaque compétence, sa prochaine attaque de base gagne en portée et rebondit entre les ennemis, ou entre un ennemi et elle. Ses compétences qui touchent déclenchent aussi cet effet.",
      },
      {
        type: "Skill 1",
        name: "Avian Authority",
        description: "Un cygne magique qui blesse et ralentit les ennemis touchés.",
      },
      {
        type: "Skill 2",
        name: "Blue Nova",
        description:
          "Des orbes qui blessent et immobilisent le premier ennemi touché ; chaque orbe qui touche en crée un autre, qui frappe et immobilise un ennemi proche, de préférence un héros.",
      },
      {
        type: "Ultimate",
        name: "Swan Song",
        description:
          "Odette danse cinq secondes : elle gagne un bouclier et inflige de lourds dégâts magiques dans une large zone. Elle peut se déplacer, un peu ralentie, et seuls les contrôles de haut niveau l'interrompent.",
      },
    ],
    strengths: [
      "Un ultime qui la protège d'un bouclier et frappe une large zone pendant cinq secondes",
      "Une compétence 2 qui immobilise plusieurs ennemis en rebondissant",
      "Au-dessus de la moyenne en Gloire mythique",
      "Nettement à l'aise face à Kaja selon les mesures",
    ],
    weaknesses: [
      "Aucune compétence de déplacement rapide",
      "Sous la moyenne en Épique et en Légende",
      "En difficulté face à Gatotkaca, Vale et Nana selon les mesures",
    ],
    strongAgainst: ["kaja", "mathilda", "rafaela", "faramis", "bruno"],
    weakAgainst: ["gatotkaca", "vale", "nana", "alpha", "atlas"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane, à chaque rang : Genius Wand réduit la défense magique des héros touchés et ajoute de la pénétration, Divine Glaive maximise la pénétration magique, et Winter Crown peut la geler deux secondes, inciblable et insensible aux dégâts. Il est associé à l'emblème d'assassin, au talent Impure Rage et au sort Flicker.",
        items: ["Genius Wand", "Divine Glaive", "Winter Crown"],
        emblem: "Emblème d'assassin",
        talent: "Impure Rage",
        spell: "Flicker",
      },
      {
        name: "Mid lane, Sky Piercer",
        context:
          "Sky Piercer et Holy Crystal à la place de Divine Glaive et Winter Crown, avec le talent Lethal Ignition : deux fois moins joué, mais avec un taux de victoire mesuré nettement plus élevé.",
        items: ["Genius Wand", "Sky Piercer", "Holy Crystal"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "luo-yi",
    summary:
      "Mage de Mid lane qui pose des signes du Yin et du Yang et les fait réagir entre eux pour étourdir et rapprocher les ennemis, et qui téléporte son équipe d'un bout à l'autre de la carte.",
    analysis:
      "Luo Yi joue sur deux signes opposés. Ses compétences posent des signes du Yin ou du Yang, qui durent quelques secondes ; quand deux signes opposés sont assez proches, ils déclenchent une réaction Yin-Yang qui blesse les ennemis marqués, les étourdit un instant et les attire l'un vers l'autre. Chaque nouveau signe posé sur un ennemi déjà marqué lui donne un bouclier, cumulable trois fois, et une accélération qui s'estompe. Sa compétence 1 projette l'énergie en éventail sur le premier ennemi touché et ceux qui sont derrière lui, et marque les héros touchés ; elle stocke jusqu'à quatre charges, en regagne une à chaque réaction, et change d'état à chaque lancer. Sa compétence 2 fait apparaître le feu du Yang ou l'eau du Yin sur la zone visée : elle blesse et ralentit fortement un instant, puis reste quelques secondes à blesser les ennemis proches et peut elle aussi réagir avec un signe opposé. L'ultime réduit ses recharges en passif ; activé, il crée autour d'elle un cercle de téléportation et marque une destination lointaine, où les héros alliés restés dans le cercle sont envoyés après trois secondes.\n\n" +
      "Son taux de victoire mesuré est sous la moyenne à chaque rang, sans grand écart selon la durée de partie, un peu meilleur dans les parties longues. Elle compte parmi les héros les moins joués et n'est presque jamais bannie. En Mythique, son taux de victoire est en légère hausse sur les trente derniers jours. Le patch 2.1.61 a revu la répartition de ses dégâts, en renforçant sa compétence 1 pour nettoyer les vagues, et réduit le coût en mana de ses compétences. Les mesures la placent en difficulté face à Lolita, Benedetta, Joy, Novaria et Beatrix, et à l'aise face à Estes, Uranus, Baxia, Fredrinn et Faramis ; ses meilleurs partenaires mesurés sont Zhuxin et Cyclops.",
    skills: [
      {
        type: "Passive",
        name: "Duality",
        description:
          "Ses compétences posent des signes du Yin ou du Yang ; deux signes opposés proches déclenchent une réaction qui blesse les ennemis marqués, les étourdit un instant et les attire l'un vers l'autre. Chaque nouveau signe sur un ennemi marqué lui donne un bouclier, cumulable trois fois, et une accélération.",
      },
      {
        type: "Skill 1",
        name: "Dispersion",
        description:
          "Une vague d'énergie en éventail qui blesse le premier ennemi touché et ceux derrière lui, et marque les héros touchés. Jusqu'à quatre charges, une de plus à chaque réaction Yin-Yang ; change d'état à chaque lancer.",
      },
      {
        type: "Skill 2",
        name: "Rotation",
        description:
          "Le feu du Yang ou l'eau du Yin sur la zone visée : blesse et ralentit fortement un instant, puis reste quelques secondes à blesser les ennemis proches. Peut réagir avec un signe opposé ; change d'état à chaque lancer.",
      },
      {
        type: "Ultimate",
        name: "Diversion",
        description:
          "Passif : réduit ses recharges. Activé : un cercle de téléportation autour d'elle et une destination lointaine ; après trois secondes, les héros alliés restés dans le cercle y sont envoyés.",
      },
    ],
    strengths: [
      "Une téléportation d'équipe sur une longue distance",
      "Des réactions qui étourdissent et rapprochent les ennemis",
      "Une compétence 1 à charges pour harceler",
      "À l'aise face à Estes, Uranus et Baxia selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Des réactions qui demandent d'alterner les deux signes",
      "Un étourdissement très bref",
      "En difficulté face à Lolita, Benedetta et Joy selon les mesures",
    ],
    strongAgainst: ["estes", "uranus", "baxia", "fredrinn", "faramis"],
    weakAgainst: ["lolita", "benedetta", "joy", "novaria", "beatrix"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane, et de loin : Sky Piercer exécute un héros tombé très bas, Enchanted Talisman apporte réduction de recharge et régénération de mana, et Glowing Wand brûle les cibles et réduit leurs soins et boucliers. Il est associé à l'emblème de mage, au talent Lethal Ignition et au sort Flicker.",
        items: ["Sky Piercer", "Enchanted Talisman", "Glowing Wand"],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Flicker",
      },
      {
        name: "Mid lane pénétration",
        context:
          "Genius Wand à la place de Glowing Wand, pour réduire la défense magique des héros touchés : moins joué, pour un taux de victoire mesuré un peu plus élevé.",
        items: ["Sky Piercer", "Enchanted Talisman", "Genius Wand"],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "gord",
    summary:
      "Mage de Mid lane sans mobilité, qui étourdit d'un orbe, pose un champ d'énergie et balaie la zone d'un long rayon orientable.",
    analysis:
      "Gord frappe à distance et ne bouge pas beaucoup : aucune de ses compétences ne le déplace. Son passif récompense la constance : après quatre coups de compétence rapprochés sur une même cible, sa compétence suivante ajoute des dégâts bruts et la ralentit, deux fois cumulables. Sa compétence 1 lance un orbe qui rebondit et explose sur le premier ennemi touché : il blesse les ennemis de la zone, les étourdit et révèle leur position un instant. Sa compétence 2 crée un champ d'énergie sur la zone visée, qui blesse en continu les ennemis restés dedans. L'ultime déploie un rayon d'énergie qui blesse plusieurs fois par seconde les ennemis touchés, et dont la direction se corrige au joystick pendant qu'il tire.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne à chaque rang, parmi les trente meilleurs du jeu, pour un bannissement faible. Il est meilleur dans les parties courtes : au plus haut avant la douzième minute, son taux de victoire baisse ensuite à mesure que la partie s'allonge, sans passer sous la moyenne. Le patch 2.1.95 a réduit ses dégâts en début et milieu de partie, sur son passif et son ultime. Les mesures le placent en difficulté face à Natalia, Ling, Helcurt, Benedetta et Fanny, et à l'aise face à Barats, Fredrinn, Phoveus, Lolita et Alice ; ses meilleurs partenaires mesurés sont Cyclops et Hilda.",
    skills: [
      {
        type: "Passive",
        name: "Mystic Favor",
        description:
          "Après quatre coups de compétence rapprochés sur une même cible, sa compétence suivante lui inflige des dégâts bruts supplémentaires et la ralentit, deux fois cumulables.",
      },
      {
        type: "Skill 1",
        name: "Mystic Projectile",
        description:
          "Un orbe qui rebondit et explose sur le premier ennemi touché : blesse les ennemis de la zone, les étourdit et révèle leur position un instant.",
      },
      {
        type: "Skill 2",
        name: "Mystic Injunction",
        description: "Un champ d'énergie sur la zone visée, qui blesse en continu les ennemis restés à l'intérieur.",
      },
      {
        type: "Ultimate",
        name: "Mystic Gush",
        description:
          "Un rayon d'énergie qui blesse plusieurs fois par seconde les ennemis touchés ; sa direction se corrige au joystick.",
      },
    ],
    strengths: [
      "Au-dessus de la moyenne à chaque rang selon les mesures",
      "Un étourdissement qui révèle la position des ennemis",
      "Un rayon orientable qui blesse en continu",
      "À l'aise face à Barats, Fredrinn et Phoveus selon les mesures",
    ],
    weaknesses: [
      "Aucune compétence pour se déplacer",
      "Rendement mesuré en baisse à mesure que la partie s'allonge",
      "En difficulté face à Natalia, Ling et Helcurt selon les mesures",
    ],
    strongAgainst: ["barats", "fredrinn", "phoveus", "lolita", "alice"],
    weakAgainst: ["natalia", "ling", "helcurt", "benedetta", "fanny"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane : Glowing Wand brûle les cibles et réduit leurs soins et boucliers, Sky Piercer exécute un héros tombé très bas, et Wishing Lantern punit les cibles à beaucoup de PV. Il est associé à l'emblème de mage, au talent Impure Rage et au sort Flicker.",
        items: ["Glowing Wand", "Sky Piercer", "Wishing Lantern"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
      {
        name: "Mid lane ralentissement",
        context:
          "Ice Queen Wand à la place de Wishing Lantern, qui ralentit les héros touchés par ses compétences, avec l'emblème commun : presque aussi joué, pour un taux de victoire mesuré plus élevé.",
        items: ["Glowing Wand", "Sky Piercer", "Ice Queen Wand"],
        emblem: "All",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "valentina",
    summary:
      "Mage de Mid lane qui vole l'ultime d'un héros ennemi pour le lancer à sa place, et qui gagne de l'expérience et des PV en blessant les héros.",
    analysis:
      "Valentina vit de l'ultime des autres. Le sien ralentit un instant un héros ennemi et lui permet de lancer l'ultime de ce héros : elle prend alors sa forme et son type d'attaque de base pendant quelques secondes, ses propres compétences restant les mêmes, et l'ultime volé a son niveau à elle et une recharge plus longue que celle de l'original. Son passif lui donne de l'expérience en plus chaque fois qu'elle blesse un héros ennemi, et convertit une partie des dégâts en PV si ce héros n'a pas un niveau plus élevé que le sien. Sa compétence 1 blesse, ralentit et marque les héros touchés ; un héros marqué touché de nouveau est terrifié un instant. Sa compétence 2 la fait bondir en tirant trois projectiles d'ombre sur les ennemis proches, et se relance une fois ; chaque projectile qui touche réduit la recharge de sa compétence 1.\n\n" +
      "Ses chiffres mesurés sont parmi les plus faibles du jeu : dernière en Épique et en Légende, avant-dernière en Mythique, elle reste sous la moyenne à chaque rang et quelle que soit la durée de partie. Elle est très peu jouée et presque jamais bannie. Le patch 2.1.61 a renforcé sa compétence 1, pour sa phase de lane et le nettoyage des vagues, et réduit les dégâts des projectiles de sa compétence 2. Les mesures la placent en difficulté face à Phoveus, Saber, Johnson, Alice et Silvanna, et à l'aise face à Carmilla, Atlas, Lolita, X.Borg et Lukas ; ses meilleurs partenaires mesurés sont, et de loin, Zhuxin et Yve.",
    skills: [
      {
        type: "Passive",
        name: "Primal Force",
        description:
          "De l'expérience en plus à chaque fois qu'elle blesse un héros ennemi ; si ce héros n'a pas un niveau plus élevé que le sien, une partie des dégâts devient des PV pour elle.",
      },
      {
        type: "Skill 1",
        name: "Shadow Strike",
        description:
          "Blesse, ralentit et marque les héros touchés ; un héros marqué touché de nouveau est terrifié un instant.",
      },
      {
        type: "Skill 2",
        name: "Arcane Shade",
        description:
          "Un bond qui tire trois projectiles d'ombre sur les ennemis proches, relançable une fois ; chaque projectile qui touche réduit la recharge de sa compétence 1.",
      },
      {
        type: "Ultimate",
        name: "I Am You",
        description:
          "Ralentit un instant un héros ennemi et lui vole son ultime : en le lançant, elle prend sa forme et son type d'attaque de base pendant quelques secondes. L'ultime volé a son niveau à elle et une recharge plus longue que l'original.",
      },
    ],
    strengths: [
      "Lance l'ultime d'un héros ennemi",
      "Gagne de l'expérience et des PV en blessant les héros",
      "Nettement plus forte aux côtés de Zhuxin et Yve selon les mesures",
      "À l'aise face à Carmilla, Atlas et Lolita selon les mesures",
    ],
    weaknesses: [
      "Parmi les plus faibles taux de victoire mesurés à chaque rang",
      "Un ultime qui vaut ce que vaut celui du héros ciblé",
      "En difficulté face à Phoveus, Saber et Johnson selon les mesures",
    ],
    strongAgainst: ["carmilla", "atlas", "lolita", "x-borg", "lukas"],
    weakAgainst: ["phoveus", "saber", "johnson", "alice", "silvanna"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane : Glowing Wand brûle les cibles et réduit leurs soins et boucliers, Lightning Truncheon fait résonner une compétence en dégâts de zone, et Divine Glaive perce d'autant plus la défense magique qu'elle est élevée. Il est associé à l'emblème de mage, au talent Impure Rage et au sort Flicker.",
        items: ["Glowing Wand", "Lightning Truncheon", "Divine Glaive"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "chang-e",
    summary:
      "Mage de Mid lane qui harcèle de loin, ralentit un peu plus à chaque coup et se protège sous le bouclier de son croissant de lune.",
    analysis:
      "Chang'e use ses cibles à distance. Chacun de ses coups pose une marque qui ralentit un peu plus l'ennemi, jusqu'à un plafond. Sa compétence 1 envoie une sphère d'énergie qui blesse et ralentit les ennemis sur sa trajectoire. Sa compétence 2 invoque le Croissant de lune : un bouclier qui reste tant qu'il n'est pas brisé, une légère accélération, et une accélération plus forte à chaque compétence lancée ; ses attaques de base infligent des dégâts magiques en plus, et chaque coup de dégâts magiques réduit la recharge de la compétence. Tant qu'il est là, le croissant double ses autres compétences : quatre sphères de plus, moins fortes, avec la compétence 1, et des météores en plus pendant l'ultime. L'ultime l'accélère quatre secondes, pendant lesquelles elle tire une pluie de météores dans la direction visée, chacun blessant le premier ennemi touché, avec des dégâts doublés sur les sbires et les creeps.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne en Épique, dans la moyenne en Légende, puis baisse à mesure qu'on monte, nettement sous la moyenne en Gloire mythique. Elle est assez jouée de l'Épique à la Mythique et peu bannie. Elle est faible dans les parties courtes et meilleure à mesure qu'elles s'allongent, au-dessus de la moyenne après la dix-huitième minute. Le patch 2.1.61 a réduit le coût en mana de ses compétences et revu ses statistiques de base. Les mesures la placent nettement en difficulté face à Lolita, puis face à Zhuxin, Gloo, Esmeralda et Claude, et à l'aise face à Diggie, Gatotkaca, Balmond, X.Borg et Martis ; ses meilleurs partenaires mesurés sont Harley et Jawhead.",
    skills: [
      {
        type: "Passive",
        name: "Trouble Maker",
        description: "Chacun de ses coups pose une marque qui ralentit un peu plus l'ennemi, jusqu'à un plafond.",
      },
      {
        type: "Skill 1",
        name: "Starmoon Shockwave",
        description:
          "Une sphère d'énergie qui blesse et ralentit les ennemis sur sa trajectoire ; avec le Croissant de lune, quatre sphères de plus, moins fortes.",
      },
      {
        type: "Skill 2",
        name: "Crescent Moon",
        description:
          "Un bouclier qui reste tant qu'il n'est pas brisé, une accélération à chaque compétence lancée et des attaques de base qui infligent des dégâts magiques en plus. Chaque coup de dégâts magiques réduit sa recharge.",
      },
      {
        type: "Ultimate",
        name: "Meteor Shower",
        description:
          "Quatre secondes d'accélération et une pluie de météores dans la direction visée, chacun blessant le premier ennemi touché ; dégâts doublés sur les sbires et les creeps. Le Croissant de lune en tire aussi.",
      },
    ],
    strengths: [
      "Un bouclier qui reste tant qu'il n'est pas brisé",
      "Des coups qui ralentissent un peu plus à chaque fois",
      "Rendement mesuré en hausse à mesure que la partie s'allonge",
      "Au-dessus de la moyenne en Épique selon les mesures",
    ],
    weaknesses: [
      "Faible dans les parties de moins de seize minutes",
      "Nettement sous la moyenne en Gloire mythique",
      "Nettement en difficulté face à Lolita selon les mesures",
    ],
    strongAgainst: ["diggie", "gatotkaca", "balmond", "x-borg", "martis"],
    weakAgainst: ["lolita", "zhuxin", "gloo", "esmeralda", "claude"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane : Lightning Truncheon fait résonner une compétence en dégâts de zone, Glowing Wand brûle les cibles et réduit leurs soins et boucliers, et Divine Glaive perce d'autant plus la défense magique qu'elle est élevée. Il est associé à l'emblème de mage, au talent Impure Rage et au sort Flicker.",
        items: ["Lightning Truncheon", "Glowing Wand", "Divine Glaive"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
      {
        name: "Mid lane exécution",
        context:
          "Sky Piercer à la place de Lightning Truncheon, pour exécuter un héros tombé très bas : le deuxième build le plus joué, pour un taux de victoire mesuré un peu plus bas.",
        items: ["Sky Piercer", "Glowing Wand", "Divine Glaive"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "lylia",
    summary:
      "Mage de Mid lane qui sème de l'énergie d'ombre et la fait exploser avec Gloom, et que son ultime ramène quatre secondes en arrière.",
    analysis:
      "Lylia prépare le terrain puis fait tout exploser. Sa compétence 2, à charges, condense de l'énergie d'ombre sur la zone visée : elle blesse et ralentit fortement un instant. Sa compétence 1 envoie Gloom avec une onde de choc qui blesse et ralentit les ennemis en ligne ; si Gloom touche de l'énergie d'ombre, il la dévore et la fait exploser sur les ennemis proches. Chaque énergie dévorée améliore Gloom, jusqu'à cinq fois : les explosions font plus de dégâts et le passif accélère davantage Lylia. Quand Gloom touche un héros ennemi, la recharge des charges d'énergie avance. L'ultime la ramène là où elle se trouvait quatre secondes plus tôt, avec les PV et le mana qu'elle avait alors, plus une part de ses PV maximum, et l'accélère un instant.\n\n" +
      "Son taux de victoire mesuré est un peu au-dessus de la moyenne de l'Épique à la Mythique, puis passe dessous en Honneur et en Gloire mythique. Elle est de plus en plus jouée sur les trente derniers jours, pour un bannissement faible mais en légère hausse. Elle est meilleure dans les parties courtes : au-dessus de la moyenne avant la douzième minute, en dessous ensuite. Le patch 2.1.61 a réduit le coût en mana de ses compétences 1 et 2. Les mesures la placent en difficulté face à Joy, Mathilda, Kaja, Rafaela et Bruno, et à l'aise face à Johnson, Baxia, Alpha, Hanabi et Grock ; ses meilleurs partenaires mesurés sont Zhuxin et Valentina.",
    skills: [
      {
        type: "Passive",
        name: "Angry Gloom",
        description:
          "Gloom l'accélère ; chaque énergie d'ombre qu'il dévore l'améliore, jusqu'à cinq fois, ce qui augmente l'accélération et les dégâts des explosions.",
      },
      {
        type: "Skill 1",
        name: "Magic Shockwave",
        description:
          "Gloom part avec une onde de choc qui blesse et ralentit les ennemis en ligne ; s'il touche de l'énergie d'ombre, il la dévore et la fait exploser.",
      },
      {
        type: "Skill 2",
        name: "Shadow Energy",
        description:
          "De l'énergie d'ombre sur la zone visée, qui blesse et ralentit fortement un instant ; dévorée par Gloom, elle explose sur les ennemis proches. Fonctionne par charges, qui reviennent plus vite quand Gloom touche un héros.",
      },
      {
        type: "Ultimate",
        name: "Black Shoes",
        description:
          "La ramène là où elle était quatre secondes plus tôt, avec les PV et le mana qu'elle avait alors, plus une part de ses PV maximum, et l'accélère un instant.",
      },
    ],
    strengths: [
      "Un ultime qui la ramène en arrière avec ses PV d'alors",
      "Des explosions de plus en plus fortes à mesure que Gloom s'améliore",
      "Au-dessus de la moyenne avant la douzième minute selon les mesures",
      "À l'aise face à Johnson, Baxia et Alpha selon les mesures",
    ],
    weaknesses: [
      "Sous la moyenne en Honneur et en Gloire mythique",
      "Rendement mesuré sous la moyenne après la douzième minute",
      "En difficulté face à Joy, Mathilda et Kaja selon les mesures",
    ],
    strongAgainst: ["johnson", "baxia", "alpha", "hanabi", "grock"],
    weakAgainst: ["joy", "mathilda", "kaja", "rafaela", "bruno"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane, avec le même trio aux deuxième et troisième places, seul le sort changeant : Enchanted Talisman apporte réduction de recharge et régénération de mana, Glowing Wand brûle les cibles et réduit leurs soins et boucliers, et Wishing Lantern punit les cibles à beaucoup de PV. Il est associé à l'emblème de mage, au talent Lethal Ignition et au sort Purify.",
        items: ["Enchanted Talisman", "Glowing Wand", "Wishing Lantern"],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Purify",
      },
    ],
  },
  {
    slug: "harith",
    summary:
      "Mage de Gold lane qui enchaîne les bonds sous bouclier, dont la faille réduit les recharges, et qui vole d'autant plus de vie qu'il y a d'ennemis autour.",
    analysis:
      "Harith vit de ses bonds. Sa compétence 2 le fait bondir, lui donne un bouclier cumulable trois fois et renforce sa prochaine attaque de base, qui inflige des dégâts magiques et ralentit ; toucher un ennemi réduit nettement la recharge de la compétence. Sa compétence 1 crée un double de lui à distance : les deux envoient chacun une onde vers l'autre, qui blesse les ennemis sur son passage, et les ondes explosent en se rencontrant ; elle inflige plus de dégâts aux creeps. L'ultime ouvre une faille qui réduit d'emblée la recharge de sa compétence 2 et ralentit en continu les héros ennemis à l'intérieur ; chaque bond dans la faille réduit encore les recharges de ses compétences 1 et 2, et il y gagne de la résilience. Son passif lui donne du vol de vie hybride pour chaque héros ennemi proche, jusqu'à cinq.\n\n" +
      "Son taux de victoire mesuré est sous la moyenne à chaque rang, au plus bas en Mythique. Il est parmi les héros les moins joués et les moins bannis. Il est à son meilleur avant la douzième minute, sans atteindre la moyenne, puis baisse. Le patch 2.1.67 a revu sa courbe de puissance en gardant ses débuts de partie forts, pour lui ouvrir aussi la jungle : plus de dégâts sur les creeps et une attaque renforcée plus forte. Les mesures le placent nettement en difficulté face à Phoveus, puis face à Edith, Alucard, Minsitthar et Karrie, et à l'aise face à Lolita, Yve, Johnson, Suyou et Kagura ; ses meilleurs partenaires mesurés sont des tireurs, Beatrix et Clint en tête.",
    skills: [
      {
        type: "Passive",
        name: "Key Insight",
        description: "Du vol de vie hybride pour chaque héros ennemi proche, jusqu'à cinq.",
      },
      {
        type: "Skill 1",
        name: "Synchro Fission",
        description:
          "Un double de lui à distance : chacun envoie une onde vers l'autre, qui blesse les ennemis sur son passage, et les deux explosent en se rencontrant. Plus de dégâts sur les creeps.",
      },
      {
        type: "Skill 2",
        name: "Chrono Dash",
        description:
          "Un bond, un bouclier cumulable trois fois et une attaque de base renforcée qui inflige des dégâts magiques et ralentit. Toucher un ennemi réduit nettement la recharge ; attaque renforcée moins forte sur les tourelles.",
      },
      {
        type: "Ultimate",
        name: "Zaman Force",
        description:
          "Une faille qui réduit d'emblée la recharge de sa compétence 2 et ralentit en continu les héros ennemis à l'intérieur ; chaque bond dedans réduit encore les recharges de ses compétences 1 et 2. Il y gagne de la résilience.",
      },
    ],
    strengths: [
      "Des bonds répétés grâce aux réductions de recharge",
      "Un bouclier cumulable à chaque bond",
      "Un vol de vie qui grandit avec le nombre d'ennemis proches",
      "À l'aise face à Lolita, Yve et Johnson selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Rendement mesuré en baisse après la douzième minute",
      "Nettement en difficulté face à Phoveus selon les mesures",
    ],
    strongAgainst: ["lolita", "yve", "johnson", "suyou", "kagura"],
    weakAgainst: ["phoveus", "edith", "alucard", "minsitthar", "karrie"],
    builds: [
      {
        name: "Gold lane",
        context:
          "Le build le plus joué en Gold lane, et de très loin : Starlium Scythe ajoute des dégâts bruts et un ralentissement à l'attaque de base qui suit une compétence, Feather of Heaven des dégâts magiques à chaque attaque de base, et Holy Crystal augmente fortement sa puissance magique. Il est associé à l'emblème de mage, au talent Impure Rage et au sort Purify.",
        items: ["Starlium Scythe", "Feather of Heaven", "Holy Crystal"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Purify",
      },
    ],
  },
  {
    slug: "yve",
    summary:
      "Mage de Mid lane qui contrôle un large champ d'étoiles pendant de longues secondes, et que ses compétences protègent sous des boucliers.",
    analysis:
      "Yve contrôle de loin une grande zone. Son passif lui donne un bouclier chaque fois que ses compétences blessent un héros ennemi, jusqu'à trois. Sa compétence 1, à recharge courte, fait exploser de l'énergie sur la zone visée et l'accélère si elle touche, moitié moins sur un ennemi qui n'est pas un héros. Sa compétence 2 fait apparaître un cristal qui blesse les ennemis proches ; relancée, elle lui fait tirer un rayon dans la direction voulue pendant quelques secondes, qui blesse et ralentit, un peu plus à chaque coup sur une même cible. L'ultime crée un champ d'étoiles qui dure quinze secondes : en touchant l'écran, elle frappe une zone, en glissant, elle trace une ligne qui blesse en continu et ralentit, jusqu'à vingt fois. Les ennemis qui entrent dans le champ ou en sortent sont immobilisés un instant, une fois chacun. Pendant ce temps, elle ne peut pas être déplacée, et le champ reste même si elle est contrôlée, sauf en cas de suppression.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne à chaque rang, parmi les quinze meilleurs en Épique, où il monte nettement sur les trente derniers jours. Elle est pourtant l'une des héroïnes les moins jouées et la moins bannie du jeu. Elle est très forte dans les parties courtes, puis baisse et passe sous la moyenne après la quatorzième minute. Le patch 2.1.61 a réduit ses ralentissements, renforcé le bouclier de son passif et retouché la caméra de son ultime. Les mesures la placent nettement à l'aise face à Lolita, puis face à Barats, X.Borg, Hylos et Akai, et en difficulté face à Fanny, Freya, Harith, Ixia et Hayabusa ; ses meilleurs partenaires mesurés sont, et de loin, Zhuxin et Valentina.",
    skills: [
      {
        type: "Passive",
        name: "Galactic Power",
        description: "Un bouclier chaque fois que ses compétences blessent un héros ennemi, jusqu'à trois.",
      },
      {
        type: "Skill 1",
        name: "Void Blast",
        description:
          "Une explosion d'énergie sur la zone visée ; toucher un ennemi l'accélère, moitié moins si ce n'est pas un héros. Recharge courte.",
      },
      {
        type: "Skill 2",
        name: "Void Crystal",
        description:
          "Un cristal qui blesse les ennemis proches. Relancée : il tire un rayon dans la direction voulue pendant quelques secondes, qui blesse et ralentit, un peu plus à chaque coup sur une même cible.",
      },
      {
        type: "Ultimate",
        name: "Real World Manipulation",
        description:
          "Un champ d'étoiles de quinze secondes : elle y frappe une zone en touchant l'écran, ou trace une ligne qui blesse et ralentit en glissant, jusqu'à vingt fois. Les ennemis qui y entrent ou en sortent sont immobilisés un instant ; elle ne peut pas être déplacée pendant ce temps.",
      },
    ],
    strengths: [
      "Au-dessus de la moyenne à chaque rang selon les mesures",
      "Un ultime de zone qui dure et immobilise à l'entrée comme à la sortie",
      "Des boucliers à chaque compétence qui touche un héros",
      "Nettement à l'aise face à Lolita selon les mesures",
    ],
    weaknesses: [
      "Rendement mesuré sous la moyenne après la quatorzième minute",
      "Des ralentissements réduits au patch 2.1.61",
      "En difficulté face à Fanny, Freya et Harith selon les mesures",
    ],
    strongAgainst: ["lolita", "barats", "x-borg", "hylos", "akai"],
    weakAgainst: ["fanny", "freya", "harith", "ixia", "hayabusa"],
    builds: [
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane : Glowing Wand brûle les cibles et réduit leurs soins et boucliers, Genius Wand réduit la défense magique des héros touchés, et Brute Force Breastplate apporte PV et défense, et réduit la durée des contrôles subis une fois ses charges pleines. Il est associé à l'emblème commun, au talent Impure Rage et au sort Flicker.",
        items: ["Glowing Wand", "Genius Wand", "Brute Force Breastplate"],
        emblem: "All",
        talent: "Impure Rage",
        spell: "Flicker",
      },
      {
        name: "Mid lane dégâts",
        context:
          "Wishing Lantern à la place de Brute Force Breastplate, pour punir les cibles à beaucoup de PV : moins joué, pour un taux de victoire mesuré un peu plus élevé.",
        items: ["Glowing Wand", "Genius Wand", "Wishing Lantern"],
        emblem: "All",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
];
