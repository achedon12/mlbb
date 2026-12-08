import type { HeroAnalysis } from "@/lib/types";

/** Analyses of the marksmen. Factual data: see the sync. */
export const marksmen: HeroAnalysis[] = [
  {
    slug: "granger",
    summary:
      "Tireur à chargeur : ses dégâts viennent de ses compétences, pas de sa vitesse d'attaque.",
    analysis:
      "Granger ne se construit pas comme un tireur classique. Sa compétence 1 tire six balles dont la dernière est toujours critique, et son passif convertit la réduction de recharge en attaque physique, ce qui rend la vitesse d'attaque presque inutile sur lui : on achète des dégâts d'attaque et de la pénétration.\n\nCela lui donne un pic de puissance très précoce, exploitable en jungle dès le premier objet. Sa fragilité reste celle d'un tireur, aggravée par l'absence de contrôle, hormis le bref ralentissement de son ultime : mal positionné, il n'a que sa compétence 2 et les roulades de son ultime pour espérer sortir.",
    skills: [
      {
        type: "Passive",
        name: "Capriccio",
        description:
          "Son fusil et son canon fonctionnent à l'énergie démoniaque, qui se régénère et augmente à chaque sbire, monstre ou héros tué. Chaque point de réduction de recharge devient de l'attaque physique.",
      },
      {
        type: "Skill 1",
        name: "Rhapsody",
        description:
          "Tire six balles d'affilée, dont la dernière est toujours critique, en gagnant un peu de vitesse. Sans recharge : elle ne dépend que de l'énergie de son fusil.",
      },
      {
        type: "Skill 2",
        name: "Rondo",
        description:
          "Dash dans une direction en rendant de l'énergie à son fusil, même pendant la compétence 1. Chaque balle qui touche réduit sa recharge.",
      },
      {
        type: "Ultimate",
        name: "Death Sonata",
        description:
          "Tire au canon sur le premier héros touché et autour de lui, en ralentissant brièvement les cibles. Après chaque tir, il peut faire une roulade.",
      },
    ],
    strengths: [
      "Pic de puissance très précoce",
      "Dégâts à longue portée avec l'ultime",
      "Fonctionne en jungle comme en Gold lane",
    ],
    weaknesses: [
      "Aucun contrôle",
      "Très fragile, une seule esquive disponible",
      "Fin de partie plus faible que les tireurs à vitesse d'attaque",
    ],
    strongAgainst: ["layla", "miya", "hanabi", "estes"],
    weakAgainst: ["khufra", "franco", "ling", "natalia"],
    builds: [
      {
        name: "Gold lane, dégâts bruts",
        context:
          "La vitesse d'attaque n'apporte rien à son passif : on empile les dégâts d'attaque et la pénétration.",
        items: [
          "Swift Boots",
          "Bloodlust Axe",
          "Queen's Wings",
          "Malefic Roar",
          "Blade of Despair",
          "Immortality",
        ],
        emblem: "Emblème de tireur",
        talent: "Festival of Blood",
        spell: "Inspiration",
      },
    ],
  },
  {
    slug: "beatrix",
    summary:
      "Tireuse à quatre armes, chacune avec son propre ultime : elle change de rôle selon l'arme portée.",
    analysis:
      "Beatrix est en réalité quatre héros. Elle porte deux armes à la fois parmi quatre, et chacune redéfinit sa portée, sa cadence et son ultime : un fusil de précision à très longue portée, un fusil à pompe explosif, un fusil d'assaut à cadence rapide, un lance-grenades de zone.\n\nLe niveau de jeu consiste à choisir la bonne paire avant la partie, puis à alterner en combat. C'est ce qui la rend à la fois très forte en compétition et très punitive en partie classée : une mauvaise paire, ou un mauvais changement au mauvais moment, et elle n'a plus de dégâts du tout.",
    skills: [
      {
        type: "Passive",
        name: "Mechanical Genius",
        description:
          "Beatrix porte deux armes parmi quatre. Chaque arme modifie ses attaques de base et remplace son ultime.",
      },
      {
        type: "Skill 1",
        name: "Masterful Gunner",
        description:
          "Échange l'arme active contre la seconde arme portée, ce qui change son attaque de base et son ultime. En passif, porter deux armes augmente son attaque physique.",
      },
      {
        type: "Skill 2",
        name: "Tactical Reposition",
        description:
          "Une roulade vers l'avant qui recharge entièrement l'arme active.",
      },
      {
        type: "Ultimate",
        name: "Renner's Apathy",
        description:
          "Dépend de l'arme portée : tir de précision longue portée, salve explosive, rafale rapide ou grenades de zone.",
      },
    ],
    strengths: [
      "Portée et polyvalence sans équivalent",
      "Dégâts très élevés dès le début de partie",
      "S'adapte à toute composition adverse",
    ],
    weaknesses: [
      "La plus difficile à prendre en main de sa catégorie",
      "Fragile et lente sans sa fumée",
      "Une mauvaise paire d'armes est irrattrapable",
    ],
    strongAgainst: ["layla", "miya", "hanabi", "belerick"],
    weakAgainst: ["ling", "fanny", "khufra", "natalia"],
    builds: [
      {
        name: "Gold lane, longue portée",
        context:
          "Paire fusil de précision et lance-grenades : on tient la distance et on frappe les objectifs.",
        items: [
          "Swift Boots",
          "Bloodlust Axe",
          "Queen's Wings",
          "Malefic Roar",
          "Immortality",
          "Blade of Despair",
        ],
        emblem: "Emblème de tireur",
        talent: "Weapons Master",
        spell: "Inspiration",
      },
    ],
  },
  {
    slug: "melissa",
    summary:
      "Tireuse défensive : son ultime crée une zone que les ennemis au corps à corps ne peuvent pas franchir.",
    analysis:
      "Melissa résout le problème classique du tireur — se faire plonger — par une réponse directe. Son ultime lui donne un bouclier et pose un cercle qui repousse les adversaires présents et tous ceux qui tentent d'y entrer, en interrompant leurs déplacements, ce qui lui permet de continuer à tirer pendant qu'un assassin s'épuise à essayer d'entrer.\n\nElle reste une tireuse standard sur le reste : bonne montée en puissance, dégâts corrects, aucune menace hors de sa portée. Contre une équipe à distance qui l'ignore et frappe à travers la zone, l'ultime perd l'essentiel de sa valeur.",
    skills: [
      {
        type: "Passive",
        name: "Doll Buster",
        description:
          "Ses dégâts sont augmentés contre les sbires, les monstres et les unités invoquées.",
      },
      {
        type: "Skill 1",
        name: "Falling!",
        description:
          "Glisse vers l'avant et gagne de la vitesse d'attaque pendant quelques secondes.",
      },
      {
        type: "Skill 2",
        name: "Eyes on You!",
        description:
          "Lance Muddles, qui blesse le premier ennemi touché puis lie les ennemis proches et les ralentit tant qu'ils restent à portée. Ses attaques sur Muddles blessent aussi les ennemis liés.",
      },
      {
        type: "Ultimate",
        name: "Go Away!",
        description:
          "Lui donne un bouclier et crée autour d'elle une zone qui repousse les ennemis présents ; ceux qui tentent d'y entrer sont repoussés, ralentis, et leurs compétences de déplacement interrompues.",
      },
    ],
    strengths: [
      "Réponse directe aux assassins et aux plongeons",
      "Prise en main simple pour une tireuse moderne",
      "Ralentissements constants qui sécurisent le kiting",
    ],
    weaknesses: [
      "L'ultime ne protège pas des dégâts à distance",
      "Portée inférieure à celle des tireurs d'artillerie",
      "Peu utile pour engager ou créer une ouverture",
    ],
    strongAgainst: ["ling", "lancelot", "alucard", "chou", "zilong"],
    weakAgainst: ["pharsa", "cecilion", "beatrix", "kimmy"],
    builds: [
      {
        name: "Gold lane standard",
        context:
          "Vitesse d'attaque et critique : Melissa tire en continu tant qu'elle n'est pas touchée.",
        items: [
          "Swift Boots",
          "Berserker's Fury",
          "Windtalker",
          "Demon Hunter Sword",
          "Bloodlust Axe",
          "Immortality",
        ],
        emblem: "Emblème de tireur",
        talent: "Bargain Hunter",
        spell: "Inspiration",
      },
    ],
  },
  {
    slug: "miya",
    summary:
      "Tireuse d'attaques de base pure : elle gagne en cadence tant qu'elle frappe, et son ultime la fait disparaître au moment où on la vise.",
    analysis:
      "Miya fonde tout sur l'attaque de base. Son passif empile de la vitesse d'attaque à chaque tir qui touche, la compétence 1 ajoute des flèches supplémentaires qui blessent aussi les cibles voisines, et la compétence 2 immobilise une zone avant de ralentir ce qui l'entoure. Son ultime retire les effets négatifs, la rend invisible et la fait sortir de cet état avec son passif déjà à pleine charge : il sert autant à fuir qu'à revenir dans l'échange en pleine cadence. Son taux de victoire mesuré progresse légèrement avec la durée de la partie.\n\n" +
      "Elle n'a aucun déplacement instantané. Une fois l'ultime utilisé, il ne lui reste que la compétence 2 pour ralentir un assaillant, et sa cadence retombe dès qu'elle cesse de toucher une cible. Les mesures de contres la placent en difficulté face à Beatrix, Granger, Gatotkaca, Karina et Belerick, avec un écart qui se retrouve du rang Mythique au rang Gloire mythique.",
    skills: [
      {
        type: "Passive",
        name: "Moon Blessing",
        description:
          "Chaque attaque de base qui touche ajoute un palier de vitesse d'attaque, jusqu'à cinq. À pleine charge, chaque tir fait apparaître une ombre qui frappe avec elle : tout l'intérêt est de ne jamais laisser retomber les paliers.",
      },
      {
        type: "Skill 1",
        name: "Moon Arrow",
        description:
          "Pendant quelques secondes, chaque attaque de base part avec deux flèches en plus, et une partie des dégâts touche les ennemis proches de la cible. À lancer au début d'un échange ou sur une vague de sbires.",
      },
      {
        type: "Skill 2",
        name: "Arrow of Eclipse",
        description:
          "Une flèche tombe sur une zone et immobilise les ennemis présents, puis éclate en projectiles qui ralentissent. C'est son seul contrôle : mieux vaut le garder pour stopper un assaillant que pour ajouter des dégâts.",
      },
      {
        type: "Ultimate",
        name: "Hidden Moonlight",
        description:
          "Retire les effets négatifs, la rend invisible et accélère son déplacement jusqu'à sa prochaine attaque. Elle en ressort avec son passif à pleine charge : l'ultime sert aussi bien à se sortir d'un engagement qu'à reprendre un combat immédiatement.",
      },
    ],
    strengths: [
      "Dégâts soutenus qui augmentent tant qu'elle frappe sans interruption",
      "Un ultime qui retire les effets négatifs et la rend invisible",
      "Dégâts sur les cibles voisines avec la compétence 1",
      "Taux de victoire mesuré qui tient dans les parties longues",
    ],
    weaknesses: [
      "Aucun déplacement instantané pour sortir d'un engagement",
      "Plus aucune échappatoire une fois l'ultime utilisé",
      "Sa cadence retombe dès qu'elle cesse de toucher une cible",
      "En difficulté face à Beatrix et Granger selon les mesures",
    ],
    strongAgainst: ["saber", "gloo", "selena", "silvanna"],
    weakAgainst: ["beatrix", "granger", "gatotkaca", "karina", "belerick"],
    builds: [
      {
        name: "Critique",
        context:
          "Le build le plus joué en Gold lane, tous rangs confondus comme en Gloire mythique : la chance de critique alimente Berserker's Fury et déclenche la vitesse d'attaque de Haas' Claws, qui apporte aussi le vol de vie.",
        items: ["Windtalker", "Berserker's Fury", "Haas' Claws"],
        emblem: "Emblème de tireur",
        talent: "Weakness Finder",
        spell: "Inspire",
      },
      {
        name: "Dégâts à l'impact",
        context:
          "Moins joué que la version critique, avec un taux de victoire mesuré un peu supérieur : Corrosion Scythe et Demon Hunter Sword ajoutent des dégâts à chaque attaque de base, ce qui convient face à des cibles à beaucoup de PV.",
        items: ["Corrosion Scythe", "Demon Hunter Sword", "Golden Staff"],
        emblem: "Emblème de tireur",
        talent: "Quantum Charge",
        spell: "Inspire",
      },
    ],
  },
  {
    slug: "hanabi",
    summary:
      "Tireuse de dégâts en rebond, que les contrôles ne touchent pas tant qu'elle porte un bouclier.",
    analysis:
      "Hanabi inflige ses dégâts par ricochet : chaque attaque de base ou compétence qui touche renvoie des lames sur les ennemis voisins, ce qui la rend efficace dans les combats groupés et sur les vagues. Sa compétence 1 lui donne un bouclier, et tant qu'un bouclier la protège, les effets de contrôle n'ont aucune prise sur elle ; une partie des dégâts qu'elle inflige vient en plus recharger ce bouclier. Son ultime immobilise le premier héros touché avant d'exploser autour de lui.\n\n" +
      "Elle n'a en revanche aucun déplacement instantané : si le bouclier tombe, elle redevient une cible facile à atteindre. Son taux de victoire mesuré est le plus haut dans les parties courtes et recule nettement à mesure qu'elles s'allongent, jusqu'à passer sous les cinquante pour cent après la dix-huitième minute. Au rang Gloire mythique, les mesures la placent en difficulté face à Lolita, Joy, Beatrix, Wanwan et Ixia.",
    skills: [
      {
        type: "Passive",
        name: "Ninjutsu: Petal Barrage",
        description:
          "Chaque attaque de base ou compétence qui touche renvoie des lames vers plusieurs ennemis proches, avec des dégâts qui diminuent à chaque rebond. Les rebonds de l'attaque de base reprennent une partie de ses effets d'attaque.",
      },
      {
        type: "Skill 1",
        name: "Ninjutsu: Equinox",
        description:
          "Tant qu'elle porte un bouclier, quelle qu'en soit la source, Hanabi ignore les contrôles. En l'activant, elle se protège elle-même, gagne en vitesse de déplacement et d'attaque, et une partie des dégâts infligés renforce ce bouclier dans une certaine limite.",
      },
      {
        type: "Skill 2",
        name: "Ninjutsu: Soul Scroll",
        description:
          "Lance un kunaï qui ralentit fortement les ennemis traversés et les marque : ses prochains rebonds sur ces cibles ne perdent pas de puissance. Utile pour préparer un combat de groupe.",
      },
      {
        type: "Ultimate",
        name: "Forbidden Jutsu: Higanbana",
        description:
          "Projette une fleur qui immobilise le premier héros touché, puis éclot après un court délai et blesse les ennemis proches. Son seul contrôle : à lancer sur la cible que l'équipe peut suivre.",
      },
    ],
    strengths: [
      "Dégâts répartis sur plusieurs cibles grâce aux rebonds",
      "Insensible aux contrôles tant qu'un bouclier la protège",
      "Un bouclier qui se recharge avec les dégâts qu'elle inflige",
      "Un contrôle à l'ultime pour ouvrir un combat",
    ],
    weaknesses: [
      "Aucun déplacement instantané pour se replacer",
      "Vulnérable dès que son bouclier est brisé",
      "Taux de victoire mesuré en baisse nette dans les parties longues",
      "En difficulté face à Lolita et Beatrix selon les mesures",
    ],
    strongAgainst: ["popol-and-kupa", "kaja", "chip"],
    weakAgainst: ["lolita", "joy", "beatrix", "wanwan", "ixia"],
    builds: [
      {
        name: "Attaques renforcées",
        context:
          "Le build de loin le plus joué en Gold lane : Corrosion Scythe, Demon Hunter Sword et Golden Staff renforcent chaque attaque de base, dont les rebonds reprennent une partie des effets. Il est le plus souvent associé à l'emblème de combattant et au sort Aegis, dont le bouclier la rend aussi insensible aux contrôles.",
        items: ["Corrosion Scythe", "Demon Hunter Sword", "Golden Staff"],
        emblem: "Emblème de combattant",
        talent: "Weakness Finder",
        spell: "Aegis",
      },
    ],
  },
  {
    slug: "lesley",
    summary:
      "Tireuse de critique à distance, dont le taux de victoire mesuré passe de très bas à élevé selon la durée de la partie.",
    analysis:
      "Lesley joue sur la portée et le coup critique. Si elle n'a pas subi de dégâts depuis quelques secondes, son passif rallonge sa prochaine attaque de base et lui donne une forte chance de critique, et toute la pénétration physique qu'elle achète se transforme en dégâts critiques. La compétence 1 la camoufle et renforce son attaque, la compétence 2 repousse les ennemis devant elle tout en la faisant reculer, et l'ultime verrouille un héros adverse pour lui tirer quatre balles de suite.\n\n" +
      "Le prix de ce profil se lit dans les mesures : son taux de victoire tous rangs confondus est sous la moyenne, avec un point très bas dans les parties de moins de quatorze minutes, et ne dépasse cinquante pour cent qu'à partir de la dix-huitième minute. Son passif se coupe dès qu'elle est touchée, et les balles de l'ultime peuvent être interceptées par un autre héros ennemi placé devant la cible. Les mesures la placent en difficulté face à Sun, Gloo, Estes, Tigreal et Mathilda.",
    skills: [
      {
        type: "Passive",
        name: "Lethal Shot",
        description:
          "Après quelques secondes sans subir de dégâts, sa prochaine attaque de base porte plus loin et a une forte chance de critique. La pénétration physique achetée devient des dégâts critiques, et ce tir rend deux fois plus d'énergie qu'une attaque normale.",
      },
      {
        type: "Skill 1",
        name: "Master of Camouflage",
        description:
          "La camoufle quelques secondes, avec plus de vitesse, plus d'attaque physique et une régénération d'énergie doublée. L'état prend fin dès qu'elle inflige ou subit des dégâts, et les ennemis attentifs peuvent repérer sa position.",
      },
      {
        type: "Skill 2",
        name: "Tactical Grenade",
        description:
          "Lance une grenade en cône qui repousse les ennemis pendant qu'elle fait un petit bond en arrière. Pendant l'ultime, elle annule la canalisation pour tirer immédiatement une balle restante.",
      },
      {
        type: "Ultimate",
        name: "Ultimate Snipe",
        description:
          "Verrouille un héros adverse et lui tire quatre balles d'affilée, qui rendent de l'énergie. Un autre héros ennemi peut les bloquer, et une interruption rembourse une partie de la recharge. Donne aussi, en permanence, un peu de chance de critique.",
      },
    ],
    strengths: [
      "Portée et coups critiques élevés sans avoir à s'exposer",
      "Taux de victoire mesuré en forte hausse dans les parties longues",
      "Un ultime qui achève une cible à distance",
      "Une compétence 2 qui repousse un assaillant tout en la faisant reculer",
    ],
    weaknesses: [
      "Très faible dans les parties courtes selon les mesures",
      "Son passif se coupe dès qu'elle subit des dégâts",
      "Les balles de l'ultime peuvent être bloquées par un autre héros",
      "En difficulté face à Sun, Gloo et Estes",
    ],
    strongAgainst: ["marcel", "claude", "gatotkaca", "belerick", "baxia"],
    weakAgainst: ["sun", "gloo", "estes", "tigreal", "mathilda"],
    builds: [
      {
        name: "Critique et pénétration",
        context:
          "Le build le plus joué, de loin : Malefic Gun apporte la pénétration que son passif convertit en dégâts critiques, et Sea Halberd réduit les soins et boucliers des cibles touchées.",
        items: ["Berserker's Fury", "Malefic Gun", "Sea Halberd"],
        emblem: "Emblème de tireur",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
      {
        name: "Sans réduction de soins",
        context:
          "La même base avec Blade of Despair à la place de Sea Halberd : bien moins joué, avec un meilleur taux de victoire mesuré. À réserver aux parties où l'équipe adverse ne compte ni sur les soins ni sur les boucliers.",
        items: ["Berserker's Fury", "Malefic Gun", "Blade of Despair"],
        emblem: "Emblème de tireur",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "obsidia",
    summary:
      "Tireuse qui accumule des éclats d'os à chaque coup, et dont l'ultime l'attache à sa cible en lui interdisant toute fuite par une compétence de déplacement.",
    analysis:
      "Obsidia charge son passif en touchant : chaque attaque ou compétence sur un ennemi remplit une énergie qui forme des éclats d'os, jusqu'à vingt-cinq, et chacune de ses attaques de base envoie tous les éclats frapper la cible. Sa compétence 1, une aiguille lancée à distance, rapporte trois fois plus d'énergie qu'une attaque et déclenche les éclats sur le premier héros touché ; sa compétence 2 lui donne une brève accélération. L'ultime étourdit brièvement le premier héros touché, la tire jusqu'à lui et les relie pendant trois secondes : la cible ne peut plus utiliser de compétence de déplacement, Obsidia gagne un bouclier et des éclats temporaires, et peut attaquer en se déplaçant.\n\n" +
      "C'est l'une des héroïnes les plus disputées du moment : troisième taux de bannissement et quatrième taux de sélection de tous les héros, avec un bannissement qui dépasse la moitié des parties à partir de l'Honneur mythique et qui a encore monté sur les trente derniers jours. Son taux de victoire mesuré est au-dessus de la moyenne, plus haut dans les parties de moins de seize minutes qu'au-delà de la dix-huitième. Les mesures la placent en difficulté face à Baxia, Diggie, Estes, Miya et Bruno.",
    skills: [
      {
        type: "Passive",
        name: "Return to Bone",
        description:
          "Toucher un ennemi lui donne de l'énergie, davantage sur un héros et trois fois plus avec une compétence ; les monstres n'en donnent pas. L'énergie forme des éclats d'os, et chaque attaque de base envoie tous les éclats frapper la cible.",
      },
      {
        type: "Skill 1",
        name: "Abyssal Bone Needle",
        description:
          "Une aiguille lancée à distance qui blesse les ennemis touchés et déclenche les éclats sur le premier héros atteint : à lancer souvent en lane pour charger le passif.",
      },
      {
        type: "Skill 2",
        name: "Phantom Shadowmeld",
        description:
          "Plonge dans l'ombre et gagne une très forte vitesse de déplacement pendant un instant : son outil de repositionnement. Renforcée pendant l'ultime, elle dure plus longtemps et revient beaucoup plus vite.",
      },
      {
        type: "Ultimate",
        name: "Hunt of Bone",
        description:
          "Étourdit brièvement le premier héros touché et se tire jusqu'à lui pour s'y attacher. Pendant trois secondes, la cible ne peut plus utiliser de compétence de déplacement et l'entraîne en bougeant ; Obsidia gagne un bouclier et des éclats temporaires, traverse les obstacles et attaque en se déplaçant.",
      },
    ],
    strengths: [
      "Un ultime qui empêche la cible de fuir par une compétence de déplacement",
      "Des éclats qui renforcent chaque attaque de base",
      "Taux de victoire mesuré au-dessus de la moyenne, surtout avant la seizième minute",
      "Bouclier et attaque en mouvement pendant l'ultime",
    ],
    weaknesses: [
      "Bannie dans plus de la moitié des parties à partir de l'Honneur mythique",
      "Rendement mesuré en baisse dans les parties longues",
      "En difficulté face à Baxia, Diggie et Estes selon les mesures",
    ],
    strongAgainst: ["helcurt", "benedetta", "aldous", "natalia", "yin"],
    weakAgainst: ["baxia", "diggie", "estes", "miya", "bruno"],
    builds: [
      {
        name: "Gold lane critique",
        context:
          "Le build le plus joué en Gold lane : Windtalker et Haas' Claws apportent vitesse d'attaque et chance de critique pour multiplier les attaques de base qui envoient les éclats, Haas' Claws le vol de vie, et Sky Piercer exécute un héros tombé très bas. Il est associé à l'emblème de combattant et au talent Weakness Finder.",
        items: ["Windtalker", "Haas' Claws", "Sky Piercer"],
        emblem: "Emblème de combattant",
        talent: "Weakness Finder",
        spell: "Flicker",
      },
      {
        name: "Attaques lourdes",
        context:
          "Corrosion Scythe et Demon Hunter Sword à la place de Windtalker et Haas' Claws : des attaques de base qui ralentissent, infligent des dégâts selon les PV actuels de la cible et la soignent. Moins joué, avec un taux de victoire mesuré un peu plus élevé.",
        items: ["Corrosion Scythe", "Sky Piercer", "Demon Hunter Sword"],
        emblem: "Emblème de combattant",
        talent: "Weakness Finder",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "bruno",
    summary:
      "Tireur de critique qui joue avec un ballon : ses compétences lui donnent de la chance de critique, et son ultime rebondit d'ennemi en ennemi.",
    analysis:
      "Bruno gagne de la chance de critique chaque fois qu'une compétence inflige des dégâts, en se cumulant ; en contrepartie, il a plus d'attaque physique mais profite moins de la vitesse d'attaque. Sa compétence 1 renforce sa prochaine attaque d'un tir de ballon qui ralentit, puis le ballon retombe au sol : le récupérer donne une nouvelle attaque et réduit la recharge de sa compétence 2. Celle-ci est une glissade qui étourdit brièvement les ennemis sur son passage et lui rend un ballon. L'ultime frappe un héros, le repousse au bout de sa portée, l'étourdit et le ralentit fortement, puis rebondit sur d'autres ennemis en visant d'abord les héros.\n\n" +
      "Ses chiffres mesurés sont solides et réguliers : taux de victoire au-dessus de la moyenne à chaque rang et quelle que soit la durée de partie, meilleur en Gloire mythique, pour un bannissement presque nul. Son meilleur partenaire mesuré est Harith. Les mesures le placent en difficulté face à Lolita, nettement, puis à Lesley, Aamon, Karina et Saber.",
    skills: [
      {
        type: "Passive",
        name: "Mecha Legs",
        description:
          "Chaque compétence qui inflige des dégâts lui donne un peu de chance de critique, cumulable. Il a plus d'attaque physique que la normale, mais ne profite que d'une partie des bonus de vitesse d'attaque.",
      },
      {
        type: "Skill 1",
        name: "Volley Shot",
        description:
          "Sa prochaine attaque de base tire un ballon qui blesse et ralentit la cible, puis retombe au sol. Le ramasser, lui ou un allié, permet une nouvelle attaque et réduit la recharge de la glissade.",
      },
      {
        type: "Skill 2",
        name: "Slide",
        description:
          "Une glissade qui étourdit brièvement les ennemis sur son passage et lui donne un ballon à l'arrivée : son outil de fuite comme d'achèvement.",
      },
      {
        type: "Ultimate",
        name: "Worldie",
        description:
          "Frappe un héros ennemi, le repousse au bout de sa portée, l'étourdit et le ralentit fortement, puis rebondit plusieurs fois entre les ennemis en visant d'abord les héros.",
      },
    ],
    strengths: [
      "Taux de victoire mesuré au-dessus de la moyenne à chaque rang",
      "Une glissade qui étourdit et sert de fuite",
      "Un ultime qui repousse, étourdit puis rebondit",
      "Rarement banni",
    ],
    weaknesses: [
      "Ne profite que d'une partie des bonus de vitesse d'attaque",
      "Dépend de ballons à ramasser pour enchaîner",
      "En difficulté face à Lolita, Lesley et Aamon selon les mesures",
    ],
    strongAgainst: ["wanwan", "ling", "fanny", "benedetta", "joy"],
    weakAgainst: ["lolita", "lesley", "aamon", "karina", "saber"],
    builds: [
      {
        name: "Gold lane critique",
        context:
          "Le build le plus joué en Gold lane : Haas' Claws et Berserker's Fury misent sur le critique, que son passif alimente, Haas' Claws ajoute le vol de vie et Malefic Gun la pénétration physique et de la portée. Les trois versions les plus jouées partagent ces objets ; celle à l'emblème de combattant avec Flicker affiche le meilleur taux de victoire mesuré.",
        items: ["Haas' Claws", "Berserker's Fury", "Malefic Gun"],
        emblem: "Emblème de tireur",
        talent: "Quantum Charge",
        spell: "Aegis",
      },
    ],
  },
  {
    slug: "layla",
    summary:
      "Tireuse de portée dont les dégâts augmentent avec la distance, très jouée aux premiers rangs et de moins en moins à mesure qu'on monte.",
    analysis:
      "Layla tire de loin et a intérêt à y rester : son passif augmente ses dégâts avec la distance, jusqu'à un maximum à longue portée. Sa compétence 1 lance une bombe qui, si elle touche, allonge pour quelques secondes la portée de ses attaques de base et de sa compétence 2 et l'accélère. Sa compétence 2 marque la cible ; toucher ensuite une cible marquée inflige des dégâts autour d'elle et l'étourdit très brièvement. L'ultime allonge en permanence la portée de ses attaques et de sa compétence 2, et se lance en un tir puissant en ligne droite.\n\n" +
      "Son taux de sélection mesuré est élevé aux rangs Épique et Légende et baisse à chaque rang jusqu'à la Gloire mythique, où son taux de victoire est aussi le plus bas. Elle est très faible dans les parties de moins de douze minutes, puis au-dessus de la moyenne entre la quatorzième et la vingtième. Elle n'a ni bond ni téléportation. Les mesures la placent en difficulté face à Atlas, Johnson, Sun, Khufra et Hylos.",
    skills: [
      {
        type: "Passive",
        name: "Malefic Gun",
        description:
          "Ses dégâts augmentent avec la distance qui la sépare de la cible, jusqu'à un maximum à longue portée. L'effet ne s'applique pas aux tourelles.",
      },
      {
        type: "Skill 1",
        name: "Malefic Bomb",
        description:
          "Une bombe qui blesse le premier ennemi touché et peut faire un coup critique. Si elle touche, ses attaques de base et sa compétence 2 portent plus loin quelques secondes, et elle gagne une accélération qui dure deux fois plus longtemps sur un héros.",
      },
      {
        type: "Skill 2",
        name: "Void Projectile",
        description:
          "Un orbe qui blesse la cible et ses voisins et la marque quelques secondes. Toucher ensuite une cible marquée inflige des dégâts autour d'elle et l'étourdit très brièvement.",
      },
      {
        type: "Ultimate",
        name: "Destruction Rush",
        description:
          "En permanence, allonge la portée de ses attaques de base et de sa compétence 2, et un peu sa vision. Lancé, un tir puissant en ligne droite qui blesse tous les ennemis traversés.",
      },
    ],
    strengths: [
      "Portée longue, encore allongée par la compétence 1 et l'ultime",
      "Dégâts accrus à distance",
      "Taux de victoire mesuré au-dessus de la moyenne entre la quatorzième et la vingtième minute",
    ],
    weaknesses: [
      "Ni bond ni téléportation pour se dégager",
      "Très faible dans les parties courtes selon les mesures",
      "Taux de victoire mesuré le plus bas en Gloire mythique",
      "En difficulté face à Atlas, Johnson et Sun selon les mesures",
    ],
    strongAgainst: ["diggie", "rafaela", "phoveus", "edith", "bruno"],
    weakAgainst: ["atlas", "johnson", "sun", "khufra", "hylos"],
    builds: [
      {
        name: "Gold lane critique",
        context:
          "Le build le plus joué en Gold lane, de loin : Windtalker apporte vitesse d'attaque, critique et vitesse de déplacement, Berserker's Fury les dégâts critiques, Haas' Claws le vol de vie et de la vitesse d'attaque sur critique. Il est associé à l'emblème d'assassin, au talent Quantum Charge et au sort Flicker.",
        items: ["Windtalker", "Berserker's Fury", "Haas' Claws"],
        emblem: "Emblème d'assassin",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "ixia",
    summary:
      "Tireuse de Gold lane dont les attaques chargées frappent tous les ennemis devant elle et la soignent ; son ultime couvre un large éventail.",
    analysis:
      "Ixia charge ses cibles : ses attaques et compétences posent des charges de Starlium, et une attaque de base sur un ennemi qui en porte deux devient une Siphon Starlium, qui frappe tous les ennemis devant elle à portée d'attaque et la soigne des dégâts infligés, beaucoup moins sur les cibles qui ne sont pas des héros. Ses attaques de base ne profitent en revanche d'aucun vol de vie. Sa compétence 1 tire deux rayons au sol, deux fois plus forts sur un ennemi touché par les deux, et l'accélère quand elle touche un héros. Sa compétence 2 repousse les ennemis proches, puis les attire vers la ligne centrale de la zone. L'ultime la fait entrer pendant quatre secondes dans un état où ses attaques et compétences couvrent un large éventail devant elle, mais rien au-dehors ; ses attaques touchent jusqu'à six ennemis et la Siphon Starlium part avec chacune d'elles. Elle ne peut pas se déplacer pendant l'ultime, d'après les notes de patch.\n\n" +
      "Son taux de victoire mesuré est dans la moyenne, mais dépend fortement de la durée de partie : très élevé dans les parties de moins de douze minutes, il baisse à chaque tranche et devient faible au-delà de la seizième. Le serveur avancé teste au patch 2.2.32 un renforcement de l'ultime, qui convertirait sa vitesse de déplacement supplémentaire en vitesse d'attaque. Les mesures la placent nettement à l'aise face à Estes, puis face à Lolita, Floryn, Cyclops et Yve, et en difficulté face à Wanwan, Natalia, Hanzo, Yin et Kadita ; ses meilleurs partenaires mesurés, et de loin, sont Diggie et Harith.",
    skills: [
      {
        type: "Passive",
        name: "Siphon Starlium",
        description:
          "Ses attaques et compétences posent des charges ; une attaque de base sur un ennemi à deux charges devient une frappe qui touche tous les ennemis devant elle à portée et la soigne des dégâts infligés, beaucoup moins hors héros. Cette frappe ne peut pas être critique, et ses attaques de base ne profitent d'aucun vol de vie.",
      },
      {
        type: "Skill 1",
        name: "Dual Beam",
        description:
          "Deux rayons au sol dans la direction visée ; un ennemi touché par les deux subit le double des dégâts. Toucher un héros l'accélère deux secondes. Sa recharge est très courte.",
      },
      {
        type: "Skill 2",
        name: "Star Helix",
        description:
          "Lance une cartouche d'énergie qui repousse les ennemis proches, puis, après un court délai, attire ceux de la zone vers sa ligne centrale et les blesse : de quoi les regrouper devant elle.",
      },
      {
        type: "Ultimate",
        name: "Full Barrage",
        description:
          "Pendant quatre secondes, ses attaques et compétences couvrent un large éventail devant elle, mais rien au-dehors. Ses attaques de base touchent jusqu'à six ennemis, héros d'abord, et la frappe chargée part avec chacune d'elles.",
      },
    ],
    strengths: [
      "Des attaques chargées qui frappent plusieurs ennemis et la soignent",
      "Un ultime qui touche jusqu'à six ennemis par attaque",
      "Taux de victoire mesuré très élevé dans les parties de moins de douze minutes",
      "Nettement à l'aise face à Estes selon les mesures",
    ],
    weaknesses: [
      "Immobile pendant son ultime",
      "Rendement mesuré faible au-delà de la seizième minute",
      "En difficulté face à Wanwan, Natalia et Hanzo selon les mesures",
    ],
    strongAgainst: ["estes", "lolita", "floryn", "cyclops", "yve"],
    weakAgainst: ["wanwan", "natalia", "hanzo", "yin", "kadita"],
    builds: [
      {
        name: "Gold lane",
        context:
          "Le build le plus joué en Gold lane : Sea Halberd réduit les soins et boucliers des cibles et frappe plus fort les héros à beaucoup de PV, Corrosion Scythe ralentit et renforce chaque attaque de base, et Sky Piercer exécute un héros tombé très bas ; la version la plus jouée y ajoute Malefic Gun, pour la pénétration physique et la portée. Les trois versions les plus jouées partagent ces objets, l'emblème de tireur, le talent War Cry et le sort Flicker.",
        items: ["Sea Halberd", "Corrosion Scythe", "Sky Piercer", "Malefic Gun"],
        emblem: "Emblème de tireur",
        talent: "War Cry",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "clint",
    summary:
      "Tireur de Gold lane qui enchaîne compétence et attaque perçante, avec un filet qui immobilise et des grenades en charges : très fort tôt, beaucoup moins ensuite.",
    analysis:
      "Clint alterne compétences et attaques : après chaque compétence, sa prochaine attaque de base dans les quatre secondes traverse une ligne d'ennemis, déclenche les effets d'attaque et peut être critique. Sa compétence 1 tire cinq balles en éventail, moins fortes sur un ennemi touché par plusieurs. Sa compétence 2 lance un filet qui immobilise le premier ennemi touché tandis que Clint recule d'un bond, et sa recharge est réduite s'il touche. L'ultime lance des grenades qui explosent sur le premier ennemi touché et le ralentissent brièvement ; il en accumule jusqu'à trois, une toutes les dix secondes.\n\n" +
      "Son rendement dépend très fortement de la durée de partie : son taux de victoire mesuré est très élevé dans les parties de moins de douze minutes, puis s'effondre et devient faible entre la seizième et la vingtième. Il progresse aussi avec le rang, faible en Épique et dans la moyenne en Gloire mythique, pour un bannissement presque nul. Son meilleur partenaire mesuré, et de loin, est Harith. Les mesures le placent en difficulté face à Fanny, Alice, Harith, Saber et Gloo, et à l'aise face à Lolita et Karina.",
    skills: [
      {
        type: "Passive",
        name: "Double Shot",
        description:
          "Après chaque compétence, sa prochaine attaque de base dans les quatre secondes traverse une ligne d'ennemis ; elle déclenche les effets d'attaque et peut être critique.",
      },
      {
        type: "Skill 1",
        name: "Quick Draw",
        description:
          "Tire cinq balles en éventail ; un ennemi touché par plusieurs balles subit moins de dégâts de chacune après la première. Son principal outil de dégâts en lane.",
      },
      {
        type: "Skill 2",
        name: "Trapping Recoil",
        description:
          "Lance un filet qui blesse et immobilise le premier ennemi touché, pendant que Clint recule d'un petit bond. Toucher réduit nettement sa recharge.",
      },
      {
        type: "Ultimate",
        name: "Grenade Bombardment",
        description:
          "Une grenade qui explose sur le premier ennemi touché et le ralentit brièvement. Clint en accumule jusqu'à trois, une toutes les dix secondes.",
      },
    ],
    strengths: [
      "Taux de victoire mesuré très élevé dans les parties de moins de douze minutes",
      "Un filet qui immobilise et sert de recul",
      "Jusqu'à trois grenades en réserve",
      "Très fort en duo avec Harith selon les mesures",
    ],
    weaknesses: [
      "Rendement mesuré faible entre la seizième et la vingtième minute",
      "Taux de victoire mesuré faible en Épique",
      "En difficulté face à Fanny, Alice et Harith selon les mesures",
    ],
    strongAgainst: ["lolita", "karina", "baxia", "lunox", "belerick"],
    weakAgainst: ["fanny", "alice", "harith", "saber", "gloo"],
    builds: [
      {
        name: "Gold lane",
        context:
          "Le build le plus joué en Gold lane, de peu : Hunter Strike apporte attaque physique et réduction de recharge, Endless Battle des dégâts bruts et un soin sur l'attaque qui suit une compétence, ce que son passif exploite, et Malefic Gun la pénétration physique et de la portée. Il est associé à l'emblème d'assassin, au talent Quantum Charge et au sort Flicker.",
        items: ["Hunter Strike", "Endless Battle", "Malefic Gun"],
        emblem: "Emblème d'assassin",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
      {
        name: "Gold lane exécution",
        context:
          "Sky Piercer à la place de Hunter Strike, pour exécuter un héros tombé très bas : presque aussi joué, pour un taux de victoire mesuré nettement plus élevé.",
        items: ["Endless Battle", "Sky Piercer", "Malefic Gun"],
        emblem: "Emblème d'assassin",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "irithel",
    summary:
      "Tireuse montée sur son lion Leo : elle tire en se déplaçant, et son ultime renforce ses carreaux pour frapper autour de la cible.",
    analysis:
      "Irithel tire en se déplaçant, portée par Leo. Chaque attaque de base lance deux carreaux, qui ne reprennent qu'une partie des effets d'attaque ; se déplacer accumule le Jungle Heart, qui ajoute un carreau à la prochaine attaque. Sa compétence 1 fait pleuvoir des flèches sur une zone et réduit l'armure physique des ennemis touchés. Sa compétence 2 est un rugissement de Leo qui blesse et ralentit les ennemis autour. L'ultime fait bondir Leo dans la direction choisie et renforce l'arbalète pendant dix secondes : vitesse de déplacement, Jungle Heart plus rapide, et des carreaux lourds qui blessent la cible et ses voisins.\n\n" +
      "Elle a le quinzième taux de victoire mesuré de tous les héros, pour un bannissement presque nul et une sélection faible. Il progresse avec le rang : dans la moyenne en Épique, parmi les dix meilleurs en Honneur mythique. Il reste élevé jusqu'à la dix-huitième minute, puis baisse jusqu'à la moyenne dans les parties de plus de vingt minutes. Le patch 2.1.67 a réduit ses PV en fin de partie, augmenté son attaque physique et la cadence de sa compétence 1. Les mesures la placent en difficulté face à Brody, Saber, Eudora, Bruno et Miya, et à l'aise face à Wanwan, Yin, Beatrix, Benedetta et X.Borg.",
    skills: [
      {
        type: "Passive",
        name: "Jungle Heart",
        description:
          "Tire en se déplaçant. Chaque attaque de base lance deux carreaux, qui ne reprennent qu'une partie des effets d'attaque ; se déplacer accumule une charge qui ajoute un carreau à la prochaine attaque.",
      },
      {
        type: "Skill 1",
        name: "Strafe",
        description:
          "Une volée de flèches sur la zone visée, qui blesse les ennemis et réduit leur armure physique pendant trois secondes.",
      },
      {
        type: "Skill 2",
        name: "Force of The Queen",
        description:
          "Leo rugit, blesse les ennemis autour et les ralentit deux secondes : de quoi décrocher ou retenir une cible.",
      },
      {
        type: "Ultimate",
        name: "Heavy Crossbow",
        description:
          "Leo bondit dans la direction choisie et l'arbalète est renforcée pendant dix secondes : vitesse de déplacement, charge du passif plus rapide, et des carreaux lourds qui blessent la cible et les unités proches.",
      },
    ],
    strengths: [
      "Parmi les quinze meilleurs taux de victoire mesurés",
      "Tire en se déplaçant",
      "Un ultime qui fait bondir et frappe en zone",
      "Rarement bannie",
    ],
    weaknesses: [
      "Rendement mesuré en baisse au-delà de la dix-huitième minute",
      "Dans la moyenne seulement en Épique selon les mesures",
      "En difficulté face à Brody, Saber et Eudora selon les mesures",
    ],
    strongAgainst: ["wanwan", "yin", "beatrix", "benedetta", "x-borg"],
    weakAgainst: ["brody", "saber", "eudora", "bruno", "miya"],
    builds: [
      {
        name: "Gold lane critique",
        context:
          "Le build le plus joué en Gold lane, de loin : Windtalker apporte vitesse d'attaque, critique et vitesse de déplacement, Haas' Claws le vol de vie et de la vitesse d'attaque sur critique, et Berserker's Fury les dégâts critiques. Il est associé à l'emblème d'assassin, au talent Quantum Charge et au sort Sprint, avec un taux de victoire mesuré très élevé.",
        items: ["Windtalker", "Haas' Claws", "Berserker's Fury"],
        emblem: "Emblème d'assassin",
        talent: "Quantum Charge",
        spell: "Sprint",
      },
      {
        name: "Gold lane Purify",
        context:
          "Les mêmes objets avec Purify à la place de Sprint, pour se libérer d'un contrôle : le deuxième build le plus joué, pour un taux de victoire mesuré presque identique.",
        items: ["Windtalker", "Haas' Claws", "Berserker's Fury"],
        emblem: "Emblème d'assassin",
        talent: "Quantum Charge",
        spell: "Purify",
      },
    ],
  },
  {
    slug: "popol-and-kupa",
    summary:
      "Tireur accompagné de son loup Kupa, qu'il peut monter pour se déplacer et ranimer s'il tombe ; son ultime transforme Kupa en loup alpha.",
    analysis:
      "Popol combat avec Kupa, qui reprend ses attributs et les effets de son équipement, se régénère hors combat et inflige des dégâts bruts supplémentaires aux monstres ; si Kupa tombe, Popol peut prier quelques secondes pour le ranimer. Sa compétence 1 lance une lance sur la cible et envoie Kupa la mordre, ce qui la ralentit presque totalement un instant ; tant que la cible est marquée, leurs attaques de base leur donnent vitesse d'attaque et vitesse de déplacement. Sa compétence 2 rappelle Kupa, protège Popol d'un bouclier et lui permet de monter sur son loup pour se déplacer très vite pendant que Kupa récupère des PV. L'ultime les met en rage neuf secondes et transforme Kupa en loup alpha : sa morsure projette alors les ennemis de la zone en l'air, et le bouclier de la compétence 2 est plus fort.\n\n" +
      "Le patch 2.2.23 l'a refondu, avec cette monture et des pièges renforcés. Son taux de victoire mesuré est au-dessus de la moyenne, monte sur les trente derniers jours et reste élevé quelle que soit la durée de partie, au plus haut entre la dix-huitième et la vingtième minute ; il est meilleur aux premiers rangs qu'en Gloire mythique. Le serveur avancé teste au patch 2.2.32 un affaiblissement en jungle. Les mesures le placent en difficulté face à Atlas, Marcel, Carmilla, Sora et Alice, et à l'aise face à Jawhead, Lolita, Chang'e, Lesley et Harley.",
    skills: [
      {
        type: "Passive",
        name: "We Are Friends",
        description:
          "Kupa reprend les attributs de Popol et les effets de son équipement, se régénère après quelques secondes sans subir de dégâts et inflige des dégâts bruts supplémentaires aux monstres. S'il tombe, Popol peut prier quelques secondes pour le ranimer.",
      },
      {
        type: "Skill 1",
        name: "Bite 'em, Kupa!",
        description:
          "Une lance sur la cible, puis une morsure de Kupa qui la ralentit presque totalement un instant. Tant que la cible est marquée, leurs attaques de base leur donnent vitesse d'attaque et de déplacement. En loup alpha, Kupa frappe la zone et projette les ennemis en l'air.",
      },
      {
        type: "Skill 2",
        name: "Kupa, Help!",
        description:
          "Rappelle Kupa et protège Popol d'un bouclier ; il peut ensuite le monter un court instant pour se déplacer très vite, pendant que Kupa récupère des PV. En loup alpha, le bouclier est plus fort et Kupa récupère tous ses PV.",
      },
      {
        type: "Ultimate",
        name: "We Are Angry!",
        description:
          "Popol et Kupa entrent en rage pendant neuf secondes, et Kupa se transforme en loup alpha, ce qui renforce leurs compétences.",
      },
    ],
    strengths: [
      "Un loup qui se régénère et que Popol peut ranimer",
      "Une monture pour poursuivre ou fuir",
      "Taux de victoire mesuré au-dessus de la moyenne quelle que soit la durée de partie",
      "Rarement banni",
    ],
    weaknesses: [
      "Taux de victoire mesuré plus bas en Gloire mythique",
      "Un affaiblissement en jungle testé sur le serveur avancé",
      "En difficulté face à Atlas, Marcel et Carmilla selon les mesures",
    ],
    strongAgainst: ["jawhead", "lolita", "chang-e", "lesley", "harley"],
    weakAgainst: ["atlas", "marcel", "carmilla", "sora", "alice"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Sea Halberd réduit les soins et boucliers des cibles, Windtalker apporte vitesse d'attaque, critique et vitesse de déplacement, et Rose Gold Meteor du vol de vie et un bouclier quand ses PV tombent bas. Il est associé à l'emblème de tireur, au talent War Cry et au sort Retribution.",
        items: ["Sea Halberd", "Windtalker", "Rose Gold Meteor"],
        emblem: "Emblème de tireur",
        talent: "War Cry",
        spell: "Retribution",
      },
      {
        name: "Gold lane",
        context:
          "En Gold lane, le build le plus joué mise sur les effets d'attaque : Golden Staff les déclenche plusieurs fois, Corrosion Scythe ralentit à chaque attaque de base et Demon Hunter Sword ajoute des dégâts selon les PV actuels de la cible et un soin par attaque.",
        items: ["Golden Staff", "Corrosion Scythe", "Demon Hunter Sword"],
        emblem: "Emblème de tireur",
        talent: "Focusing Mark",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "karrie",
    summary:
      "Tireuse de Gold lane qui inflige des dégâts bruts selon les PV maximum de sa cible toutes les cinq marques : très faible en début de partie, au-dessus de la moyenne ensuite.",
    analysis:
      "Karrie compte ses coups : ses attaques de base et compétences posent des marques, et à la cinquième, elles se changent en une roue de lumière qui inflige à la cible des dégâts bruts selon ses PV maximum. Sa compétence 1 lance une sphère qui blesse sur sa trajectoire, s'arrête sur le premier héros touché ou en bout de course, puis blesse les ennemis autour d'elle et les ralentit fortement. Sa compétence 2, à recharge très courte, la fait glisser dans la direction voulue en lançant une roue sur l'ennemi le plus proche, qui pose une marque. L'ultime la met dix secondes en double maniement et l'accélère : chaque attaque de base lance alors deux roues qui reprennent une part de ses effets d'attaque, et sa compétence 2 en lance deux aussi.\n\n" +
      "Son taux de victoire mesuré est un peu sous la moyenne, mais dépend fortement de la durée de partie : très faible avant la douzième minute, il dépasse la moyenne après la quatorzième et reste au-dessus ensuite. Le patch 2.2.23 l'a remaniée : sa compétence 1, recentrée sur le ralentissement, inflige moins de dégâts, sa compétence 2 repère mieux les héros pendant la glissade, et son ultime l'accélère davantage et frappe plus fort. Les mesures la placent nettement à l'aise face à Alice, puis face à Baxia, Esmeralda, Balmond et Leomord, et en difficulté face à Lolita, Sun, Minsitthar, Argus et X.Borg ; ses meilleurs partenaires mesurés sont Harith et X.Borg.",
    skills: [
      {
        type: "Passive",
        name: "Lightwheel Mark",
        description:
          "Ses attaques de base et compétences posent des marques ; à la cinquième, elles se changent en une roue de lumière qui inflige des dégâts bruts selon les PV maximum de la cible, plafonnés sur les monstres.",
      },
      {
        type: "Skill 1",
        name: "Spinning Lightwheel",
        description:
          "Une sphère qui blesse sur sa trajectoire, s'arrête sur le premier héros touché ou en bout de course, puis blesse les ennemis autour d'elle et les ralentit fortement.",
      },
      {
        type: "Skill 2",
        name: "Phantom Step",
        description:
          "Glisse dans la direction voulue en lançant une roue sur l'ennemi le plus proche, qui le blesse et pose une marque ; deux roues en double maniement.",
      },
      {
        type: "Ultimate",
        name: "Speedy Lightwheel",
        description:
          "Double maniement pendant dix secondes, avec un gain de vitesse de déplacement : chaque attaque de base lance deux roues qui reprennent une part de ses effets d'attaque.",
      },
    ],
    strengths: [
      "Des dégâts bruts selon les PV maximum toutes les cinq marques",
      "Une compétence 2 à recharge très courte qui la déplace",
      "Au-dessus de la moyenne après la quatorzième minute",
      "Nettement à l'aise face à Alice selon les mesures",
    ],
    weaknesses: [
      "Très faible dans les parties de moins de douze minutes",
      "Une compétence 1 aux dégâts réduits au patch 2.2.23",
      "En difficulté face à Lolita, Sun et Minsitthar selon les mesures",
    ],
    strongAgainst: ["alice", "baxia", "esmeralda", "balmond", "leomord"],
    weakAgainst: ["lolita", "sun", "minsitthar", "argus", "x-borg"],
    builds: [
      {
        name: "Gold lane",
        context:
          "Le build le plus joué en Gold lane : Corrosion Scythe ajoute des dégâts et un ralentissement à chaque attaque de base, avec vitesse d'attaque, Golden Staff de la vitesse d'attaque et des attaques qui déclenchent plusieurs fois leurs effets, et Demon Hunter Sword des dégâts selon les PV actuels de la cible et un soin à chaque attaque. Il est associé à l'emblème de combattant, au talent Quantum Charge et au sort Flicker.",
        items: ["Corrosion Scythe", "Golden Staff", "Demon Hunter Sword"],
        emblem: "Emblème de combattant",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "moskov",
    summary:
      "Tireur de Gold lane dont les attaques traversent leur cible et réduisent ses recharges, avec une lance qui étourdit les ennemis projetés contre un héros ou un mur.",
    analysis:
      "Moskov frappe en ligne : ses attaques de base traversent leur cible et blessent les ennemis derrière elle, et chaque attaque qui touche réduit les recharges de ses deux premières compétences. Sa compétence 1 le téléporte vers la zone visée et augmente sa vitesse d'attaque quelques secondes. Sa compétence 2 frappe un héros ennemi ou un monstre et le repousse ; s'il percute un autre héros ennemi, les deux sont blessés et étourdis, et un mur l'étourdit aussi. L'ultime lance, après un court délai, une lance qui blesse et ralentit les ennemis sur sa trajectoire, plus longtemps si elle a voyagé loin ; si elle touche un héros, elle crée une ombre derrière lui et réinitialise la compétence 1, qu'il peut relancer depuis l'ombre.\n\n" +
      "Son taux de victoire mesuré est dans la moyenne tous rangs confondus, mais monte nettement avec le rang : parmi les plus faibles en Épique et en Légende, il dépasse la moyenne en Gloire mythique, le rang où il est le plus joué. Il est faible avant la douzième minute et au-dessus de la moyenne après la quatorzième, et presque jamais banni. Le patch 2.1.67 a renforcé sa résistance en début de partie en revoyant le coût en mana de ses compétences. Les mesures le placent nettement à l'aise face à Gloo et Joy, puis face à Fanny, Beatrix et Wanwan, et légèrement en difficulté face à Miya, Hanabi, Saber, Cyclops et Dyrroth ; ses meilleurs partenaires mesurés sont Harith et Faramis.",
    skills: [
      {
        type: "Passive",
        name: "Spear of Quiescence",
        description:
          "Ses attaques de base traversent leur cible et blessent les ennemis derrière elle, effets d'attaque compris ; chaque attaque qui touche réduit les recharges de ses deux premières compétences.",
      },
      {
        type: "Skill 1",
        name: "Abyss Walker",
        description:
          "Téléporte Moskov vers la zone visée et augmente sa vitesse d'attaque pendant trois secondes ; ses attaques blessent davantage les ennemis derrière la cible.",
      },
      {
        type: "Skill 2",
        name: "Spear of Misery",
        description:
          "Frappe un héros ennemi ou un monstre, le repousse et révèle sa position. S'il percute un autre héros ennemi, les deux sont blessés et étourdis ; un mur l'étourdit aussi.",
      },
      {
        type: "Ultimate",
        name: "Spear of Destruction",
        description:
          "Après un court délai, une lance qui blesse et ralentit les ennemis sur sa trajectoire, plus longtemps si elle a voyagé loin. Sur un héros, elle crée une ombre derrière lui et réinitialise la compétence 1, relançable depuis l'ombre.",
      },
    ],
    strengths: [
      "Des attaques qui traversent leur cible et réduisent ses recharges",
      "Un étourdissement contre un héros ou un mur sur sa compétence 2",
      "Au-dessus de la moyenne en Gloire mythique et après la quatorzième minute",
      "Nettement à l'aise face à Gloo et Joy selon les mesures",
    ],
    weaknesses: [
      "Faible dans les parties de moins de douze minutes",
      "Parmi les taux de victoire mesurés les plus faibles en Épique et en Légende",
      "Légèrement en difficulté face à Miya, Hanabi et Saber selon les mesures",
    ],
    strongAgainst: ["gloo", "joy", "fanny", "beatrix", "wanwan"],
    weakAgainst: ["miya", "hanabi", "saber", "cyclops", "dyrroth"],
    builds: [
      {
        name: "Gold lane",
        context:
          "Le build le plus joué en Gold lane, de peu : Corrosion Scythe ajoute des dégâts et un ralentissement à chaque attaque de base, avec vitesse d'attaque, Golden Staff de la vitesse d'attaque et des attaques qui déclenchent plusieurs fois leurs effets, et Demon Hunter Sword des dégâts selon les PV actuels de la cible et un soin à chaque attaque ; ses attaques transmettent ces effets aux ennemis qu'elles traversent. Il est associé à l'emblème de combattant, au talent Quantum Charge et au sort Flicker.",
        items: ["Corrosion Scythe", "Golden Staff", "Demon Hunter Sword"],
        emblem: "Emblème de combattant",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
      {
        name: "Gold lane tireur",
        context: "Les mêmes objets avec l'emblème de tireur : presque aussi joué, pour un taux de victoire mesuré un peu plus bas.",
        items: ["Corrosion Scythe", "Golden Staff", "Demon Hunter Sword"],
        emblem: "Emblème de tireur",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "brody",
    summary:
      "Tireur de Gold lane qui tire en marchant : chaque coup pose des marques des abysses que son ultime consomme sur tous les ennemis proches, avec un taux de victoire très élevé dans les parties courtes.",
    analysis:
      "Brody frappe lourd et lentement : son passif lui permet de se déplacer pendant qu'il arme son attaque de base, plus lente et plus longue à animer, mais chaque attaque inflige de gros dégâts physiques, l'accélère brièvement et pose une marque des abysses, jusqu'à quatre ; chaque marque augmente ses dégâts contre la cible et sa vitesse de déplacement. Sa compétence 1 envoie une onde de choc qui blesse, ralentit et marque les ennemis, d'autant plus qu'elle en touche plusieurs ; depuis le patch 2.1.67, ses dégâts profitent aussi des marques du passif. Sa compétence 2 le fait bondir sur un ennemi, qu'il blesse, étourdit et marque, puis lui permet un second déplacement accéléré. L'ultime vise tous les ennemis à portée, les blesse et consomme toutes leurs marques, chacune ajoutant des dégâts selon les PV perdus de la cible.\n\n" +
      "Son taux de victoire mesuré est dans la moyenne à chaque rang, et il est de plus en plus joué à mesure que le rang monte. Il dépend en revanche énormément de la durée de partie : très élevé dans les parties de moins de douze minutes, encore au-dessus de la moyenne avant la quatorzième, il tombe nettement sous la moyenne après la seizième. Le patch 2.1.67 visait à renforcer son début et sa fin de partie en réduisant un peu sa puissance en milieu de partie : sa compétence 1 a été revue, le coût de sa compétence 2 fixé, et les dégâts de l'ultime par marque dépendent davantage des PV perdus de la cible. Ses trois builds les plus joués ont les mêmes objets, Blade of the Heptaseas, Sky Piercer et Malefic Gun ; avec l'emblème de combattant plutôt que d'assassin, le taux de victoire mesuré est plus élevé. Les mesures le placent nettement à l'aise face à Karina, puis face à Belerick, Irithel, Natalia et Helcurt, et légèrement en difficulté face à Saber, Masha, Barats, Khufra et Diggie ; son meilleur partenaire mesuré est Harith, loin devant Popol and Kupa.",
    skills: [
      {
        type: "Passive",
        name: "Abyss Corrosion",
        description:
          "Se déplace en armant son attaque de base, plus lente. Chaque attaque l'accélère brièvement et pose une marque des abysses, jusqu'à quatre ; chaque marque augmente ses dégâts contre la cible et sa vitesse de déplacement.",
      },
      {
        type: "Skill 1",
        name: "Abyss Impact",
        description:
          "Une onde de choc qui blesse, ralentit et marque les ennemis ; chaque ennemi touché renforce le ralentissement et ajoute une marque, dans la limite de quatre.",
      },
      {
        type: "Skill 2",
        name: "Corrosive Strike",
        description:
          "Bondit sur un ennemi, le blesse, l'étourdit et le marque, puis peut se déplacer une seconde fois avec un gain de vitesse.",
      },
      {
        type: "Ultimate",
        name: "Torn-Apart Memory",
        description:
          "Vise tous les ennemis à portée, les blesse et consomme toutes leurs marques, chacune ajoutant des dégâts selon les PV perdus de la cible.",
      },
    ],
    strengths: [
      "Se déplace en armant ses attaques de base",
      "Un ultime qui touche tous les ennemis à portée et consomme leurs marques",
      "Taux de victoire mesuré très élevé dans les parties de moins de douze minutes",
      "Nettement à l'aise face à Karina selon les mesures",
    ],
    weaknesses: [
      "Nettement sous la moyenne après la seizième minute",
      "Une attaque de base lente, à l'animation longue",
      "Légèrement en difficulté face à Saber, Masha et Barats selon les mesures",
    ],
    strongAgainst: ["karina", "belerick", "irithel", "natalia", "helcurt"],
    weakAgainst: ["saber", "masha", "barats", "khufra", "diggie"],
    builds: [
      {
        name: "Gold lane",
        context:
          "Les mêmes objets dans ses trois builds les plus joués, à chaque rang : Blade of the Heptaseas renforce et fait ralentir la première attaque de base après quelques secondes hors combat, Sky Piercer ajoute de la vitesse et une exécution des héros tombés très bas, et Malefic Gun de la pénétration et de la portée d'attaque. Le plus joué l'associe à l'emblème d'assassin, au talent Quantum Charge et au sort Flicker.",
        items: ["Blade of the Heptaseas", "Sky Piercer", "Malefic Gun"],
        emblem: "Emblème d'assassin",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
      {
        name: "Gold lane, emblème de combattant",
        context:
          "Les mêmes objets, talent et sort avec l'emblème de combattant : presque aussi joué, pour un taux de victoire mesuré nettement plus élevé.",
        items: ["Blade of the Heptaseas", "Sky Piercer", "Malefic Gun"],
        emblem: "Emblème de combattant",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "natan",
    summary:
      "Tireur de Gold lane aux dégâts magiques, qui double ses tirs avec un clone inversé : un taux de victoire mesuré très élevé dans les parties courtes, sous la moyenne ensuite.",
    analysis:
      "Natan inflige des dégâts magiques avec tout son kit. Chaque fois que lui ou son clone touche un ennemi avec une compétence, son passif lui donne une charge d'Entanglement, jusqu'à six, qui augmente ses vitesses d'attaque et de déplacement ; ses projectiles d'attaque de base reviennent vers lui en bout de portée, en blessant de nouveau les ennemis sur leur chemin. Sa compétence 1 tire une masse d'énergie qui blesse les ennemis sur sa trajectoire. Sa compétence 2 lance un attracteur gravitationnel qui blesse et repousse les ennemis sur son passage, puis explose en bout de course en repoussant ceux qui l'entourent. L'ultime invoque pour dix secondes, à six unités de lui, un clone inversé qui reproduit ses déplacements et ses attaques en sens inverse avec une part de ses dégâts ; relancé, il échange sa place avec celle du clone, et chaque lancer réduit de moitié la recharge restante de ses autres compétences. Le clone disparaît si Natan s'éloigne trop.\n\n" +
      "Ses chiffres mesurés sont au-dessus de la moyenne, et de mieux en mieux à mesure que le rang monte, sous la moyenne en Épique seulement ; il est très rarement banni et peu joué. C'est un héros de parties courtes : son taux de victoire est extrêmement élevé avant la douzième minute, encore au-dessus de la moyenne jusqu'à la quatorzième, puis sous la moyenne. Le patch 1.9.47 a raccourci la recharge de son ultime, dont il dépend beaucoup pour ses dégâts selon les développeurs, et le 2.1.67 a fixé son coût en mana. Son build le plus joué, de loin, associe Feather of Heaven, Concentrated Energy et Windtalker à l'emblème de combattant et au sort Aegis. Les mesures le placent nettement à l'aise face à Sun et Gloo, puis face à Zhask, Esmeralda et Popol and Kupa, et légèrement en difficulté face à Arlott, Lolita, Benedetta, Granger et Nolan ; son meilleur partenaire mesuré est Diggie.",
    skills: [
      {
        type: "Passive",
        name: "Theory of Everything",
        description:
          "Ses compétences et celles de son clone qui touchent donnent des charges d'Entanglement, jusqu'à six, qui augmentent ses vitesses d'attaque et de déplacement. Ses projectiles d'attaque de base reviennent vers lui en bout de portée, en blessant de nouveau.",
      },
      {
        type: "Skill 1",
        name: "Superposition",
        description: "Une masse d'énergie qui blesse les ennemis sur sa trajectoire.",
      },
      {
        type: "Skill 2",
        name: "Interference!",
        description:
          "Un attracteur gravitationnel qui blesse et repousse les ennemis sur son passage, puis explose en bout de course en repoussant ceux qui l'entourent.",
      },
      {
        type: "Ultimate",
        name: "Entropy?",
        description:
          "Invoque pour dix secondes un clone inversé qui reproduit en sens inverse ses déplacements et ses attaques, avec une part de ses dégâts. Relancé, Natan échange sa place avec le clone ; chaque lancer réduit de moitié la recharge restante de ses autres compétences.",
      },
    ],
    strengths: [
      "Taux de victoire mesuré extrêmement élevé dans les parties de moins de douze minutes",
      "Un clone qui reproduit une part de ses attaques et compétences",
      "Un ultime qui réduit de moitié la recharge de ses autres compétences",
      "Nettement à l'aise face à Sun et Gloo selon les mesures",
    ],
    weaknesses: [
      "Sous la moyenne après la quatorzième minute",
      "Un clone qui disparaît s'il s'en éloigne trop",
      "Légèrement en difficulté face à Arlott et Lolita selon les mesures",
    ],
    strongAgainst: ["sun", "gloo", "zhask", "esmeralda", "popol-and-kupa"],
    weakAgainst: ["arlott", "lolita", "benedetta", "granger", "nolan"],
    builds: [
      {
        name: "Gold lane",
        context:
          "De loin le build le plus joué en Gold lane, à chaque rang : Feather of Heaven ajoute des dégâts magiques à chaque attaque de base, avec vitesse d'attaque et vol de vie, Concentrated Energy accumule de la puissance magique et donne du vol de vie, et Windtalker fait toucher périodiquement jusqu'à trois ennemis à une attaque de base. Il est associé à l'emblème de combattant, au talent Weakness Finder et au sort Aegis.",
        items: ["Feather of Heaven", "Concentrated Energy", "Windtalker"],
        emblem: "Emblème de combattant",
        talent: "Weakness Finder",
        spell: "Aegis",
      },
      {
        name: "Gold lane, Purify",
        context: "Les mêmes objets avec Purify à la place d'Aegis : deuxième build le plus joué, pour un taux de victoire mesuré équivalent.",
        items: ["Feather of Heaven", "Concentrated Energy", "Windtalker"],
        emblem: "Emblème de combattant",
        talent: "Weakness Finder",
        spell: "Purify",
      },
    ],
  },
  {
    slug: "claude",
    summary:
      "Tireur de Gold lane qui se bat à deux avec Dexter : chaque attaque de base est doublée, un reflet de Dexter permet d'échanger de place, et l'ultime arrose les ennemis proches en le protégeant d'un bouclier.",
    analysis:
      "Claude ne se bat jamais seul : son passif fait attaquer Dexter à chacune de ses attaques de base, sur la même cible, en reprenant une part de ses effets d'attaque. Sa compétence 1 envoie une onde en éventail qui blesse les ennemis, les ralentit et réduit leur vitesse d'attaque, et lui donne de la vitesse de déplacement et d'attaque pour chaque ennemi touché, doublée sur les héros, cumulable cinq fois. Sa compétence 2 place un reflet de Dexter qui attaque seul les ennemis proches et déclenche ses effets d'attaque ; relancée, elle lui fait échanger sa place avec le reflet. L'ultime fait tirer Claude et Dexter à toute vitesse sur les ennemis proches pendant trois secondes, sur deux ennemis à la fois, chaque tir comptant comme une attaque de base, et lui donne un petit bouclier à chaque coup.\n\n" +
      "Ses chiffres mesurés sont faibles : taux de victoire nettement sous la moyenne de la Légende à la Gloire mythique, dans la moyenne seulement en Épique, alors qu'il est de plus en plus joué à mesure que le rang monte. Il est faible dans les parties de moins de douze minutes, puis proche de la moyenne sans la dépasser nettement. Les patchs 2.1.67 et 2.1.88 ont réduit les dégâts de l'ultime en début et en milieu de partie, son pic de puissance étant jugé trop précoce, tout en le rendant plus résistant en début de partie ; depuis le 2.1.67, ses compétences coûtent de nouveau du mana. Ses builds les plus joués, très dispersés, reposent sur Corrosion Scythe, Demon Hunter Sword et Golden Staff. Les mesures le placent nettement en difficulté face à Lesley, puis face à Aamon, Edith, Natan et Baxia, et à l'aise face à Lolita, Chang'e, Ixia, Balmond et Johnson ; ses meilleurs partenaires mesurés sont Harith et Dyrroth.",
    skills: [
      {
        type: "Passive",
        name: "Battle Side-by-side",
        description:
          "Dexter attaque la même cible à chacune de ses attaques de base, en reprenant une part de ses effets d'attaque.",
      },
      {
        type: "Skill 1",
        name: "Art of Thievery",
        description:
          "Une onde en éventail qui blesse les ennemis, les ralentit et réduit leur vitesse d'attaque. Chaque ennemi touché lui donne de la vitesse de déplacement et d'attaque, doublée sur les héros, cumulable cinq fois.",
      },
      {
        type: "Skill 2",
        name: "Battle Mirror Image",
        description:
          "Place un reflet de Dexter qui attaque seul les ennemis proches et déclenche ses effets d'attaque. Relancée, Claude échange sa place avec le reflet.",
      },
      {
        type: "Ultimate",
        name: "Blazing Duet",
        description:
          "Claude et Dexter tirent à toute vitesse sur les ennemis proches pendant trois secondes, sur deux ennemis à la fois ; chaque tir compte comme une attaque de base et lui donne un petit bouclier.",
      },
    ],
    strengths: [
      "Des attaques de base doublées par Dexter",
      "Une compétence 1 qui le rend plus rapide à chaque ennemi touché",
      "Un reflet avec lequel échanger de place pour s'échapper",
      "À l'aise face à Lolita et Chang'e selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré nettement sous la moyenne au-delà de l'Épique",
      "Faible dans les parties de moins de douze minutes",
      "Nettement en difficulté face à Lesley selon les mesures",
    ],
    strongAgainst: ["lolita", "chang-e", "ixia", "balmond", "johnson"],
    weakAgainst: ["lesley", "aamon", "edith", "natan", "baxia"],
    builds: [
      {
        name: "Gold lane",
        context:
          "Le build le plus joué en Gold lane, à chaque rang, dans des choix très dispersés : Corrosion Scythe ralentit la cible à chaque attaque de base, Demon Hunter Sword ajoute des dégâts selon ses PV actuels et rend des PV, et Golden Staff fait déclencher plusieurs fois les effets d'attaque. Il est associé à l'emblème de combattant, au talent Quantum Charge et au sort Purify.",
        items: ["Corrosion Scythe", "Demon Hunter Sword", "Golden Staff"],
        emblem: "Emblème de combattant",
        talent: "Quantum Charge",
        spell: "Purify",
      },
    ],
  },
  {
    slug: "wanwan",
    summary:
      "Tireuse de Gold lane qui bondit après chaque flèche, touche les points faibles de ses cibles et ne peut lancer son ultime, intouchable, qu'une fois tous ces points touchés.",
    analysis:
      "Wanwan tire et se déplace sans arrêt : après chaque flèche de ses attaques de base, elle peut faire un petit bond, d'autant plus rapide qu'elle a de vitesse d'attaque. Ses attaques exposent les points faibles et la position des héros touchés ; toucher un point faible inflige des dégâts bruts en plus et augmente les dégâts de ses attaques suivantes sur la cible. Sa compétence 1 lance une hirondelle de feu qui se change en trois dagues tournoyantes, qui reviennent vers elle en blessant et ralentissant les ennemis sur leur chemin ; un ennemi touché deux fois par les dagues est immobilisé un instant. Sa compétence 2 la débarrasse de tous ses effets négatifs et tire des aiguilles dans toutes les directions. L'ultime ne se lance que sur un héros dont tous les points faibles ont été touchés : elle s'élève, intouchable et accélérée, et le crible de flèches ; si la cible meurt, elle passe à un autre héros à portée, gagne de la vitesse d'attaque et prolonge l'ultime, jusqu'à trois fois. Ces flèches comptent comme des attaques de base.\n\n" +
      "Son taux de victoire mesuré est sous la moyenne à chaque rang, et elle est parmi les héroïnes les moins jouées et les moins bannies. Elle est très faible dans les parties courtes, puis de plus en plus forte à mesure qu'elles s'allongent, au-dessus de la moyenne après la dix-huitième minute. Le patch 2.1.67 a renforcé sa phase de lane : plus de dégâts pour les dagues de sa compétence 1, mais un coût en mana plus élevé pour sa compétence 2. Les mesures la placent nettement en difficulté face à Phoveus, puis face à Lunox, Faramis, Bruno et Cyclops, et nettement à l'aise face à Yin et Ixia, puis face à Atlas, Gloo et Guinevere ; ses meilleurs partenaires mesurés sont Harith et Angela.",
    skills: [
      {
        type: "Passive",
        name: "Tiger Pace",
        description:
          "Ses attaques exposent les points faibles et la position des héros touchés ; toucher un point faible inflige des dégâts bruts en plus et augmente les dégâts de ses attaques suivantes. Un petit bond après chaque flèche, plus rapide avec la vitesse d'attaque.",
      },
      {
        type: "Skill 1",
        name: "Swallow’s Path",
        description:
          "Une hirondelle de feu qui se change en trois dagues, qui reviennent vers elle en blessant et ralentissant les ennemis sur leur chemin ; touché deux fois, un ennemi est immobilisé un instant.",
      },
      {
        type: "Skill 2",
        name: "Needles in Flowers",
        description:
          "La débarrasse de tous ses effets négatifs et tire des aiguilles dans toutes les directions, qui blessent les ennemis touchés.",
      },
      {
        type: "Ultimate",
        name: "Crossbow of Tang",
        description:
          "Seulement sur un héros dont tous les points faibles ont été touchés : intouchable et accélérée, elle le crible de flèches ; si la cible meurt, elle passe à un autre héros à portée et prolonge l'ultime, jusqu'à trois fois.",
      },
    ],
    strengths: [
      "Se débarrasse de tous ses effets négatifs avec sa compétence 2",
      "Intouchable pendant son ultime",
      "Un petit bond après chaque flèche",
      "Nettement à l'aise face à Yin et Ixia selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Très faible dans les parties courtes",
      "Un ultime qui exige d'avoir touché tous les points faibles de la cible",
      "Nettement en difficulté face à Phoveus selon les mesures",
    ],
    strongAgainst: ["yin", "ixia", "atlas", "gloo", "guinevere"],
    weakAgainst: ["phoveus", "lunox", "faramis", "bruno", "cyclops"],
    builds: [
      {
        name: "Gold lane",
        context:
          "Le build le plus joué en Gold lane : Corrosion Scythe ralentit et accélère à chaque attaque de base, Windtalker ajoute un coup de zone régulier, Sky Piercer exécute un héros tombé très bas, et Demon Hunter Sword ajoute des dégâts selon les PV actuels de la cible et un soin par attaque. Il est associé à l'emblème de tireur, au talent Weakness Finder et au sort Inspire.",
        items: ["Corrosion Scythe", "Windtalker", "Sky Piercer", "Demon Hunter Sword"],
        emblem: "Emblème de tireur",
        talent: "Weakness Finder",
        spell: "Inspire",
      },
      {
        name: "Gold lane critique",
        context:
          "Rose Gold Meteor et Haas' Claws après les deux mêmes premiers objets, pour du vol de vie, un bouclier quand ses PV tombent bas et des coups critiques : deux fois moins joué, pour un taux de victoire mesuré nettement plus élevé.",
        items: ["Corrosion Scythe", "Windtalker", "Rose Gold Meteor", "Haas' Claws"],
        emblem: "Emblème de tireur",
        talent: "Weakness Finder",
        spell: "Inspire",
      },
    ],
  },
  {
    slug: "kimmy",
    summary:
      "Tireuse aux dégâts magiques qui arrose en continu sans s'arrêter de bouger, survole les murs et attire les héros ennemis au centre de son champ de force.",
    analysis:
      "Kimmy tire en se déplaçant : son pistolet inflige des dégâts magiques, elle peut avancer dans une direction et viser dans une autre, et ne s'arrête jamais de bouger pour tirer, mais ne verrouille aucune cible. Toucher des ennemis remplit sa jauge de Starlium ; pleine, elle renforce ses attaques de base, qui traversent les cibles. Elle ne profite pas de la vitesse d'attaque, convertie en puissance magique. Sa compétence 1 la fait s'envoler avec son jetpack : elle se débarrasse des ralentissements et y devient insensible, traverse les murs, gagne une forte accélération qui s'estompe, et tire quatre projectiles qui blessent et ralentissent les ennemis proches. Sa compétence 2 tire un rayon qui blesse et immobilise les ennemis sur sa trajectoire. L'ultime tire une impulsion qui explose et crée un champ de force qui ralentit ; une seconde plus tard, le champ se resserre, attire les héros ennemis en son centre, leur inflige des dégâts selon leurs PV maximum et les ralentit de nouveau.\n\n" +
      "Son taux de victoire mesuré est sous la moyenne à chaque rang et quelle que soit la durée de partie, au plus bas en Mythique. Elle reste assez jouée, mais de moins en moins sur les trente derniers jours. Le patch 2.1.61 n'a touché que ses statistiques de base, pour les aligner sur celles des mages. Les mesures la placent en difficulté face à Karina, Lolita, Fanny, Natalia et Arlott, et à l'aise face à Sun, Atlas, Hylos, Uranus et Hanzo ; ses meilleurs partenaires mesurés sont Estes et Valentina.",
    skills: [
      {
        type: "Passive",
        name: "Aerial Dominance",
        description:
          "Tire des dégâts magiques en se déplaçant, sans pouvoir verrouiller de cible. Toucher des ennemis remplit sa jauge de Starlium ; pleine, ses attaques de base sont renforcées et traversent les cibles. Sa vitesse d'attaque en plus devient de la puissance magique.",
      },
      {
        type: "Skill 1",
        name: "Anti-Grav Thruster",
        description:
          "S'envole : se débarrasse des ralentissements et y devient insensible, traverse les murs et gagne une forte accélération. Tire quatre projectiles qui blessent et ralentissent les ennemis proches.",
      },
      {
        type: "Skill 2",
        name: "Starlium Beam",
        description:
          "Un rayon qui blesse et immobilise les ennemis sur sa trajectoire ; chaque héros touché remplit sa jauge de Starlium.",
      },
      {
        type: "Ultimate",
        name: "Traction Pulse",
        description:
          "Une impulsion qui explose et crée un champ de force qui ralentit ; une seconde plus tard, il se resserre, attire les héros ennemis en son centre, leur inflige des dégâts selon leurs PV maximum et les ralentit.",
      },
    ],
    strengths: [
      "Tire sans s'arrêter de bouger",
      "Une compétence 1 qui traverse les murs et ignore les ralentissements",
      "Un ultime qui attire les héros et inflige des dégâts selon leurs PV maximum",
      "À l'aise face à Sun, Atlas et Hylos selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Aucune cible verrouillée : chaque tir se vise",
      "Ne profite pas de la vitesse d'attaque",
      "En difficulté face à Karina, Lolita et Fanny selon les mesures",
    ],
    strongAgainst: ["sun", "atlas", "hylos", "uranus", "hanzo"],
    weakAgainst: ["karina", "lolita", "fanny", "natalia", "arlott"],
    builds: [
      {
        name: "Gold lane",
        context:
          "Le build le plus joué en Gold lane, qu'on retrouve aussi en Mid lane : Feather of Heaven ajoute des dégâts magiques à chaque attaque de base, avec du vol de vie, Sky Piercer exécute un héros tombé très bas, et Concentrated Energy accumule de la puissance magique en infligeant des dégâts magiques. Il est associé à l'emblème de mage, au talent Weakness Finder et au sort Purify.",
        items: ["Feather of Heaven", "Sky Piercer", "Concentrated Energy"],
        emblem: "Emblème de mage",
        talent: "Weakness Finder",
        spell: "Purify",
      },
      {
        name: "Mid lane",
        context:
          "Le build le plus joué en Mid lane : Divine Glaive à la place de Concentrated Energy, qui perce d'autant plus la défense magique qu'elle est élevée. En Gold lane, il est moins joué et moins gagnant.",
        items: ["Feather of Heaven", "Sky Piercer", "Divine Glaive"],
        emblem: "Emblème de mage",
        talent: "Weakness Finder",
        spell: "Purify",
      },
    ],
  },
];
