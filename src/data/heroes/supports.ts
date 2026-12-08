import type { HeroAnalysis } from "@/lib/types";

/** Analyses of the supports. Factual data: see the sync. */
export const supports: HeroAnalysis[] = [
  {
    slug: "estes",
    summary:
      "Le soin le plus brut du jeu : son ultime régénère l'équipe entière pendant plusieurs secondes.",
    analysis:
      "Estes ne fait rien d'autre que soigner, mais il le fait à un volume qu'aucun autre soutien n'atteint. Dans un combat prolongé autour d'un objectif, son ultime peut annuler l'équivalent d'une composition entière de dégâts soutenus.\n\nCela en fait aussi le héros le plus dépendant du contexte de tout le jeu. Face à une équipe qui achète de la réduction de soins, ou qui possède un engagement capable de le supprimer en premier, il devient presque inutile. Il n'apporte qu'un ralentissement de zone, peu de dégâts et aucune mobilité : s'il ne soigne pas, il n'existe pas.",
    skills: [
      {
        type: "Passive",
        name: "Scripture of the Moon Elf",
        description:
          "Il accumule de l'énergie ; à cent cumuls, sa prochaine attaque de base est renforcée et rebondit sur les ennemis proches en les ralentissant. Le lien de sa compétence 1 accélère cette charge.",
      },
      {
        type: "Skill 1",
        name: "Moonlight Immersion",
        description: "Soigne un allié et se lie à lui quelques secondes : tous deux gagnent de la défense hybride, l'allié continue de récupérer des PV et Estes gagne de la vitesse.",
      },
      {
        type: "Skill 2",
        name: "Domain of Moon Goddess",
        description:
          "Un flot de lumière lunaire blesse les ennemis d'une zone, qui devient un domaine : les ennemis qui y sont restent visibles, et ceux qui en touchent le bord sont fortement ralentis.",
      },
      {
        type: "Ultimate",
        name: "Blessing of Moon Goddess",
        description:
          "Applique une version renforcée de sa compétence 1 à lui-même et à tous les alliés proches : soin immédiat et défense doublés, et un soin continu important pendant plusieurs secondes.",
      },
    ],
    strengths: [
      "Volume de soins inégalé sur la durée",
      "Rend les combats d'objectif très difficiles à perdre",
      "Simple à jouer correctement",
    ],
    weaknesses: [
      "Annulé par la réduction de soins",
      "Aucun contrôle fiable ni dégâts",
      "Cible prioritaire, et sans aucune fuite",
    ],
    strongAgainst: ["balmond", "alucard", "layla", "miya"],
    weakAgainst: ["franco", "chou", "khufra", "baxia", "gusion"],
    builds: [
      {
        name: "Roam soins",
        context:
          "Recharge et mana d'abord : le nombre d'ultimes lancés compte plus que leur puissance unitaire.",
        items: [
          "Tough Boots",
          "Magic Shoes",
          "Winter Crown",
          "Enchanted Talisman",
          "Immortality",
          "Valkyrie's Shield",
        ],
        emblem: "Emblème de soutien",
        talent: "Focusing Mark",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "angela",
    summary:
      "Soutien qui s'attache à un allié à travers la carte pour le renforcer et le protéger à distance.",
    analysis:
      "Angela joue une seconde partie en parallèle de la sienne. Son ultime lui permet de rejoindre n'importe quel allié où qu'il soit, en lui donnant un bouclier, et lance ses compétences sans coût en mana pendant qu'elle est attachée — elle devient littéralement une extension du joueur choisi.\n\nBien utilisée, elle permet à un porteur de plonger avec une sécurité qu'il n'aurait jamais seul, et elle apparaît à l'autre bout de la carte pour renverser une escarmouche. Mal utilisée, elle passe la partie attachée au mauvais joueur et n'influence rien.",
    skills: [
      {
        type: "Passive",
        name: "Smart Heart",
        description:
          "Chaque compétence lancée lui donne un peu de vitesse de déplacement, en se cumulant ; attachée à un allié, c'est lui qui en profite.",
      },
      {
        type: "Skill 1",
        name: "Love Waves",
        description: "Projette une onde qui blesse les ennemis touchés et y pose une marque cumulable, qui augmente les dégâts et ralentit, tout en soignant les alliés touchés. Jusqu'à cinq charges ; attachée à un allié, sa recharge est divisée par deux.",
      },
      {
        type: "Skill 2",
        name: "Puppet-on-a-String",
        description:
          "Relie un ennemi par un fil qui le ralentit de plus en plus ; s'il est toujours relié au bout de trois secondes, il est immobilisé et subit de lourds dégâts, accrus par les marques de la compétence 1.",
      },
      {
        type: "Ultimate",
        name: "Heartguard",
        description:
          "Donne un bouclier à un allié n'importe où sur la carte, puis s'attache à lui après une canalisation : elle lance alors ses compétences sans coût en mana.",
      },
    ],
    strengths: [
      "Présence globale : intervient partout sur la carte",
      "Bouclier qui sauve réellement un porteur plongé",
      "Excellente en duo coordonné",
    ],
    weaknesses: [
      "Extrêmement fragile en dehors de son ultime",
      "Sa valeur dépend du niveau de l'allié choisi",
      "Facile à tuer pendant qu'elle est attachée si le porteur tombe",
    ],
    strongAgainst: ["layla", "miya", "balmond"],
    weakAgainst: ["franco", "khufra", "chou", "natalia"],
    builds: [
      {
        name: "Roam protection",
        context:
          "Recharge d'abord, puis de la résistance : Angela doit pouvoir relancer son ultime souvent.",
        items: [
          "Tough Boots",
          "Magic Shoes",
          "Winter Crown",
          "Enchanted Talisman",
          "Immortality",
          "Radiant Armor",
        ],
        emblem: "Emblème de soutien",
        talent: "Focusing Mark",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "mathilda",
    summary:
      "Soutien de mobilité : elle emmène un allié avec elle, pour engager ou pour extraire.",
    analysis:
      "Mathilda est le soutien le plus polyvalent du jeu actuel. Sa compétence 2 embarque un allié dans son déplacement, ce qui permet aussi bien d'amener un combattant au contact que de sortir un tireur d'une mauvaise position. Son ultime, lui, verrouille une cible et sert d'initiation ciblée.\n\nElle inflige aussi des dégâts magiques conséquents, ce qui la rend jouable en assassin secondaire quand la partie tourne mal. Sa difficulté tient à la lecture : chaque déplacement engage deux joueurs à la fois, et une erreur coûte deux morts au lieu d'une.",
    skills: [
      {
        type: "Passive",
        name: "Ancestral Guidance",
        description:
          "Elle accumule de l'énergie en se déplaçant ; une fois chargée, sa prochaine attaque de base est renforcée et lui donne un regain de vitesse.",
      },
      {
        type: "Skill 1",
        name: "Soul Bloom",
        description:
          "Attire des esprits à mesure qu'elle se déplace ; à la fin de la durée, ou relancée, elle les envoie frapper les ennemis proches, qu'ils révèlent un instant.",
      },
      {
        type: "Skill 2",
        name: "Guiding Wind",
        description:
          "Bondit dans une direction et s'entoure d'un champ qui lui donne un bouclier et de la vitesse. Le premier allié qui touche le champ est guidé jusqu'à elle, avec le même bonus de vitesse.",
      },
      {
        type: "Ultimate",
        name: "Circling Eagle",
        description:
          "Marque un héros adverse et tourne autour de lui en le ralentissant, ses esprits frappant les ennemis proches. À la fin, elle fond sur la cible marquée en projetant en l'air les ennemis sur sa trajectoire.",
      },
    ],
    strengths: [
      "Repositionne un allié, en attaque comme en défense",
      "Dégâts réels pour un soutien",
      "Rotations de carte très rapides",
    ],
    weaknesses: [
      "Une erreur de déplacement engage deux joueurs",
      "Aucun soin",
      "Fragile si l'ultime est utilisé à vide",
    ],
    strongAgainst: ["layla", "estes", "cecilion", "pharsa"],
    weakAgainst: ["khufra", "franco", "diggie"],
    builds: [
      {
        name: "Roam mobilité",
        context:
          "Un peu de dégâts pour rester une menace, le reste en recharge et en résistance.",
        items: [
          "Tough Boots",
          "Enchanted Talisman",
          "Winter Crown",
          "Immortality",
          "Valkyrie's Shield",
          "Divine Glaive",
        ],
        emblem: "Emblème de soutien",
        talent: "Focusing Mark",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "rafaela",
    summary:
      "Soutien de soin et de résurrection, qui ramène un allié tombé sans attendre la fin de son délai de réapparition.",
    analysis:
      "Rafaela combine soin, vitesse et contrôle. Sa compétence 2 soigne les alliés proches, davantage le plus blessé, et leur donne de la vitesse avec une brève immunité aux ralentissements ; sa compétence 1 frappe automatiquement les trois ennemis les plus proches, les révèle et les ralentit ; son ultime étourdit sur une ligne. Son passif, surtout, permet de ressusciter un allié tombé, qui réapparaît à la base : une élimination adverse coûte donc moins cher à son équipe.\n\n" +
      "Le patch 2.1.88 a nettement réduit la recharge de base de la résurrection, tout en augmentant la part qui dépend du délai de réapparition de l'allié, renforcé la compétence 1 et baissé le coût en mana de ses autres compétences. Son taux de victoire mesuré est aujourd'hui très au-dessus de la moyenne, et son taux de bannissement monte sur les trente derniers jours. Sa limite est l'engagement : un seul contrôle, à viser en ligne droite. Les mesures la placent en difficulté face à Ixia, Odette, Estes, Layla et Silvanna.",
    skills: [
      {
        type: "Passive",
        name: "Divine Resurrection",
        description:
          "À intervalle régulier, une compétence spéciale ressuscite un allié tombé après une courte canalisation ; il réapparaît à la base avec un gain de vitesse. La recharge dépend du délai de réapparition de l'allié et ne profite pas de la réduction de recharge.",
      },
      {
        type: "Skill 1",
        name: "Light of Retribution",
        description:
          "Frappe automatiquement les trois ennemis les plus proches, les révèle brièvement et les ralentit. Les cibles touchées à nouveau peu après subissent davantage de dégâts, en se cumulant.",
      },
      {
        type: "Skill 2",
        name: "Holy Healing",
        description:
          "Soigne les alliés proches, avec un soin supplémentaire pour elle et l'allié le plus blessé, et leur donne de la vitesse et une brève immunité aux ralentissements. La puissance magique augmente ce bonus de vitesse.",
      },
      {
        type: "Ultimate",
        name: "Holy Baptism",
        description:
          "Un rayon en ligne droite qui blesse et étourdit les ennemis touchés. Son seul contrôle : à lancer sur un engagement adverse ou sur une cible déjà ralentie par la compétence 1.",
      },
    ],
    strengths: [
      "Ressuscite un allié tombé sans attendre la fin de son délai",
      "Un soin de groupe avec vitesse et immunité aux ralentissements",
      "Une compétence 1 à ciblage automatique qui révèle les ennemis",
      "Taux de victoire mesuré très au-dessus de la moyenne",
    ],
    weaknesses: [
      "Un seul contrôle, à viser en ligne droite",
      "Taux de victoire mesuré plus bas dans les parties longues, même s'il reste élevé",
      "En difficulté face à Ixia, Odette et Estes selon les mesures",
    ],
    strongAgainst: ["natalia", "valir", "karrie", "marcel", "alice"],
    weakAgainst: ["ixia", "odette", "estes", "layla", "silvanna"],
    builds: [
      {
        name: "Roam de soin",
        context:
          "Le build le plus joué : Flask of the Oasis protège les alliés soignés à bas PV et réduit ses recharges, Enchanted Talisman apporte recharge et mana, Queen's Wings la survie. Les joueurs hésitent entre Impure Rage et Focusing Mark, avec des taux de victoire mesurés très proches.",
        items: ["Flask of the Oasis", "Enchanted Talisman", "Queen's Wings"],
        emblem: "Emblème de soutien",
        talent: "Impure Rage",
        spell: "Revitalize",
      },
    ],
  },
  {
    slug: "floryn",
    summary:
      "Soutien de soin global : son ultime soigne toute l'équipe, où qu'elle se trouve sur la carte.",
    analysis:
      "Floryn soigne à distance et sans avoir besoin de viser ses alliés. Sa compétence 1 vise un ennemi, et des fruits de soin rebondissent ensuite vers les alliés proches ; sa compétence 2 étourdit brièvement et révèle les ennemis touchés ; son ultime soigne deux fois l'ensemble de l'équipe, quelle que soit la distance, et renforce un instant les boucliers et la régénération. Sa lanterne améliore ses statistiques et peut être partagée avec un allié, qui reçoit alors un bonus à chacun de ses soins.\n\n" +
      "Son rendement mesuré dépend fortement de la durée de partie : taux de victoire élevé dans les parties courtes, sous cinquante pour cent passé la dix-huitième minute. Le patch 2.1.88 a réduit le coût en mana de ses deux premières compétences. Ses meilleurs duos mesurés sont avec Carmilla et Atlas, et les mesures la placent nettement en difficulté face à Lolita, puis face à Yin, Ixia, Baxia et Silvanna.",
    skills: [
      {
        type: "Passive",
        name: "Dew",
        description:
          "Sa lanterne améliore peu à peu ses statistiques et ne se vend jamais. Hors combat, elle peut en confier la fleur à un allié, qui gagne un bonus chaque fois qu'elle le soigne.",
      },
      {
        type: "Skill 1",
        name: "Sow",
        description:
          "Lance une graine sur un ennemi ; des fruits de soin en jaillissent et rebondissent vers les alliés proches. Elle harcèle et soigne avec la même compétence.",
      },
      {
        type: "Skill 2",
        name: "Sprout",
        description:
          "Une boule d'énergie qui explose sur le premier ennemi touché, étourdit brièvement les ennemis proches et révèle leur position un instant.",
      },
      {
        type: "Ultimate",
        name: "Bloom",
        description:
          "Soigne deux fois tous les héros alliés, où qu'ils soient sur la carte, et renforce un court instant leurs boucliers et leur régénération. De quoi sauver un allié isolé ou faire basculer un combat lointain.",
      },
    ],
    strengths: [
      "Un ultime qui soigne toute l'équipe sans limite de distance",
      "Un soin sans avoir à viser un allié, via la compétence 1",
      "Étourdissement et révélation sur la compétence 2",
      "Un bonus de soin partagé avec un allié grâce à la lanterne",
    ],
    weaknesses: [
      "Taux de victoire mesuré en forte baisse dans les parties longues",
      "Un contrôle très bref",
      "Nettement en difficulté face à Lolita selon les mesures",
    ],
    strongAgainst: ["marcel", "alice", "x-borg", "faramis", "ling"],
    weakAgainst: ["lolita", "yin", "ixia", "baxia", "silvanna"],
    builds: [
      {
        name: "Roam de soin",
        context:
          "Le build de référence, très largement majoritaire : la lanterne, Flask of the Oasis pour le bouclier sur les alliés soignés à bas PV, Fleeting Time pour raccourcir la recharge de l'ultime à chaque élimination ou assistance.",
        items: ["Lantern of Hope", "Flask of the Oasis", "Fleeting Time"],
        emblem: "Emblème de soutien",
        talent: "Focusing Mark",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "carmilla",
    summary:
      "Tank de soutien qui lie les ennemis entre eux : un contrôle ou des dégâts sur l'un se propagent aux autres.",
    analysis:
      "Carmilla vit au contact. Son passif lui fait voler une partie des défenses des héros qu'elle touche, ses fleurs tournent autour d'elle en blessant, en ralentissant de plus en plus et en la soignant, et sa compétence 2 accumule de la vitesse avant de se relancer sur une cible pour l'étourdir, d'autant plus longtemps que la charge a duré. Son ultime maudit une zone : les ennemis qui y restent sont immobilisés puis liés, et tant qu'ils restent proches, un contrôle subi par l'un s'applique aux autres, avec une partie des dégâts.\n\n" +
      "Cette mécanique rend sa valeur très dépendante de ses alliés : ses meilleurs duos mesurés montrent des écarts parmi les plus forts relevés, avec Diggie, Floryn, Mathilda et Chip. Si les ennemis s'écartent les uns des autres, le lien se rompt. Elle figure parmi les héros renforcés du patch 2.1.88, sans détail publié sur le wiki. Les mesures la placent en difficulté face à X.Borg, Valentina, Natalia et Lesley.",
    skills: [
      {
        type: "Passive",
        name: "Vampire Pact",
        description:
          "Chaque fois qu'elle blesse un héros adverse, elle lui vole une partie de ses défenses physique et magique pour quelques secondes, en se cumulant, avec un délai avant de pouvoir revoler le même héros.",
      },
      {
        type: "Skill 1",
        name: "Crimson Flower",
        description:
          "Trois fleurs tournent autour d'elle, blessent les ennemis et les ralentissent de plus en plus. Chaque coup de fleur la soigne, beaucoup moins sur les sbires.",
      },
      {
        type: "Skill 2",
        name: "Bloodbath",
        description:
          "Accumule de l'énergie en gagnant de la vitesse, puis se relance sur un héros ou un monstre pour le blesser et l'étourdir. Plus la charge a duré, plus les dégâts et l'étourdissement sont forts.",
      },
      {
        type: "Ultimate",
        name: "Curse of Blood",
        description:
          "Maudit une zone qui ralentit, puis immobilise et lie les ennemis restés dedans. Un contrôle subi par un ennemi lié s'applique aux autres, qui reçoivent aussi une partie des dégâts ; le lien se rompt s'ils s'éloignent les uns des autres.",
      },
    ],
    strengths: [
      "Contrôles et dégâts partagés entre les ennemis liés",
      "Vole des défenses aux héros qu'elle touche",
      "Un soin continu pendant que ses fleurs frappent",
      "Un étourdissement dont la durée grandit avec la charge",
    ],
    weaknesses: [
      "Un lien rompu dès que les ennemis s'écartent",
      "Une valeur très dépendante des alliés qui exploitent le lien",
      "En difficulté face à X.Borg, Valentina et Natalia selon les mesures",
    ],
    strongAgainst: ["chip", "popol-and-kupa", "gloo", "minotaur"],
    weakAgainst: ["x-borg", "valentina", "natalia", "lesley"],
    builds: [
      {
        name: "Roam au contact",
        context:
          "Le build le plus joué, largement : Cursed Helmet brûle les ennemis autour d'elle et entretient ainsi le vol de défenses de son passif, Dominance Ice réduit leurs soins, Antique Cuirass affaiblit les dégâts physiques de ceux qui la touchent avec des compétences.",
        items: ["Cursed Helmet", "Dominance Ice", "Antique Cuirass"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Petrify",
      },
    ],
  },
  {
    slug: "marcel",
    summary:
      "Soutien de contrôle dont l'ultime fige tout ce qui se trouve dans une large zone, sauf lui et les alliés qu'il a protégés.",
    analysis:
      "Marcel joue avec Clemar, son âme photographe. Son passif photographie automatiquement les héros ennemis proches, les fige un instant, leur inflige des dégâts bruts et donne un bouclier de même valeur à Marcel et à un allié proche ; ses attaques de base augmentent avec ses résistances, et ses PV supplémentaires deviennent de la résistance hybride. Sa compétence 2 l'accélère, davantage quand il court vers un héros ennemi, puis le fait bondir en laissant derrière lui la zone de sa compétence 1, qui ralentit fortement les héros puis les frappe après un court délai. L'ultime fige pendant deux secondes toutes les unités d'une large zone, projectiles compris, et ne laisse libres que Marcel et les alliés qui portent son bouclier.\n\n" +
      "Ses mesures sont parmi les plus fortes du jeu : deuxième taux de victoire de tous les héros, et un bannissement qui grimpe avec le rang, rare en Épique, dans plus de deux parties sur trois en Gloire mythique. Il est surtout redoutable tôt : son taux de victoire est au plus haut dans les parties les plus courtes et baisse ensuite à chaque tranche de durée. Le patch 2.2.16 a allongé les recharges de ses compétences 1 et 2 et de son ultime. Les mesures le placent en difficulté face à Floryn, Angela, Lesley, Esmeralda et Cyclops ; son meilleur partenaire mesuré est Kalea.",
    skills: [
      {
        type: "Passive",
        name: "Platinum Snap",
        description:
          "Clemar photographie automatiquement les héros ennemis proches de Marcel : la cible est figée un instant et subit des dégâts bruts, et Marcel comme un allié proche reçoivent un bouclier de même valeur, une fois par cible à intervalle régulier. Ses attaques de base augmentent avec ses résistances.",
      },
      {
        type: "Skill 1",
        name: "Framed Moment",
        description:
          "Une zone autour de Marcel qui ralentit fortement les héros ennemis, puis les frappe après un court délai. Ses dégâts augmentent avec ses résistances physique et magique.",
      },
      {
        type: "Skill 2",
        name: "Tracking Shot",
        description:
          "L'accélère quelques secondes, nettement plus en direction d'un héros ennemi. Relancée, il bondit en laissant un double, tandis que la zone de la compétence 1 reste à sa place : de quoi entrer, poser la zone et ressortir.",
      },
      {
        type: "Ultimate",
        name: "Golden Hour",
        description:
          "Après un court délai, fige pendant deux secondes toutes les unités d'une large zone, qui ne subissent plus que les effets de Marcel ; les projectiles s'y figent aussi. Réinitialise son passif pour chaque héros ennemi pris, et les alliés porteurs de son bouclier y restent libres.",
      },
    ],
    strengths: [
      "Deuxième taux de victoire mesuré de tous les héros",
      "Un ultime qui fige toute une zone, projectiles compris",
      "Un bouclier automatique pour lui et un allié",
      "Très fort dans les parties courtes selon les mesures",
    ],
    weaknesses: [
      "Banni dans plus de deux parties sur trois en Gloire mythique",
      "Rendement mesuré en baisse à mesure que la partie s'allonge",
      "En difficulté face à Floryn, Angela et Lesley selon les mesures",
    ],
    strongAgainst: ["atlas", "sun", "akai", "popol-and-kupa", "valentina"],
    weakAgainst: ["floryn", "angela", "lesley", "esmeralda", "cyclops"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam : Thunder Belt et Dominance Ice apportent les résistances dont profitent ses attaques et sa compétence 1, Dominance Ice réduit en plus les soins et boucliers des ennemis proches, et Flask of the Oasis augmente les soins donnés et protège un allié en danger.",
        items: ["Thunder Belt", "Dominance Ice", "Flask of the Oasis"],
        emblem: "Emblème de soutien",
        talent: "Concussive Blast",
        spell: "Revitalize",
      },
      {
        name: "Roam Flicker",
        context:
          "Les mêmes objets avec Quantum Charge et Flicker : presque aussi joués, pour un taux de victoire mesuré plus bas que la version Revitalize.",
        items: ["Thunder Belt", "Dominance Ice", "Flask of the Oasis"],
        emblem: "Emblème de soutien",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "kalea",
    summary:
      "Soutien combattante qui pose des zones d'eau et les absorbe pour renforcer ses attaques, projette les héros en l'air et les écrase d'un coup de queue.",
    analysis:
      "Kalea alterne compétences et attaques renforcées. Chaque compétence pose une zone d'eau au sol ; lancer une compétence à l'intérieur l'absorbe et renforce ses trois prochaines attaques de base : la première la fait bondir sur la cible, la deuxième enchaîne une rafale de coups qui la soigne, elle et l'allié proche le plus blessé, et la troisième frappe la zone autour de la cible d'un coup de queue et crée une nouvelle zone d'eau. Sa compétence 1, à recharge très courte, fait déferler une vague qui blesse et ralentit les ennemis proches. Sa compétence 2 la fait charger et percuter le premier héros rencontré, qu'elle projette en l'air ; si elle heurte un obstacle ou le bord d'une zone d'eau, elle s'élance en l'air et peut retomber sur la zone visée en projetant à nouveau les ennemis. L'ultime saisit un héros avec sa queue et l'écrase dans la direction choisie, insensible aux contrôles pendant l'action, en blessant la cible et ses voisins.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne, porté par la Gloire mythique : dans la moyenne aux autres rangs, elle y est nettement plus forte, et c'est là qu'elle est le plus souvent bannie, dans environ une partie sur sept. Elle est surtout forte dans les parties de moins de douze minutes. Les patchs 2.2.16 et 2.2.16a l'ont renforcée coup sur coup, pour qu'elle menace davantage seule. Ses meilleurs partenaires mesurés, avec des écarts très nets, sont Diggie, Floryn et Marcel. Les mesures la placent en difficulté face à Hanabi, Miya, Phoveus, Balmond et Tigreal.",
    skills: [
      {
        type: "Passive",
        name: "Surge of Life",
        description:
          "Chaque compétence pose une zone d'eau ; lancer une compétence à l'intérieur l'absorbe et renforce ses trois prochaines attaques de base : un bond sur la cible, une rafale qui la soigne avec l'allié proche le plus blessé, puis un coup de queue en zone qui crée une nouvelle zone d'eau.",
      },
      {
        type: "Skill 1",
        name: "Wavebreaker",
        description:
          "Frappe le sol et fait déferler une vague qui blesse et ralentit les ennemis proches. Sa recharge est très courte : c'est ce qui pose et absorbe le plus souvent ses zones d'eau.",
      },
      {
        type: "Skill 2",
        name: "Tidal Strike",
        description:
          "Charge et percute le premier héros rencontré, qu'elle projette en l'air. En heurtant un obstacle ou le bord d'une zone d'eau, elle s'élance en l'air ; relancée, elle retombe sur la zone visée et projette à nouveau les ennemis.",
      },
      {
        type: "Ultimate",
        name: "Tsunami Slam",
        description:
          "Saisit un héros ennemi avec sa queue et l'écrase dans la direction choisie au joystick, insensible aux contrôles pendant l'action ; la chute blesse la cible et les ennemis proches.",
      },
    ],
    strengths: [
      "Une projection en l'air répétable avec la compétence 2",
      "Un soin pour elle et l'allié le plus blessé",
      "Taux de victoire mesuré nettement plus haut en Gloire mythique",
      "De très bons duos mesurés avec Diggie, Floryn et Marcel",
    ],
    weaknesses: [
      "Dans la moyenne seulement hors Gloire mythique selon les mesures",
      "Rendement mesuré en baisse après la douzième minute",
      "En difficulté face à Hanabi, Miya et Phoveus selon les mesures",
    ],
    strongAgainst: ["fanny", "yve", "mathilda", "valentina", "khufra"],
    weakAgainst: ["hanabi", "miya", "phoveus", "balmond", "tigreal"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam : Fleeting Time réduit la recharge de l'ultime à chaque élimination ou assistance, Dominance Ice apporte des résistances et réduit les soins et boucliers des ennemis proches, et Oracle renforce les soins reçus, dont ceux de son passif. Il est associé à l'emblème de tank, au talent Concussive Blast et au sort Flicker.",
        items: ["Fleeting Time", "Dominance Ice", "Oracle"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
      {
        name: "Roam Oracle",
        context:
          "Les mêmes objets en commençant par Oracle : le deuxième build le plus joué, pour un taux de victoire mesuré nettement plus élevé.",
        items: ["Oracle", "Dominance Ice", "Fleeting Time"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "kaja",
    summary:
      "Support de roam qui saisit les héros ennemis au lasso : son ultime les piège dans une zone qu'il peut traîner avec lui, et sa compétence 2 le fait voler au-dessus des obstacles.",
    analysis:
      "Kaja paralyse tout ce qu'il touche : grâce à son passif, les dégâts de ses compétences ralentissent brièvement les héros et les unités invoquées ennemis et réduisent leurs dégâts pendant cinq secondes. Sa compétence 1 lance un anneau d'éclairs qui s'étend puis revient vers lui, blesse les ennemis touchés et lui rend des PV, moins pour les coups suivants. Sa compétence 2 le fait foncer vers la zone visée, insensible aux contrôles pendant le trajet : à l'arrivée, il repousse et étourdit les ennemis proches, puis passe en vol. En vol, il ignore les obstacles et gagne de la vitesse de déplacement, mais tourne moins facilement, et ses attaques de base, lancées en mouvement, blessent les ennemis autour de lui ; ses coups prolongent le vol, et la compétence 2 se recharge alors en quatre secondes. L'ultime lance un lasso d'éclairs sur une zone : après un court délai, les héros ennemis restés dedans sont blessés et piégés deux secondes et demie, et Kaja peut traîner le lasso, qui rétrécit et entraîne avec lui les ennemis à sa bordure, sans interrompre leurs compétences.\n\n" +
      "Ses chiffres mesurés montrent un héros surtout redouté à haut niveau : il est parmi les plus bannis du jeu en Gloire mythique et souvent banni en Honneur mythique, presque jamais en Épique, pour un taux de victoire un peu sous la moyenne à chaque rang, plus bas aux premiers rangs. Il est au-dessus de la moyenne dans les parties de moins de quatorze minutes et sous la moyenne ensuite. Le patch 2.2.16 a raccourci la recharge de sa compétence 1 et ajouté de la régénération de PV selon sa puissance magique ; le 2.2.23 a rendu son vol plus maniable et plus facile à prolonger, et allongé légèrement le délai de l'ultime, en échange de quoi les cibles insensibles aux contrôles ne peuvent plus quitter la zone. Son build le plus joué associe Thunder Belt, Fleeting Time et Dominance Ice. Les mesures le placent nettement en difficulté face à Odette, puis face à Lunox, Zhask, Saber et Marcel, et à l'aise face à Valir, Akai, Grock, Baxia et Alpha ; ses meilleurs partenaires mesurés sont Kalea, Floryn et Saber.",
    skills: [
      {
        type: "Passive",
        name: "Wings of Lightning",
        description:
          "Les dégâts de ses compétences ralentissent brièvement les héros et les unités invoquées ennemis et réduisent leurs dégâts pendant cinq secondes.",
      },
      {
        type: "Skill 1",
        name: "Ring of Order",
        description:
          "Un anneau d'éclairs qui s'étend puis revient vers lui, blesse les ennemis touchés et lui rend des PV, moins pour les coups suivants.",
      },
      {
        type: "Skill 2",
        name: "Soaring Wings",
        description:
          "Fonce vers la zone visée, insensible aux contrôles, puis repousse et étourdit les ennemis proches à l'arrivée et passe en vol : il ignore les obstacles, attaque en se déplaçant, et ses coups prolongent le vol. La compétence se recharge alors en quatre secondes.",
      },
      {
        type: "Ultimate",
        name: "Divine Binding",
        description:
          "Un lasso d'éclairs sur une zone : après un court délai, les héros ennemis restés dedans sont blessés et piégés deux secondes et demie. Kaja peut traîner le lasso, qui rétrécit et entraîne les ennemis à sa bordure.",
      },
    ],
    strengths: [
      "Un ultime qui piège plusieurs héros et les traîne avec lui",
      "Des compétences qui ralentissent et affaiblissent tout ce qu'elles touchent",
      "Insensible aux contrôles pendant le dash de sa compétence 2",
      "Au-dessus de la moyenne dans les parties de moins de quatorze minutes",
    ],
    weaknesses: [
      "Sous la moyenne après la quatorzième minute",
      "Un vol qui limite sa capacité à tourner",
      "Nettement en difficulté face à Odette selon les mesures",
    ],
    strongAgainst: ["valir", "akai", "grock", "baxia", "alpha"],
    weakAgainst: ["odette", "lunox", "zhask", "saber", "marcel"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam tous rangs confondus, en Épique, en Honneur mythique et en Gloire mythique : Thunder Belt apporte PV, résistances et une attaque de base renforcée toutes les quatre secondes, Fleeting Time des PV, de la réduction de recharge et une recharge de l'ultime raccourcie à chaque élimination ou assistance, et Dominance Ice des résistances et une réduction des soins et boucliers des ennemis proches. Il est associé à l'emblème de soutien, au talent Quantum Charge et au sort Flicker.",
        items: ["Thunder Belt", "Fleeting Time", "Dominance Ice"],
        emblem: "Emblème de soutien",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
      {
        name: "Roam, Brute Force Breastplate",
        context:
          "Brute Force Breastplate à la place de Dominance Ice : deuxième build le plus joué tous rangs confondus et le plus joué en Légende et en Mythique, pour un taux de victoire mesuré un peu plus bas.",
        items: ["Thunder Belt", "Fleeting Time", "Brute Force Breastplate"],
        emblem: "Emblème de soutien",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "diggie",
    summary:
      "Support de roam qui protège son équipe des contrôles : son ultime retire les effets négatifs des alliés proches et les rend insensibles aux contrôles, et sa mort ne l'empêche pas de continuer à jouer.",
    analysis:
      "Diggie reste utile même mort : à sa mort, son passif le ramène sous forme d'œuf, inciblable, capable de se déplacer et d'utiliser d'autres compétences, avant de réapparaître là où il se trouve. Sa compétence 1 lance une alarme-hibou qui reste en place jusqu'à vingt-cinq secondes, puis poursuit le premier ennemi à portée et explose en le blessant et en le ralentissant ; chaque héros touché lui donne des charges qui augmentent les dégâts de la compétence, dont il perd la moitié en mourant, et jusqu'à cinq alarmes peuvent exister en même temps. Sa compétence 2 marque un héros ennemi pendant quatre secondes, puis le ramène à sa position de départ en le blessant et en le ralentissant brièvement, plus tôt s'il sort du cercle. L'ultime retire tous les effets négatifs des héros alliés proches, lui compris, leur donne un bouclier et les rend insensibles aux contrôles pendant deux secondes.\n\n" +
      "Ses chiffres mesurés sont parmi les meilleurs du jeu : l'un des cinq taux de victoire les plus élevés tous rangs confondus, de mieux en mieux à mesure que le rang monte, alors qu'il est l'un des héros les moins joués. Il est surtout fort dans les parties courtes, très au-dessus de la moyenne avant la douzième minute, puis de moins en moins, tout en restant au-dessus de la moyenne. Le patch 1.8.92 a réduit à deux secondes la durée de son ultime, jugé trop efficace contre les héros à contrôles, et le 2.1.88 a revu ses attributs et le coût en mana de ses compétences. Ses deux builds les plus joués partagent Flask of the Oasis et Fleeting Time et ont des taux de victoire mesurés très élevés, surtout avec Guardian Helmet. Les mesures le placent à l'aise face à Zhuxin, Alice, Obsidia, Fredrinn et Guinevere, et en difficulté face à Franco, Hanzo, Sun, Yin et Zhask ; ses meilleurs partenaires mesurés sont Baxia, Kalea et Saber, avec de très grands écarts.",
    skills: [
      {
        type: "Passive",
        name: "Young Again",
        description:
          "À sa mort, Diggie revient sous forme d'œuf, inciblable, capable de se déplacer et d'utiliser d'autres compétences, puis réapparaît là où il se trouve.",
      },
      {
        type: "Skill 1",
        name: "Auto Alarm Bomb",
        description:
          "Une alarme-hibou qui attend jusqu'à vingt-cinq secondes, poursuit le premier ennemi à portée et explose en blessant et en ralentissant. Les héros touchés augmentent les dégâts de la compétence ; jusqu'à cinq alarmes à la fois.",
      },
      {
        type: "Skill 2",
        name: "Reverse Time",
        description:
          "Marque un héros ennemi pendant quatre secondes, puis le ramène à sa position de départ en le blessant et en le ralentissant brièvement ; plus tôt s'il sort du cercle.",
      },
      {
        type: "Ultimate",
        name: "Time Journey",
        description:
          "Retire tous les effets négatifs des héros alliés proches, lui compris, leur donne un bouclier et les rend insensibles aux contrôles pendant deux secondes.",
      },
    ],
    strengths: [
      "Un ultime qui retire les effets négatifs et protège des contrôles les alliés proches",
      "Toujours utile après sa mort, sous forme d'œuf inciblable",
      "Taux de victoire mesuré parmi les plus élevés du jeu",
      "À l'aise face à Zhuxin et Alice selon les mesures",
    ],
    weaknesses: [
      "L'un des héros les moins joués",
      "Un ultime à longue recharge",
      "En difficulté face à Franco, Hanzo et Sun selon les mesures",
    ],
    strongAgainst: ["zhuxin", "alice", "obsidia", "fredrinn", "guinevere"],
    weakAgainst: ["franco", "hanzo", "sun", "yin", "zhask"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam, à chaque rang, avec un taux de victoire mesuré très élevé : Flask of the Oasis renforce les soins et protège d'un bouclier supplémentaire un allié tombé bas, Fleeting Time raccourcit la recharge de l'ultime à chaque élimination ou assistance, et Guardian Helmet apporte beaucoup de PV et de régénération. Il est associé à l'emblème de soutien, au talent Focusing Mark et au sort Revitalize.",
        items: ["Flask of the Oasis", "Fleeting Time", "Guardian Helmet"],
        emblem: "Emblème de soutien",
        talent: "Focusing Mark",
        spell: "Revitalize",
      },
      {
        name: "Roam, Dominance Ice",
        context:
          "Dominance Ice à la place de Guardian Helmet, pour des résistances et une réduction des soins et boucliers des ennemis proches : presque aussi joué, pour un taux de victoire mesuré un peu plus bas.",
        items: ["Flask of the Oasis", "Fleeting Time", "Dominance Ice"],
        emblem: "Emblème de soutien",
        talent: "Focusing Mark",
        spell: "Revitalize",
      },
    ],
  },
  {
    slug: "faramis",
    summary:
      "Soutien et mage qui traverse les murs pour marquer puis attirer les héros ennemis. Son ultime fait passer ses alliés à l'état de spectre, suivi d'une brève résurrection.",
    analysis:
      "Faramis se nourrit des âmes. Quand ses compétences blessent un héros ou une invocation ennemie, elles laissent des fragments d'âme ; en les ramassant, il récupère des PV et gagne de la puissance magique, cumulable, et à sa mort il les consomme pour réduire son temps de réapparition. Sa compétence 1 le fait passer quelques secondes dans l'ombre : il gagne une forte accélération et des résistances, traverse les murs, et blesse et marque les héros ennemis qu'il touche ; en sortant de l'ombre, plus tôt s'il relance la compétence, il attire tous les héros marqués vers lui et les blesse de nouveau. Sa compétence 2, à recharge courte, blesse en éventail devant lui, puis l'énergie rebondit sur les ennemis proches. L'ultime transforme ses alentours en royaume des morts pendant six secondes : les héros alliés à l'intérieur, lui compris, passent à l'état de spectre, avec des PV et une accélération en plus ; quand cet état se brise, ils se purgent de leurs effets négatifs et entrent brièvement en état de résurrection. Quitter le royaume met fin à l'état de spectre.\n\n" +
      "Son taux de victoire mesuré est sous la moyenne de l'Épique à l'Honneur mythique, puis au-dessus en Gloire mythique, et il est parmi les héros les moins joués à chaque rang. Il est meilleur à mesure que la partie s'allonge. En Épique, son taux de victoire baisse sur les trente derniers jours. Le patch 2.1.61 a fait varier la recharge de son ultime selon le moment de la partie et augmenté le coût en mana de ses compétences 1 et 2. Les mesures le placent nettement en difficulté face à Estes, puis face à Edith, Angela, Alice et Julian, et nettement à l'aise face à Gloo, puis face à Wanwan, Sun, Chip et Ling ; ses meilleurs partenaires mesurés sont Chip et Kaja.",
    skills: [
      {
        type: "Passive",
        name: "Vicious Retrieval",
        description:
          "Ses compétences laissent des fragments d'âme sur les héros et invocations ennemis blessés ; les ramasser lui rend des PV et lui donne de la puissance magique, cumulable. À sa mort, ils réduisent son temps de réapparition.",
      },
      {
        type: "Skill 1",
        name: "Shadow Stampede",
        description:
          "Quelques secondes dans l'ombre : forte accélération, résistances, traversée des murs ; il blesse et marque les héros ennemis touchés. En sortant de l'ombre, ou en relançant, il attire les héros marqués vers lui et les blesse.",
      },
      {
        type: "Skill 2",
        name: "Ghost Bursters",
        description:
          "Blesse en éventail devant lui, puis l'énergie rebondit sur les ennemis proches. Recharge courte.",
      },
      {
        type: "Ultimate",
        name: "Nether Realm",
        description:
          "Un royaume des morts de six secondes : les héros alliés à l'intérieur, lui compris, passent à l'état de spectre, avec des PV et une accélération en plus. Quand cet état se brise, ils se purgent de leurs effets négatifs et entrent brièvement en état de résurrection.",
      },
    ],
    strengths: [
      "Un ultime qui protège tous les alliés restés dans sa zone",
      "Traverse les murs et attire les héros marqués",
      "Rendement mesuré en hausse à mesure que la partie s'allonge",
      "Nettement à l'aise face à Gloo selon les mesures",
    ],
    weaknesses: [
      "Parmi les héros les moins joués à chaque rang",
      "Sous la moyenne de l'Épique à l'Honneur mythique",
      "Un ultime qui ne protège que les alliés restés dans sa zone",
      "Nettement en difficulté face à Estes selon les mesures",
    ],
    strongAgainst: ["gloo", "wanwan", "sun", "chip", "ling"],
    weakAgainst: ["estes", "edith", "angela", "alice", "julian"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam : Glowing Wand brûle les cibles et réduit leurs soins et boucliers, Holy Crystal augmente fortement sa puissance magique, et Blood Wings apporte un bouclier qui se régénère hors combat. Il est associé à l'emblème d'assassin, au talent Impure Rage et au sort Flicker.",
        items: ["Glowing Wand", "Holy Crystal", "Blood Wings"],
        emblem: "Emblème d'assassin",
        talent: "Impure Rage",
        spell: "Flicker",
      },
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane : Glowing Wand, Lightning Truncheon qui fait résonner une compétence en dégâts de zone, et Genius Wand qui réduit la défense magique des héros touchés, avec l'emblème de mage, pour un taux de victoire mesuré élevé.",
        items: ["Glowing Wand", "Lightning Truncheon", "Genius Wand"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "lolita",
    summary:
      "Soutien de roam qui renvoie les projectiles derrière son bouclier, protège ses alliés à chaque compétence et étourdit longuement d'un coup de marteau chargé.",
    analysis:
      "Lolita protège en avançant. Son passif lui donne régulièrement un bouclier, plus souvent à mesure que son ultime monte de niveau, et chaque compétence qu'elle lance protège aussi les héros alliés proches, cumulable trois fois. Sa compétence 1 la fait foncer ; sa prochaine attaque de base la projette sur la cible, qu'elle blesse et étourdit un instant, avec des dégâts doublés sur les sbires. Sa compétence 2 lui fait lever son bouclier quelques secondes : il renvoie toutes les attaques de base à distance et tous les projectiles qui arrivent de face, jusqu'à se briser après assez de dégâts, et les contrôles forts l'interrompent. L'ultime se charge jusqu'à deux secondes en ralentissant fortement les ennemis en éventail devant elle, puis elle frappe le sol de son marteau : plus la charge a été longue, plus les dégâts et l'étourdissement sont forts. Elle peut relancer l'ultime pour frapper plus tôt.\n\n" +
      "Son taux de victoire mesuré est parmi les meilleurs du jeu : parmi les dix premiers en Légende, en Mythique et en Honneur mythique, et au-dessus de la moyenne à chaque rang. Elle est pourtant parmi les héroïnes les moins jouées, et presque jamais bannie. Elle reste au-dessus de la moyenne quelle que soit la durée de partie, un peu moins forte après la dix-huitième minute. Le patch 2.1.40 a rendu le bouclier de son passif plus fréquent en milieu et fin de partie et renforcé les dégâts et le ralentissement de son ultime, mais retiré le bouclier qu'elle donnait régulièrement à ses alliés hors de ses compétences. Les mesures la placent nettement à l'aise face à Cyclops, puis face à Edith, Chang'e, Bane et Harley, et nettement en difficulté face à Zhuxin et Yve, puis face à Kadita, Esmeralda et Aurora ; ses meilleurs partenaires mesurés sont Saber et Kalea.",
    skills: [
      {
        type: "Passive",
        name: "Noumenon Energy Core",
        description:
          "Régulièrement, un bouclier pour elle, plus souvent à mesure que son ultime monte de niveau ; chaque compétence lancée protège aussi les héros alliés proches. Cumulable trois fois.",
      },
      {
        type: "Skill 1",
        name: "Power Charge",
        description:
          "Fonce vers l'avant ; sa prochaine attaque de base la projette sur la cible, qu'elle blesse et étourdit un instant. Dégâts doublés sur les sbires.",
      },
      {
        type: "Skill 2",
        name: "Guardian's Reflection",
        description:
          "Lève son bouclier quelques secondes et renvoie les attaques de base à distance et les projectiles qui arrivent de face ; il se brise après assez de dégâts, et les contrôles forts l'interrompent.",
      },
      {
        type: "Ultimate",
        name: "Noumenon Blast",
        description:
          "Une charge jusqu'à deux secondes qui ralentit fortement les ennemis en éventail devant elle, puis un coup de marteau dont les dégâts et l'étourdissement montent avec la charge. Relançable pour frapper plus tôt.",
      },
    ],
    strengths: [
      "Parmi les dix meilleurs taux de victoire mesurés en Légende, en Mythique et en Honneur mythique",
      "Renvoie les attaques à distance et les projectiles",
      "Un ultime qui étourdit longuement une fois chargé",
      "Nettement à l'aise face à Cyclops selon les mesures",
    ],
    weaknesses: [
      "Un renvoi qui ne protège que d'un côté",
      "Un ultime à charger pour étourdir longtemps",
      "Nettement en difficulté face à Zhuxin et Yve selon les mesures",
    ],
    strongAgainst: ["cyclops", "edith", "chang-e", "bane", "harley"],
    weakAgainst: ["zhuxin", "yve", "kadita", "esmeralda", "aurora"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam : Flask of the Oasis protège d'un bouclier un allié tombé bas et réduit alors ses recharges, Chastise Pauldron réduit la vitesse d'attaque de ceux qui la frappent, et Guardian Helmet apporte énormément de PV et de régénération. Il est associé à l'emblème de tank, au talent Focusing Mark et au sort Revitalize.",
        items: ["Flask of the Oasis", "Chastise Pauldron", "Guardian Helmet"],
        emblem: "Emblème de tank",
        talent: "Focusing Mark",
        spell: "Revitalize",
      },
      {
        name: "Roam soutien",
        context:
          "Flask of the Oasis avec Dominance Ice et Radiant Armor, l'emblème de soutien et le talent Concussive Blast : moins joué, pour un taux de victoire mesuré plus élevé.",
        items: ["Flask of the Oasis", "Dominance Ice", "Radiant Armor"],
        emblem: "Emblème de soutien",
        talent: "Concussive Blast",
        spell: "Revitalize",
      },
    ],
  },
  {
    slug: "chip",
    summary:
      "Soutien de roam qui ouvre des portails pour amener son équipe sur un héros ennemi, se protège en percutant les ennemis et grignote des chips pour se soigner.",
    analysis:
      "Chip déplace son équipe. L'ultime pose un portail principal sur un héros ennemi : il le blesse et le ralentit un instant, puis, après un délai, le blesse plus fort et l'immobilise. En même temps, des portails de liaison apparaissent près des héros alliés éloignés et derrière la base alliée ; pendant quelques secondes, les héros des deux équipes peuvent les emprunter pour rejoindre le portail principal, et les alliés qui le font gagnent une accélération et un bouclier. Rester deux secondes sur le portail principal renvoie au portail de départ. Sa compétence 1, à recharge courte, percute le sol : elle blesse selon les PV maximum de la cible et marque les ennemis touchés ; toucher un héros lui donne un bouclier, plus gros pour chaque héros de plus, et sa prochaine attaque de base, à distance, fait exploser les marques des ennemis proches pour les blesser et les étourdir. Sa compétence 2 le lance à pleine vitesse pendant quelques secondes, et sa prochaine attaque de base le fait charger sur l'ennemi, qui est légèrement repoussé. Hors combat, son passif lui fait manger des chips, et chaque paquet fini lui rend des PV selon ceux qu'il a perdus.\n\n" +
      "Son taux de victoire mesuré est sous la moyenne à chaque rang et quelle que soit la durée de partie, et il compte parmi les héros les moins joués. En Épique, son taux de victoire baisse sur les trente derniers jours. Le patch 2.1.88 a augmenté ses PV, pour l'aligner sur les autres héros de roam. Les mesures le placent en difficulté face à Alice, Baxia, Carmilla, Marcel et Faramis, et à l'aise face à Helcurt, Selena, Mathilda, Rafaela et Franco ; ses meilleurs partenaires mesurés sont, nettement, Floryn, puis Carmilla et Odette.",
    skills: [
      {
        type: "Passive",
        name: "Snack Time!",
        description:
          "Hors combat, il mange des chips ; chaque paquet fini lui rend des PV selon ceux qu'il a perdus.",
      },
      {
        type: "Skill 1",
        name: "Crash Course",
        description:
          "Percute le sol : blesse selon les PV maximum de la cible et marque les ennemis touchés ; un bouclier s'il touche un héros, plus gros pour chaque héros de plus. Sa prochaine attaque de base, à distance, fait exploser les marques pour blesser et étourdir.",
      },
      {
        type: "Skill 2",
        name: "Overtime",
        description:
          "Quelques secondes à pleine vitesse ; sa prochaine attaque de base le fait charger sur l'ennemi, qu'il blesse et repousse légèrement.",
      },
      {
        type: "Ultimate",
        name: "Shortcut",
        description:
          "Un portail principal sur un héros ennemi, qui le blesse, le ralentit puis l'immobilise ; des portails de liaison près des alliés éloignés et derrière la base y mènent. Les alliés qui les empruntent gagnent une accélération et un bouclier ; les ennemis peuvent aussi les emprunter.",
      },
    ],
    strengths: [
      "Un ultime qui amène toute l'équipe sur un héros ennemi",
      "Un bouclier qui grandit avec le nombre de héros touchés",
      "Récupère des PV hors combat",
      "Nettement plus fort aux côtés de Floryn selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Des portails que les ennemis peuvent aussi emprunter",
      "Parmi les héros les moins joués",
      "En difficulté face à Alice, Baxia et Carmilla selon les mesures",
    ],
    strongAgainst: ["helcurt", "selena", "mathilda", "rafaela", "franco"],
    weakAgainst: ["alice", "baxia", "carmilla", "marcel", "faramis"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam, et de loin : Fleeting Time réduit la recharge de l'ultime à chaque élimination ou assistance, Chastise Pauldron réduit la vitesse d'attaque de ceux qui le frappent, et Antique Cuirass réduit les dégâts physiques de ceux qui le touchent avec une compétence. Il est associé à l'emblème de soutien, au talent Concussive Blast et au sort Flicker.",
        items: ["Fleeting Time", "Chastise Pauldron", "Antique Cuirass"],
        emblem: "Emblème de soutien",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
    ],
  },
];
