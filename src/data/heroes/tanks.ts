import type { HeroAnalysis } from "@/lib/types";

/** Analyses of the tanks. Factual data: see the sync. */
export const tanks: HeroAnalysis[] = [

  {
    slug: "tigreal",
    summary:
      "Tank d'engagement historique, capable de regrouper une équipe entière dans un seul ultime.",
    analysis:
      "Tigreal fait une chose, et il la fait mieux que presque personne : ramasser plusieurs adversaires d'un coup. Le combo classique consiste à se ruer avec la compétence 2, puis à enchaîner immédiatement l'ultime avant que les cibles ne se dispersent — l'annulation de l'animation par un sort de Flicker reste la technique la plus rentable à apprendre sur lui.\n\nSa limite est nette : hors de son ultime, il n'apporte presque rien. Un Tigreal qui a raté son engagement laisse son équipe à quatre pendant une dizaine de secondes. C'est un héros de timing, pas de présence continue.",
    skills: [
      {
        type: "Passive",
        name: "Fearless",
        description:
          "Chaque attaque de base subie et chaque compétence lancée lui donnent un cumul ; à quatre, il bloque la prochaine attaque de base reçue, tourelles comprises.",
      },
      {
        type: "Skill 1",
        name: "Attack Wave",
        description:
          "Frappe le sol devant lui, infligeant des dégâts et ralentissant les ennemis touchés.",
      },
      {
        type: "Skill 2",
        name: "Sacred Hammer",
        description:
          "Se rue vers l'avant en poussant les ennemis rencontrés, puis les projette en l'air à la fin de la course.",
      },
      {
        type: "Ultimate",
        name: "Implosion",
        description:
          "Attire tous les ennemis proches vers lui, puis les étourdit. La référence en matière d'engagement de groupe.",
      },
    ],
    strengths: [
      "Le meilleur regroupement du jeu sur plusieurs cibles",
      "Très résistant même avec un budget d'objets modeste",
      "Lisible : facile à prendre en main dans les rangs classés inférieurs",
    ],
    weaknesses: [
      "Inutile quand son ultime est en recharge",
      "L'engagement est télégraphié sans Flicker",
      "Aucune mobilité pour se désengager s'il rate",
    ],
    strongAgainst: ["cecilion", "layla", "pharsa", "estes"],
    weakAgainst: ["diggie", "khufra", "wanwan", "benedetta"],
    builds: [
      {
        name: "Roam d'engagement",
        context:
          "Le build par défaut. On sacrifie tous les dégâts pour arriver au contact et survivre à l'ouverture du combat.",
        items: [
          "Warrior Boots",
          "Valkyrie's Shield",
          "Antique Cuirass",
          "Immortality",
          "Guardian Helmet",
          "Blade Armor",
        ],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
      {
        name: "Ligne de front anti-magie",
        context:
          "Contre une composition adverse à deux mages ou plus, ou quand les dégâts magiques adverses dépassent les dégâts physiques.",
        items: [
          "Tough Boots",
          "Valkyrie's Shield",
          "Radiant Armor",
          "Immortality",
          "Oracle",
          "Antique Cuirass",
        ],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "franco",
    summary:
      "Tank d'initiation dont toute la partie tient dans un grappin : il retire un joueur de la carte.",
    analysis:
      "Franco ne joue pas la même partie que les autres tanks. Il ne cherche pas à absorber des dégâts, il cherche à supprimer un adversaire du combat avant qu'il ne commence. Un grappin réussi sur le tireur adverse, suivi de l'ultime, c'est un joueur mort et un objectif gratuit.\n\nToute sa valeur repose donc sur la précision d'une compétence à projectile lent, que la vision conditionne entièrement. Franco se joue dans les buissons, pas dans la lane. Un Franco qui rate trois grappins de suite est un poids mort ; un Franco qui les touche gagne la partie à lui seul.",
    skills: [
      {
        type: "Passive",
        name: "Wasteland Force",
        description:
          "Après quelques secondes sans subir de dégâts, il gagne de la vitesse, récupère des PV et accumule de la force ; sa prochaine compétence consomme ces cumuls pour des dégâts fortement accrus.",
      },
      {
        type: "Skill 1",
        name: "Iron Hook",
        description:
          "Lance un crochet qui blesse le premier ennemi touché et le tire jusqu'à lui.",
      },
      {
        type: "Skill 2",
        name: "Fury Shock",
        description:
          "Frappe autour de lui, infligeant des dégâts et ralentissant fortement les ennemis proches.",
      },
      {
        type: "Ultimate",
        name: "Bloody Hunt",
        description:
          "Neutralise un héros adverse (suppression) et le frappe six fois pendant la durée. Le contrôle dure assez longtemps pour que l'équipe conclue.",
      },
    ],
    strengths: [
      "Retire une cible clé du combat, quelle que soit sa résistance",
      "Excellent contrôle d'objectif autour du Seigneur et de la Tortue",
      "Récompense énormément la lecture de la carte",
    ],
    weaknesses: [
      "Un grappin raté le laisse sans rien pendant huit secondes",
      "Très dépendant de la vision et des buissons",
      "L'ultime ne vise qu'une cible : sans relais, il meurt ensuite",
    ],
    strongAgainst: ["layla", "estes", "cecilion", "kimmy"],
    weakAgainst: ["diggie", "wanwan", "benedetta", "fanny"],
    builds: [
      {
        name: "Roam de contrôle",
        context:
          "Franco n'a pas besoin de dégâts : il a besoin d'arriver à portée et de survivre au grappin.",
        items: [
          "Warrior Boots",
          "Immortality",
          "Valkyrie's Shield",
          "Antique Cuirass",
          "Radiant Armor",
          "Blade Armor",
        ],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "khufra",
    summary:
      "Le tank qui punit la mobilité : sa compétence 1 annule les dashs et les sauts adverses.",
    analysis:
      "Khufra existe pour répondre à une catégorie précise de héros — ceux qui se déplacent constamment. Sa compétence 2 le change en boule qui projette en l'air tout ennemi tentant de la franchir par un déplacement, ce qui neutralise Fanny, Ling, Wanwan ou Benedetta d'une façon qu'aucun autre tank ne permet.\n\nEn dehors de ce rôle de réponse, il reste un excellent initiateur : sa compétence 1 le lance sur le premier héros adverse en projetant en l'air les ennemis autour, et son ultime repousse les adversaires devant lui, en les étourdissant s'ils heurtent un mur. Sa faiblesse est sa recharge : hors compétences, Khufra est lent et facile à contourner.",
    skills: [
      {
        type: "Passive",
        name: "Spell Curse",
        description:
          "À intervalle régulier, sa prochaine attaque de base porte plus loin, inflige des dégâts selon les PV de la cible, la ralentit et le soigne. Chaque contrôle posé par ses compétences réduit ce délai.",
      },
      {
        type: "Skill 1",
        name: "Tyrant's Revenge",
        description:
          "Se propulse dans une direction en blessant les ennemis sur son trajet ; il s'arrête au premier héros adverse et projette en l'air les ennemis proches.",
      },
      {
        type: "Skill 2",
        name: "Bouncing Ball",
        description:
          "Se change en boule rebondissante, avec plus de défense hybride : les ennemis qui tentent de la franchir par un déplacement sont projetés en l'air, et chaque rebond ralentit les ennemis proches. Le principal outil anti-mobilité du jeu.",
      },
      {
        type: "Ultimate",
        name: "Tyrant's Rage",
        description:
          "Repousse tous les ennemis autour de lui vers l'avant et les ralentit ; ceux qui heurtent un mur subissent des dégâts supplémentaires et sont étourdis.",
      },
    ],
    strengths: [
      "Réponse directe à toute composition mobile",
      "Enchaînement de contrôles très long une fois lancé",
      "Peut isoler une cible contre un mur",
    ],
    weaknesses: [
      "Sans ses compétences, il est très lent",
      "Recharges longues en début de partie",
      "Peu utile face à une équipe sans déplacement",
    ],
    strongAgainst: ["fanny", "ling", "wanwan", "benedetta", "harith"],
    weakAgainst: ["diggie", "cecilion", "yve"],
    builds: [
      {
        name: "Roam anti-mobilité",
        context:
          "Le build standard, à prendre dès que l'équipe adverse aligne un assassin mobile.",
        items: [
          "Warrior Boots",
          "Immortality",
          "Valkyrie's Shield",
          "Antique Cuirass",
          "Blade Armor",
          "Guardian Helmet",
        ],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "belerick",
    summary:
      "Tank de provocation qui riposte à chaque série de coups reçus : plus on le frappe, plus il blesse.",
    analysis:
      "Belerick est construit pour être frappé. Son passif tire sur l'ennemi le plus proche à mesure qu'il encaisse des dégâts, et augmente les PV qu'il tire de ses objets et emblèmes. Ses deux contrôles sont des provocations : la compétence 1 ralentit sur une ligne puis provoque, après un court délai, les ennemis restés sur le tracé, et l'ultime provoque tout ce qui l'entoure. Sa compétence 2 l'accélère, ralentit fortement sa cible et le soigne, et chaque déclenchement du passif en raccourcit la recharge.\n\n" +
      "Ses dégâts dépendent de ceux qu'il reçoit : une équipe qui l'ignore lui retire l'essentiel de sa riposte, et la provocation de la compétence 1 laisse le temps de quitter la ligne. Son taux de victoire mesuré est le plus haut dans les parties courtes et baisse doucement ensuite. Les mesures le placent en difficulté face à Lesley, Beatrix, Brody, Natalia et Marcel.",
    skills: [
      {
        type: "Passive",
        name: "Deadly Thorns",
        description:
          "Les dégâts qu'il subit ont une chance de déclencher un tir magique sur l'ennemi le plus proche, basé en partie sur ses PV maximum. Les PV apportés par ses objets et emblèmes sont augmentés : chaque objet de PV renforce aussi sa riposte.",
      },
      {
        type: "Skill 1",
        name: "Ancient Seed",
        description:
          "Des lianes partent en ligne, blessent et ralentissent, puis les graines laissées sur le tracé provoquent un instant plus tard les ennemis encore dessus. Le ralentissement sert à les y retenir.",
      },
      {
        type: "Skill 2",
        name: "Nature's Strike",
        description:
          "L'accélère et renforce sa prochaine attaque de base, qui ralentit fortement la cible et le soigne d'une partie de ses PV manquants. Chaque tir du passif réduit sa recharge.",
      },
      {
        type: "Ultimate",
        name: "Wrath of Dryad",
        description:
          "Des lianes jaillissent autour de lui, frappent plusieurs fois et provoquent tous les ennemis de la zone. À lancer au milieu de l'équipe adverse, pour qu'elle se tourne vers lui.",
      },
    ],
    strengths: [
      "Deux provocations, dont une de zone à l'ultime",
      "Une riposte automatique quand il encaisse des dégâts",
      "Soin et accélération sur la compétence 2",
      "Des PV supplémentaires tirés de chaque objet",
    ],
    weaknesses: [
      "Peu de dégâts si l'adversaire ne le frappe pas",
      "Une provocation de compétence 1 retardée, que l'on évite en quittant la ligne",
      "En difficulté face à Lesley, Beatrix et Brody selon les mesures",
    ],
    strongAgainst: ["zhask", "johnson", "obsidia", "silvanna"],
    weakAgainst: ["lesley", "beatrix", "brody", "natalia", "marcel"],
    builds: [
      {
        name: "Roam PV",
        context:
          "Le build le plus joué : Dominance Ice réduit les soins des ennemis autour de lui, Chastise Pauldron ralentit l'attaque de ceux qui le frappent, Guardian Helmet empile les PV que son passif renforce.",
        items: ["Dominance Ice", "Chastise Pauldron", "Guardian Helmet"],
        emblem: "Emblème de tank",
        talent: "Brave Smite",
        spell: "Revitalize",
      },
      {
        name: "Résistances mixtes",
        context:
          "Deuxième build le plus joué, associé à Vengeance : Antique Cuirass contre les dégâts physiques des compétences, Valkyrie's Shield contre les dégâts magiques, quand l'équipe adverse mélange les deux.",
        items: ["Dominance Ice", "Antique Cuirass", "Valkyrie's Shield"],
        emblem: "Emblème de tank",
        talent: "Brave Smite",
        spell: "Vengeance",
      },
    ],
  },
  {
    slug: "atlas",
    summary:
      "Tank d'engagement qui attire plusieurs héros d'un coup et les dépose là où il le décide.",
    analysis:
      "Atlas engage en deux temps. Son ultime lance des chaînes qui ralentissent les héros touchés pendant qu'il canalise, puis, relancé, les tire vers lui et les écrase à l'endroit choisi ; seule une suppression peut l'interrompre. Sa compétence 2 le fait sortir de son armure pour se déplacer plus vite, insensible aux ralentissements, avant que la machine ne le rejoigne en étourdissant autour d'elle. Chaque compétence lancée crée autour de lui une zone de froid qui ralentit, puis gèle les ennemis qui y restent.\n\n" +
      "Ses chiffres varient selon le rang : son taux de victoire mesuré est plus élevé en Mythique et Honneur mythique qu'en Gloire mythique, où il est en revanche davantage banni. Il figure parmi les héros renforcés du patch 2.1.88, sans détail publié sur le wiki. Ses meilleurs duos mesurés sont avec des soutiens — Mathilda, Floryn, Estes, Rafaela — et les mesures le placent nettement en difficulté face à Marcel, puis face à Wanwan, Alice, Valentina et Lancelot.",
    skills: [
      {
        type: "Passive",
        name: "Frigid Breath",
        description:
          "Chaque compétence lancée l'entoure quelques secondes d'un souffle glacé : les ennemis qui y restent sont ralentis de plus en plus, puis gelés un court instant. Il gagne des défenses tant que le souffle est actif.",
      },
      {
        type: "Skill 1",
        name: "Annihilate",
        description:
          "Frappe le sol et provoque trois explosions autour de lui. Hors de son armure, le pilote et la machine la lancent tous les deux.",
      },
      {
        type: "Skill 2",
        name: "Perfect Match",
        description:
          "Il quitte la machine, plus rapide et insensible aux ralentissements, pendant qu'elle le suit de plus en plus vite. Quand ils se rejoignent, les ennemis proches sont blessés et étourdis. Pilote et machine partagent une barre de PV et subissent moins de dégâts pendant cette phase.",
      },
      {
        type: "Ultimate",
        name: "Fatal Links",
        description:
          "Lance des chaînes qui ralentissent les héros touchés pendant la canalisation, que seule une suppression interrompt. Relancée, elle les ramène vers lui et les écrase à l'endroit choisi. Hors de son armure, la machine revient aussitôt mais l'étourdissement devient un ralentissement.",
      },
    ],
    strengths: [
      "Déplace plusieurs héros d'un coup avec l'ultime",
      "Une canalisation interrompue seulement par une suppression",
      "Insensible aux ralentissements quand il quitte la machine",
      "Une zone de froid qui ralentit puis gèle",
    ],
    weaknesses: [
      "Nettement en difficulté face à Marcel selon les mesures",
      "Taux de victoire mesuré plus bas en Gloire mythique",
      "Un étourdissement perdu si l'ultime part hors de son armure",
      "En difficulté face à Wanwan, Alice et Valentina",
    ],
    strongAgainst: ["popol-and-kupa", "layla", "estes", "lolita", "eudora"],
    weakAgainst: ["marcel", "wanwan", "alice", "valentina", "lancelot"],
    builds: [
      {
        name: "Engagement résistant",
        context:
          "Le build le plus joué : Dominance Ice pour les résistances et la réduction de soins autour de lui, Radiant Armor contre la magie, Chastise Pauldron contre les attaques de base.",
        items: ["Dominance Ice", "Radiant Armor", "Chastise Pauldron"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
      {
        name: "Contre la magie",
        context:
          "Valkyrie's Shield à la place de Radiant Armor, avec l'emblème de support : moins joué, avec un meilleur taux de victoire mesuré. À préférer contre une équipe adverse aux dégâts magiques élevés.",
        items: ["Dominance Ice", "Valkyrie's Shield", "Chastise Pauldron"],
        emblem: "Emblème de soutien",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "barats",
    summary:
      "Jungleur tank dont la monture grossit à chaque compétence qui touche, et qui avale un adversaire pour le recracher contre un mur.",
    analysis:
      "Barats joue sur l'accumulation. Chaque compétence qui touche fait grossir Detona, sa monture, et lui donne des défenses supplémentaires ; à charge maximale, ses attaques de base deviennent des piétinements de zone qui entretiennent l'effet. La compétence 2 ralentit et ramène les ennemis vers lui, et l'ultime lance Detona sur le premier ennemi touché : la cible est avalée, neutralisée, puis recrachée, et explose en étourdissant si elle heurte un héros ou un mur. Barats est insensible aux contrôles pendant la manœuvre.\n\n" +
      "Son rendement mesuré est concentré en début de partie : taux de victoire élevé dans les parties courtes, puis sous cinquante pour cent passé la seizième minute. Il gagne en popularité, avec des taux de sélection et de bannissement en hausse sur les trente derniers jours. Les mesures le placent très nettement en difficulté face à X.Borg, puis face à Gord, Alice, Yve et Uranus.",
    skills: [
      {
        type: "Passive",
        name: "Big Guy",
        description:
          "Chaque compétence qui touche ajoute une charge pendant quelques secondes : Detona grossit et gagne des défenses et de la résistance aux contrôles. À charge maximale, ses attaques de base deviennent des piétinements de zone qui prolongent les charges.",
      },
      {
        type: "Skill 1",
        name: "So-Called Teamwork",
        description:
          "Detona crache de l'huile en éventail, que Barats enflamme aussitôt. La zone grandit avec le nombre de charges : c'est sa compétence de nettoyage et d'entretien des charges.",
      },
      {
        type: "Skill 2",
        name: "Missile \"Expert\"",
        description:
          "Deux missiles tombent sur une zone et ralentissent, puis leur souffle pousse les ennemis vers Barats. Sert à ramener une cible à portée de l'ultime.",
      },
      {
        type: "Ultimate",
        name: "Detona's Welcome",
        description:
          "Après un court délai, Detona charge et avale le premier ennemi touché, le neutralise puis le recrache. Si la cible heurte un héros ou un mur, elle explose et étourdit les ennemis proches. Barats ignore les contrôles pendant la durée, et une annulation rembourse une partie de la recharge.",
      },
    ],
    strengths: [
      "Des défenses qui augmentent avec chaque compétence qui touche",
      "Un ultime qui neutralise une cible et étourdit contre un mur",
      "Insensible aux contrôles pendant l'ultime",
      "Une compétence 2 qui ramène les ennemis vers lui",
    ],
    weaknesses: [
      "Taux de victoire mesuré en baisse nette dans les parties longues",
      "Doit toucher ses compétences pour garder ses charges",
      "Très nettement en difficulté face à X.Borg selon les mesures",
    ],
    strongAgainst: ["silvanna", "phoveus", "alucard", "brody"],
    weakAgainst: ["x-borg", "gord", "alice", "yve", "uranus"],
    builds: [
      {
        name: "Jungle tank",
        context:
          "Le build le plus joué en jungle : War Axe pour le vol de vie, Brute Force Breastplate pour les PV et la réduction de la durée des contrôles quand il enchaîne les dégâts, Oracle pour renforcer les soins et boucliers qu'il reçoit.",
        items: ["War Axe", "Brute Force Breastplate", "Oracle"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "minotaur",
    summary:
      "Tank de roam qui soigne son équipe autant qu'il la protège, et dont l'ultime le fait entrer en rage pour renforcer ses compétences.",
    analysis:
      "Minotaur apporte deux choses : du contrôle et du soin. Sa compétence 1 le fait bondir sur une zone en projetant brièvement les ennemis et en renforçant ses attaques suivantes ; sa compétence 2 soigne l'allié le plus blessé à proximité ainsi que lui-même. L'ultime frappe le sol trois fois, ralentit puis projette en l'air, le rend insensible aux contrôles pendant l'attaque et le fait entrer en rage : pendant plusieurs secondes, ses compétences sont renforcées et son soin touche tous les alliés proches.\n\n" +
      "Il est rarement banni malgré un taux de victoire mesuré au-dessus de la moyenne à tous les rangs, un écart qui s'érode doucement dans les parties longues. Il figure parmi les héros renforcés du patch 2.1.88, sans détail publié sur le wiki. Les mesures le placent en difficulté face à Beatrix, Ixia, Carmilla, Alice et Yve.",
    skills: [
      {
        type: "Passive",
        name: "Rage Incarnate",
        description:
          "Chaque compétence lancée lui donne un bonus temporaire et le soigne d'une partie des dégâts que lui infligent les héros adverses. En rage, ces effets sont doublés.",
      },
      {
        type: "Skill 1",
        name: "Despair Stomp",
        description:
          "Bondit sur une zone, projette brièvement les ennemis et les ralentit, puis renforce ses attaques de base quelques secondes. En rage, la zone et les dégâts augmentent.",
      },
      {
        type: "Skill 2",
        name: "Motivation Roar",
        description:
          "Soigne l'allié le plus blessé à proximité et lui-même, en fonction de ses PV manquants. En rage, le soin s'étend à tous les alliés proches : c'est la compétence à garder pour la fin d'un combat.",
      },
      {
        type: "Ultimate",
        name: "Minoan Fury",
        description:
          "Frappe le sol trois fois : les deux premiers coups ralentissent fortement, le dernier projette en l'air. Il ignore les contrôles pendant l'attaque, puis reste en rage plusieurs secondes avec des compétences renforcées.",
      },
    ],
    strengths: [
      "Un soin sur l'allié le plus blessé, puis sur tous les alliés en rage",
      "Deux projections, au bond et à l'ultime",
      "Insensible aux contrôles pendant l'ultime",
      "Taux de victoire mesuré au-dessus de la moyenne à tous les rangs",
    ],
    weaknesses: [
      "Des compétences renforcées seulement pendant la rage qui suit l'ultime",
      "Taux de victoire mesuré qui s'érode dans les parties longues",
      "En difficulté face à Beatrix, Ixia et Carmilla selon les mesures",
    ],
    strongAgainst: ["lolita", "cyclops", "silvanna", "odette", "khufra"],
    weakAgainst: ["beatrix", "ixia", "carmilla", "alice", "yve"],
    builds: [
      {
        name: "Roam de soin",
        context:
          "Le build le plus joué : Flask of the Oasis accorde un bouclier aux alliés soignés à bas PV et réduit ses recharges, Dominance Ice et Radiant Armor complètent les résistances.",
        items: ["Flask of the Oasis", "Dominance Ice", "Radiant Armor"],
        emblem: "Emblème de soutien",
        talent: "Concussive Blast",
        spell: "Revitalize",
      },
      {
        name: "Soins reçus",
        context:
          "Oracle à la place de Radiant Armor renforce les soins et boucliers qu'il reçoit, dont les siens : moins joué, avec un taux de victoire mesuré plus haut.",
        items: ["Flask of the Oasis", "Dominance Ice", "Oracle"],
        emblem: "Emblème de soutien",
        talent: "Concussive Blast",
        spell: "Revitalize",
      },
    ],
  },
  {
    slug: "alice",
    summary:
      "Mage tank qui s'installe au milieu des ennemis : tant que ses compétences touchent, elle brûle tout autour d'elle et se soigne.",
    analysis:
      "Alice joue au contact malgré ses dégâts magiques. Deux compétences qui touchent coup sur coup activent son passif, une aura qui blesse les ennemis proches à intervalles réguliers, la soigne et l'accélère, et que chaque compétence qui touche un héros prolonge. Sa compétence 1 lance une décharge de sang qu'elle peut rejoindre en se téléportant ; sa compétence 2, à recharge courte, blesse et ralentit fortement autour d'elle, et brûle davantage quand l'aura est active. L'ultime la rend insensible aux contrôles et réduit les dégâts subis pendant sa charge, puis elle retombe sur la zone en immobilisant les ennemis.\n\n" +
      "Ses chiffres mesurés sont dans la moyenne, avec un taux de victoire qui progresse un peu dans les parties longues et un bannissement plus fréquent en Mythique qu'en Gloire mythique. En jungle, le build le plus joué l'est nettement plus que tous les autres. Les mesures la placent en difficulté face à Angela, Floryn, Karrie, Estes et Valir, et à l'aise face à Chip, Gloo, Tigreal, Barats et Atlas.",
    skills: [
      {
        type: "Passive",
        name: "Crimson Blood Banquet",
        description:
          "Chaque compétence qui touche lui donne une charge ; à deux charges, une aura blesse les ennemis proches à intervalles réguliers, la soigne et accélère son déplacement. Toucher un héros avec une compétence prolonge l'aura.",
      },
      {
        type: "Skill 1",
        name: "Crimson Gleam",
        description:
          "Lance une décharge de sang vers l'avant ; relancée avant qu'elle se dissipe, Alice se téléporte à son point d'arrivée. C'est son engagement, et la seule compétence encore utilisable pendant la charge de l'ultime.",
      },
      {
        type: "Skill 2",
        name: "Doom Waltz",
        description:
          "Une danse qui blesse les ennemis autour d'elle et les ralentit fortement. Aura active, elle brûle en plus les cibles et la soigne d'autant : à relancer dès qu'elle est disponible, sa recharge est courte.",
      },
      {
        type: "Ultimate",
        name: "Throne of Ruin",
        description:
          "Pendant une courte charge, Alice est insensible aux contrôles et subit moins de dégâts, mais se déplace plus lentement ; elle retombe ensuite sur la zone en blessant et en immobilisant tous les ennemis présents.",
      },
    ],
    strengths: [
      "Soin continu tant que ses compétences touchent",
      "Insensible aux contrôles pendant la charge de l'ultime",
      "Une compétence 2 à recharge courte qui ralentit fortement",
      "À l'aise face à Chip, Gloo et Tigreal selon les mesures",
    ],
    weaknesses: [
      "Une aura qui s'éteint si ses compétences ratent",
      "Taux de victoire mesuré plus bas dans les parties courtes",
      "En difficulté face à Angela, Floryn et Karrie selon les mesures",
    ],
    strongAgainst: ["chip", "gloo", "tigreal", "barats", "atlas"],
    weakAgainst: ["angela", "floryn", "karrie", "estes", "valir"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle, nettement devant les autres : Brute Force Breastplate et Oracle apportent PV, armure et réduction de recharge, et Oracle renforce les soins reçus, dont ceux de son aura ; Concentrated Energy ajoute puissance magique, PV et vol de vie hybride.",
        items: ["Brute Force Breastplate", "Oracle", "Concentrated Energy"],
        emblem: "Emblème de tank",
        talent: "Impure Rage",
        spell: "Retribution",
      },
      {
        name: "EXP lane",
        context:
          "Les trois mêmes objets en EXP lane, avec le sort Revitalize à la place de Retribution : c'est la version la plus jouée à cette position.",
        items: ["Brute Force Breastplate", "Oracle", "Concentrated Energy"],
        emblem: "Emblème de tank",
        talent: "Impure Rage",
        spell: "Revitalize",
      },
    ],
  },
  {
    slug: "gloo",
    summary:
      "Tank gluant qui ralentit à chaque compétence, immobilise par ses explosions et finit par se coller à un héros pour lui renvoyer une partie des dégâts subis.",
    analysis:
      "Gloo colle à ses cibles. Chaque compétence qui touche pose une charge de Sticky, jusqu'à cinq, qui ralentit l'ennemi et réduit les dégâts qu'il inflige à Gloo. Sa compétence 1 frappe le sol et y laisse un Goo qui explose au bout de trois secondes en blessant et en immobilisant les ennemis proches ; toucher le Goo le fait exploser aussitôt et réinitialise la recharge, et l'explosion le soigne, davantage si elle touche un héros. Sa compétence 2 le divise en Goos qui blessent et immobilisent en éventail, puis blessent tout ce qu'il touche pendant quatre secondes ; si elle atteint un Goo, il fonce vers lui en entraînant les ennemis sur son passage. L'ultime ne se débloque que sur un héros portant cinq charges : Gloo s'y colle jusqu'à neuf secondes, récupère une part de ses PV et lui transfère une grande part des dégâts qu'il subit.\n\n" +
      "Il compte parmi les héros les plus bannis, dans plus d'une partie sur trois, et dans plus de quatre sur dix en Mythique et en Honneur mythique ; son taux de victoire mesuré est parmi les dix meilleurs en Légende et en Mythique, plus proche de la moyenne en Gloire mythique. Il reste au-dessus de la moyenne quelle que soit la durée de partie. Le patch 2.2.23 l'a affaibli : immobilisation de la compétence 1 plus courte, explosion moins forte et part des dégâts transférée par l'ultime réduite. Les mesures le placent en difficulté face à Faramis, Moskov, Natan, Lunox et Alice, et à l'aise face à Aamon, Johnson et Jawhead ; ses meilleurs partenaires mesurés sont Zilong et Aldous.",
    skills: [
      {
        type: "Passive",
        name: "Stick, Stick",
        description:
          "Chaque compétence qui touche pose une charge de Sticky, jusqu'à cinq : l'ennemi est ralenti, et chaque charge réduit les dégâts qu'il inflige à Gloo.",
      },
      {
        type: "Skill 1",
        name: "Slam, Slam",
        description:
          "Frappe le sol et y laisse un Goo qui explose au bout de trois secondes, blesse et immobilise les ennemis proches. Le toucher le fait exploser aussitôt et réinitialise la recharge ; l'explosion le soigne, deux fois plus sur un héros.",
      },
      {
        type: "Skill 2",
        name: "Spread, Spread",
        description:
          "Se divise en Goos qui blessent et immobilisent les ennemis en éventail, puis blesse tout ce qu'il touche pendant quatre secondes. Si un Goo est touché, Gloo fonce vers lui en entraînant les ennemis sur son passage.",
      },
      {
        type: "Ultimate",
        name: "Grab, Grab",
        description:
          "Disponible quand un héros ennemi porte cinq charges. Gloo s'y colle jusqu'à neuf secondes, récupère une part de ses PV, l'attaque et lui transfère une grande part des dégâts qu'il subit, hors tourelles. Si l'hôte meurt, la recharge tombe à cinq secondes.",
      },
    ],
    strengths: [
      "Deux immobilisations, sur la compétence 1 et la compétence 2",
      "Un ultime qui renvoie à l'hôte une part des dégâts subis",
      "Parmi les dix meilleurs taux de victoire mesurés en Légende et en Mythique",
      "Au-dessus de la moyenne quelle que soit la durée de partie",
    ],
    weaknesses: [
      "Banni dans plus d'une partie sur trois",
      "Un ultime qui ne se débloque qu'à cinq charges sur un héros",
      "En difficulté face à Faramis, Moskov et Natan selon les mesures",
    ],
    strongAgainst: ["aamon", "johnson", "jawhead", "nana", "chang-e"],
    weakAgainst: ["faramis", "moskov", "natan", "lunox", "alice"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam, et le même en EXP lane : Cursed Helmet apporte beaucoup de PV et brûle les ennemis proches, Glowing Wand brûle les cibles et réduit leurs soins et boucliers, et Oracle renforce les soins reçus, dont ceux de sa compétence 1. Il est associé à l'emblème commun, au talent Brave Smite et au sort Flameshot.",
        items: ["Cursed Helmet", "Glowing Wand", "Oracle"],
        emblem: "All",
        talent: "Brave Smite",
        spell: "Flameshot",
      },
      {
        name: "Roam Flicker",
        context:
          "Les mêmes objets avec Flicker à la place de Flameshot : moins joué, pour un taux de victoire mesuré un peu plus élevé, en roam comme en EXP lane.",
        items: ["Cursed Helmet", "Glowing Wand", "Oracle"],
        emblem: "All",
        talent: "Brave Smite",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "esmeralda",
    summary:
      "Tank mage de l'EXP lane qui vole les boucliers des ennemis proches, ignore les leurs et inflige à la fois des dégâts physiques et magiques.",
    analysis:
      "Esmeralda manie deux armes : Stardust inflige des dégâts physiques, Frostmoon des dégâts magiques, et chacune de ses attaques de base combine les deux. Ses dégâts ignorent les boucliers, et son propre bouclier se convertit peu à peu en PV. Sa compétence 1 lui donne un bouclier et une accélération qui décroît, et transforme peu à peu les boucliers des ennemis proches en bouclier pour elle, jusqu'à la moitié de ses PV maximum. Sa compétence 2, à recharge très courte, blesse les ennemis autour d'elle ; chaque héros touché est ralenti et raccourcit la recharge de son bouclier. L'ultime se charge pour porter plus loin ; relancé, elle frappe la zone visée, s'y téléporte et immobilise les ennemis.\n\n" +
      "Ses chiffres mesurés sont parmi les plus faibles du jeu, sous la moyenne à chaque rang et au plus bas en Gloire mythique. Elle est meilleure tôt : dans la moyenne avant la douzième minute, son taux de victoire baisse ensuite à chaque tranche de durée. Le patch 2.1.90 l'a renforcée en début et milieu de partie, avec plus de PV, d'armure et de bouclier. Les mesures la placent nettement à l'aise face à Lolita et Mathilda, puis face à Marcel, Aldous et Jawhead, et en difficulté face à Lunox, Dyrroth, Natan, Karrie et Fredrinn.",
    skills: [
      {
        type: "Passive",
        name: "Starmoon Casket",
        description:
          "Chacune de ses attaques de base inflige des dégâts physiques et magiques. Ses dégâts ignorent les boucliers, et son propre bouclier se convertit peu à peu en PV.",
      },
      {
        type: "Skill 1",
        name: "Frostmoon Shield",
        description:
          "Lui donne un bouclier et une accélération qui décroît vite, et transforme peu à peu les boucliers des ennemis proches en bouclier pour elle, jusqu'à la moitié de ses PV maximum.",
      },
      {
        type: "Skill 2",
        name: "Stardust Dance",
        description:
          "Blesse les ennemis autour d'elle avec ses deux armes. Chaque héros touché réduit nettement la recharge de sa compétence 1 et est ralenti : à relancer sans cesse, sa recharge est très courte.",
      },
      {
        type: "Ultimate",
        name: "Falling Starmoon",
        description:
          "Se charge pour porter plus loin. Relancé, frappe la zone visée, s'y téléporte, frappe à nouveau et immobilise les ennemis de la zone.",
      },
    ],
    strengths: [
      "Des dégâts qui ignorent les boucliers",
      "Vole les boucliers des ennemis proches",
      "Nettement à l'aise face à Lolita et Mathilda selon les mesures",
    ],
    weaknesses: [
      "Parmi les taux de victoire mesurés les plus faibles, au plus bas en Gloire mythique",
      "Rendement mesuré en baisse à mesure que la partie s'allonge",
      "En difficulté face à Lunox, Dyrroth et Natan selon les mesures",
    ],
    strongAgainst: ["lolita", "mathilda", "marcel", "aldous", "jawhead"],
    weakAgainst: ["lunox", "dyrroth", "natan", "karrie", "fredrinn"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane : Enchanted Talisman apporte puissance magique, réduction de recharge et régénération de mana, Oracle renforce les boucliers et soins reçus, dont les siens, et Dominance Ice des résistances et une réduction des soins et boucliers des ennemis proches. Il est associé à l'emblème de soutien, au talent Impure Rage et au sort Vengeance.",
        items: ["Enchanted Talisman", "Oracle", "Dominance Ice"],
        emblem: "Emblème de soutien",
        talent: "Impure Rage",
        spell: "Vengeance",
      },
      {
        name: "EXP lane Sprint",
        context:
          "Les mêmes objets avec Sprint à la place de Vengeance : moins joué, pour un taux de victoire mesuré plus élevé.",
        items: ["Enchanted Talisman", "Oracle", "Dominance Ice"],
        emblem: "Emblème de soutien",
        talent: "Impure Rage",
        spell: "Sprint",
      },
    ],
  },
  {
    slug: "edith",
    summary:
      "Tank pilotant le golem Phylax, qui projette les ennemis en l'air, puis s'en éjecte avec l'ultime pour combattre en tireuse.",
    analysis:
      "Edith joue en deux temps. Dans Phylax, elle engage : sa compétence 1, après un court délai, assène un coup qui projette en l'air les ennemis touchés et ne peut être interrompu que par une suppression ; sa compétence 2 fait charger Phylax, qui s'arrête sur le premier héros touché et le jette par-dessus son épaule. Après chaque compétence, ses attaques de base déclenchent quelques secondes des éclairs en chaîne sur plusieurs ennemis, avec des dégâts selon leurs PV maximum. Pendant ce temps, elle accumule de la colère en infligeant et en subissant des dégâts. L'ultime l'éjecte de Phylax en repoussant les ennemis proches : elle vole quelques secondes, attaque à distance, et gagne un bouclier, de la vitesse d'attaque et du vol de vie hybride d'autant plus forts que sa colère était haute.\n\n" +
      "Elle est rarement jouée et presque jamais bannie, pour un taux de victoire mesuré parmi les vingt meilleurs du jeu, au-dessus de la moyenne à chaque rang. Elle est surtout forte tôt : son taux de victoire est au plus haut dans les parties de moins de douze minutes et baisse ensuite jusqu'à la moyenne au-delà de la vingtième. Le patch 2.2.16 lui permet de traverser les murs en s'éjectant de Phylax et d'accumuler de la colère par ses compétences. Les mesures la placent nettement en difficulté face à Lolita, puis face à Beatrix, Karina, Sun et Barats, et à l'aise face à Harith, Silvanna, Alice, Faramis et Odette.",
    skills: [
      {
        type: "Passive",
        name: "Overload",
        description:
          "Après chaque compétence, ses attaques de base déclenchent pendant trois secondes des éclairs en chaîne sur plusieurs ennemis, avec des dégâts magiques selon leurs PV maximum.",
      },
      {
        type: "Skill 1",
        name: "Earth Shatter",
        description:
          "Après un court délai, Phylax assène un coup dans la direction visée qui blesse et projette en l'air les ennemis touchés. Seule une suppression peut l'interrompre.",
      },
      {
        type: "Skill 2",
        name: "Onward",
        description:
          "Phylax charge et blesse les ennemis sur son trajet ; s'il heurte un héros, il s'arrête et le jette par-dessus son épaule.",
      },
      {
        type: "Ultimate",
        name: "Primal Wrath",
        description:
          "Dans Phylax, Edith accumule de la colère en infligeant et en subissant des dégâts. Lancé, l'ultime l'éjecte en repoussant les ennemis proches : elle vole quelques secondes, attaque à distance et gagne un bouclier, de la vitesse d'attaque et du vol de vie hybride selon sa colère.",
      },
    ],
    strengths: [
      "Taux de victoire mesuré au-dessus de la moyenne à chaque rang",
      "Un coup qui projette en l'air, que seule une suppression interrompt",
      "Passe de tank à tireuse avec l'ultime",
      "À l'aise face à Harith, Silvanna et Alice selon les mesures",
    ],
    weaknesses: [
      "Rendement mesuré en baisse à mesure que la partie s'allonge",
      "Rarement jouée",
      "Nettement en difficulté face à Lolita selon les mesures",
    ],
    strongAgainst: ["harith", "silvanna", "alice", "faramis", "odette"],
    weakAgainst: ["lolita", "beatrix", "karina", "sun", "barats"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane : Dominance Ice apporte des résistances et réduit les soins et boucliers des ennemis proches, Feather of Heaven ajoute des dégâts magiques à chaque attaque de base, et Radiant Armor beaucoup de PV et de résistance magique. Il est associé à l'emblème de tank, au talent Killing Spree et au sort Inspire, avec un taux de victoire mesuré très élevé.",
        items: ["Dominance Ice", "Feather of Heaven", "Radiant Armor"],
        emblem: "Emblème de tank",
        talent: "Killing Spree",
        spell: "Inspire",
      },
      {
        name: "EXP lane War Cry",
        context:
          "Les mêmes objets avec le talent War Cry : les deux versions suivantes les plus jouées, pour un taux de victoire mesuré proche.",
        items: ["Dominance Ice", "Radiant Armor", "Feather of Heaven"],
        emblem: "Emblème de tank",
        talent: "War Cry",
        spell: "Inspire",
      },
    ],
  },
  {
    slug: "akai",
    summary:
      "Tank de roam qui projette en l'air d'un coup de tête puis tournoie en repoussant les ennemis les uns contre les autres, insensible aux ralentissements pendant son ultime.",
    analysis:
      "Akai se protège en combattant : chaque compétence lancée lui donne un petit bouclier et marque les cibles touchées, et sa prochaine attaque de base sur une cible marquée inflige des dégâts supplémentaires. Sa compétence 1 le fait charger ; sur un héros, elle le projette en l'air et permet à Akai de rouler une fois dans la direction voulue, et elle peut servir pendant l'ultime à se replacer. Sa compétence 2 frappe le sol et ralentit fortement les ennemis proches. L'ultime le fait tournoyer quatre secondes en blessant et repoussant les ennemis proches ; un héros repoussé repousse à son tour ceux qu'il percute. Au lancement, Akai se purge de ses effets négatifs, devient insensible aux ralentissements et accélère peu à peu ; seule une suppression peut l'interrompre.\n\n" +
      "Son taux de victoire mesuré est un peu au-dessus de la moyenne de l'Épique à l'Honneur mythique, dans la moyenne en Gloire mythique, et ne varie guère avec la durée de partie ; il est peu joué et rarement banni. Le patch 2.1.90 a ralenti son nettoyage de la jungle, une attaque sur une cible marquée retirant désormais la marque, en échange de dégâts supplémentaires plus élevés. Les mesures le placent en difficulté face à Marcel, Esmeralda, Alice, Kaja et Cyclops, et à l'aise face à Alucard, Granger, Silvanna, Harith et Nana ; ses meilleurs partenaires mesurés sont Angela, Helcurt et Natalia.",
    skills: [
      {
        type: "Passive",
        name: "Tai Chi",
        description:
          "Chaque compétence lancée lui donne un petit bouclier et marque les cibles touchées ; sa prochaine attaque de base sur une cible marquée inflige des dégâts supplémentaires selon ses PV maximum.",
      },
      {
        type: "Skill 1",
        name: "Headbutt",
        description:
          "Charge dans la direction visée ; sur un héros, le projette en l'air et permet de rouler une fois. Utilisable pendant l'ultime pour se replacer.",
      },
      {
        type: "Skill 2",
        name: "Body Slam",
        description: "Frappe le sol, blesse et ralentit fortement les ennemis proches pendant deux secondes.",
      },
      {
        type: "Ultimate",
        name: "Heavy Spin",
        description:
          "Tournoie quatre secondes en blessant et repoussant les ennemis proches ; un héros repoussé repousse ceux qu'il percute. Purge ses effets négatifs, le rend insensible aux ralentissements et l'accélère peu à peu ; seule une suppression l'interrompt.",
      },
    ],
    strengths: [
      "Deux engagements : la charge de la compétence 1 et l'ultime qui repousse en chaîne",
      "Insensible aux ralentissements et purgé de ses effets négatifs au lancement de l'ultime",
      "Un bouclier à chaque compétence lancée",
      "Un peu au-dessus de la moyenne de l'Épique à l'Honneur mythique",
    ],
    weaknesses: [
      "Un ultime à longue recharge",
      "Seulement dans la moyenne en Gloire mythique",
      "En difficulté face à Marcel, Esmeralda et Alice selon les mesures",
    ],
    strongAgainst: ["alucard", "granger", "silvanna", "harith", "nana"],
    weakAgainst: ["marcel", "esmeralda", "alice", "kaja", "cyclops"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam : Fleeting Time réduit la recharge de l'ultime à chaque élimination ou assistance, Guardian Helmet apporte beaucoup de PV et une régénération hors combat, et Dominance Ice des résistances qui montent avec le nombre d'ennemis proches et réduit leurs soins et boucliers. Il est associé à l'emblème de tank, au talent Concussive Blast et au sort Petrify.",
        items: ["Fleeting Time", "Guardian Helmet", "Dominance Ice"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Petrify",
      },
      {
        name: "Roam Flicker",
        context:
          "Chastise Pauldron à la place de Fleeting Time, avec Flicker : moins joué, pour un taux de victoire mesuré légèrement plus élevé. Chastise Pauldron réduit la vitesse d'attaque de ceux qui le frappent.",
        items: ["Guardian Helmet", "Dominance Ice", "Chastise Pauldron"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "hylos",
    summary:
      "Tank de roam qui vit sur ses PV : son passif lui donne du mana selon ses PV supplémentaires et le laisse lancer ses compétences avec ses PV, et son ultime trace un chemin qui accélère ses alliés et ralentit les ennemis.",
    analysis:
      "Hylos fait de sa robustesse une ressource : son passif lui donne du mana max supplémentaire pour chaque tranche de PV supplémentaires, et lui permet de puiser dans ses PV pour lancer ses compétences quand il n'a plus de mana. Sa compétence 1 l'accélère et renforce sa prochaine attaque de base, qui inflige des dégâts magiques, repousse et étourdit la cible une seconde. Sa compétence 2 active un anneau qui blesse chaque seconde les ennemis proches, les ralentit et réduit leur vitesse d'attaque, jusqu'à huit cumuls, chaque cumul augmentant les dégâts qu'ils subissent de l'anneau ; il consomme du mana chaque seconde et se coupe en relançant la compétence. L'ultime trace un long chemin dans la direction visée et ralentit fortement les ennemis pendant une seconde ; pendant les six secondes du chemin, Hylos y est insensible aux ralentissements et récupère des PV chaque seconde, ses alliés y gagnent de la vitesse de déplacement et les héros ennemis y sont ralentis.\n\n" +
      "Ses chiffres mesurés dépendent beaucoup du rang : au-dessus de la moyenne en Épique et en Légende, son taux de victoire baisse ensuite à chaque rang jusqu'à figurer parmi les plus bas en Gloire mythique, et il est très rarement joué ou banni. Il dépend aussi beaucoup de la durée de partie : très faible dans les parties de moins de douze minutes, il ne rattrape la moyenne que vers la quatorzième ou la seizième minute, puis la dépasse. Le patch 2.1.88 a augmenté ses PV et sa défense physique de base pour suivre l'ajustement des héros de roam, et le 2.2.16 a revu son passif : il ne gagne plus de PV avec son mana, mais du mana avec ses PV supplémentaires. Son build le plus joué, de loin, associe Thunder Belt, Clock of Destiny et Dominance Ice. Les mesures le placent à l'aise face à Layla, Vale, Nana, Silvanna et Gatotkaca, et en difficulté face à X.Borg, Zhuxin, Yve, Karrie et Valir ; ses meilleurs partenaires mesurés sont Floryn et Natalia.",
    skills: [
      {
        type: "Passive",
        name: "Thickened Blood",
        description:
          "Gagne du mana max supplémentaire selon ses PV supplémentaires. Sans mana, il peut lancer ses compétences en consommant ses PV.",
      },
      {
        type: "Skill 1",
        name: "Law and Order",
        description:
          "S'accélère et renforce sa prochaine attaque de base, qui inflige des dégâts magiques, repousse et étourdit la cible une seconde.",
      },
      {
        type: "Skill 2",
        name: "Ring of Punishment",
        description:
          "Un anneau qui blesse chaque seconde les ennemis proches, les ralentit et réduit leur vitesse d'attaque, jusqu'à huit cumuls qui augmentent ses dégâts. Il consomme du mana chaque seconde ; relancée, la compétence le coupe.",
      },
      {
        type: "Ultimate",
        name: "Glorious Pathway",
        description:
          "Trace un long chemin pour six secondes et ralentit fortement les ennemis. Sur le chemin, Hylos est insensible aux ralentissements et récupère des PV chaque seconde, ses alliés sont accélérés et les héros ennemis ralentis.",
      },
    ],
    strengths: [
      "Du mana tiré de ses PV, et des compétences lancées avec ses PV quand le mana manque",
      "Un ultime qui accélère ses alliés et ralentit les ennemis sur un long chemin",
      "Au-dessus de la moyenne en Épique et en Légende",
      "À l'aise face à Layla, Vale et Nana selon les mesures",
    ],
    weaknesses: [
      "Très faible dans les parties de moins de douze minutes",
      "Taux de victoire mesuré parmi les plus bas en Gloire mythique",
      "En difficulté face à X.Borg, Zhuxin et Yve selon les mesures",
    ],
    strongAgainst: ["layla", "vale", "nana", "silvanna", "gatotkaca"],
    weakAgainst: ["x-borg", "zhuxin", "yve", "karrie", "valir"],
    builds: [
      {
        name: "Roam",
        context:
          "De loin le build le plus joué en roam, à chaque rang : Thunder Belt apporte PV, résistances et une attaque de base renforcée toutes les quatre secondes, qui inflige des dégâts bruts autour de la cible et la ralentit, Clock of Destiny puissance magique, PV, mana et des résistances quand il inflige des dégâts magiques, et Dominance Ice des résistances et une réduction des soins et boucliers des ennemis proches. Il est associé à l'emblème de tank, au talent Concussive Blast et au sort Revitalize.",
        items: ["Thunder Belt", "Clock of Destiny", "Dominance Ice"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Revitalize",
      },
    ],
  },
  {
    slug: "baxia",
    summary:
      "Tank de jungle qui fonce dans sa carapace : une réduction permanente des dégâts subis, des compétences qui réduisent les soins et boucliers ennemis, et un sprint qui laisse une traînée de lave.",
    analysis:
      "Baxia encaisse en permanence : son passif réduit les dégâts finaux qu'il subit, d'autant plus que son niveau monte, et ses compétences réduisent fortement les boucliers et la régénération de PV des ennemis touchés pendant quatre secondes. Sa compétence 1 le fait rentrer dans sa carapace et foncer en avant : au premier ennemi touché, il blesse la cible et les ennemis proches, étourdit la cible et repousse légèrement les autres ; relancée pendant la course, elle le fait bondir par-dessus les obstacles et les sbires, et s'il retombe sur un héros ennemi, il l'étourdit plus longtemps. Sa compétence 2 lance son bouclier en ligne droite : il blesse les ennemis selon leurs PV max, les marque et les ralentit, et disparaît sur le premier héros ou monstre touché ; Baxia peut la relancer peu après, et un héros ou un monstre touché réduit fortement sa recharge. L'ultime le fait sprinter dix secondes, plus vite, en laissant une traînée de lave qui blesse et ralentit les ennemis, et double la réduction de dégâts de son passif.\n\n" +
      "Ses chiffres mesurés sont parmi les plus faibles du jeu : taux de victoire parmi les plus bas à chaque rang sauf en Épique, où il est dans la moyenne, et l'un des héros les moins joués et les moins bannis. Il reste sous la moyenne quelle que soit la durée de partie. Les patchs 2.1.40a et 2.1.90 ont réduit les dégâts de sa compétence 2, le second aussi pour freiner sa vitesse en jungle, et le 1.9.47 avait allongé la recharge de sa compétence 1, jugée trop forte pour engager en début de partie. Ses builds de jungle les plus joués, avec un bon taux de victoire mesuré, associent Cursed Helmet ou Antique Cuirass à Chastise Pauldron et Radiant Armor ; en roam, les mêmes objets donnent un taux de victoire mesuré sous la moyenne. Les mesures le placent nettement en difficulté face à X.Borg, puis face à Lolita, Karrie, Lesley et Beatrix, et à l'aise face à Obsidia, Chip, Saber, Alice et Argus ; ses meilleurs partenaires mesurés sont Diggie, Granger et Floryn, avec de très grands écarts sur très peu de parties.",
    skills: [
      {
        type: "Passive",
        name: "Baxia Mark",
        description:
          "Réduit en permanence les dégâts finaux qu'il subit, de plus en plus avec son niveau. Ses compétences réduisent fortement les boucliers et la régénération de PV des ennemis touchés pendant quatre secondes.",
      },
      {
        type: "Skill 1",
        name: "Baxia-Shield Unity",
        description:
          "Rentre dans sa carapace et fonce : au premier ennemi touché, il blesse la cible et les ennemis proches, étourdit la cible et repousse les autres. Relancée, il bondit par-dessus les obstacles et les sbires, et étourdit plus longtemps le héros sur lequel il retombe.",
      },
      {
        type: "Skill 2",
        name: "Shield of Spirit",
        description:
          "Lance son bouclier en ligne droite : il blesse selon les PV max, marque et ralentit les ennemis, et disparaît sur le premier héros ou monstre touché. Relançable peu après ; toucher un héros ou un monstre réduit fortement la recharge.",
      },
      {
        type: "Ultimate",
        name: "Tortoise’s Puissance",
        description:
          "Sprinte dix secondes, plus vite, en laissant une traînée de lave qui blesse et ralentit les ennemis ; la réduction de dégâts de son passif est doublée pendant ce temps.",
      },
    ],
    strengths: [
      "Une réduction permanente des dégâts subis, doublée pendant l'ultime",
      "Des compétences qui réduisent les soins et les boucliers des ennemis",
      "Deux étourdissements possibles avec sa compétence 1",
      "À l'aise face à Obsidia, Chip et Saber selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré parmi les plus bas du jeu",
      "Sous la moyenne quelle que soit la durée de partie",
      "Nettement en difficulté face à X.Borg selon les mesures",
    ],
    strongAgainst: ["obsidia", "chip", "saber", "alice", "argus"],
    weakAgainst: ["x-borg", "lolita", "karrie", "lesley", "beatrix"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle tous rangs confondus, en Épique et en Gloire mythique : Cursed Helmet brûle les ennemis proches, surtout les monstres et les sbires, et réduit leurs défenses, Chastise Pauldron réduit la vitesse d'attaque de ceux qui le frappent et Radiant Armor renforce sa défense magique sous les dégâts magiques. Il est associé à l'emblème de tank, au talent Concussive Blast et au sort Retribution.",
        items: ["Cursed Helmet", "Chastise Pauldron", "Radiant Armor"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Retribution",
      },
      {
        name: "Jungle, Antique Cuirass",
        context:
          "Antique Cuirass à la place de Cursed Helmet, contre les dégâts physiques : presque aussi joué tous rangs confondus, le plus joué de la Légende à l'Honneur mythique, pour un taux de victoire mesuré un peu plus bas.",
        items: ["Chastise Pauldron", "Antique Cuirass", "Radiant Armor"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "uranus",
    summary:
      "Tank d'EXP lane aux dégâts magiques qui se régénère d'autant plus qu'il encaisse, et dont l'ultime le libère des ralentissements.",
    analysis:
      "Uranus se nourrit des coups qu'il reçoit : chaque attaque subie lui donne une charge de Radiance, jusqu'à vingt, et il récupère des PV à intervalles réguliers, d'autant plus qu'il a de charges. Sa compétence 1, à recharge courte, fait tourner deux lames d'énergie autour de lui qui blessent et ralentissent les ennemis, avec des dégâts qui montent avec ses charges. Sa compétence 2 le fait foncer vers la zone visée : il blesse les ennemis sur le chemin et à l'arrivée, les ralentit, et se couvre d'un bouclier qui explose à la fin ou quand il est brisé, blessant les ennemis proches. L'ultime le débarrasse des ralentissements, lui rend des PV, lui donne une forte accélération qui s'estompe et cinq charges de Radiance d'un coup, et augmente pendant huit secondes les boucliers et la régénération qu'il reçoit.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne en Épique et en Légende, dans la moyenne en Mythique, puis en dessous en Honneur et en Gloire mythique. Il est peu joué et peu banni. Il est très fort dans les parties courtes, puis baisse à mesure qu'elles s'allongent, sous la moyenne après la seizième minute. Le patch 2.2.23 a rendu magiques les dégâts de zone de ses attaques de base. Les mesures le placent en difficulté face à Dyrroth, Aldous, Karrie, Estes et Angela, et à l'aise face à Gatotkaca, Yin, Argus, Zhask et Yi Sun-shin ; ses meilleurs partenaires mesurés sont Angela et Bane.",
    skills: [
      {
        type: "Passive",
        name: "Radiance",
        description:
          "Chaque attaque subie lui donne une charge, jusqu'à vingt ; il récupère des PV à intervalles réguliers, d'autant plus qu'il a de charges.",
      },
      {
        type: "Skill 1",
        name: "Ionic Edge",
        description:
          "Deux lames d'énergie qui tournent autour de lui, blessent et ralentissent les ennemis ; les dégâts montent avec ses charges de Radiance. Recharge courte.",
      },
      {
        type: "Skill 2",
        name: "Transcendent Ward",
        description:
          "Fonce vers la zone visée en blessant et ralentissant les ennemis, et se couvre d'un bouclier qui explose à la fin ou quand il est brisé, blessant les ennemis proches.",
      },
      {
        type: "Ultimate",
        name: "Consecration",
        description:
          "Le débarrasse des ralentissements, lui rend des PV, l'accélère fortement et lui donne cinq charges de Radiance ; huit secondes durant, les boucliers et la régénération qu'il reçoit augmentent.",
      },
    ],
    strengths: [
      "Une régénération qui grandit à mesure qu'il encaisse",
      "Un ultime qui le débarrasse des ralentissements et l'accélère fortement",
      "Très fort dans les parties courtes selon les mesures",
      "À l'aise face à Gatotkaca, Yin et Argus selon les mesures",
    ],
    weaknesses: [
      "Rendement mesuré sous la moyenne après la seizième minute",
      "Sous la moyenne en Honneur et en Gloire mythique",
      "En difficulté face à Dyrroth, Aldous et Karrie selon les mesures",
    ],
    strongAgainst: ["gatotkaca", "yin", "argus", "zhask", "yi-sun-shin"],
    weakAgainst: ["dyrroth", "aldous", "karrie", "estes", "angela"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane : Oracle renforce les soins et boucliers reçus, Dominance Ice apporte des résistances qui montent avec le nombre d'ennemis proches et réduit leurs soins et boucliers, et Chastise Pauldron réduit la vitesse d'attaque de ceux qui le frappent. Il est associé à l'emblème commun, au talent Concussive Blast et au sort Revitalize.",
        items: ["Oracle", "Dominance Ice", "Chastise Pauldron"],
        emblem: "All",
        talent: "Concussive Blast",
        spell: "Revitalize",
      },
      {
        name: "EXP lane Thunder Belt",
        context:
          "Thunder Belt à la place de Chastise Pauldron, pour des dégâts bruts autour de la cible toutes les quatre secondes sur une attaque de base : presque aussi joué, pour un taux de victoire mesuré un peu plus élevé.",
        items: ["Thunder Belt", "Oracle", "Dominance Ice"],
        emblem: "All",
        talent: "Concussive Blast",
        spell: "Revitalize",
      },
    ],
  },
  {
    slug: "gatotkaca",
    summary:
      "Tank de roam et d'EXP lane qui provoque les ennemis, saute sur eux pour les projeter en l'air, et gagne en défense à mesure qu'il perd des PV.",
    analysis:
      "Gatotkaca encaisse pour frapper. Son passif lui donne de la défense physique selon les PV qu'il a perdus, et de la rage à mesure qu'il subit des dégâts ; au-delà d'un seuil, sa prochaine attaque de base consomme toute sa rage pour infliger des dégâts en plus et lui rendre des PV. Sa compétence 1 frappe le sol et crée une zone fracturée qui blesse, puis blesse chaque seconde et ralentit les ennemis restés dedans. Sa compétence 2 se canalise puis le lance en avant avec un cri qui provoque les ennemis sur son chemin, obligés de l'attaquer ; la durée de la provocation et la distance montent avec le temps de canalisation, et l'annuler rend la moitié de la recharge restante. L'ultime le fait sauter sur la zone visée : il blesse les ennemis proches et les projette en l'air, plus longtemps au centre, tandis que ceux du bord sont attirés au centre. La caméra suit la zone visée sans donner de vision.\n\n" +
      "Son taux de victoire mesuré est parmi les plus bas du jeu de la Légende à la Gloire mythique, et sous la moyenne en Épique, où il compte pourtant parmi les héros les plus joués. Il est très faible dans les parties courtes et meilleur à mesure qu'elles s'allongent, sans atteindre la moyenne. Le patch 2.1.88 a augmenté ses PV et sa défense physique de base, pour sa survie en début et milieu de partie, et le serveur avancé teste au patch 2.2.32 une caméra qui reste sur la zone d'atterrissage pendant son ultime. Les mesures le placent en difficulté face à X.Borg, Lesley, Uranus, Aldous et Mathilda, et à l'aise face à Odette, Saber, Miya, Zilong et Argus ; ses meilleurs partenaires mesurés sont Angela et Floryn.",
    skills: [
      {
        type: "Passive",
        name: "Steel Bones",
        description:
          "De la défense physique selon les PV perdus, et de la rage à mesure qu'il subit des dégâts ; au-delà d'un seuil, sa prochaine attaque de base consomme toute sa rage pour infliger des dégâts en plus et lui rendre des PV.",
      },
      {
        type: "Skill 1",
        name: "Blast Iron Fist",
        description:
          "Frappe le sol et crée une zone fracturée qui blesse, puis blesse chaque seconde et ralentit les ennemis restés dedans.",
      },
      {
        type: "Skill 2",
        name: "Unbreakable",
        description:
          "Se canalise puis le lance en avant en provoquant les ennemis sur son chemin, obligés de l'attaquer ; durée et distance montent avec la canalisation. L'annuler rend la moitié de la recharge restante.",
      },
      {
        type: "Ultimate",
        name: "Avatar of the Guardian",
        description:
          "Un saut sur la zone visée qui blesse les ennemis proches et les projette en l'air, plus longtemps au centre ; ceux du bord sont attirés au centre.",
      },
    ],
    strengths: [
      "Une provocation qui force les ennemis à l'attaquer",
      "Un ultime de zone qui projette en l'air et attire les ennemis du bord",
      "Plus résistant à mesure qu'il perd des PV",
      "À l'aise face à Odette, Saber et Miya selon les mesures",
    ],
    weaknesses: [
      "Parmi les plus faibles taux de victoire mesurés de la Légende à la Gloire mythique",
      "Très faible dans les parties de moins de quatorze minutes",
      "En difficulté face à X.Borg, Lesley et Uranus selon les mesures",
    ],
    strongAgainst: ["odette", "saber", "miya", "zilong", "argus"],
    weakAgainst: ["x-borg", "lesley", "uranus", "aldous", "mathilda"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam : Dominance Ice apporte des résistances qui montent avec le nombre d'ennemis proches et réduit leurs soins et boucliers, Antique Cuirass réduit les dégâts physiques de ceux qui le touchent avec une compétence, et Radiant Armor beaucoup de PV et de la défense magique qui monte sous les dégâts magiques. Il est associé à l'emblème de tank, au talent Concussive Blast et au sort Revitalize.",
        items: ["Dominance Ice", "Antique Cuirass", "Radiant Armor"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Revitalize",
      },
      {
        name: "EXP lane magique",
        context:
          "Le build le plus joué en EXP lane mise sur les dégâts : Concentrated Energy accumule de la puissance magique en infligeant des dégâts magiques, Queen's Wings apporte PV, vol de vie des sorts et réduction de dégâts quand ses PV tombent bas, et Sky Piercer exécute un héros tombé très bas. Il est associé à l'emblème de mage, au talent Impure Rage et au sort Vengeance.",
        items: ["Concentrated Energy", "Queen's Wings", "Sky Piercer"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Vengeance",
      },
    ],
  },
  {
    slug: "grock",
    summary:
      "Tank de roam qui se sert des murs : ses coups écrasent les ennemis contre les obstacles, son mur les ramène vers lui et sa charge explose contre le terrain.",
    analysis:
      "Grock joue avec le décor. Son passif lui donne régulièrement un bouclier selon ses PV maximum et renforce sa prochaine attaque de base, qui inflige des dégâts selon les PV maximum de la cible ; près d'un mur, ce passif revient bien plus vite, et tant que le bouclier tient, sa défense physique augmente. Ses compétences ne peuvent pas être interrompues. Sa compétence 1 frappe devant lui : un ennemi adossé à un obstacle y est projeté, envoyé en l'air et subit des dégâts selon ses PV maximum ; sans obstacle, il n'est que légèrement repoussé. Sa compétence 2 fait surgir, après un court délai, un mur de pierre qui blesse et projette les ennemis vers lui, et qu'il peut faire disparaître plus tôt. L'ultime le fait charger en avant, insensible aux contrôles ; s'il heurte le terrain, il déclenche une explosion qui projette en l'air et blesse lourdement les ennemis proches, et s'il ne heurte rien, la moitié de la recharge lui est rendue.\n\n" +
      "Son taux de victoire mesuré est sous la moyenne à chaque rang, pour un bannissement plus élevé que son taux de sélection. Il est faible dans les parties courtes et meilleur à mesure qu'elles s'allongent, sans atteindre la moyenne. Le patch 2.1.88 a réduit ses PV de base mais augmenté la progression de sa défense physique : moins solide en début de partie, plus en fin de partie. Les mesures le placent en difficulté face à Alice, Esmeralda, Kaja, Marcel et Angela, et à l'aise face à Johnson, Baxia, Layla, Yin et Akai ; ses meilleurs partenaires mesurés sont Saber et Silvanna.",
    skills: [
      {
        type: "Passive",
        name: "Bastion of Stone",
        description:
          "Régulièrement, un bouclier selon ses PV maximum et une attaque de base renforcée qui inflige des dégâts selon les PV maximum de la cible ; revient bien plus vite près d'un mur. Ses compétences ne peuvent pas être interrompues.",
      },
      {
        type: "Skill 1",
        name: "Mighty Swing",
        description:
          "Une frappe devant lui : un ennemi adossé à un obstacle y est projeté, envoyé en l'air et subit des dégâts selon ses PV maximum ; sans obstacle, il n'est que légèrement repoussé.",
      },
      {
        type: "Skill 2",
        name: "Earthen Rampart",
        description:
          "Après un court délai, un mur de pierre qui blesse et projette les ennemis vers lui. Relancée : fait disparaître le mur plus tôt.",
      },
      {
        type: "Ultimate",
        name: "Tectonic Charge",
        description:
          "Charge en avant, insensible aux contrôles ; contre le terrain, une explosion qui projette en l'air et blesse lourdement les ennemis proches. Sans terrain touché, la moitié de la recharge est rendue.",
      },
    ],
    strengths: [
      "Des compétences qui ne peuvent pas être interrompues",
      "Un mur de pierre qui ramène les ennemis vers lui",
      "Insensible aux contrôles pendant la charge de son ultime",
      "À l'aise face à Johnson, Baxia et Layla selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Des coups qui perdent beaucoup sans mur à proximité",
      "Faible dans les parties courtes",
      "En difficulté face à Alice, Esmeralda et Kaja selon les mesures",
    ],
    strongAgainst: ["johnson", "baxia", "layla", "yin", "akai"],
    weakAgainst: ["alice", "esmeralda", "kaja", "marcel", "angela"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam : Thunder Belt apporte PV, résistances et vitesse, et toutes les quatre secondes des dégâts bruts autour de la cible sur une attaque de base, Dominance Ice des résistances qui montent avec le nombre d'ennemis proches et réduit leurs soins et boucliers, et Antique Cuirass réduit les dégâts physiques de ceux qui le touchent avec une compétence. Il est associé à l'emblème de tank, au talent Concussive Blast et au sort Flicker.",
        items: ["Thunder Belt", "Dominance Ice", "Antique Cuirass"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
      {
        name: "Roam Blade Armor",
        context:
          "Blade Armor à la place d'Antique Cuirass, qui renvoie une partie des dégâts des attaques de base subies : moins joué, pour un taux de victoire mesuré un peu plus élevé.",
        items: ["Thunder Belt", "Dominance Ice", "Blade Armor"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "johnson",
    summary:
      "Tank de roam qui se transforme en voiture, emmène un allié et explose sur un héros ennemi pour l'étourdir ; ses dégâts montent avec sa défense physique.",
    analysis:
      "Johnson frappe avec sa défense : les dégâts directs de sa clé et de sa voiture montent avec sa défense physique. Son passif lui donne un bouclier quand ses PV passent sous un seuil, avec une longue recharge. Sa compétence 1 lance sa clé vers la zone visée : elle blesse les ennemis sur son passage et étourdit ceux autour du point d'impact. Sa compétence 2 lui fait lever son bouclier, qui blesse en continu les ennemis devant lui, les ralentit et réduit leur défense magique, cumulable trois fois ; il peut attaquer et lancer ses compétences pendant ce temps. L'ultime augmente sa défense physique en passif ; activé, il le transforme en voiture, dans laquelle un héros allié peut monter. Au contact d'un héros ennemi, la voiture explose : elle blesse et étourdit les ennemis proches, d'autant plus longtemps qu'il a roulé longtemps, et laisse une zone électrifiée qui blesse et ralentit. Lancer l'ultime révèle sa position aux ennemis pendant trois secondes.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne en Épique, en Légende et en Mythique, autour de la moyenne en Honneur mythique, et sous la moyenne en Gloire mythique. Il est assez joué et banni plus souvent que la plupart des héros, avec un bannissement en hausse en Mythique et en Honneur mythique sur les trente derniers jours. Il est faible dans les parties courtes et meilleur ensuite, au-dessus de la moyenne après la quatorzième minute. Le patch 2.1.88 a augmenté sa défense physique de base, pour sa survie en début et milieu de partie. Les mesures le placent nettement en difficulté face à Gloo, puis face à Marcel, Atlas, Alice et Belerick, et à l'aise face à Layla, Zilong, Saber, Valentina et Yin ; ses meilleurs partenaires mesurés sont Silvanna et Chang'e.",
    skills: [
      {
        type: "Passive",
        name: "Electro Airbag",
        description: "Un bouclier quand ses PV passent sous un seuil ; longue recharge.",
      },
      {
        type: "Skill 1",
        name: "Impact Wrench",
        description:
          "Sa clé, lancée vers la zone visée, blesse les ennemis sur son passage et étourdit ceux autour du point d'impact ; dégâts selon sa défense physique.",
      },
      {
        type: "Skill 2",
        name: "Electromagnetic Waves",
        description:
          "Lève son bouclier, qui blesse en continu les ennemis devant lui, les ralentit et réduit leur défense magique, cumulable trois fois. Il peut attaquer et lancer ses compétences pendant ce temps.",
      },
      {
        type: "Ultimate",
        name: "Full Throttle",
        description:
          "Passif : plus de défense physique. Activé : se transforme en voiture, où un allié peut monter ; au contact d'un héros ennemi, elle explose, blesse et étourdit les ennemis proches et laisse une zone électrifiée qui ralentit. Révèle sa position aux ennemis.",
      },
    ],
    strengths: [
      "Au-dessus de la moyenne en Épique, en Légende et en Mythique selon les mesures",
      "Emmène un allié dans sa voiture",
      "Des dégâts qui montent avec sa défense physique",
      "Au-dessus de la moyenne après la quatorzième minute",
    ],
    weaknesses: [
      "Faible dans les parties de moins de quatorze minutes",
      "Sa position est révélée quand il lance l'ultime",
      "Sous la moyenne en Gloire mythique",
      "Nettement en difficulté face à Gloo selon les mesures",
    ],
    strongAgainst: ["layla", "zilong", "saber", "valentina", "yin"],
    weakAgainst: ["gloo", "marcel", "atlas", "alice", "belerick"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam, et le même avec d'autres talents arrive deuxième : Dominance Ice apporte des résistances qui montent avec le nombre d'ennemis proches et réduit leurs soins et boucliers, Antique Cuirass réduit les dégâts physiques de ceux qui le touchent avec une compétence, et Blade Armor beaucoup de défense physique et renvoie une partie des dégâts des attaques de base. Il est associé à l'emblème de tank, au talent Concussive Blast et au sort Sprint.",
        items: ["Dominance Ice", "Antique Cuirass", "Blade Armor"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Sprint",
      },
    ],
  },
];
