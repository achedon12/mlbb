import type { HeroAnalysis } from "@/lib/types";

/** Analyses of the fighters. Factual data: see the sync. */
export const fighters: HeroAnalysis[] = [
  {
    slug: "chou",
    summary:
      "Combattant d'isolement : il extrait une cible du groupe adverse et la tue avant que son équipe ne réagisse.",
    analysis:
      "Chou est le héros du roam au plafond de maîtrise le plus élevé. L'idée est simple — l'ultime repousse une cible et la poursuit — mais son exécution repose sur des annulations d'animation que le jeu n'explique nulle part. Le combo de référence enchaîne compétence 1, saut annulé, ultime, puis compétence 2 pour retenir la cible à l'atterrissage.\n\nSon intérêt en équipe organisée vient de là : il choisit qui meurt. Contre un joueur qui garde son Purify, en revanche, l'ultime perd la moitié de sa valeur, et Chou redevient un combattant moyen.",
    skills: [
      {
        type: "Passive",
        name: "Only Fast",
        description:
          "Après avoir parcouru une certaine distance, sa prochaine attaque de base inflige des dégâts accrus, ralentit brièvement la cible et réduit sa défense physique.",
      },
      {
        type: "Skill 1",
        name: "Jeet Kune Do",
        description:
          "Trois frappes successives. La dernière projette les ennemis touchés en l'air.",
      },
      {
        type: "Skill 2",
        name: "Shunpo",
        description:
          "Se rue dans une direction en devenant insensible aux contrôles et gagne un bouclier.",
      },
      {
        type: "Ultimate",
        name: "The Way of Dragon",
        description:
          "Frappe un héros adverse et le repousse ; relancée, elle le poursuit pour de nouveaux dégâts. Déplace un adversaire loin de son équipe.",
      },
    ],
    strengths: [
      "Choisit et isole une cible prioritaire",
      "Immunisé aux contrôles pendant sa compétence 2",
      "Excellent en escarmouche à deux ou trois",
    ],
    weaknesses: [
      "Exécution exigeante, très punitive à l'apprentissage",
      "Neutralisé par Purify sur la cible visée",
      "Dégâts faibles si l'isolement échoue",
    ],
    strongAgainst: ["layla", "pharsa", "cecilion", "estes", "kimmy"],
    weakAgainst: ["diggie", "khufra", "phoveus"],
    builds: [
      {
        name: "Roam d'isolement",
        context:
          "La version jouée en compétition : assez de résistance pour survivre à l'aller-retour, aucun objet de dégâts pur.",
        items: [
          "Warrior Boots",
          "Immortality",
          "Valkyrie's Shield",
          "Antique Cuirass",
          "Blade Armor",
          "Guardian Helmet",
        ],
        emblem: "Emblème de soutien",
        talent: "Focusing Mark",
        spell: "Flicker",
      },
      {
        name: "EXP lane offensif",
        context:
          "En EXP lane, quand Chou doit gagner son duel plutôt que servir son équipe.",
        items: [
          "Warrior Boots",
          "Bloodlust Axe",
          "Queen's Wings",
          "Immortality",
          "Malefic Roar",
          "Antique Cuirass",
        ],
        emblem: "Emblème de combattant",
        talent: "Festival of Blood",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "yu-zhong",
    summary:
      "Combattant d'EXP lane qui se soigne en frappant et devient très difficile à tuer en combat prolongé.",
    analysis:
      "Yu Zhong gagne les combats qui durent. Son passif pose des cumuls de Sha Residue sur les héros qu'il frappe ; à cinq, ils éclatent, le soignent à chaque cumul consommé et l'accélèrent, ce qui le rend excellent dès qu'il y a plusieurs cibles à portée — un affrontement à cinq lui donne bien plus de retour qu'un duel.\n\nSon ultime le rend immunisé aux contrôles pendant qu'il avance, ce qui en fait aussi un initiateur crédible. Le contrer passe presque toujours par la réduction de soins : sans elle, un Yu Zhong bien équipé absorbe une équipe entière.",
    skills: [
      {
        type: "Passive",
        name: "Cursing Touch",
        description:
          "Ses dégâts physiques posent des cumuls de Sha Residue sur les héros adverses. À cinq cumuls, ils éclatent : chaque cumul consommé blesse la cible et rend à Yu Zhong une partie de ses PV perdus, et il gagne de la vitesse.",
      },
      {
        type: "Skill 1",
        name: "Dragon Tail",
        description:
          "Sa cape devient une arme qui frappe les ennemis proches après un court délai. Le bord tranchant inflige bien plus de dégâts et pose deux cumuls de Sha Residue.",
      },
      {
        type: "Skill 2",
        name: "Soul Grip",
        description:
          "Libère l'âme du dragon devant lui, qui blesse et ralentit les ennemis. S'il touche, sa prochaine attaque de base est renforcée, d'autant plus qu'il a touché plusieurs ennemis.",
      },
      {
        type: "Ultimate",
        name: "Black Dragon Form",
        description:
          "Après une courte canalisation, prend sa forme de dragon noir : immunisé aux contrôles, avec des PV supplémentaires, il se déplace librement en repoussant les héros sur son passage. En sortant de cette forme, ses compétences gagnent de la portée.",
      },
    ],
    strengths: [
      "Régénération très forte dans les combats à cinq",
      "Immunité aux contrôles pendant l'ultime",
      "Bonne poussée de lane et bon contrôle de vague",
    ],
    weaknesses: [
      "Très affaibli par la réduction de soins",
      "Début de partie fragile avant le troisième objet",
      "Peu de dégâts sur cible unique isolée",
    ],
    strongAgainst: ["balmond", "alucard", "sun", "hilda"],
    weakAgainst: ["baxia", "dyrroth", "esmeralda", "phoveus"],
    builds: [
      {
        name: "EXP lane régénération",
        context:
          "Le build de référence : de la résistance et du vol de vie, puisque le passif le soigne déjà à chaque cumul consommé.",
        items: [
          "Warrior Boots",
          "Bloodlust Axe",
          "Immortality",
          "Antique Cuirass",
          "Valkyrie's Shield",
          "Ares Belt",
        ],
        emblem: "Emblème de combattant",
        talent: "Festival of Blood",
        spell: "Vengeance",
      },
    ],
  },
  {
    slug: "paquito",
    summary:
      "Combattant à fenêtres : toutes les trois compétences, la suivante est améliorée, pour un pic de dégâts très court.",
    analysis:
      "Paquito ne se joue pas compétence par compétence mais par séquences. Toutes les trois compétences lancées, il passe en Champ Stance et obtient une version améliorée d'une compétence, même en recharge : tout son intérêt consiste à choisir la bonne et à la placer au bon moment.\n\nBien joué, il supprime une cible fragile en deux secondes depuis une distance considérable. Mal joué, il gaspille ses versions améliorées sur des sbires et n'a plus rien. C'est un héros de rythme, très sensible au niveau du joueur.",
    skills: [
      {
        type: "Passive",
        name: "Champ Stance",
        description:
          "Toutes les trois compétences lancées, il entre en Champ Stance : sa prochaine compétence est améliorée, même en recharge, et il gagne de la vitesse après l'avoir lancée.",
      },
      {
        type: "Skill 1",
        name: "Heavy Left Punch",
        description:
          "Frappe droit devant et lui donne un bouclier. Version améliorée : dégâts et bouclier accrus.",
      },
      {
        type: "Skill 2",
        name: "Jab",
        description:
          "Se rue vers l'avant en frappant les ennemis sur son passage. Version améliorée : dégâts accrus, et la ruée s'arrête sur le premier héros ou monstre touché.",
      },
      {
        type: "Ultimate",
        name: "Knockout Strike",
        description:
          "Repousse les ennemis devant lui, les frappe en les ralentissant, puis recule. Version améliorée : un uppercut final, plus fort, les projette en l'air.",
      },
    ],
    strengths: [
      "Pic de dégâts très élevé sur une fenêtre courte",
      "Grande portée d'engagement",
      "Aucun coût en mana",
    ],
    weaknesses: [
      "Perd tout son intérêt si les fenêtres sont gâchées",
      "Très vulnérable une fois ses compétences dépensées",
      "Puni par les héros qui gardent leur contrôle",
    ],
    strongAgainst: ["layla", "lesley", "cecilion", "pharsa"],
    weakAgainst: ["khufra", "phoveus", "esmeralda", "uranus"],
    builds: [
      {
        name: "Jungle explosif",
        context:
          "Quand l'objectif est de supprimer le tireur ou le mage adverse dès le premier engagement.",
        items: [
          "Swift Boots",
          "Bloodlust Axe",
          "Malefic Roar",
          "Queen's Wings",
          "Immortality",
          "Blade of Despair",
        ],
        emblem: "Emblème d'assassin",
        talent: "Festival of Blood",
        spell: "Execution",
      },
    ],
  },
  {
    slug: "dyrroth",
    summary:
      "Combattant de rage qui retire l'armure physique de sa cible avant de la frapper, joué en EXP lane comme en jungle.",
    analysis:
      "Dyrroth accumule de la rage en combattant ; à mi-jauge, ses deux premières compétences passent en version renforcée, avec plus de portée ou plus de dégâts. Toutes les deux attaques de base, il frappe en cercle autour de lui et se soigne, et chaque héros touché raccourcit ses recharges. La compétence 2 le lance sur une cible puis, relancée, lui retire une grande partie de son armure physique pendant quelques secondes : c'est l'ouverture qui rend le reste de ses dégâts efficaces. L'ultime part après un court délai, ne peut pas être interrompu et ralentit tout ce qu'il traverse.\n\n" +
      "Il vit sur ses échanges de début de partie : son taux de victoire mesuré est au plus haut dans les parties courtes et passe sous la moyenne après la dix-huitième minute. Ses chiffres varient aussi selon le rang, plus bas en Mythique qu'en Gloire mythique. Les mesures le placent en difficulté face à Masha, Benedetta et Thamuz.",
    skills: [
      {
        type: "Passive",
        name: "Wrath of the Abyss",
        description:
          "À partir de la moitié de sa jauge de rage, ses compétences 1 et 2 sont renforcées. Toutes les deux attaques de base, il frappe en cercle et récupère des PV, et chaque héros touché réduit les recharges de ses deux premières compétences.",
      },
      {
        type: "Skill 1",
        name: "Burst Strike",
        description:
          "Frappe en ligne qui ralentit les ennemis touchés. Renforcée, elle porte plus loin, frappe plus fort et ralentit davantage : un bon moyen d'empêcher une cible de sortir de portée.",
      },
      {
        type: "Skill 2",
        name: "Spectre Step",
        description:
          "Une ruée qui s'arrête sur le premier ennemi hors sbires, puis une seconde frappe verrouillée qui réduit fortement l'armure physique de la cible. Renforcée, la réduction est plus forte et la cible est très fortement ralentie un instant.",
      },
      {
        type: "Ultimate",
        name: "Abysm Strike",
        description:
          "Après un court délai, un coup dévastateur part droit devant, impossible à interrompre, et ralentit les ennemis sur son passage. Le délai se voit : il se lance de préférence sur une cible déjà ralentie.",
      },
    ],
    strengths: [
      "Réduction d'armure physique intégrée à la compétence 2",
      "Soin régulier en combat grâce à son passif",
      "Recharges raccourcies à chaque héros touché",
      "Deux positions possibles : EXP lane ou jungle",
    ],
    weaknesses: [
      "Taux de victoire mesuré en baisse dans les parties longues",
      "Compétences renforcées seulement à partir de la mi-jauge de rage",
      "Un ultime lancé après un délai, que la cible peut anticiper",
      "En difficulté face à Masha, Benedetta et Thamuz selon les mesures",
    ],
    strongAgainst: ["uranus", "esmeralda", "alice", "aldous", "natalia"],
    weakAgainst: ["masha", "benedetta", "thamuz"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane tous rangs confondus : War Axe et Queen's Wings pour le vol de vie et la survie, Rose Gold Meteor pour le bouclier quand ses PV tombent bas. Les choix restent très dispersés à cette position, et en Gloire mythique c'est une version à pénétration (Blade of the Heptaseas, Hunter Strike, Rose Gold Meteor) qui passe devant.",
        items: ["War Axe", "Rose Gold Meteor", "Queen's Wings"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Petrify",
      },
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Brute Force Breastplate ajoute des PV, de l'attaque et une réduction de la durée des contrôles quand il enchaîne les dégâts, War Axe et Rose Gold Meteor gardent le vol de vie.",
        items: ["War Axe", "Brute Force Breastplate", "Rose Gold Meteor"],
        emblem: "Emblème d'assassin",
        talent: "Killing Spree",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "sun",
    summary:
      "Combattant qui se multiplie : ses doubles frappent avec lui, le soignent et rongent l'armure des cibles.",
    analysis:
      "Sun combat en invoquant des doubles. Ses deux premières compétences lancent son bâton, qui laisse un double temporaire ; la seconde le cache en plus pendant qu'il se déplace avec le bâton. L'ultime invoque un double plus durable, plus proche de ses propres statistiques. Chaque coup porté par Sun ou ses doubles réduit un peu l'armure physique de la cible, et chaque coup d'un double le soigne : plus il y a de doubles sur une cible, plus elle fond vite et plus il tient.\n\n" +
      "Son profil mesuré est celui d'un héros de fin de partie : taux de victoire sous la moyenne dans les parties de moins de quatorze minutes, puis nettement au-dessus au-delà de la seizième. Il est aussi très souvent banni, surtout au rang Mythique. Le double de l'ultime subit des dégâts accrus, et les mesures placent Sun en difficulté face à Aldous, Natan, Alucard, Joy et Ruby.",
    skills: [
      {
        type: "Passive",
        name: "Simian God",
        description:
          "Chaque coup de Sun ou d'un double réduit l'armure physique de la cible, en se cumulant. Chaque fois qu'un double inflige des dégâts, Sun récupère des PV. Ses attaques et celles de ses doubles frappent aussi plus fort les monstres.",
      },
      {
        type: "Skill 1",
        name: "Endless Variety",
        description:
          "Lance le bâton en ligne ; à l'impact ou en bout de course, il se change en double qui reprend une partie de ses statistiques. Partage sa recharge et ses niveaux avec la compétence 2.",
      },
      {
        type: "Skill 2",
        name: "Swift Exchange",
        description:
          "Lance le bâton en laissant un double à sa place, pendant que Sun se dissimule et voyage avec le bâton. Il peut ainsi changer de position sans être vu, en laissant le double derrière lui.",
      },
      {
        type: "Ultimate",
        name: "Clone Techniques",
        description:
          "Invoque un double plus durable qui reprend l'essentiel de ses statistiques et de ses effets d'attaque. Ce double subit en revanche des dégâts accrus.",
      },
    ],
    strengths: [
      "Réduction d'armure cumulée par lui et ses doubles",
      "Soin à chaque coup d'un double",
      "Taux de victoire mesuré en forte hausse dans les parties longues",
      "La compétence 2 le dissimule pendant son déplacement",
    ],
    weaknesses: [
      "Faible dans les parties courtes selon les mesures",
      "Le double de l'ultime subit des dégâts accrus",
      "En difficulté face à Aldous, Natan et Alucard selon les mesures",
    ],
    strongAgainst: ["masha", "cici", "jawhead", "karrie", "diggie", "lesley"],
    weakAgainst: ["aldous", "natan", "alucard", "joy", "ruby"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane : vitesse d'attaque et critique, dont ses doubles profitent en reprenant une partie de ses effets d'attaque, et Great Dragon Spear pour la vitesse après l'ultime. Il est le plus souvent associé à l'emblème de soutien et au sort Petrify.",
        items: ["Windtalker", "Corrosion Scythe", "Great Dragon Spear"],
        emblem: "Emblème de soutien",
        talent: "Temporal Reign",
        spell: "Petrify",
      },
      {
        name: "Jungle",
        context:
          "Les trois mêmes objets en jungle, Corrosion Scythe en premier, avec l'emblème de tireur et Retribution : c'est la version la plus jouée à cette position.",
        items: ["Corrosion Scythe", "Windtalker", "Great Dragon Spear"],
        emblem: "Emblème de tireur",
        talent: "Quantum Charge",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "guinevere",
    summary:
      "Combattante à dégâts magiques qui projette ses cibles en l'air, puis les y maintient sous son ultime.",
    analysis:
      "Guinevere est construite autour de la projection. Sa compétence 2 la fait bondir sur une zone en envoyant les ennemis en l'air, puis peut se relancer pour une courte téléportation qui laisse une illusion derrière elle. Elle inflige des dégâts supplémentaires aux cibles en l'air, et ses coups marquent les ennemis : une cible à trois marques est projetée par son ultime, qui relance en l'air à chaque coup les ennemis qui y sont déjà, pendant que Guinevere reste insensible aux contrôles.\n\n" +
      "Tout dépend donc de la compétence 2 : si le bond rate et que les marques manquent, l'ultime perd l'essentiel de son contrôle. Ses chiffres mesurés sont proches de la moyenne, un peu meilleurs dans les parties courtes, et son taux de bannissement a reculé sur les trente derniers jours. Les mesures la placent en difficulté face à Masha, Wanwan, Khufra, Diggie et Fanny.",
    skills: [
      {
        type: "Passive",
        name: "Super Magic",
        description:
          "Ses attaques de base infligent des dégâts magiques et chargent une jauge ; pleine, elle rend la prochaine attaque de base guidée. Ses coups marquent les ennemis, et elle frappe plus fort les cibles en l'air.",
      },
      {
        type: "Skill 1",
        name: "Energy Wave",
        description:
          "Un orbe qui blesse et ralentit le premier ennemi touché. Chaque touche réduit toutes ses recharges : c'est la compétence à lancer le plus souvent pour préparer les marques.",
      },
      {
        type: "Skill 2",
        name: "Spatial Migration",
        description:
          "Bond sur une zone qui étourdit brièvement puis projette en l'air les héros et monstres touchés. Relancée dans les secondes qui suivent, elle la téléporte en la rendant invisible un instant et laisse une illusion qui explose si on la frappe.",
      },
      {
        type: "Ultimate",
        name: "Violet Requiem",
        description:
          "Crée un champ de force qui frappe les ennemis proches à répétition. Les cibles déjà en l'air, ou marquées trois fois, y sont relancées plusieurs fois. Elle est insensible aux contrôles pendant la durée.",
      },
    ],
    strengths: [
      "Contrôle de zone répété sous l'ultime",
      "Insensible aux contrôles pendant l'ultime",
      "Une relance de la compétence 2 pour se repositionner",
      "Recharges réduites quand la compétence 1 touche",
    ],
    weaknesses: [
      "Un ultime qui dépend d'une projection ou de marques posées avant",
      "Taux de victoire mesuré proche de la moyenne, sans pic marqué",
      "En difficulté face à Masha, Wanwan et Khufra selon les mesures",
    ],
    strongAgainst: ["julian", "karrie", "esmeralda", "thamuz"],
    weakAgainst: ["masha", "wanwan", "khufra", "diggie", "fanny"],
    builds: [
      {
        name: "Vol de vie magique",
        context:
          "Le build le plus joué : Concentrated Energy apporte puissance magique et vol de vie hybride, Queen's Wings de la survie et de la recharge quand ses PV baissent, Divine Glaive la pénétration magique.",
        items: ["Concentrated Energy", "Queen's Wings", "Divine Glaive"],
        emblem: "Emblème de mage",
        talent: "Temporal Reign",
        spell: "Flicker",
      },
      {
        name: "Dégâts après compétence",
        context:
          "Starlium Scythe à la place de Queen's Wings, pour des dégâts supplémentaires sur l'attaque qui suit chaque compétence : moins joué, avec un taux de victoire mesuré comparable.",
        items: ["Concentrated Energy", "Starlium Scythe", "Divine Glaive"],
        emblem: "Emblème de mage",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "masha",
    summary:
      "Combattante à trois barres de PV : chaque barre brisée la libère des contrôles, et ses attaques de base deviennent des coups de griffe en zone qui la soignent.",
    analysis:
      "Masha joue sur ses trois barres de PV. Chacune reprend la moitié des PV apportés par ses objets, et chaque barre qui tombe lui retire ses effets de contrôle, bloque une attaque et réinitialise la recharge de Claw Strike. Les compétences qui touchent un héros ouvrent une plaie sur un côté de la cible ; briser cette plaie d'une attaque de base fait entrer Masha en état sauvage, avec résilience, vitesse d'attaque et vitesse de déplacement, et change ses trois attaques suivantes en coups de griffe en éventail qui infligent des dégâts selon les PV et la soignent. L'ultime la fait charger un héros adverse, l'étourdit et repousse les ennemis autour.\n\n" +
      "Ses chiffres mesurés sont les plus hauts du jeu : premier taux de victoire de tous les héros tous rangs confondus, au-dessus de cinquante-six pour cent quelle que soit la durée de partie, et un bannissement qui grimpe avec le rang, rare en Épique, dans deux parties sur trois en Gloire mythique. Le patch 2.2.23 a déplacé le ralentissement de sa compétence 1 vers sa compétence 2 et réduit les dégâts et le soin de ses coups de griffe ; son taux de victoire a légèrement reculé sur les trente derniers jours. Les mesures la placent en difficulté face à Freya, Estes, Bruno, Melissa et Floryn.",
    skills: [
      {
        type: "Passive",
        name: "Primal Pact",
        description:
          "Trois barres de PV, qui reprennent chacune la moitié des PV de ses objets. Une barre brisée retire ses effets de contrôle et bloque une attaque. Ses compétences ouvrent des plaies sur les héros touchés : en briser une d'une attaque de base déclenche l'état sauvage et des coups de griffe en zone qui la soignent.",
      },
      {
        type: "Skill 1",
        name: "Feral Swipe",
        description:
          "Une onde d'énergie vers l'avant qui blesse les ennemis sur son trajet et frappe plus fort les sbires : l'outil pour nettoyer une vague, et pour ouvrir une plaie à distance.",
      },
      {
        type: "Skill 2",
        name: "Claw Strike",
        description:
          "Un bond vers la cible qui ralentit les héros touchés. Sa recharge est réinitialisée chaque fois qu'une barre de PV tombe, ce qui lui rend aussitôt un moyen de poursuivre ou de s'échapper.",
      },
      {
        type: "Ultimate",
        name: "Savage Maul",
        description:
          "Charge un héros adverse, l'étourdit et repousse les ennemis proches. Ses dégâts augmentent avec les PV supplémentaires : c'est l'ouverture des combats d'équipe sur une cible fragile.",
      },
    ],
    strengths: [
      "Premier taux de victoire mesuré de tous les héros",
      "Trois barres de PV, chacune la libérant des contrôles",
      "Coups de griffe en zone qui la soignent",
      "Rendement mesuré stable quelle que soit la durée de partie",
    ],
    weaknesses: [
      "Bannie dans deux parties sur trois en Gloire mythique",
      "Coups de griffe et soin réduits par le patch 2.2.23",
      "En difficulté face à Freya, Estes et Bruno selon les mesures",
    ],
    strongAgainst: ["lesley", "eudora", "gloo", "aamon", "cici"],
    weakAgainst: ["freya", "estes", "bruno", "melissa", "floryn"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Les trois builds les plus joués en EXP lane partagent ces objets : Thunder Belt et Guardian Helmet apportent les PV que reprennent ses trois barres et dont dépend son ultime, Corrosion Scythe la vitesse d'attaque pour briser les plaies et enchaîner les coups de griffe. Ils sont associés à l'emblème de tank, au talent War Cry et, le plus souvent, au sort Petrify.",
        items: ["Thunder Belt", "Corrosion Scythe", "Guardian Helmet"],
        emblem: "Emblème de tank",
        talent: "War Cry",
        spell: "Petrify",
      },
    ],
  },
  {
    slug: "argus",
    summary:
      "Combattant de critique dont l'ultime le rend impossible à tuer quelques secondes, puis le soigne de tous les dégâts infligés aux héros.",
    analysis:
      "Argus mise sur le coup critique : son passif lui donne d'emblée une chance de critique, et chaque critique devient une entaille démoniaque qui ignore une partie de l'armure et le soigne. Sa compétence 1 lance une main qui étourdit le premier ennemi touché et les rapproche l'un de l'autre, puis se relance en ruée suivie d'un large coup ; sa compétence 2 compte comme une attaque de base, étourdit brièvement le héros touché et lui donne de la vitesse d'attaque. L'ultime lui retire ses effets de contrôle et le rend immortel quelques secondes, puis lui rend des PV à hauteur des dégâts infligés aux héros pendant ce temps. Tant qu'il est disponible, il se déclenche seul face à un coup fatal.\n\n" +
      "C'est l'un des héros les plus efficaces selon les mesures et l'un des moins bannis : troisième taux de victoire de tous les héros, au-dessus de cinquante-cinq pour cent à chaque rang, pour un bannissement d'environ une partie sur cent. Son rendement grimpe avec la durée de partie, juste au-dessus de la moyenne avant la douzième minute et au-delà de soixante pour cent à partir de la seizième. Les mesures le placent en difficulté face à Barats, Terizla, Uranus, Ruby et Fredrinn.",
    skills: [
      {
        type: "Passive",
        name: "Warmonger",
        description:
          "Il commence avec une chance de critique. Ses critiques deviennent des entailles démoniaques, qui ignorent une partie de l'armure physique de la cible et le soignent, tout en déclenchant les effets liés au critique.",
      },
      {
        type: "Skill 1",
        name: "Demonic Grip",
        description:
          "Une main démoniaque qui étourdit le premier ennemi touché, le ralentit et les rapproche l'un de l'autre ; sans cible, Argus est tiré au bout de sa course. Relancée, elle devient une ruée suivie d'un large coup.",
      },
      {
        type: "Skill 2",
        name: "Meteoric Sword",
        description:
          "Après une courte charge, un coup d'épée qui compte comme une attaque de base. Sur un héros, il étourdit brièvement et donne de la vitesse d'attaque ; ses dégâts profitent de la chance et des dégâts critiques, et la vitesse d'attaque raccourcit la charge.",
      },
      {
        type: "Ultimate",
        name: "Eternal Evil",
        description:
          "Retire ses effets de contrôle, le rend immortel quelques secondes et blesse les ennemis proches, plus fort quand ses PV sont bas. À la fin, il récupère des PV à hauteur des dégâts infligés aux héros. Disponible, il se déclenche seul face à un coup fatal, sans les dégâts.",
      },
    ],
    strengths: [
      "Troisième taux de victoire mesuré de tous les héros",
      "Un ultime qui le rend immortel puis lui rend des PV",
      "Rendement mesuré au-delà de soixante pour cent dans les parties longues",
      "Rarement banni",
    ],
    weaknesses: [
      "Rendement mesuré proche de la moyenne dans les parties courtes",
      "Une fois l'ultime utilisé, plus rien ne le sauve d'un coup fatal",
      "En difficulté face à Barats, Terizla et Uranus selon les mesures",
    ],
    strongAgainst: ["karrie", "lunox", "helcurt", "guinevere", "arlott"],
    weakAgainst: ["barats", "terizla", "uranus", "ruby", "fredrinn"],
    builds: [
      {
        name: "Critique",
        context:
          "Le build le plus joué en EXP lane : vitesse d'attaque et chance de critique, que ses entailles démoniaques convertissent ; depuis le patch 2.2.16, ses critiques déclenchent toujours les effets de Berserker's Fury et de Windtalker. Haas' Claws ajoute le vol de vie. Il est associé à l'emblème de tireur, au talent War Cry et au sort Petrify.",
        items: ["Corrosion Scythe", "Windtalker", "Berserker's Fury", "Haas' Claws"],
        emblem: "Emblème de tireur",
        talent: "War Cry",
        spell: "Petrify",
      },
    ],
  },
  {
    slug: "lukas",
    summary:
      "Combattant qui se transforme en bête sacrée une fois sa jauge de résolution pleine ; sa compétence 1 change selon les attaques portées avant.",
    analysis:
      "Lukas remplit sa résolution avec le temps et, plus vite, en blessant des héros. Pleine, elle lui permet de se transformer en bête sacrée avec son ultime : tous ses attributs augmentent, ses compétences gagnent de nouveaux effets, et une relance tire une onde de choc ; la forme dure tant qu'il reste de la résolution. Dans les deux formes, tout passe par l'enchaînement : sa compétence 2 le fait bondir et renforce sa prochaine attaque, qui le replace derrière la cible et l'accélère ; chaque attaque de base charge sa compétence 1, qui étourdit brièvement et, à deux charges, le rend insensible aux contrôles pendant sa rotation.\n\n" +
      "Ses chiffres mesurés sont proches de la moyenne, avec un profil net selon la durée : très bas dans les parties de moins de douze minutes, au-dessus de la moyenne à partir de la quatorzième. Son taux de bannissement, qui monte avec le rang, a nettement reculé sur les trente derniers jours. Le patch 2.2.23 lui a donné plus de PV et d'armure de base et a reporté les dégâts de sa compétence 1 sur sa base plutôt que sur l'attaque physique, pour rendre les builds défensifs plus viables. Les mesures le placent en difficulté face à Phoveus, Balmond, Baxia, Valentina et Minsitthar.",
    skills: [
      {
        type: "Passive",
        name: "Hero's Resolve",
        description:
          "Gagne de la résolution avec le temps et en blessant des héros. Pleine, elle débloque la transformation en bête sacrée, qui consomme la résolution jusqu'à l'épuiser.",
      },
      {
        type: "Skill 1",
        name: "Flash Combo",
        description:
          "Ses attaques de base lui donnent jusqu'à deux charges de vigueur, que la compétence consomme pour un coup qui le soigne s'il touche un héros ou un sbire. Avec une charge, elle étourdit brièvement et attire la cible en tournoyant ; avec deux, elle ajoute deux coups et le rend insensible aux contrôles pendant la rotation.",
      },
      {
        type: "Skill 2",
        name: "Flash Step",
        description:
          "Un bond qui renforce sa prochaine attaque de base : elle le replace derrière l'ennemi, puis lui donne vitesse de déplacement et vitesse d'attaque, et allonge la portée de l'attaque suivante, qui déclenche un éclair.",
      },
      {
        type: "Ultimate",
        name: "Unleash the Beast",
        description:
          "Le transforme en bête sacrée, insensible aux contrôles un instant : vitesse accrue, attributs augmentés et nouveaux effets pour ses compétences. Relancé, il tire une onde de choc qui explose sur le premier héros touché.",
      },
    ],
    strengths: [
      "Une forme de bête sacrée qui augmente tous ses attributs",
      "Insensible aux contrôles pendant la rotation à deux charges",
      "Soin à chaque coup de la compétence 1",
      "Taux de victoire mesuré au-dessus de la moyenne dans les parties longues",
    ],
    weaknesses: [
      "Très faible dans les parties courtes selon les mesures",
      "Une transformation qui attend que sa résolution soit pleine",
      "En difficulté face à Phoveus, Balmond et Baxia selon les mesures",
    ],
    strongAgainst: ["ling", "natalia", "arlott", "helcurt", "fanny"],
    weakAgainst: ["phoveus", "balmond", "baxia", "valentina", "minsitthar"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle, de très loin : Hunter Strike apporte attaque, réduction de recharge et pénétration physique, War Axe de l'attaque cumulée en combat, des PV et du vol de vie, Queen's Wings de la survie quand ses PV baissent.",
        items: ["Hunter Strike", "War Axe", "Queen's Wings"],
        emblem: "Emblème d'assassin",
        talent: "Temporal Reign",
        spell: "Retribution",
      },
      {
        name: "EXP lane",
        context:
          "Les trois mêmes objets en EXP lane, avec le sort Vengeance : c'est la version la plus jouée à cette position. La variante à l'emblème de combattant, moins jouée, affiche un taux de victoire mesuré plus élevé.",
        items: ["Hunter Strike", "War Axe", "Queen's Wings"],
        emblem: "Emblème d'assassin",
        talent: "Temporal Reign",
        spell: "Vengeance",
      },
    ],
  },
  {
    slug: "freya",
    summary:
      "Combattante à attaques de base, qui charge des orbes en frappant et les dépense en vitesse d'attaque, en PV et en ruées sans recharge de base.",
    analysis:
      "Freya tourne autour d'une ressource : chaque attaque de base lui donne un orbe sacré, et chaque orbe dépensé rend sa prochaine attaque beaucoup plus rapide et la soigne. Sa compétence 2 n'a pas de recharge de base mais coûte deux orbes : c'est une ruée qui blesse et ralentit, à alterner avec les attaques de base pour garder la réserve pleine. Sa compétence 1 la fait bondir sur une zone en lui donnant un bouclier et en projetant les ennemis en l'air. L'ultime est une plongée insensible aux contrôles qui ralentit les ennemis touchés, puis la fait entrer en état de Valkyrie : ses attaques de base infligent alors des dégâts de zone.\n\n" +
      "Ses chiffres mesurés dépendent du rang et de la durée : taux de victoire sous la moyenne de l'Épique à l'Honneur mythique, au-dessus en Gloire mythique, et nettement meilleur dans les parties de moins de douze minutes qu'au-delà de la quatorzième. Le patch 2.2.23 a fait rendre des PV à chaque orbe dépensé et allongé la recharge de son ultime. Son taux de bannissement a presque doublé sur les trente derniers jours. Les mesures la placent en difficulté face à Minsitthar, Phoveus, Baxia, Edith et Franco.",
    skills: [
      {
        type: "Passive",
        name: "Power of Einherjar",
        description:
          "Chaque attaque de base lui donne un orbe sacré, jusqu'à six. Dépenser un orbe rend sa prochaine attaque de base bien plus rapide et la soigne ; hors combat, les orbes se reconstituent peu à peu.",
      },
      {
        type: "Skill 1",
        name: "Leap of Faith",
        description:
          "Bondit sur une zone et frappe le sol de son bouclier : elle gagne un bouclier, blesse les ennemis et les projette brièvement en l'air. Son engagement et son principal contrôle.",
      },
      {
        type: "Skill 2",
        name: "Valkyrie Slash",
        description:
          "Une ruée suivie d'un coup qui ralentit brièvement. Pas de recharge de base, mais deux orbes par lancer, et des dégâts réduits contre les monstres.",
      },
      {
        type: "Ultimate",
        name: "Valkyrie Descent",
        description:
          "Plonge sur une zone en étant insensible aux contrôles, blesse et ralentit les ennemis touchés, puis entre en état de Valkyrie : vitesse accrue et attaques de base à dégâts de zone pendant plusieurs secondes.",
      },
    ],
    strengths: [
      "Une compétence 2 sans recharge de base",
      "Bouclier et projection sur la compétence 1",
      "Attaques de base à dégâts de zone sous l'ultime",
      "Fort taux de victoire mesuré dans les parties courtes",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne de l'Épique à l'Honneur mythique",
      "Rendement en baisse dans les parties longues",
      "En difficulté face à Minsitthar, Phoveus et Baxia selon les mesures",
    ],
    strongAgainst: ["masha", "yve", "lolita", "ling", "kagura"],
    weakAgainst: ["minsitthar", "phoveus", "baxia", "edith", "franco"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane : Golden Staff apporte attaque et vitesse d'attaque et accélère encore une attaque de base sur trois, War Axe cumule de l'attaque en combat avec du vol de vie, Rose Gold Meteor ajoute vol de vie et un bouclier quand ses PV tombent bas. Endless Battle à la place de Rose Gold Meteor est presque aussi jouée.",
        items: ["Golden Staff", "War Axe", "Rose Gold Meteor"],
        emblem: "Emblème de combattant",
        talent: "War Cry",
        spell: "Vengeance",
      },
      {
        name: "Jungle",
        context:
          "En jungle, Corrosion Scythe passe en premier pour la vitesse d'attaque et le ralentissement des attaques de base, avec Endless Battle, qui renforce l'attaque suivant chaque compétence : la version la plus jouée à cette position, avec l'emblème de tireur.",
        items: ["Corrosion Scythe", "War Axe", "Endless Battle"],
        emblem: "Emblème de tireur",
        talent: "Weakness Finder",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "aulus",
    summary:
      "Combattant simple à prendre en main : chaque compétence qui touche renforce ses attaques de base, et son ultime frappe à répétition autour de lui.",
    analysis:
      "Aulus combat par vagues de coups de hache. Chaque compétence qui inflige des dégâts lui donne quelques secondes d'attaques de base renforcées : elles frappent en ligne, le soignent, ralentissent légèrement et allongent un peu sa portée. Sa compétence 1 retire ses ralentissements et l'accélère ; s'il n'est pas contrôlé dans les deux secondes, il devient insensible aux contrôles. Sa compétence 2 frappe en éventail et étourdit brièvement, puis se relance en bond. L'ultime enchaîne quatre coups autour de lui puis un large coup final, en réduisant les dégâts qu'il subit.\n\n" +
      "Ses chiffres mesurés sont au-dessus de la moyenne, surtout dans les parties courtes : son taux de victoire est le plus haut avant la douzième minute et redescend vers la moyenne au-delà de la vingtième. Son taux de bannissement, qui monte avec le rang, a fortement baissé sur les trente derniers jours. Le patch 2.2.16a a affaibli ses attaques renforcées et allongé la recharge de sa compétence 1, tout en relevant les dégâts de base de son ultime. Les mesures le placent en difficulté face à Alice, Floryn, Estes, Yve et Zhuxin.",
    skills: [
      {
        type: "Passive",
        name: "Fighting Spirit",
        description:
          "Chaque compétence qui inflige des dégâts lui donne quelques secondes d'attaques de base renforcées : un coup de hache en ligne qui le soigne, ralentit légèrement, et lui donne un peu de portée et de vitesse d'attaque. Plus fortes encore contre les monstres.",
      },
      {
        type: "Skill 1",
        name: "Aulus, Charge!",
        description:
          "Retire ses ralentissements et l'accélère quelques secondes. S'il ne subit pas de contrôle majeur dans les deux secondes, il entre en rage et devient insensible aux contrôles : de quoi traverser une ligne adverse.",
      },
      {
        type: "Skill 2",
        name: "The Power of Axe",
        description:
          "Un coup de hache en éventail qui étourdit brièvement les ennemis. Relancé, il bondit vers l'avant et frappe le sol autour de lui.",
      },
      {
        type: "Ultimate",
        name: "Cleaving Axe",
        description:
          "Frappe quatre fois les ennemis autour de lui, puis lâche un coup plus large après une courte charge. Pendant la durée, il subit moins de dégâts et gagne un peu de vitesse à chaque coup.",
      },
    ],
    strengths: [
      "Taux de victoire mesuré au-dessus de la moyenne, surtout en début de partie",
      "Insensible aux contrôles grâce à la compétence 1, s'il n'est pas contrôlé à temps",
      "Attaques renforcées qui le soignent",
      "Kit simple, sans ressource à gérer",
    ],
    weaknesses: [
      "Rendement mesuré qui redescend vers la moyenne dans les parties longues",
      "Un contrôle subi dans les deux premières secondes le prive de son insensibilité",
      "En difficulté face à Alice, Floryn et Estes selon les mesures",
    ],
    strongAgainst: ["gloo", "minsitthar", "tigreal", "natalia", "sun"],
    weakAgainst: ["alice", "floryn", "estes", "yve", "zhuxin"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : War Axe apporte attaque cumulée, PV et vol de vie, Brute Force Breastplate PV, armure et réduction de recharge, Malefic Roar la pénétration physique. Le même trio avec l'emblème d'assassin est deux fois moins joué, avec un taux de victoire mesuré plus élevé.",
        items: ["War Axe", "Brute Force Breastplate", "Malefic Roar"],
        emblem: "Emblème de combattant",
        talent: "Killing Spree",
        spell: "Retribution",
      },
      {
        name: "EXP lane",
        context:
          "Les mêmes objets en EXP lane, avec l'emblème d'assassin et le sort Vengeance : la version la plus jouée à cette position.",
        items: ["War Axe", "Brute Force Breastplate", "Malefic Roar"],
        emblem: "Emblème d'assassin",
        talent: "Killing Spree",
        spell: "Vengeance",
      },
    ],
  },
  {
    slug: "alucard",
    summary:
      "Combattant de jungle qui bondit sur sa cible après chaque compétence, et dont l'ultime lui donne du vol de vie permanent et divise ses recharges.",
    analysis:
      "Alucard alterne compétences et attaques de base : après chaque compétence, sa prochaine attaque le fait bondir sur la cible. Sa compétence 1 le fait sauter sur une zone en ralentissant les ennemis, sa compétence 2 frappe tout autour de lui. Son ultime lui donne en permanence du vol de vie hybride ; lancé, il ralentit les ennemis de la zone et réduit leurs résistances, renforce les siennes pour chaque héros touché et divise par deux la recharge de ses autres compétences pendant quelques secondes, avant une relance qui envoie une onde de choc vers l'avant.\n\n" +
      "C'est l'un des héros les moins bannis, pour des chiffres mesurés légèrement sous la moyenne à tous les rangs. Il est faible dans les parties courtes et ne dépasse la moyenne qu'à partir de la quatorzième minute, sans grand écart ensuite. Les mesures le placent en difficulté face à Fredrinn, Phoveus, Khufra, Barats et Thamuz, et à l'aise face à Natalia, Sun, Mathilda et Saber.",
    skills: [
      {
        type: "Passive",
        name: "Pursuit",
        description:
          "Après chaque compétence lancée, sa prochaine attaque de base le fait bondir sur la cible avec des dégâts supplémentaires. Il frappe aussi plus fort les monstres.",
      },
      {
        type: "Skill 1",
        name: "Groundsplitter",
        description:
          "Saute sur une zone, blesse et ralentit les ennemis touchés : son engagement, suivi d'une attaque de base pour profiter du passif.",
      },
      {
        type: "Skill 2",
        name: "Whirling Smash",
        description:
          "Un coup tournoyant qui blesse tous les ennemis autour de lui, à recharge courte.",
      },
      {
        type: "Ultimate",
        name: "Fission Wave",
        description:
          "En permanence, lui donne du vol de vie hybride. Lancé, ralentit les ennemis d'une zone et réduit leurs résistances, augmente les siennes pour chaque héros touché et divise par deux la recharge de ses autres compétences quelques secondes ; relancé, envoie une onde de choc vers l'avant.",
      },
    ],
    strengths: [
      "Vol de vie hybride permanent grâce à l'ultime",
      "Recharges divisées par deux sous l'ultime",
      "Taux de victoire mesuré au-dessus de la moyenne dans les parties longues",
      "Bondit sur sa cible après chaque compétence",
    ],
    weaknesses: [
      "Faible dans les parties courtes selon les mesures",
      "Aucun contrôle au-delà de ralentissements",
      "En difficulté face à Fredrinn, Phoveus et Khufra selon les mesures",
    ],
    strongAgainst: ["natalia", "sun", "mathilda", "saber", "harith"],
    weakAgainst: ["fredrinn", "phoveus", "khufra", "barats", "thamuz"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : War Axe cumule de l'attaque en combat, Endless Battle renforce l'attaque de base qui suit chaque compétence, ce qui colle au rythme de son passif, et Blade of Despair apporte la plus grosse attaque physique, renforcée contre une cible sous la moitié de ses PV.",
        items: ["War Axe", "Endless Battle", "Blade of Despair"],
        emblem: "Emblème d'assassin",
        talent: "Temporal Reign",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "aldous",
    summary:
      "Combattant qui cumule des charges permanentes en achevant des unités, et dont l'ultime révèle tous les héros ennemis avant de le lancer sur l'un d'eux.",
    analysis:
      "Aldous se construit sur la durée. Sa compétence 1 renforce sa prochaine attaque de base, et chaque unité achevée ou héros touché avec cette attaque lui donne des charges permanentes qui augmentent ses dégâts, jusqu'à mille ; il en gagne aussi quand ses alliés achèvent des unités près de lui. Sa compétence 2 le met en posture défensive, avec une réduction des dégâts subis, puis inflige des dégâts autour de lui et les étourdit, d'autant plus longtemps que la posture a duré. L'ultime lui donne la vision de tous les héros ennemis quelques secondes, puis le fait foncer sur l'un d'eux pour le repousser, en interrompant un éventuel retour à la base.\n\n" +
      "Aucun héros n'a un écart aussi marqué selon la durée de partie : très bas dans les parties de moins de douze minutes, son taux de victoire mesuré approche soixante pour cent à partir de la dix-huitième. Tous rangs confondus, il est au-dessus de la moyenne et en hausse sur trente jours, pour un bannissement presque nul. Le patch 2.2.23 a raccourci la recharge de sa compétence 2 et augmenté sa réduction des dégâts en fin de partie. Les mesures le placent en difficulté face à Esmeralda, Karina, Cyclops, Estes et Popol and Kupa.",
    skills: [
      {
        type: "Passive",
        name: "Contract: Transform",
        description:
          "Toutes les quelques secondes, sa prochaine attaque de base lui donne un bouclier et une courte accélération.",
      },
      {
        type: "Skill 1",
        name: "Contract: Soul Steal",
        description:
          "Renforce sa prochaine attaque de base, qui frappe beaucoup plus fort les sbires et les monstres. Achever une unité ou toucher un héros avec elle donne des charges permanentes qui augmentent ses dégâts : le cœur de sa montée en puissance.",
      },
      {
        type: "Skill 2",
        name: "Contract: Explosion",
        description:
          "Une posture défensive qui réduit les dégâts subis jusqu'à deux secondes, puis blesse les ennemis proches et les étourdit, d'autant plus longtemps que la posture a été tenue.",
      },
      {
        type: "Ultimate",
        name: "Contract: Chase Fate",
        description:
          "Donne la vision de tous les héros ennemis quelques secondes. Relancé, il fonce sur l'un d'eux, le blesse selon ses PV et le repousse ; la ruée interrompt un retour à la base.",
      },
    ],
    strengths: [
      "Des charges permanentes qui augmentent ses dégâts toute la partie",
      "Taux de victoire mesuré proche de soixante pour cent dans les parties longues",
      "Un ultime qui révèle tous les héros ennemis et interrompt un retour à la base",
      "Rarement banni",
    ],
    weaknesses: [
      "Très faible dans les parties courtes selon les mesures",
      "Dépend des charges accumulées avant les combats",
      "En difficulté face à Esmeralda, Karina et Cyclops selon les mesures",
    ],
    strongAgainst: ["uranus", "xavier", "helcurt", "hanzo", "x-borg"],
    weakAgainst: ["esmeralda", "karina", "cyclops", "estes", "popol-and-kupa"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane, de loin : Blade of the Heptaseas renforce la première attaque après quelques secondes hors combat, Endless Battle l'attaque qui suit chaque compétence, et Malefic Roar ajoute la pénétration physique. Il est associé à l'emblème d'assassin, aux talents Wilderness Blessing et Quantum Charge et au sort Flicker.",
        items: ["Blade of the Heptaseas", "Endless Battle", "Malefic Roar"],
        emblem: "Emblème d'assassin",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
      {
        name: "Version défensive",
        context:
          "Une version défensive, bien moins jouée, avec un taux de victoire mesuré plus élevé : Thunder Belt et Dominance Ice apportent PV et résistances, et Dominance Ice réduit aussi les soins et boucliers des ennemis proches.",
        items: ["Thunder Belt", "Dominance Ice", "Endless Battle"],
        emblem: "Emblème d'assassin",
        talent: "Quantum Charge",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "badang",
    summary:
      "Combattant d'obstacles : il crée un mur derrière sa cible et l'y projette pour l'étourdir, et se joue aussi bien en roam qu'en EXP lane.",
    analysis:
      "Badang joue avec les obstacles. Après quatre attaques de base, la suivante repousse, et les souffles de ses compétences repoussent directement : un ennemi projeté contre un obstacle est étourdi. Sa compétence 2 le fait foncer en gagnant un bouclier ; s'il touche un héros, il s'arrête et crée un obstacle juste derrière lui. Sa compétence 1, sur deux charges, envoie un souffle qui blesse, ralentit et repousse, de quoi plaquer la cible contre ce mur. L'ultime enchaîne une rafale de coups de poing dans une direction en le rendant insensible aux contrôles.\n\n" +
      "Ses chiffres mesurés sont dans la moyenne à tous les rangs, avec un léger avantage dans les parties courtes, et il est assez souvent choisi. Joué en roam comme en EXP lane, il prend surtout des objets de défense : PV, armure et résistances plutôt que dégâts. Les mesures le placent en difficulté face à Karina, Lolita, Esmeralda, Khufra et Phoveus, et à l'aise face à Fanny, Sun et Zilong.",
    skills: [
      {
        type: "Passive",
        name: "Chivalry Fist",
        description:
          "Après quatre attaques de base, la suivante blesse davantage et repousse ; un ennemi projeté contre un obstacle est étourdi. Les souffles de ses compétences déclenchent directement cet effet, et celui de l'ultime étourdit plus longtemps.",
      },
      {
        type: "Skill 1",
        name: "Fist Wind",
        description:
          "Un souffle de poing qui blesse, ralentit et repousse les ennemis, et explose contre un obstacle. Deux charges, à garder pour plaquer la cible contre l'obstacle de la compétence 2.",
      },
      {
        type: "Skill 2",
        name: "Fist Break",
        description:
          "Fonce dans une direction en gagnant un bouclier. S'il touche un héros, il s'arrête, le repousse légèrement et crée un obstacle derrière lui pendant quelques secondes ; relancée, elle retire l'obstacle.",
      },
      {
        type: "Ultimate",
        name: "Fist Crack",
        description:
          "Une rafale de coups de poing dans une direction, insensible aux contrôles pendant la durée. Les souffles explosent contre les obstacles : lancée sur des ennemis coincés contre un mur, elle les y frappe à répétition.",
      },
    ],
    strengths: [
      "Étourdissements répétés contre ses propres obstacles",
      "Bouclier sur la compétence 2",
      "Insensible aux contrôles pendant l'ultime",
      "Jouable en roam comme en EXP lane",
    ],
    weaknesses: [
      "Taux de victoire mesuré dans la moyenne, sans point fort marqué",
      "Des contrôles qui demandent un obstacle bien placé",
      "En difficulté face à Karina, Lolita et Esmeralda selon les mesures",
    ],
    strongAgainst: ["fanny", "sun", "zilong", "hayabusa", "joy"],
    weakAgainst: ["karina", "lolita", "esmeralda", "khufra", "phoveus"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam : Thunder Belt pour les PV, les résistances et le ralentissement de ses attaques, Dominance Ice pour les résistances et la réduction des soins des ennemis proches, Chastise Pauldron pour réduire la vitesse d'attaque de ceux qui le frappent. Antique Cuirass à la place de Chastise Pauldron est presque aussi jouée.",
        items: ["Thunder Belt", "Dominance Ice", "Chastise Pauldron"],
        emblem: "Emblème de soutien",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
      {
        name: "EXP lane",
        context:
          "Les mêmes objets en EXP lane : c'est aussi la version la plus jouée à cette position.",
        items: ["Thunder Belt", "Dominance Ice", "Chastise Pauldron"],
        emblem: "Emblème de soutien",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "alpha",
    summary:
      "Combattant à la difficulté officielle la plus basse, qui se bat avec un drone : chaque compétence fait intervenir Beta, dont les tirs infligent des dégâts bruts.",
    analysis:
      "Alpha se bat en duo avec Beta. Chaque compétence lancée fait intervenir le drone, qui inflige des dégâts bruts ; un ennemi touché deux fois par Beta est verrouillé, et chaque coup d'Alpha sur lui déclenche alors un laser qui le ralentit fortement. Sa compétence 1 envoie une onde qui ralentit, sa compétence 2 frappe en éventail après un court délai et le soigne sur le premier ennemi touché. L'ultime envoie Beta étourdir une zone, puis Alpha y bondit en projetant en l'air les ennemis sur son passage pour les emporter jusqu'au point d'impact.\n\n" +
      "Ses chiffres mesurés sont un peu sous la moyenne, sans écart notable selon la durée de partie. Il est surtout joué aux rangs bas : son taux de sélection baisse à chaque rang de l'Épique à la Gloire mythique, et il est très rarement banni. Le patch 2.2.16 a renforcé le soin de sa compétence 2. Les mesures le placent en difficulté face à Benedetta, X.Borg, Valir, Lylia et Wanwan.",
    skills: [
      {
        type: "Passive",
        name: "Beta, Advance!",
        description:
          "Chaque compétence fait attaquer Beta. Un ennemi touché deux fois par le drone est verrouillé : chaque fois qu'Alpha le blesse, Beta tire un laser qui inflige des dégâts bruts et le ralentit fortement un instant.",
      },
      {
        type: "Skill 1",
        name: "Rotary Impact",
        description:
          "Une onde d'énergie qui blesse et ralentit les ennemis sur sa trajectoire, suivie d'une rafale de Beta sur le même trajet.",
      },
      {
        type: "Skill 2",
        name: "Force Swing",
        description:
          "Après un court délai, un coup en éventail ; le premier ennemi touché le soigne, les suivants de moins en moins. Beta mitraille ensuite la zone.",
      },
      {
        type: "Ultimate",
        name: "Spear of Alpha",
        description:
          "Beta plonge sur la zone choisie et étourdit les ennemis touchés ; Alpha bondit à sa suite en projetant en l'air ceux qu'il croise, les emporte jusqu'au point d'impact et les ralentit en retombant.",
      },
    ],
    strengths: [
      "Dégâts bruts de Beta à chaque compétence",
      "Un ultime qui étourdit et regroupe les ennemis",
      "Soin sur la compétence 2",
      "Difficulté officielle au plus bas de l'échelle",
    ],
    weaknesses: [
      "Taux de victoire mesuré un peu sous la moyenne",
      "Peu joué dans les rangs élevés",
      "En difficulté face à Benedetta, X.Borg et Valir selon les mesures",
    ],
    strongAgainst: ["phoveus", "saber", "odette", "barats", "fredrinn"],
    weakAgainst: ["benedetta", "x-borg", "valir", "lylia", "wanwan"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : War Axe cumule de l'attaque en combat avec PV et vol de vie, Sky Piercer apporte attaque, vitesse et une exécution des héros tombés très bas, Queen's Wings de la survie quand ses PV baissent.",
        items: ["War Axe", "Sky Piercer", "Queen's Wings"],
        emblem: "Emblème de combattant",
        talent: "Impure Rage",
        spell: "Retribution",
      },
      {
        name: "EXP lane",
        context:
          "Les trois mêmes objets en EXP lane, avec le sort Vengeance : c'est la version la plus jouée à cette position.",
        items: ["War Axe", "Sky Piercer", "Queen's Wings"],
        emblem: "Emblème de combattant",
        talent: "Impure Rage",
        spell: "Vengeance",
      },
    ],
  },
  {
    slug: "zilong",
    summary:
      "Combattant à la lance qui enchaîne les coups multiples de son passif, et dont l'ultime le libère des ralentissements pour courir après sa cible.",
    analysis:
      "Zilong frappe vite et souvent : après trois instances de dégâts, attaques ou compétences, sa prochaine attaque de base touche trois fois et le soigne à chaque coup, et toutes ses frappes infligent un peu plus sur une cible sous la moitié de ses PV. Sa compétence 1 fait passer la cible par-dessus lui ; sa compétence 2 le fait fondre sur un ennemi en réduisant brièvement son armure physique, et sa recharge est réinitialisée à chaque élimination. L'ultime retire les ralentissements qu'il subit et lui donne, pendant quelques secondes, vitesse de déplacement, vitesse d'attaque et immunité aux ralentissements ; son passif se déclenche alors toutes les deux attaques au lieu de trois.\n\n" +
      "Ses chiffres mesurés sont parmi les plus bas du jeu, avec un taux de victoire au plus bas en Gloire mythique. Il est beaucoup plus joué aux premiers rangs : parmi les dix héros les plus sélectionnés en Épique, nettement moins en Gloire mythique. Son rendement dépend nettement de la durée de partie : très faible dans les parties de moins de douze minutes, il remonte à chaque tranche et revient à la moyenne au-delà de la vingtième. Les mesures le placent en difficulté face à Johnson, Karina, Tigreal, Gatotkaca et Atlas, et à l'aise face à X.Borg, Diggie et Cici ; ses meilleurs partenaires mesurés sont Gloo et Belerick.",
    skills: [
      {
        type: "Passive",
        name: "Dragon Flurry",
        description:
          "Après trois instances de dégâts, attaques ou compétences, sa prochaine attaque de base touche trois fois et le soigne à chaque coup. Contre une cible sous la moitié de ses PV, ses attaques et compétences infligent des dégâts supplémentaires.",
      },
      {
        type: "Skill 1",
        name: "Spear Flip",
        description:
          "Fait passer l'ennemi ciblé par-dessus sa tête en le blessant : de quoi le ramener du bon côté de la mêlée.",
      },
      {
        type: "Skill 2",
        name: "Spear Strike",
        description:
          "Fond sur l'ennemi ciblé, le blesse et réduit son armure physique pendant deux secondes. Sa recharge est réinitialisée chaque fois que Zilong élimine un ennemi.",
      },
      {
        type: "Ultimate",
        name: "Supreme Warrior",
        description:
          "Retire les ralentissements qu'il subit et lui donne, pendant quelques secondes, vitesse de déplacement, vitesse d'attaque et immunité aux ralentissements ; son passif se déclenche alors toutes les deux attaques.",
      },
    ],
    strengths: [
      "Un ultime qui retire et empêche les ralentissements",
      "Une compétence 2 réinitialisée à chaque élimination",
      "Un soin à chaque coup du passif",
      "Taux de victoire mesuré dans la moyenne au-delà de la vingtième minute",
    ],
    weaknesses: [
      "L'un des taux de victoire mesurés les plus bas du jeu, au plus bas en Gloire mythique",
      "Très faible dans les parties courtes selon les mesures",
      "En difficulté face à Johnson, Karina et Tigreal selon les mesures",
    ],
    strongAgainst: ["x-borg", "diggie", "cici", "fanny", "xavier"],
    weakAgainst: ["johnson", "karina", "tigreal", "gatotkaca", "atlas"],
    builds: [
      {
        name: "EXP lane critique",
        context:
          "Le build le plus joué en EXP lane : Windtalker, Haas' Claws et Berserker's Fury misent sur la vitesse d'attaque et le critique, Haas' Claws ajoute le vol de vie. Il est associé à l'emblème d'assassin, au talent Killing Spree et au sort Inspire.",
        items: ["Windtalker", "Haas' Claws", "Berserker's Fury"],
        emblem: "Emblème d'assassin",
        talent: "Killing Spree",
        spell: "Inspire",
      },
      {
        name: "EXP lane combattant",
        context:
          "Corrosion Scythe ralentit à chaque attaque de base, Sky Piercer exécute un héros tombé très bas et Rose Gold Meteor ajoute vol de vie et un bouclier quand ses PV tombent bas, avec l'emblème de combattant : moins joué, pour un taux de victoire mesuré un peu plus élevé.",
        items: ["Corrosion Scythe", "Sky Piercer", "Rose Gold Meteor"],
        emblem: "Emblème de combattant",
        talent: "Killing Spree",
        spell: "Inspire",
      },
    ],
  },
  {
    slug: "thamuz",
    summary:
      "Combattant aux faux de lave qui ralentit et ramène ses cibles ; son ultime lui donne PV, vitesse d'attaque et soin à chaque coup.",
    analysis:
      "Thamuz lance ses faux pour retenir ses cibles. Sa compétence 1 les envoie vers l'avant : elles blessent le premier héros touché, ralentissent les ennemis autour d'elles, puis reviennent en entraînant les ennemis sur leur trajet vers lui ; sans ses faux, il court plus vite, et la première attaque après les avoir récupérées ralentit la cible. Son passif donne à ses attaques de base une chance, qui grandit avec sa rage, de faire jaillir de la lave sous la cible pour des dégâts bruts. Sa compétence 2 le fait sauter sur une zone en ralentissant les ennemis à l'atterrissage, et rappelle ses faux en réinitialisant la compétence 1. L'ultime crée autour de lui une zone de lave pendant neuf secondes : il gagne des PV maximum, se soigne d'autant, attaque beaucoup plus vite et récupère des PV à chaque coup.\n\n" +
      "Il est surtout joué aux premiers rangs : parmi les dix héros les plus sélectionnés en Épique, beaucoup moins en Gloire mythique. Son taux de victoire mesuré est sous la moyenne et progresse avec la durée de partie, faible avant la douzième minute et dans la moyenne au-delà de la vingtième. Les mesures le placent nettement en difficulté face à Cici, puis face à Valir, Benedetta, Karrie et Wanwan, et à l'aise face à Alucard et Alice ; ses meilleurs partenaires mesurés sont Yu Zhong et Lapu-Lapu.",
    skills: [
      {
        type: "Passive",
        name: "Grand Lord Lava",
        description:
          "Ses attaques de base ont une chance, qui grandit avec sa rage, de faire jaillir de la lave sous la cible pour des dégâts bruts. Sans ses faux, il court plus vite ; une fois récupérées, sa prochaine attaque ralentit la cible et fait jaillir la lave à coup sûr.",
      },
      {
        type: "Skill 1",
        name: "Molten Scythes",
        description:
          "Lance ses faux, qui blessent le premier héros touché, puis ralentissent et blessent les ennemis autour d'elles. Elles reviennent ensuite vers lui en entraînant les ennemis sur leur trajet ; il peut aussi aller les chercher ou les rappeler.",
      },
      {
        type: "Skill 2",
        name: "Chasm Trample",
        description:
          "Saute sur une zone, blesse et ralentit les ennemis à l'atterrissage. Si ses faux sont encore en vol, elles reviennent et la recharge de la compétence 1 est remise à zéro.",
      },
      {
        type: "Ultimate",
        name: "Cauterant Inferno",
        description:
          "Crache la lave autour de lui et crée une zone brûlante pendant neuf secondes. Il gagne des PV maximum et se soigne d'autant, attaque beaucoup plus vite et récupère des PV chaque fois que ses attaques ou ses faux infligent des dégâts.",
      },
    ],
    strengths: [
      "Des faux qui ralentissent et ramènent les ennemis",
      "Un ultime qui donne PV, vitesse d'attaque et soin à chaque coup",
      "Des dégâts bruts sur ses attaques de base",
      "Taux de victoire mesuré en hausse avec la durée de partie",
    ],
    weaknesses: [
      "Faible dans les parties de moins de douze minutes selon les mesures",
      "Taux de victoire mesuré sous la moyenne",
      "Nettement en difficulté face à Cici, puis face à Valir et Benedetta selon les mesures",
    ],
    strongAgainst: ["alucard", "alice", "faramis", "odette", "saber"],
    weakAgainst: ["cici", "valir", "benedetta", "karrie", "wanwan"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Corrosion Scythe ralentit et renforce chaque attaque de base, War Axe ajoute PV et dégâts bruts dans les combats qui durent, et Oracle des PV, des résistances et des soins reçus renforcés, dont ceux de son ultime. Il est associé à l'emblème de combattant, au talent Temporal Reign et au sort Retribution.",
        items: ["Corrosion Scythe", "War Axe", "Oracle"],
        emblem: "Emblème de combattant",
        talent: "Temporal Reign",
        spell: "Retribution",
      },
      {
        name: "EXP lane",
        context:
          "Les mêmes objets en EXP lane, avec Vengeance à la place de Retribution : le build le plus joué sur cette ligne, pour un taux de victoire mesuré un peu plus bas qu'en jungle.",
        items: ["Corrosion Scythe", "War Axe", "Oracle"],
        emblem: "Emblème de combattant",
        talent: "Temporal Reign",
        spell: "Vengeance",
      },
    ],
  },
  {
    slug: "minsitthar",
    summary:
      "Combattant de contrôle qui harponne et ramène les héros, et dont l'ultime enferme les ennemis dans un champ où ils ne peuvent plus utiliser de compétence de déplacement.",
    analysis:
      "Minsitthar empile sur ses cibles la Mark of the King avec ses attaques et ses compétences ; à cinq marques, sa prochaine attaque les fait exploser, inflige des dégâts selon ses PV maximum, étourdit la cible et le soigne, une fois toutes les six secondes par cible. Sa compétence 1 projette sa lance, ralentit les ennemis touchés et étourdit brièvement les héros touchés par la pointe, puis la ramène en tirant les héros vers lui. Sa compétence 2, à recharge très courte, ralentit très fortement les ennemis devant lui et le met en phalange : moins de dégâts subis de face et des attaques de base qui frappent une zone. L'ultime le fait charger et dresse autour de lui un champ gardé par quatre soldats : les ennemis à l'intérieur sont ralentis et ne peuvent plus utiliser de compétence de déplacement.\n\n" +
      "Ses chiffres mesurés sont bons et réguliers : taux de victoire au-dessus de la moyenne à chaque rang, au plus haut en Épique, pour un bannissement faible. Il est plus fort tôt : son taux de victoire baisse à chaque tranche de durée et revient près de la moyenne au-delà de la vingtième minute. Le patch 2.1.90 a réduit la recharge de son ultime en début et milieu de partie et augmenté ses dégâts en fin de partie. Les mesures le placent à l'aise face à Phoveus et Freya, et en difficulté face à Natalia, Yin, Aulus, Yu Zhong et Karina.",
    skills: [
      {
        type: "Passive",
        name: "Mark of the King",
        description:
          "Ses attaques et compétences posent une marque, jusqu'à cinq. À cinq, sa prochaine attaque les fait exploser : dégâts selon ses PV maximum, étourdissement de la cible et soin pour lui, une fois toutes les six secondes par cible.",
      },
      {
        type: "Skill 1",
        name: "Spear of Glory",
        description:
          "Projette sa lance : les ennemis touchés sont blessés et ralentis, les héros touchés par la pointe brièvement étourdis. Il la ramène ensuite en blessant tout le trajet et tire les héros vers lui, d'autant plus longtemps étourdis qu'ils viennent de loin.",
      },
      {
        type: "Skill 2",
        name: "Shield Assault",
        description:
          "Libère la force de son bouclier devant lui, ralentit très fortement les ennemis touchés et le met en phalange : moins de dégâts subis de face et des attaques de base qui frappent une zone. Sa recharge est très courte.",
      },
      {
        type: "Ultimate",
        name: "King's Calling",
        description:
          "Charge et appelle quatre gardes royaux qui forment un champ autour de lui et attaquent les ennemis à l'intérieur. Ceux-ci sont ralentis et ne peuvent plus utiliser de compétence de déplacement.",
      },
    ],
    strengths: [
      "Un ultime qui interdit les compétences de déplacement",
      "Une lance qui ramène les héros",
      "Taux de victoire mesuré au-dessus de la moyenne à chaque rang",
      "À l'aise face à Phoveus et Freya selon les mesures",
    ],
    weaknesses: [
      "Rendement mesuré en baisse à mesure que la partie s'allonge",
      "Un passif limité à une explosion toutes les six secondes par cible",
      "En difficulté face à Natalia, Yin et Aulus selon les mesures",
    ],
    strongAgainst: ["phoveus", "freya", "martis", "karrie", "harith"],
    weakAgainst: ["natalia", "yin", "aulus", "yu-zhong", "karina"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane : Corrosion Scythe ralentit et renforce chaque attaque de base, Demon Hunter Sword ajoute des dégâts selon les PV actuels de la cible et un soin par attaque, et Golden Staff déclenche plusieurs fois les effets d'attaque. Il est associé à l'emblème de tireur, au talent Weakness Finder et au sort Flicker.",
        items: ["Corrosion Scythe", "Demon Hunter Sword", "Golden Staff"],
        emblem: "Emblème de tireur",
        talent: "Weakness Finder",
        spell: "Flicker",
      },
      {
        name: "EXP lane combattant",
        context:
          "Les mêmes objets avec l'emblème de combattant : un peu moins joué, pour un taux de victoire mesuré proche.",
        items: ["Corrosion Scythe", "Demon Hunter Sword", "Golden Staff"],
        emblem: "Emblème de combattant",
        talent: "Weakness Finder",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "x-borg",
    summary:
      "Combattant en armure de feu dont les compétences infligent des dégâts bruts aux ennemis en surchauffe, et dont l'ultime finit par une explosion.",
    analysis:
      "X.Borg combat derrière son armure, dotée de plus de PV que lui, qui absorbe tous les dégâts tant qu'elle tient ; détruite, il roule dans la direction choisie, invulnérable pendant la roulade, puis la récupère quand son énergie est pleine. Ses attaques mettent les ennemis en surchauffe : ses compétences leur infligent alors des dégâts bruts, et les dégâts qu'il leur inflige font tomber des réserves qui réparent son armure. Sa compétence 1 crache le feu devant lui en plusieurs coups ; sa compétence 2 lance cinq pieux qui reviennent en ramenant ennemis et réserves vers lui. L'ultime le fait charger en tournoyant et en ralentissant les ennemis touchés, puis son armure explose pour des dégâts bruts selon les PV maximum des cibles ; l'explosion retire les contrôles qu'il subit.\n\n" +
      "Ses chiffres mesurés sont dans la moyenne, meilleurs en Légende qu'en Gloire mythique. Il est plus fort tôt : au-dessus de la moyenne dans les parties de moins de douze minutes, en dessous au-delà de la seizième. Les mesures le placent nettement à l'aise face aux combattants et tanks robustes, Baxia, Barats, Terizla, Phoveus et Martis, et en difficulté face à Mathilda, Benedetta, Helcurt, Ling et Floryn.",
    skills: [
      {
        type: "Passive",
        name: "Firaga Armor",
        description:
          "Son armure absorbe tous les dégâts tant qu'elle tient. Détruite, il roule dans la direction choisie, invulnérable pendant la roulade, et la récupère quand son énergie est pleine. Ses attaques mettent les ennemis en surchauffe : ils laissent tomber des réserves qui réparent l'armure, et ses compétences leur infligent des dégâts bruts.",
      },
      {
        type: "Skill 1",
        name: "Fire Missiles",
        description:
          "Crache le feu devant lui en plusieurs coups pendant deux secondes. Sans armure, la zone devient plus étroite et plus longue, pour moins de dégâts.",
      },
      {
        type: "Skill 2",
        name: "Fire Stake",
        description:
          "Lance cinq pieux qu'il rappelle peu après : ils blessent et ramènent vers lui les ennemis et les réserves sur leur trajet. Sans armure, ils portent plus loin et plus serrés.",
      },
      {
        type: "Ultimate",
        name: "Last Insanity",
        description:
          "Charge en tournoyant et en crachant le feu, ralentit les ennemis touchés et s'arrête sur le premier héros, qu'il ralentit davantage. Après trois secondes, ou plus tôt s'il relance, l'armure explose pour des dégâts bruts selon les PV maximum des cibles et retire les contrôles qu'il subit. Inutilisable sans armure.",
      },
    ],
    strengths: [
      "Des dégâts bruts sur les ennemis en surchauffe",
      "Une armure qui absorbe les dégâts, et une roulade invulnérable",
      "Nettement à l'aise face à Baxia, Barats et Terizla selon les mesures",
    ],
    weaknesses: [
      "Un ultime inutilisable sans armure",
      "Rendement mesuré en baisse après la douzième minute",
      "En difficulté face à Mathilda, Benedetta et Helcurt selon les mesures",
    ],
    strongAgainst: ["baxia", "barats", "terizla", "phoveus", "martis"],
    weakAgainst: ["mathilda", "benedetta", "helcurt", "ling", "floryn"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane : War Axe apporte PV, réduction de recharge et dégâts bruts dans les combats qui durent, Dominance Ice des résistances et une réduction des soins et boucliers des ennemis proches, et Brute Force Breastplate PV, armure et vitesse en combat. Il est associé à l'emblème de tank, au talent Impure Rage et au sort Flicker.",
        items: ["War Axe", "Dominance Ice", "Brute Force Breastplate"],
        emblem: "Emblème de tank",
        talent: "Impure Rage",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "silvanna",
    summary:
      "Combattante d'EXP lane aux dégâts magiques qui fonce pour étourdir, tournoie sous bouclier et enferme un héros ennemi dans son cercle de lumière.",
    analysis:
      "Silvanna frappe en magique : ses attaques de base infligent des dégâts magiques, et ses attaques marquent les héros ennemis, chaque marque réduisant leurs défenses, jusqu'à cinq ; à cinq marques, ses compétences et attaques leur infligent des dégâts accrus. Sa compétence 1 la fait foncer et, au premier ennemi qui n'est pas un sbire ou en bout de course, frappe autour d'elle et étourdit. Sa compétence 2, à recharge courte, fait tournoyer sa lance six fois devant elle sous un bouclier ; chaque tour blesse et attire légèrement les ennemis vers le centre, et elle gagne un tour de plus par tranche de vitesse d'attaque supplémentaire. L'ultime la fait bondir sur une zone qui blesse, ralentit et y enferme le héros ennemi le plus proche ; tant qu'elle est dans le cercle, Silvanna gagne beaucoup de vitesse d'attaque et de vol de vie.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne à chaque rang. C'est en Légende et en Mythique qu'elle est la plus jouée, parmi les quinze héros les plus sélectionnés, et en Mythique qu'elle est la plus forte, avec un bannissement en hausse sur les trente derniers jours. Elle est meilleure avant la seizième minute, puis son taux de victoire baisse sans passer sous la moyenne. Les mesures la placent en difficulté face à Barats, Edith, Benedetta, Ling et Khufra, et à l'aise face à Aamon, Floryn, Valentina, Sun et Angela ; ses meilleurs partenaires mesurés sont Hilda et Belerick.",
    skills: [
      {
        type: "Passive",
        name: "Knightess' Resolve",
        description:
          "Ses attaques de base infligent des dégâts magiques et marquent les héros ennemis, chaque marque réduisant leurs défenses, jusqu'à cinq ; à cinq marques, ses compétences et attaques leur infligent des dégâts accrus.",
      },
      {
        type: "Skill 1",
        name: "Cometic Lance",
        description:
          "Fonce vers l'avant ; au premier ennemi qui n'est pas un sbire ou en bout de course, frappe les ennemis autour d'elle et les étourdit.",
      },
      {
        type: "Skill 2",
        name: "Spiral Strangling",
        description:
          "Six tours de lance devant elle sous un bouclier ; chaque tour blesse et attire légèrement les ennemis vers le centre. Compte comme une attaque de base, et gagne un tour par tranche de vitesse d'attaque supplémentaire.",
      },
      {
        type: "Ultimate",
        name: "Imperial Justice",
        description:
          "Bondit sur la zone visée et crée un cercle de lumière qui blesse, ralentit et y enferme le héros ennemi le plus proche ; dans le cercle, Silvanna gagne beaucoup de vitesse d'attaque et de vol de vie. Ne peut pas être interrompu.",
      },
    ],
    strengths: [
      "Au-dessus de la moyenne à chaque rang selon les mesures",
      "Un étourdissement et un cercle qui enferme un héros",
      "Sous bouclier pendant sa compétence 2, à recharge courte",
      "À l'aise face à Aamon, Floryn et Valentina selon les mesures",
    ],
    weaknesses: [
      "Rendement mesuré en baisse après la seizième minute",
      "Un ultime à longue recharge",
      "En difficulté face à Barats, Edith et Benedetta selon les mesures",
    ],
    strongAgainst: ["aamon", "floryn", "valentina", "sun", "angela"],
    weakAgainst: ["barats", "edith", "benedetta", "ling", "khufra"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane, et le même trio dans un autre ordre arrive deuxième : Feather of Heaven ajoute des dégâts magiques à chaque attaque de base, avec vitesse d'attaque et vol de vie, Genius Wand réduit la défense magique des héros touchés, et Concentrated Energy accumule de la puissance magique en infligeant des dégâts magiques. Il est associé à l'emblème de mage, au talent Lethal Ignition et au sort Petrify.",
        items: ["Feather of Heaven", "Genius Wand", "Concentrated Energy"],
        emblem: "Emblème de mage",
        talent: "Lethal Ignition",
        spell: "Petrify",
      },
    ],
  },
  {
    slug: "hilda",
    summary:
      "Combattante de roam et d'EXP lane qui accumule des marques sur ses cibles et les convertit en dégâts d'ultime selon leurs PV maximum ; les buissons la soignent.",
    analysis:
      "Hilda vit dans les buissons : elle y récupère des PV chaque seconde, et y entrer renforce sa prochaine attaque de base, qui ralentit la cible et blesse les ennemis derrière elle. Ses attaques et compétences posent des marques, jusqu'à six, qui réduisent chacune les défenses du héros touché. Sa compétence 1 l'accélère fortement et la protège d'un bouclier pendant trois secondes. Sa compétence 2 verrouille une cible et se relance jusqu'à trois fois : le deuxième coup touche aussi les ennemis proches, le troisième les repousse brièvement. L'ultime frappe la cible d'un coup qui l'étourdit un instant et blesse aussi les ennemis proches ; chaque marque ajoute des dégâts selon les PV maximum de la cible, beaucoup plus à six marques.\n\n" +
      "Elle compte parmi les héros les plus bannis : dans plus d'une partie sur trois en Légende et en Mythique, avec un bannissement en hausse sur les trente derniers jours, pour un taux de victoire mesuré parmi les dix meilleurs en Épique et parmi les vingt meilleurs en Légende et en Mythique. En Gloire mythique, elle n'est bannie que dans un peu plus d'une partie sur vingt et passe sous la moyenne. Elle est faible dans les parties de moins de douze minutes et meilleure à mesure qu'elles s'allongent, au-dessus de la moyenne après la quatorzième minute. Le patch 2.1.88 a réduit ses dégâts en début de partie et renforcé le bouclier de sa compétence 1. Les mesures la placent en difficulté face à Esmeralda, Khufra, Karrie, Lunox et Zhuxin, et à l'aise face à Granger, Yin, Helcurt, Harley et Saber ; ses meilleurs partenaires mesurés sont Silvanna et Zilong.",
    skills: [
      {
        type: "Passive",
        name: "Blessing of Wilderness",
        description:
          "Récupère des PV chaque seconde dans les buissons ; y entrer renforce sa prochaine attaque de base, qui ralentit la cible et blesse les ennemis derrière elle. Ses attaques et compétences posent des marques, jusqu'à six, qui réduisent les défenses du héros touché.",
      },
      {
        type: "Skill 1",
        name: "Combat Ritual",
        description: "Une forte accélération et un bouclier selon ses PV maximum, pendant trois secondes.",
      },
      {
        type: "Skill 2",
        name: "Art of Hunting",
        description:
          "Verrouille une cible, jusqu'à trois coups : le deuxième touche aussi les ennemis proches, le troisième blesse la cible et les ennemis proches et les repousse brièvement.",
      },
      {
        type: "Ultimate",
        name: "Power of Wildness",
        description:
          "Un coup sur la cible qui l'étourdit un instant et blesse les ennemis proches. Chaque marque ajoute des dégâts selon les PV maximum de la cible, beaucoup plus à six marques.",
      },
    ],
    strengths: [
      "Parmi les dix meilleurs taux de victoire mesurés en Épique",
      "Un ultime qui inflige des dégâts selon les PV maximum de la cible",
      "Soins et attaque renforcée dans les buissons",
      "Rendement mesuré en hausse à mesure que la partie s'allonge",
    ],
    weaknesses: [
      "Bannie dans plus d'une partie sur trois en Légende et en Mythique",
      "Faible dans les parties de moins de douze minutes",
      "Sous la moyenne en Gloire mythique",
      "En difficulté face à Esmeralda, Khufra et Karrie selon les mesures",
    ],
    strongAgainst: ["granger", "yin", "helcurt", "harley", "saber"],
    weakAgainst: ["esmeralda", "khufra", "karrie", "lunox", "zhuxin"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam, et le même en EXP lane : Thunder Belt apporte PV, résistances et vitesse, et toutes les quatre secondes des dégâts bruts autour de la cible sur une attaque de base, Dominance Ice des résistances qui montent avec le nombre d'ennemis proches et réduit leurs soins et boucliers, et Oracle renforce les soins et boucliers reçus, dont ceux des buissons et de sa compétence 1. Il est associé à l'emblème de tank, au talent Concussive Blast et au sort Revitalize.",
        items: ["Thunder Belt", "Dominance Ice", "Oracle"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Revitalize",
      },
      {
        name: "Roam soutien",
        context:
          "Les mêmes objets avec l'emblème de soutien : un peu moins joué, pour un taux de victoire mesuré légèrement plus élevé, en roam comme en EXP lane.",
        items: ["Thunder Belt", "Dominance Ice", "Oracle"],
        emblem: "Emblème de soutien",
        talent: "Concussive Blast",
        spell: "Revitalize",
      },
    ],
  },
  {
    slug: "bane",
    summary:
      "Combattant de jungle aux dégâts mixtes, physiques par son canon et ses attaques, magiques par son encre et ses requins : très fort dans les parties courtes.",
    analysis:
      "Bane alterne compétences et attaques : chaque compétence charge son arme d'une Tidal Energy, jusqu'à deux, et chacune de ses attaques de base suivantes en consomme une pour blesser les ennemis proches selon leurs PV maximum. Sa compétence 1 tire un obus qui frappe le premier ennemi puis, plus fort, un ennemi au hasard derrière lui, en priorité un héros, et les ralentit un instant ; sa recharge baisse avec son attaque physique. Sa compétence 2 lui fait boire de l'encre, qui le soigne d'autant plus qu'il a perdu de PV et l'accélère ; relancée, elle crache l'encre en éventail pour des dégâts magiques, plus forts s'il la charge, et sa recharge baisse avec sa puissance magique. L'ultime lance un banc de requins qui infligent des dégâts magiques, projettent en l'air et ralentissent fortement les ennemis touchés.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne à chaque rang, et très élevé dans les parties courtes : au plus haut avant la douzième minute, il baisse ensuite nettement, sans passer sous la moyenne. Il est peu joué, mais de plus en plus sur les trente derniers jours, et presque jamais banni. Les mesures le placent nettement en difficulté face à Lolita, puis face à Nolan, Helcurt, Novaria et Granger, et à l'aise face à Phoveus, Odette, Baxia, Khufra et Belerick ; ses meilleurs partenaires mesurés sont Sora, Uranus et Arlott.",
    skills: [
      {
        type: "Passive",
        name: "Shark Bite",
        description:
          "Chaque compétence charge son arme d'une Tidal Energy, jusqu'à deux ; chaque attaque de base suivante en consomme une pour blesser les ennemis proches selon leurs PV maximum.",
      },
      {
        type: "Skill 1",
        name: "Crab Claw Cannon",
        description:
          "Un obus qui frappe le premier ennemi puis, plus fort, un ennemi derrière lui, en priorité un héros, et les ralentit un instant. Sa recharge baisse avec l'attaque physique.",
      },
      {
        type: "Skill 2",
        name: "Sea Ink",
        description:
          "Bane boit de l'encre, qui le soigne d'autant plus qu'il a perdu de PV et l'accélère. Relancée, crache l'encre en éventail pour des dégâts magiques, plus forts s'il la charge ; sa recharge baisse avec la puissance magique.",
      },
      {
        type: "Ultimate",
        name: "Deadly Catch",
        description:
          "Un banc de requins qui infligent des dégâts magiques, projettent en l'air et ralentissent fortement les ennemis touchés ; dégâts réduits contre les tourelles.",
      },
    ],
    strengths: [
      "Taux de victoire mesuré très élevé dans les parties de moins de douze minutes",
      "Au-dessus de la moyenne à chaque rang",
      "Des dégâts physiques et magiques",
      "À l'aise face à Phoveus selon les mesures",
    ],
    weaknesses: [
      "Rendement mesuré en baisse à mesure que la partie s'allonge",
      "Un seul contrôle fort, la projection en l'air de l'ultime",
      "Nettement en difficulté face à Lolita, puis face à Nolan et Helcurt selon les mesures",
    ],
    strongAgainst: ["phoveus", "odette", "baxia", "khufra", "belerick"],
    weakAgainst: ["lolita", "nolan", "helcurt", "novaria", "granger"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Sea Halberd apporte attaque et vitesse d'attaque et réduit les soins et boucliers de la cible, War Axe cumule de l'attaque en combat avec PV et vol de vie hybride, et Endless Battle fait infliger des dégâts bruts et soigner à l'attaque qui suit une compétence. Il est associé à l'emblème d'assassin, au talent Lethal Ignition et au sort Retribution.",
        items: ["Sea Halberd", "War Axe", "Endless Battle"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Retribution",
      },
      {
        name: "Jungle résistant",
        context:
          "War Axe, Rose Gold Meteor et Queen's Wings, avec l'emblème de soutien et le talent Impure Rage : beaucoup moins joué, pour un taux de victoire mesuré nettement plus élevé.",
        items: ["War Axe", "Rose Gold Meteor", "Queen's Wings"],
        emblem: "Emblème de soutien",
        talent: "Impure Rage",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "arlott",
    summary:
      "Combattant d'EXP lane qui marque les ennemis contrôlés et fonce sur eux sans fin : chaque charge sur une cible marquée se recharge aussitôt et le soigne.",
    analysis:
      "Arlott chasse les ennemis contrôlés : son œil démoniaque marque tout ennemi proche touché par un effet de contrôle, et marque de lui-même un héros proche à intervalle régulier. Sa compétence 1 frappe une zone d'un coup de lance qui étourdit brièvement, plus longtemps les ennemis touchés par l'extrémité. Sa compétence 2 le fait foncer sur un ennemi sans pouvoir être interrompu ; sur une cible marquée, elle inflige le double de dégâts, l'accélère, le soigne et se recharge aussitôt. L'ultime raccourcit à chaque niveau l'intervalle de son œil ; lancé, il fend la zone devant lui, repousse les ennemis jusqu'au bord du coup et révèle leur position, et seule une suppression peut l'interrompre.\n\n" +
      "Ses chiffres mesurés sont parmi les plus faibles du jeu : taux de victoire sous la moyenne à chaque rang, au plus bas en Légende et en Mythique, et en baisse après la quatorzième minute. Il est peu joué et rarement banni. Son dernier renforcement, au patch 1.9.47, a augmenté les dégâts de sa compétence 2. Les mesures le placent en difficulté face à Zhask, Lukas, Argus, Phoveus et Jawhead, et à l'aise face à X.Borg, Cici, Zhuxin, Natan et Kimmy ; ses meilleurs partenaires mesurés sont Chip, Bane et Aulus.",
    skills: [
      {
        type: "Passive",
        name: "Demon Gaze",
        description:
          "Marque les ennemis proches touchés par un effet de contrôle, et marque de lui-même un héros proche à intervalle régulier.",
      },
      {
        type: "Skill 1",
        name: "Dauntless Strike",
        description:
          "Un coup de lance sur une zone qui blesse et étourdit brièvement, plus longtemps les ennemis touchés par l'extrémité.",
      },
      {
        type: "Skill 2",
        name: "Vengeance",
        description:
          "Fonce sur un ennemi sans pouvoir être interrompu. Sur une cible marquée : double dégâts, accélération, soin, et recharge immédiate.",
      },
      {
        type: "Ultimate",
        name: "Final Slash",
        description:
          "Chaque niveau raccourcit l'intervalle de son œil démoniaque. Lancé, fend la zone devant lui, repousse les ennemis jusqu'au bord du coup et révèle leur position ; seule une suppression l'interrompt.",
      },
    ],
    strengths: [
      "Une compétence 2 qui se recharge aussitôt et le soigne sur une cible marquée",
      "Un ultime qui repousse les ennemis et ne cède qu'à une suppression",
      "À l'aise face à X.Borg, Cici et Zhuxin selon les mesures",
    ],
    weaknesses: [
      "Parmi les taux de victoire mesurés les plus faibles, au plus bas en Légende et en Mythique",
      "Rendement mesuré en baisse après la quatorzième minute",
      "En difficulté face à Zhask, Lukas et Argus selon les mesures",
    ],
    strongAgainst: ["x-borg", "cici", "zhuxin", "natan", "kimmy"],
    weakAgainst: ["zhask", "lukas", "argus", "phoveus", "jawhead"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane : Sea Halberd apporte attaque et vitesse d'attaque et réduit les soins et boucliers de la cible, Sky Piercer attaque, vitesse et une exécution des héros tombés très bas, et Malefic Roar une forte pénétration physique. Il est associé à l'emblème de combattant, au talent Impure Rage et au sort Petrify.",
        items: ["Sea Halberd", "Sky Piercer", "Malefic Roar"],
        emblem: "Emblème de combattant",
        talent: "Impure Rage",
        spell: "Petrify",
      },
      {
        name: "EXP lane assassin",
        context:
          "Les mêmes objets avec l'emblème d'assassin et le talent Lethal Ignition : presque aussi joué, le plus joué en Gloire mythique, pour un taux de victoire mesuré plus élevé.",
        items: ["Sea Halberd", "Sky Piercer", "Malefic Roar"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Petrify",
      },
    ],
  },
  {
    slug: "roger",
    summary:
      "Combattant de jungle qui passe de l'humain au loup : humain, il entame les PV de ses cibles à distance ; loup, il achève celles qui en ont perdu.",
    analysis:
      "Roger change de forme à volonté. Humain, ses attaques infligent des dégâts supplémentaires selon les PV actuels de la cible ; loup, selon ses PV perdus. Sa compétence 1 tire deux coups : un filet qui ralentit fortement la cible, puis une balle qui réduit sa défense physique. Sa compétence 2 lui donne quelques secondes de vitesse de déplacement et de vitesse d'attaque. L'ultime le fait bondir en se transformant en loup, blesse et ralentit très fortement les ennemis touchés ; sous forme de loup, il gagne des défenses et de la vitesse de déplacement.\n\n" +
      "Ses chiffres mesurés dépendent fortement du rang : au-dessus de la moyenne en Épique, son taux de victoire baisse à chaque rang jusqu'à être parmi les plus bas en Gloire mythique. Il est l'un des héros les moins joués et n'est presque jamais banni. Il est faible dans les parties de moins de douze minutes, un peu au-dessus de la moyenne entre la douzième et la dix-huitième. Le patch 1.9.47 a refondu son passif pour équilibrer ses deux formes : l'humain pour entamer les PV, le loup pour achever. Les mesures le placent en difficulté face à Leomord, Yve, Zhuxin, Khaleed et Khufra, et à l'aise face à Harley, Gusion, Silvanna, Yin et Saber ; ses meilleurs partenaires mesurés sont des tireurs : Ixia, Layla et Lesley.",
    skills: [
      {
        type: "Passive",
        name: "Full Moon Curse",
        description:
          "Change librement de forme. Humain, ses attaques infligent des dégâts supplémentaires selon les PV actuels de la cible ; loup, selon ses PV perdus. Plafonnés sur les monstres.",
      },
      {
        type: "Skill 1",
        name: "Open Fire",
        description:
          "Deux tirs rapides : un filet qui ralentit fortement la cible, puis une balle qui réduit sa défense physique.",
      },
      {
        type: "Skill 2",
        name: "Hunter's Steps",
        description: "Quelques secondes de vitesse de déplacement et de vitesse d'attaque.",
      },
      {
        type: "Ultimate",
        name: "Wolf Transformation",
        description:
          "Bondit dans la direction visée en se transformant en loup, blesse et ralentit très fortement les ennemis touchés. Sous forme de loup, gagne des défenses et de la vitesse de déplacement.",
      },
    ],
    strengths: [
      "Des dégâts selon les PV actuels en humain, selon les PV perdus en loup",
      "Deux ralentissements forts, sur la compétence 1 et l'ultime",
      "Au-dessus de la moyenne en Épique",
      "À l'aise face à Harley, Gusion et Silvanna selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré parmi les plus bas en Gloire mythique",
      "Faible dans les parties de moins de douze minutes",
      "En difficulté face à Leomord, Yve et Zhuxin selon les mesures",
    ],
    strongAgainst: ["harley", "gusion", "silvanna", "yin", "saber"],
    weakAgainst: ["leomord", "yve", "zhuxin", "khaleed", "khufra"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Windtalker apporte vitesse d'attaque, coups critiques et une attaque périodique qui touche jusqu'à trois ennemis, Sky Piercer attaque, vitesse et une exécution des héros tombés très bas, et Rose Gold Meteor du vol de vie et un bouclier quand ses PV tombent bas. Il est associé à l'emblème d'assassin, au talent Killing Spree et au sort Retribution.",
        items: ["Windtalker", "Sky Piercer", "Rose Gold Meteor"],
        emblem: "Emblème d'assassin",
        talent: "Killing Spree",
        spell: "Retribution",
      },
      {
        name: "Jungle critique",
        context:
          "Windtalker, Haas' Claws et Berserker's Fury, tout en coups critiques : moins joué, pour un taux de victoire mesuré un peu plus élevé.",
        items: ["Windtalker", "Haas' Claws", "Berserker's Fury"],
        emblem: "Emblème d'assassin",
        talent: "Killing Spree",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "cici",
    summary:
      "Combattante d'EXP lane qui harcèle au yo-yo tout en se déplaçant, rebondit d'unité en unité et attache deux héros ennemis l'un à l'autre.",
    analysis:
      "Cici blesse en mouvement : ses dégâts lui donnent des charges de Delight, jusqu'à dix, qui augmentent sa vitesse de déplacement et son vol de vie sur les compétences, deux fois plus à dix charges. Sa compétence 1 lance son yo-yo sur l'ennemi le plus proche, en priorité un héros, qu'il frappe jusqu'à dix fois en trois secondes et demie selon ses PV maximum, pendant qu'elle se déplace et lance ses autres compétences ; sans ennemi à portée, il frappe les tourelles. Sa compétence 2 la fait bondir vers une zone, et rebondir une seconde fois si elle atterrit sur une unité ; le premier bond blesse l'ennemi sur lequel elle atterrit. L'ultime relie le héros ennemi visé à un autre héros proche, les ralentit et les attire l'un vers l'autre pendant quatre secondes, pendant lesquelles sa compétence 1 frappe les deux à la fois.\n\n" +
      "Son taux de victoire mesuré est sous la moyenne, proche de la moyenne seulement en Légende et en Mythique, et sa sélection baisse sur les trente derniers jours. Elle est plus faible tôt et se rapproche de la moyenne à mesure que la partie s'allonge. Le patch 2.2.16 l'a renforcée : dégâts de sa compétence 1 selon les PV plus élevés et vol de vie par charge de Delight augmenté. Les mesures la placent nettement à l'aise face à Thamuz et Balmond, puis face à Alice, Belerick et Hylos, et en difficulté face à Aamon, Estes, X.Borg, Arlott et Zilong ; ses meilleurs partenaires mesurés sont Alice et Sun.",
    skills: [
      {
        type: "Passive",
        name: "Performer's Delight",
        description:
          "Ses dégâts lui donnent des charges de Delight, jusqu'à dix, qui augmentent sa vitesse de déplacement et son vol de vie sur les compétences, deux fois plus à dix charges.",
      },
      {
        type: "Skill 1",
        name: "Yo-Yo Blitz",
        description:
          "Le yo-yo frappe l'ennemi le plus proche, en priorité un héros, jusqu'à dix fois selon ses PV maximum, pendant que Cici se déplace et lance ses autres compétences. Sans ennemi à portée, il frappe les tourelles.",
      },
      {
        type: "Skill 2",
        name: "Buoyant Bounce",
        description:
          "Bondit vers une zone ; si elle atterrit sur une unité, peut rebondir une seconde fois. Le premier bond blesse l'ennemi sur lequel elle atterrit.",
      },
      {
        type: "Ultimate",
        name: "Curtain Call",
        description:
          "Relie le héros ennemi visé à un autre héros proche, les ralentit et les attire l'un vers l'autre pendant quatre secondes ; le yo-yo de sa compétence 1 frappe alors les deux.",
      },
    ],
    strengths: [
      "Un yo-yo qui frappe pendant qu'elle se déplace",
      "Un ultime qui attache deux héros ennemis",
      "Renforcée au patch 2.2.16",
      "Nettement à l'aise face à Thamuz et Balmond selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne",
      "Plus faible dans les parties courtes",
      "En difficulté face à Aamon, Estes et X.Borg selon les mesures",
    ],
    strongAgainst: ["thamuz", "balmond", "alice", "belerick", "hylos"],
    weakAgainst: ["aamon", "estes", "x-borg", "arlott", "zilong"],
    builds: [
      {
        name: "EXP lane",
        context:
          "De loin le build le plus joué en EXP lane : War Axe cumule de l'attaque en combat avec PV et vol de vie hybride, Brute Force Breastplate apporte PV, résistances et de l'attaque cumulée en combat, et Hunter Strike de l'attaque et une accélération après cinq coups sur la même cible. Il est associé à l'emblème de combattant, au talent Brave Smite et au sort Vengeance.",
        items: ["War Axe", "Brute Force Breastplate", "Hunter Strike"],
        emblem: "Emblème de combattant",
        talent: "Brave Smite",
        spell: "Vengeance",
      },
    ],
  },
  {
    slug: "balmond",
    summary:
      "Combattant de jungle qui charge, tournoie en grignotant l'armure des ennemis et les achève d'un coup de hache en dégâts bruts, d'autant plus forts qu'ils ont perdu de PV.",
    analysis:
      "Balmond se soigne en éliminant : il récupère une part de ses PV maximum à chaque sbire ou monstre tué, et le double à chaque élimination ou assistance sur un héros. Sa compétence 1 le fait charger en blessant les ennemis sur son passage ; elle s'arrête sur le premier héros touché, qu'elle repousse et ralentit. Sa compétence 2 l'accélère et le fait tournoyer trois secondes ; chaque coup blesse selon ses PV maximum et réduit la défense physique de la cible, jusqu'à huit fois. L'ultime frappe d'un coup en dégâts bruts, augmentés d'une part des PV perdus de la cible ; seule une suppression peut l'interrompre.\n\n" +
      "Ses chiffres mesurés sont parmi les plus faibles du jeu, sous la moyenne à chaque rang, au plus bas en Gloire mythique, et quelle que soit la durée de partie, un peu moins faibles après la quatorzième minute. Il est surtout joué aux premiers rangs, sa sélection baissant à chaque rang de l'Épique à la Gloire mythique, et rarement banni. Le patch 2.1.88 a déplacé la réduction de défense physique de sa compétence 1 vers sa compétence 2 et étendu aux assistances le soin de son passif. Les mesures le placent nettement en difficulté face à Cici, Angela et X.Borg, puis face à Valir et Estes, et à l'aise face à Saber, Lukas, Barats, Chip et Phoveus ; ses meilleurs partenaires mesurés sont Angela et Sun.",
    skills: [
      {
        type: "Passive",
        name: "Bloodthirst",
        description:
          "Récupère une part de ses PV maximum à chaque sbire ou monstre tué, et le double à chaque élimination ou assistance sur un héros.",
      },
      {
        type: "Skill 1",
        name: "Soul Lock",
        description:
          "Charge dans la direction visée en blessant les ennemis sur son passage ; s'arrête sur le premier héros touché, qu'elle repousse et ralentit.",
      },
      {
        type: "Skill 2",
        name: "Cyclone Sweep",
        description:
          "Balmond accélère et tournoie trois secondes ; chaque coup blesse selon ses PV maximum et réduit la défense physique de la cible, jusqu'à huit fois.",
      },
      {
        type: "Ultimate",
        name: "Lethal Counter",
        description:
          "Un coup en dégâts bruts, augmentés d'une part des PV perdus de la cible, plafonnés hors héros ; seule une suppression l'interrompt.",
      },
    ],
    strengths: [
      "Un soin à chaque élimination ou assistance",
      "Un ultime en dégâts bruts selon les PV perdus de la cible",
      "Une compétence 2 qui réduit la défense physique des cibles",
      "À l'aise face à Saber et Lukas selon les mesures",
    ],
    weaknesses: [
      "Parmi les taux de victoire mesurés les plus faibles, au plus bas en Gloire mythique",
      "Sous la moyenne quelle que soit la durée de partie",
      "Nettement en difficulté face à Cici, Angela et X.Borg selon les mesures",
    ],
    strongAgainst: ["saber", "lukas", "barats", "chip", "phoveus"],
    weakAgainst: ["cici", "angela", "x-borg", "valir", "estes"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Cursed Helmet apporte beaucoup de PV et brûle les ennemis proches, davantage les monstres et les sbires, War Axe cumule de l'attaque en combat avec PV et vol de vie hybride, et Queen's Wings réduit les dégâts subis et les recharges quand ses PV baissent. Il est associé à l'emblème de tank, au talent Killing Spree et au sort Retribution.",
        items: ["Cursed Helmet", "War Axe", "Queen's Wings"],
        emblem: "Emblème de tank",
        talent: "Killing Spree",
        spell: "Retribution",
      },
      {
        name: "EXP lane",
        context:
          "Cursed Helmet, Chastise Pauldron et Oracle, avec le talent Concussive Blast et Flicker : le plus joué en EXP lane, pour un taux de victoire mesuré plus faible que celui de la jungle.",
        items: ["Cursed Helmet", "Chastise Pauldron", "Oracle"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "fredrinn",
    summary:
      "Combattant-tank de jungle qui stocke les dégâts subis et les reconvertit en PV en frappant, et qui provoque les ennemis proches avec son ultime.",
    analysis:
      "Fredrinn encaisse pour se soigner : il stocke les dégâts qu'il subit sous forme d'énergie cristalline, qui décroît après cinq secondes, et la reconvertit en PV à hauteur d'une part des dégâts qu'il inflige. Chaque compétence qui touche un ennemi autre qu'un sbire lui donne un point de combo, jusqu'à quatre, que consomment ses ultimes. Sa compétence 1 frappe en ligne, blesse et ralentit, et allonge la portée de sa prochaine attaque de base ; elle inflige bien plus de dégâts aux cibles qui ne sont pas des héros. Sa compétence 2 le fait foncer sur le premier ennemi touché, et sa prochaine attaque de base projette la cible en l'air. Son ultime Energy Eruption, pour un point de combo, blesse et provoque les ennemis proches et, s'il touche, réduit fortement les recharges de ses deux compétences.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne, parmi les vingt-cinq meilleurs en Gloire mythique, mais seulement dans la moyenne en Mythique ; il est plus joué à mesure que le rang monte, et sa sélection augmente sur les trente derniers jours. Il est faible dans les parties de moins de douze minutes, au plus haut entre la quatorzième et la seizième, puis reste au-dessus de la moyenne. Le patch 2.1.90 a ralenti son nettoyage de la jungle et réduit ses PV de base. Les mesures le placent nettement en difficulté face à Valir, puis face à Gord, Diggie, Ixia et Alpha, et à l'aise face à Gloo, Hayabusa, Alucard, Joy et Lunox ; ses meilleurs partenaires mesurés sont Diggie, Angela et Granger.",
    skills: [
      {
        type: "Passive",
        name: "Crystalline Armor",
        description:
          "Stocke les dégâts subis en énergie cristalline, qui décroît après cinq secondes, et la reconvertit en PV selon les dégâts qu'il inflige. Chaque compétence qui touche un ennemi autre qu'un sbire donne un point de combo, jusqu'à quatre.",
      },
      {
        type: "Skill 1",
        name: "Piercing Strike",
        description:
          "Un coup d'épée en ligne qui blesse et ralentit, et allonge la portée de sa prochaine attaque de base. Bien plus de dégâts aux cibles qui ne sont pas des héros.",
      },
      {
        type: "Skill 2",
        name: "Brave Assault",
        description:
          "Fonce sur le premier ennemi touché, hors sbires ; sa prochaine attaque de base projette la cible en l'air.",
      },
      {
        type: "Ultimate",
        name: "Energy Eruption",
        description:
          "Pour un point de combo, blesse et provoque les ennemis proches ; s'il touche, réduit fortement les recharges de ses compétences 1 et 2.",
      },
    ],
    strengths: [
      "Des dégâts subis reconvertis en PV",
      "Un ultime qui provoque les ennemis proches",
      "Parmi les vingt-cinq meilleurs taux de victoire mesurés en Gloire mythique",
      "À l'aise face à Gloo, Hayabusa et Alucard selon les mesures",
    ],
    weaknesses: [
      "Faible dans les parties de moins de douze minutes",
      "Seulement dans la moyenne en Mythique",
      "Nettement en difficulté face à Valir selon les mesures",
    ],
    strongAgainst: ["gloo", "hayabusa", "alucard", "joy", "lunox"],
    weakAgainst: ["valir", "gord", "diggie", "ixia", "alpha"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle : Brute Force Breastplate apporte PV, résistances, réduction de recharge et de l'attaque cumulée en combat, Oracle renforce les soins et boucliers reçus, et Queen's Wings réduit les dégâts subis et les recharges quand ses PV baissent. Il est associé à l'emblème de soutien, au talent Impure Rage et au sort Retribution.",
        items: ["Brute Force Breastplate", "Oracle", "Queen's Wings"],
        emblem: "Emblème de soutien",
        talent: "Impure Rage",
        spell: "Retribution",
      },
      {
        name: "Jungle Chastise Pauldron",
        context:
          "Chastise Pauldron à la place de Queen's Wings, qui réduit la vitesse d'attaque de ceux qui le frappent : moins joué, pour un taux de victoire mesuré équivalent.",
        items: ["Brute Force Breastplate", "Oracle", "Chastise Pauldron"],
        emblem: "Emblème de soutien",
        talent: "Impure Rage",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "ruby",
    summary:
      "Combattante d'EXP lane qui regroupe et étourdit les ennemis à coups de faux, et dont les compétences la soignent d'autant plus qu'elle a perdu de PV.",
    analysis:
      "Ruby se soigne avec ses compétences : elles lui rendent une part de leurs dégâts, d'autant plus qu'elle a perdu de PV, alors que ses attaques de base n'ont aucun vol de vie. Après chaque compétence, elle peut faire un bond et gagne des défenses, cumulables trois fois. Sa compétence 1 frappe de sa faux puis envoie dans la même direction une onde qui ralentit les ennemis touchés. Sa compétence 2 fait tournoyer la faux deux fois autour d'elle ; chaque tour étourdit un instant les ennemis proches et les attire lentement vers elle. L'ultime balaie la direction visée, attire les ennemis touchés vers elle et les étourdit un instant.\n\n" +
      "Son taux de victoire mesuré est un peu sous la moyenne et dépend fortement de la durée de partie : élevé avant la douzième minute, il baisse ensuite et passe sous la moyenne après la seizième. Elle est peu jouée et rarement bannie. Le patch 2.1.88 a augmenté ses dégâts, dont ceux de l'ultime au prix d'une recharge plus longue, et réduit son vol de vie quand elle a beaucoup de PV, en le gardant intact quand elle en a peu. Les mesures la placent à l'aise face à Gloo et Sun, puis face à Argus, Karina et Lunox, et en difficulté face à X.Borg, Phoveus, Aulus, Lolita et Diggie ; ses meilleurs partenaires mesurés sont Bane et Faramis.",
    skills: [
      {
        type: "Passive",
        name: "Let's Dance!",
        description:
          "Ses compétences lui rendent une part de leurs dégâts, d'autant plus qu'elle a perdu de PV ; ses attaques de base n'ont aucun vol de vie. Après chaque compétence, elle peut bondir et gagne des défenses, cumulables trois fois.",
      },
      {
        type: "Skill 1",
        name: "Be Good!",
        description: "Un coup de faux, puis une onde dans la même direction qui blesse et ralentit les ennemis touchés.",
      },
      {
        type: "Skill 2",
        name: "Don't Run, Wolf King!",
        description:
          "Deux tours de faux autour d'elle ; chacun blesse, étourdit un instant les ennemis proches et les attire lentement vers elle.",
      },
      {
        type: "Ultimate",
        name: "I'm Offended!",
        description: "Un balayage dans la direction visée qui blesse, attire les ennemis touchés vers elle et les étourdit un instant.",
      },
    ],
    strengths: [
      "Un vol de vie sur les compétences qui grandit à mesure qu'elle perd des PV",
      "Deux compétences qui étourdissent et regroupent les ennemis",
      "Taux de victoire mesuré élevé dans les parties de moins de douze minutes",
      "À l'aise face à Gloo et Sun selon les mesures",
    ],
    weaknesses: [
      "Aucun vol de vie sur ses attaques de base",
      "Sous la moyenne après la seizième minute",
      "En difficulté face à X.Borg et Phoveus selon les mesures",
    ],
    strongAgainst: ["gloo", "sun", "argus", "karina", "lunox"],
    weakAgainst: ["x-borg", "phoveus", "aulus", "lolita", "diggie"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane : War Axe cumule de l'attaque en combat avec PV et vol de vie hybride, Queen's Wings apporte PV et vol de vie sur les compétences et réduit les dégâts subis quand ses PV baissent, et Oracle renforce les soins et boucliers reçus. Il est associé à l'emblème de combattant, au talent Brave Smite et au sort Flicker.",
        items: ["War Axe", "Queen's Wings", "Oracle"],
        emblem: "Emblème de combattant",
        talent: "Brave Smite",
        spell: "Flicker",
      },
      {
        name: "EXP lane Endless Battle",
        context:
          "Endless Battle à la place d'Oracle, pour des dégâts bruts et un soin sur l'attaque qui suit une compétence : moins joué, pour un taux de victoire mesuré plus élevé.",
        items: ["War Axe", "Queen's Wings", "Endless Battle"],
        emblem: "Emblème de combattant",
        talent: "Brave Smite",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "phoveus",
    summary:
      "Combattant d'EXP lane qui punit la mobilité : chaque téléportation, ruée ou déplacement forcé d'un héros ennemi proche raccourcit ses recharges, et son ultime bondit sur les héros marqués.",
    analysis:
      "Phoveus guette les déplacements adverses : sa prochaine attaque de base le fait charger l'ennemi, le repousse, inflige des dégâts magiques selon les PV maximum de l'ennemi, et Phoveus gagne un bouclier ; chaque fois qu'un héros ennemi proche se téléporte, fonce ou est déplacé, la recharge de cette attaque baisse nettement, et celles de ses autres compétences un peu. Sa compétence 1 frappe le sol et ralentit fortement les ennemis un instant ; si elle touche, la suivante laisse un Astaros Eye qui implose après un court délai. Sa compétence 2 projette en l'air et entraîne les ennemis dans la direction visée. L'ultime fait poser une marque par son attaque renforcée, l'Astaros Eye et sa compétence 2 ; lancé, il bondit sur un héros marqué proche, blesse la zone selon les PV maximum de la cible et Phoveus récupère une part de ses PV perdus, beaucoup moins s'il touche plusieurs ennemis.\n\n" +
      "Son taux de victoire mesuré est sous la moyenne à partir de la Légende, pour un taux de sélection parmi les plus bas du jeu. Il est très faible dans les parties de moins de douze minutes, dans la moyenne entre la quatorzième et la seizième, puis de nouveau sous la moyenne. Le patch 2.1.61 a rendu son passif plus fort en fin de partie, avec des dégâts et un bouclier qui augmentent avec le niveau, et le patch 2.1.88 a réduit ses attributs de base pour affaiblir son début de partie. Les mesures le placent très nettement à l'aise face à Wanwan, puis face à Harith, Freya, Valentina et Benedetta, et en difficulté face à X.Borg, Minsitthar, Alice, Alpha et Esmeralda ; ses meilleurs partenaires mesurés sont Bane et Lukas.",
    skills: [
      {
        type: "Passive",
        name: "Demonic Force",
        description:
          "Sa prochaine attaque de base le fait charger l'ennemi, le repousse, inflige des dégâts magiques selon les PV maximum de l'ennemi, et Phoveus gagne un bouclier. Quand un héros ennemi proche se téléporte, fonce ou est déplacé, cette recharge baisse nettement, et celles de ses autres compétences un peu.",
      },
      {
        type: "Skill 1",
        name: "Demonic Impact",
        description:
          "Frappe le sol et ralentit fortement les ennemis un instant. Si elle touche, la suivante laisse un Astaros Eye qui implose après un court délai.",
      },
      {
        type: "Skill 2",
        name: "Dark Wave",
        description: "Projette en l'air les ennemis dans la direction visée, les entraîne et leur inflige des dégâts magiques.",
      },
      {
        type: "Ultimate",
        name: "Infernal Pursuit",
        description:
          "Passif : son attaque renforcée, l'Astaros Eye et sa compétence 2 marquent les héros touchés. Actif : bondit sur un héros marqué proche, blesse la zone selon les PV maximum de la cible et Phoveus récupère une part de ses PV perdus, beaucoup moins s'il touche plusieurs ennemis.",
      },
    ],
    strengths: [
      "Des recharges réduites par la mobilité des héros ennemis proches",
      "Une compétence 2 qui projette en l'air",
      "Un ultime qui le soigne selon ses PV perdus",
      "Très nettement à l'aise face à Wanwan selon les mesures",
    ],
    weaknesses: [
      "Très faible dans les parties de moins de douze minutes",
      "Parmi les taux de sélection les plus bas",
      "En difficulté face à X.Borg, Minsitthar et Alice selon les mesures",
    ],
    strongAgainst: ["wanwan", "harith", "freya", "valentina", "benedetta"],
    weakAgainst: ["x-borg", "minsitthar", "alice", "alpha", "esmeralda"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane : War Axe cumule de l'attaque en combat avec PV et vol de vie hybride, Oracle renforce les soins et boucliers reçus, dont ceux de son passif et de son ultime, et Queen's Wings réduit les dégâts subis quand ses PV baissent. Il est associé à l'emblème de combattant, au talent Brave Smite et au sort Vengeance.",
        items: ["War Axe", "Oracle", "Queen's Wings"],
        emblem: "Emblème de combattant",
        talent: "Brave Smite",
        spell: "Vengeance",
      },
      {
        name: "EXP lane tank",
        context:
          "Thunder Belt, Dominance Ice et Antique Cuirass avec l'emblème de tank, tout en résistances : un peu moins joué, pour un taux de victoire mesuré proche.",
        items: ["Thunder Belt", "Dominance Ice", "Antique Cuirass"],
        emblem: "Emblème de tank",
        talent: "Brave Smite",
        spell: "Vengeance",
      },
    ],
  },
  {
    slug: "sora",
    summary:
      "Combattant d'EXP lane qui choisit sa voie à chaque ultime : Thunder pour frapper comme un assassin, Torrent pour encaisser comme un tank, avec un taux de victoire qui baisse à mesure que la partie s'allonge.",
    analysis:
      "Sora se décide à chaque ultime. Balayé vers la gauche, il passe dix secondes en Thunder : un bref gain de vitesse de déplacement, il devient inciblable et la foudre frappe trois fois les ennemis proches. Balayé vers la droite, il passe dix secondes en Torrent : insensible aux contrôles, il attire après un court délai les ennemis proches et les blesse selon ses PV max. Son passif donne son sens à ce choix : en Thunder, il convertit une part de ses PV max en attaque physique, en Torrent une part de son attaque physique en PV max, et infliger des dégâts aux héros ou aux unités invoquées lui donne des charges de Cloudstep ; à cinq, il débloque son True Art. Sa compétence 1 frappe deux fois puis le projette en avant, avec un dash possible après les coups. Sa compétence 2 le fait bondir ; s'il touche un héros ennemi ou va au bout de sa portée, il frappe le sol, inflige des dégâts supplémentaires et ralentit brièvement les ennemis, et chaque coup réussi réduit la recharge.\n\n" +
      "Ses chiffres mesurés sont un peu sous la moyenne à chaque rang, jusqu'à figurer parmi les plus faibles en Épique, alors qu'il est assez souvent banni. Tout dépend de la durée de partie : nettement au-dessus de la moyenne avant la douzième minute, encore au-dessus jusqu'à la quatorzième, il décline ensuite à chaque tranche et passe nettement sous la moyenne après la seizième. Les développeurs l'ont jugé très dangereux en duel dès le niveau 4 : le patch 2.1.47 a allongé la recharge de l'ultime en Torrent, puis le 2.1.67 celle de l'ultime en Thunder, en réduisant aussi les dégâts de sa compétence 2. Son build le plus joué, de loin, mise sur Queen's Wings, Oracle et Dominance Ice ; la variante avec Chastise Pauldron, bien moins jouée, a le meilleur taux de victoire mesuré. Les mesures le placent à l'aise face à Estes, Popol and Kupa, Rafaela, Karina et Guinevere, et en difficulté face à Phoveus, Khufra, Melissa, Alice et Martis ; ses meilleurs partenaires mesurés sont Bane et Floryn.",
    skills: [
      {
        type: "Passive",
        name: "Mystic Surge",
        description:
          "L'ultime le fait passer en Thunder ou en Torrent. Thunder convertit une part de ses PV max en attaque physique, Torrent une part de son attaque physique en PV max ; infliger des dégâts aux héros ou aux unités invoquées donne des charges de Cloudstep, et à cinq il débloque son True Art.",
      },
      {
        type: "Skill 1",
        name: "Sundering Strike",
        description: "Frappe deux fois puis se projette en avant, et peut effectuer un dash après les coups.",
      },
      {
        type: "Skill 2",
        name: "Windstride",
        description:
          "Bondit vers l'avant ; s'il touche un héros ennemi ou atteint sa portée maximale, il frappe le sol, inflige des dégâts supplémentaires selon ses PV max et ralentit brièvement les ennemis. Chaque coup réussi réduit la recharge.",
      },
      {
        type: "Ultimate",
        name: "Shifting Skies",
        description:
          "Vers la gauche, Thunder pendant dix secondes : un bref gain de vitesse, Sora devient inciblable et la foudre frappe trois fois les ennemis proches. Vers la droite, Torrent pendant dix secondes : insensible aux contrôles, il attire les ennemis proches après un court délai et les blesse.",
      },
    ],
    strengths: [
      "Deux styles au choix à chaque ultime : inciblable en Thunder, insensible aux contrôles en Torrent",
      "Taux de victoire mesuré nettement au-dessus de la moyenne avant la douzième minute",
      "Une compétence 2 dont la recharge baisse à chaque coup réussi",
      "À l'aise face à Estes, Popol and Kupa et Rafaela selon les mesures",
    ],
    weaknesses: [
      "Nettement sous la moyenne après la seizième minute",
      "Taux de victoire mesuré parmi les plus bas en Épique",
      "Un ultime plus long à recharger depuis les patchs 2.1.47 et 2.1.67",
      "En difficulté face à Phoveus, Khufra et Melissa selon les mesures",
    ],
    strongAgainst: ["estes", "popol-and-kupa", "rafaela", "karina", "guinevere"],
    weakAgainst: ["phoveus", "khufra", "melissa", "alice", "martis"],
    builds: [
      {
        name: "EXP lane",
        context:
          "De loin le build le plus joué en EXP lane, à chaque rang : Queen's Wings apporte PV, attaque, réduction de recharge et vol de sort, avec une réduction des dégâts quand ses PV tombent bas, Oracle des PV et des résistances, et Dominance Ice des résistances et une réduction des soins et boucliers des ennemis proches. Il est associé à l'emblème de combattant, au talent Concussive Blast et au sort Flicker.",
        items: ["Queen's Wings", "Oracle", "Dominance Ice"],
        emblem: "Emblème de combattant",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
      {
        name: "EXP lane, Chastise Pauldron",
        context:
          "Chastise Pauldron à la place de Dominance Ice, contre les attaques de base : bien moins joué, mais le meilleur taux de victoire mesuré de ses builds courants, tous rangs confondus comme en Gloire mythique.",
        items: ["Queen's Wings", "Oracle", "Chastise Pauldron"],
        emblem: "Emblème de combattant",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "yin",
    summary:
      "Combattant de jungle qui isole sa cible : son ultime l'enferme avec un héros ennemi dans un domaine où il devient Lieh, et une élimination le fait ressortir avec des PV rendus et ses compétences rechargées.",
    analysis:
      "Yin est fait pour se battre seul : sans héros allié à moins de quatre unités, son passif augmente ses dégâts et lui donne du vol de sort. Sa compétence 1 l'accélère et renforce sa prochaine attaque de base ; si elle touche, il lance un coup de poing chargé qui blesse les ennemis sur sa trajectoire, et la recharge de la compétence baisse quand ce coup part. Sa compétence 2 le fait foncer en laissant un anneau doré qui le rattrape une seconde plus tard, blesse et étourdit les ennemis traversés ; toucher un héros lui donne de la réduction de dégâts pendant quatre secondes. L'ultime, après un court délai, attire un héros ennemi dans un domaine pour huit secondes au plus et change Yin en Lieh, plus résistant et aux compétences renforcées ; dans le domaine, aucun autre héros ne peut les atteindre. Si Lieh tue sa cible, il récupère une part de ses PV max, sort du domaine avec ses compétences rechargées et se bat encore huit secondes ; si la cible n'est pas attirée, l'ultime ne repart que trois secondes en recharge.\n\n" +
      "Ses chiffres mesurés sont proches de la moyenne, un peu en dessous à la plupart des rangs. Il est surtout joué et banni en Épique et en Légende, bien moins en Gloire mythique, et son taux de victoire varie peu avec la durée de partie, légèrement meilleur après la seizième minute. Le patch 2.1.88 a rapproché Lieh d'un combattant : sous cette forme, sa compétence 1 se recharge en une seconde et demie, et les contrôles, sauf la suppression, n'interrompent plus le lancement de l'ultime, même si Lieh reste contrôlé en entrant dans le domaine. Son build de jungle, de loin le plus joué, associe Hunter Strike, Sea Halberd et War Axe ; en EXP lane, il a des builds mesurés de l'Épique à la Gloire mythique, mais pas tous rangs confondus. Les mesures le placent nettement en difficulté face à Wanwan, puis face à Esmeralda, Khaleed, Hilda et Uranus, et à l'aise face à Minsitthar, Diggie, Floryn, Ixia et Estes ; ses meilleurs partenaires mesurés sont Hilda et Sun.",
    skills: [
      {
        type: "Passive",
        name: "Leave It to Me",
        description:
          "Sans héros allié à moins de quatre unités, ses dégâts augmentent et il gagne du vol de sort.",
      },
      {
        type: "Skill 1",
        name: "Charged Punch",
        description:
          "Yin s'accélère et renforce sa prochaine attaque de base ; si elle touche, il lance un coup de poing chargé qui blesse les ennemis sur sa trajectoire, et la recharge de la compétence baisse.",
      },
      {
        type: "Skill 2",
        name: "Instant Blast",
        description:
          "Fonce en laissant un anneau doré qui le rattrape une seconde plus tard, blesse et étourdit les ennemis traversés. Toucher un héros lui donne de la réduction de dégâts pendant quatre secondes.",
      },
      {
        type: "Ultimate",
        name: "My Turn",
        description:
          "Attire un héros ennemi dans un domaine pour huit secondes au plus, où aucun autre héros ne peut intervenir, et change Yin en Lieh, plus résistant et aux compétences renforcées. S'il tue la cible, Lieh récupère une part de ses PV max et ressort avec ses compétences rechargées.",
      },
    ],
    strengths: [
      "Dégâts accrus et vol de sort quand aucun allié n'est proche",
      "Un ultime qui isole un héros ennemi, hors d'atteinte de ses alliés",
      "Des PV rendus et des compétences rechargées après une élimination dans le domaine",
      "À l'aise face à Minsitthar, Diggie et Floryn selon les mesures",
    ],
    weaknesses: [
      "Nettement en difficulté face à Wanwan selon les mesures",
      "Un ultime sans effet si la cible n'est pas attirée",
      "Peu joué en Gloire mythique",
    ],
    strongAgainst: ["minsitthar", "diggie", "floryn", "ixia", "estes"],
    weakAgainst: ["wanwan", "esmeralda", "khaleed", "hilda", "uranus"],
    builds: [
      {
        name: "Jungle",
        context:
          "De loin le build le plus joué en jungle, à chaque rang : Hunter Strike apporte attaque, pénétration et réduction de recharge, avec un regain de vitesse après cinq coups sur la même cible, Sea Halberd attaque et vitesse d'attaque, et réduit les soins et boucliers des cibles, War Axe des PV, du vol de vie et des dégâts bruts en combat prolongé. Il est associé à l'emblème d'assassin, au talent Impure Rage et au sort Retribution.",
        items: ["Hunter Strike", "Sea Halberd", "War Axe"],
        emblem: "Emblème d'assassin",
        talent: "Impure Rage",
        spell: "Retribution",
      },
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane de la Légende à la Gloire mythique : Blade of the Heptaseas renforce la première attaque de base après quelques secondes hors combat, Malefic Roar ajoute de la pénétration physique et Sea Halberd réduit les soins des cibles. Il est associé à l'emblème d'assassin, au talent Concussive Blast et au sort Petrify.",
        items: ["Blade of the Heptaseas", "Malefic Roar", "Sea Halberd"],
        emblem: "Emblème d'assassin",
        talent: "Concussive Blast",
        spell: "Petrify",
      },
    ],
  },
  {
    slug: "terizla",
    summary:
      "Combattant d'EXP lane lourd et résistant, qui encaisse mieux à mesure qu'il perd des PV et regroupe les ennemis avec son échafaud : très fort en début de partie, sous la moyenne après la seizième minute.",
    analysis:
      "Terizla tient mieux quand il est touché : son passif lui donne de la réduction de dégâts à mesure qu'il perd des PV, plafonnée selon son niveau, et convertit toute vitesse d'attaque supplémentaire en attaque physique, puisqu'il ne peut pas en gagner. Ses compétences ne coûtent rien depuis le patch 2.1.67, qui lui a retiré son mana. Sa compétence 1 envoie une fissure qui blesse le premier ennemi touché, s'enfonce en lui et le ralentit, puis explose en infligeant des dégâts supplémentaires selon les PV qu'il a perdus ; Terizla gagne au passage de la vitesse de déplacement. Sa compétence 2 balaie un cône devant lui, jusqu'à trois fois, le troisième coup frappant bien plus fort, et ralentit les ennemis touchés, un ralentissement qui se cumule. L'ultime le fait sauter sur la zone visée, blesse les ennemis et les projette en l'air, puis fait apparaître un échafaud qui les ralentit et lance des crochets sur les héros ennemis à portée, pour les attirer plusieurs fois en les blessant.\n\n" +
      "Ses chiffres mesurés sont un peu au-dessus de la moyenne, surtout de la Légende à l'Honneur mythique, pour très peu de sélections et presque aucun bannissement. Tout se joue tôt : son taux de victoire est très élevé dans les parties de moins de douze minutes, au-dessus de la moyenne jusqu'à la seizième, puis sous la moyenne. Le patch 1.9.20 avait déjà nettement affaibli son début de partie au profit de sa fin de partie, et le 1.9.47 a réduit l'accélération de sa compétence 1 aux premiers niveaux. Ses trois builds les plus joués partent de War Axe et Queen's Wings, avec Oracle, Blade Armor ou Dominance Ice, et ont tous de très bons taux de victoire mesurés. Les mesures le placent nettement en difficulté face à X.Borg, puis face à Valir, Angela, Xavier et Alpha, et à l'aise face à Argus, Phoveus, Lolita, Tigreal et Ruby ; ses meilleurs partenaires mesurés sont Sun et Angela.",
    skills: [
      {
        type: "Passive",
        name: "Body of Smith",
        description:
          "Gagne de la réduction de dégâts à mesure qu'il perd des PV, plafonnée selon son niveau. Il ne peut pas gagner de vitesse d'attaque supplémentaire : elle est convertie en attaque physique.",
      },
      {
        type: "Skill 1",
        name: "Revenge Strike",
        description:
          "Une fissure qui blesse le premier ennemi touché, s'enfonce en lui et le ralentit, puis explose en dégâts supplémentaires selon les PV perdus de la cible. Terizla gagne de la vitesse de déplacement.",
      },
      {
        type: "Skill 2",
        name: "Execution Strike",
        description:
          "Balaie un cône devant lui, jusqu'à trois fois, le troisième coup frappant bien plus fort ; les ennemis touchés sont ralentis, et le ralentissement se cumule.",
      },
      {
        type: "Ultimate",
        name: "Penalty Zone",
        description:
          "Saute sur la zone visée, blesse les ennemis et les projette en l'air, puis fait apparaître un échafaud qui les ralentit et attire plusieurs fois, à coups de crochet, les héros ennemis à portée.",
      },
    ],
    strengths: [
      "Une réduction de dégâts qui grandit à mesure qu'il perd des PV",
      "Des compétences sans coût depuis le patch 2.1.67",
      "Un ultime qui projette en l'air puis attire plusieurs fois les héros ennemis",
      "Taux de victoire mesuré très élevé dans les parties de moins de douze minutes",
    ],
    weaknesses: [
      "Sous la moyenne après la seizième minute",
      "Ne peut pas gagner de vitesse d'attaque",
      "Nettement en difficulté face à X.Borg selon les mesures",
    ],
    strongAgainst: ["argus", "phoveus", "lolita", "tigreal", "ruby"],
    weakAgainst: ["x-borg", "valir", "angela", "xavier", "alpha"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane tous rangs confondus, de la Mythique à la Gloire mythique : War Axe apporte attaque, PV, vol de vie et des dégâts bruts en combat prolongé, Queen's Wings PV, attaque, vol de sort et une réduction des dégâts quand ses PV tombent bas, et Oracle des PV, des résistances et des soins et boucliers reçus renforcés. Il est associé à l'emblème de combattant, au talent Brave Smite et au sort Flicker.",
        items: ["War Axe", "Queen's Wings", "Oracle"],
        emblem: "Emblème de combattant",
        talent: "Brave Smite",
        spell: "Flicker",
      },
      {
        name: "EXP lane, Dominance Ice",
        context:
          "Dominance Ice à la place d'Oracle, pour des résistances et une réduction des soins et boucliers des ennemis proches : un peu moins joué, mais le meilleur taux de victoire mesuré de ses builds. En Épique et en Légende, la version la plus jouée prend plutôt Blade Armor.",
        items: ["War Axe", "Dominance Ice", "Queen's Wings"],
        emblem: "Emblème de combattant",
        talent: "Brave Smite",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "martis",
    summary:
      "Combattant de jungle qui enchaîne les éliminations : son ultime fond sur un héros ennemi, inflige des dégâts bruts aux cibles sous la moitié de leurs PV et peut être relancé après chaque élimination.",
    analysis:
      "Martis accélère au fil de ses compétences : grâce à son passif, chaque compétence lancée augmente sa vitesse d'attaque pendant quatre secondes, jusqu'à quatre fois, et lui donne de l'attaque supplémentaire au maximum de cumuls. Sa compétence 1 attire les ennemis dans un cône devant lui, les blesse et les ralentit. Sa compétence 2 frappe trois fois dans la direction visée, le premier et le troisième coup repoussant les ennemis, et sa direction peut être changée une fois ; relancée, elle le fait bondir en blessant les ennemis sur son passage et en les projetant en l'air. Pendant cette compétence, il est insensible aux contrôles et subit beaucoup moins de dégâts. L'ultime le projette sur un héros ennemi qu'il blesse lourdement, en dégâts bruts si la cible est sous la moitié de ses PV ; s'il la tue, il peut le relancer dans les dix secondes, avec un fort gain de vitesse, et chaque relance inflige davantage de dégâts.\n\n" +
      "Ses chiffres mesurés sont parmi les plus faibles du jeu : taux de victoire parmi les plus bas à chaque rang, surtout en Légende, alors qu'il est assez joué en Épique. Il reste sous la moyenne quelle que soit la durée de partie, surtout avant la douzième minute. Son build de jungle, de loin le plus joué, associe Sky Piercer, Sea Halberd et War Axe, pour un taux de victoire mesuré à peine au-dessus de la moyenne ; avec Queen's Wings à la place de Sea Halberd, il est bien moins joué en jungle mais nettement plus efficace, et c'est le build le plus joué en EXP lane. Les mesures le placent nettement en difficulté face à X.Borg et Minsitthar, puis face à Marcel, Balmond et Alice, et légèrement à l'aise face à Saber, Moskov, Khufra, Harith et Sora ; ses meilleurs partenaires mesurés sont Angela et Joy.",
    skills: [
      {
        type: "Passive",
        name: "Asura's Wrath",
        description:
          "Chaque compétence lancée augmente sa vitesse d'attaque pendant quatre secondes, jusqu'à quatre fois ; au maximum de cumuls, il gagne de l'attaque supplémentaire selon son niveau.",
      },
      {
        type: "Skill 1",
        name: "Asura Aura",
        description: "Attire les ennemis dans un cône devant lui, les blesse et les ralentit.",
      },
      {
        type: "Skill 2",
        name: "Mortal Coil",
        description:
          "Trois coups dans la direction visée, le premier et le troisième repoussant les ennemis. Relancée, il bondit en blessant et en projetant en l'air les ennemis sur son passage. Insensible aux contrôles et bien moins vulnérable aux dégâts pendant la compétence.",
      },
      {
        type: "Ultimate",
        name: "Decimation",
        description:
          "Fond sur un héros ennemi et le blesse lourdement, en dégâts bruts sous la moitié de ses PV. S'il tue la cible, il peut relancer l'ultime dans les dix secondes, accéléré, avec des dégâts accrus à chaque relance.",
      },
    ],
    strengths: [
      "Un ultime relançable après chaque élimination, en dégâts bruts sous la moitié des PV",
      "Insensible aux contrôles pendant sa compétence 2",
      "Une compétence 1 qui attire et ralentit plusieurs ennemis",
      "Légèrement à l'aise face à Saber et Moskov selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré parmi les plus bas du jeu",
      "Sous la moyenne quelle que soit la durée de partie",
      "Nettement en difficulté face à X.Borg et Minsitthar selon les mesures",
    ],
    strongAgainst: ["saber", "moskov", "khufra", "harith", "sora"],
    weakAgainst: ["x-borg", "minsitthar", "marcel", "balmond", "alice"],
    builds: [
      {
        name: "Jungle",
        context:
          "De loin le build le plus joué en jungle, à chaque rang : Sky Piercer apporte attaque, vitesse et une exécution des héros tombés très bas, Sea Halberd attaque et vitesse d'attaque, et réduit les soins et boucliers des cibles, War Axe des PV, du vol de vie et des dégâts bruts en combat prolongé. Il est associé à l'emblème de combattant, au talent Killing Spree et au sort Retribution.",
        items: ["Sky Piercer", "Sea Halberd", "War Axe"],
        emblem: "Emblème de combattant",
        talent: "Killing Spree",
        spell: "Retribution",
      },
      {
        name: "EXP lane",
        context:
          "Sky Piercer, War Axe et Queen's Wings, avec Flicker : le build le plus joué en EXP lane, pour un taux de victoire mesuré nettement plus élevé. Les mêmes objets forment le deuxième build le plus joué en jungle.",
        items: ["Sky Piercer", "War Axe", "Queen's Wings"],
        emblem: "Emblème de combattant",
        talent: "Killing Spree",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "jawhead",
    summary:
      "Combattant d'EXP lane ou de roam qui projette ses cibles : sa compétence 2 lui donne un bouclier puis lance l'unité la plus proche, ennemie ou alliée, et son ultime fonce sur un héros ennemi en l'étourdissant.",
    analysis:
      "Jawhead affaiblit ce qu'il frappe : chaque fois qu'il blesse un héros ennemi ou un monstre, son passif pose une charge, jusqu'à six, qui augmente tous les dégâts subis par la cible. Sa compétence 1 lance pendant cinq secondes jusqu'à douze missiles sur des ennemis proches choisis au hasard. Sa compétence 2 l'accélère et lui donne un bouclier ; relancée, elle saisit l'unité la plus proche, de préférence un héros, et la lance sur la zone visée, blessant et étourdissant brièvement les ennemis à l'arrivée. Un allié peut être lancé ainsi, sans subir de dégâts. L'ultime le fait foncer sur un héros ennemi, qu'il blesse et étourdit brièvement, en repoussant et blessant autant les ennemis autour ; il est insensible aux contrôles pendant la charge.\n\n" +
      "Ses chiffres mesurés sont faibles : taux de victoire sous la moyenne à chaque rang, parmi les plus bas en Épique, pour peu de sélections et de bannissements. Son taux de victoire varie peu avec la durée de partie, proche de la moyenne seulement entre la quatorzième et la seizième minute. Ses builds sont très dispersés : en EXP lane, le plus joué tous rangs confondus, avec Blade of the Heptaseas, Hunter Strike et Malefic Roar, a un bon taux de victoire mesuré ; en roam, où il est joué avec l'emblème de soutien et des objets défensifs, ses résultats sont dans la moyenne. Les mesures le placent nettement en difficulté face à Sun, puis face à Esmeralda, Lolita, Gloo et Popol and Kupa, et légèrement à l'aise face à Arlott, Nolan, Saber, Granger et Helcurt ; ses meilleurs partenaires mesurés sont Lolita et Sun.",
    skills: [
      {
        type: "Passive",
        name: "Mecha Suppression",
        description:
          "Chaque fois qu'il blesse un héros ennemi ou un monstre, il pose une charge, jusqu'à six, qui augmente tous les dégâts subis par la cible.",
      },
      {
        type: "Skill 1",
        name: "Smart Missiles",
        description: "Lance pendant cinq secondes jusqu'à douze missiles sur des ennemis proches choisis au hasard.",
      },
      {
        type: "Skill 2",
        name: "Ejector",
        description:
          "Jawhead s'accélère et gagne un bouclier. Relancée, elle lance l'unité la plus proche, de préférence un héros, sur la zone visée, et blesse et étourdit brièvement les ennemis à l'arrivée ; un allié lancé ne subit pas de dégâts.",
      },
      {
        type: "Ultimate",
        name: "Unstoppable Force",
        description:
          "Fonce sur un héros ennemi, le blesse et l'étourdit brièvement ; les ennemis autour sont repoussés et subissent les mêmes dégâts. Insensible aux contrôles pendant la charge.",
      },
    ],
    strengths: [
      "Lance un allié comme un ennemi avec sa compétence 2",
      "Un ultime insensible aux contrôles qui étourdit sa cible",
      "Des charges qui augmentent les dégâts de toute l'équipe sur sa cible",
      "Légèrement à l'aise face à Arlott, Nolan et Saber selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Des missiles qui visent des ennemis au hasard",
      "Nettement en difficulté face à Sun selon les mesures",
    ],
    strongAgainst: ["arlott", "nolan", "saber", "granger", "helcurt"],
    weakAgainst: ["sun", "esmeralda", "lolita", "gloo", "popol-and-kupa"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane tous rangs confondus, dans des choix très dispersés : Blade of the Heptaseas renforce et fait ralentir la première attaque de base après quelques secondes hors combat, Hunter Strike apporte attaque, pénétration et réduction de recharge, et Malefic Roar de la pénétration physique. Il est associé à l'emblème d'assassin, au talent Lethal Ignition et au sort Flicker.",
        items: ["Blade of the Heptaseas", "Hunter Strike", "Malefic Roar"],
        emblem: "Emblème d'assassin",
        talent: "Lethal Ignition",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "khaleed",
    summary:
      "Combattant de roam et d'EXP lane qui glisse sur le sable, attire les ennemis en tournoyant et charge sur une tempête qui les étourdit, insensible aux contrôles.",
    analysis:
      "Khaleed avance pour frapper : en se déplaçant, il accumule la puissance du désert, et une fois la jauge pleine, il glisse sur le sable, gagne de la vitesse et sa prochaine attaque de base blesse et ralentit la cible. Sa compétence 1 le fait tournoyer avec son cimeterre pour blesser les ennemis autour de lui et les attirer vers lui ; elle s'enchaîne jusqu'à trois fois de suite, avec moins de dégâts sur les sbires et les creeps. Sa compétence 2 le couvre de sables mouvants : jusqu'à quatre secondes, il récupère des PV selon ceux qu'il a perdus et de la puissance du désert, réduit les dégâts subis, et ralentit les ennemis autour de lui ; les contrôles l'interrompent. L'ultime le fait charger sur une tempête de sable vers la zone visée, insensible aux contrôles, en entraînant les ennemis sur son passage ; à l'arrivée, il frappe le sol, blesse et étourdit les ennemis de la zone, et remplit sa jauge.\n\n" +
      "Son taux de victoire mesuré est au-dessus de la moyenne de l'Épique à l'Honneur mythique, parmi les vingt meilleurs en Mythique, où il monte sur les trente derniers jours, puis juste sous la moyenne en Gloire mythique. Il est parmi les héros les moins joués et les moins bannis. Il est très fort dans les parties courtes, puis baisse à mesure qu'elles s'allongent, sous la moyenne après la dix-huitième minute. Le patch 2.1.88 a réduit les dégâts de sa compétence 1 en début et milieu de partie, et raccourci la recharge de sa compétence 2. Les mesures le placent en difficulté face à Phoveus, Fredrinn, Joy, Lesley et Lunox, et à l'aise face à Yin, Helcurt, Hanabi, Johnson et Zilong ; ses meilleurs partenaires mesurés sont Saber et Silvanna.",
    skills: [
      {
        type: "Passive",
        name: "Sand Walk",
        description:
          "Il accumule la puissance du désert en se déplaçant ; une fois la jauge pleine, il glisse sur le sable, gagne de la vitesse et sa prochaine attaque de base blesse et ralentit la cible.",
      },
      {
        type: "Skill 1",
        name: "Desert Tornado",
        description:
          "Tournoie pour blesser les ennemis autour de lui et les attirer vers lui, jusqu'à trois fois de suite ; moins de dégâts sur les sbires et les creeps.",
      },
      {
        type: "Skill 2",
        name: "Quicksand Guard",
        description:
          "Jusqu'à quatre secondes de sables mouvants : il récupère des PV selon ceux qu'il a perdus, réduit les dégâts subis et ralentit les ennemis autour de lui. Les contrôles l'interrompent.",
      },
      {
        type: "Ultimate",
        name: "Raging Sandstorm",
        description:
          "Charge sur une tempête de sable vers la zone visée, insensible aux contrôles, en entraînant les ennemis sur son passage ; à l'arrivée, il blesse et étourdit les ennemis de la zone et remplit sa jauge de puissance du désert.",
      },
    ],
    strengths: [
      "Parmi les vingt meilleurs taux de victoire mesurés en Mythique",
      "Une compétence 1 qui attire les ennemis, trois fois de suite",
      "Insensible aux contrôles pendant la charge de son ultime",
      "Très fort dans les parties courtes selon les mesures",
    ],
    weaknesses: [
      "Rendement mesuré sous la moyenne après la dix-huitième minute",
      "Une compétence 2 que les contrôles interrompent",
      "En difficulté face à Phoveus, Fredrinn et Joy selon les mesures",
    ],
    strongAgainst: ["yin", "helcurt", "hanabi", "johnson", "zilong"],
    weakAgainst: ["phoveus", "fredrinn", "joy", "lesley", "lunox"],
    builds: [
      {
        name: "Roam",
        context:
          "Le build le plus joué en roam, et le même en EXP lane : Thunder Belt apporte PV, résistances et vitesse, et toutes les quatre secondes des dégâts bruts autour de la cible sur une attaque de base, Dominance Ice des résistances qui montent avec le nombre d'ennemis proches et réduit leurs soins et boucliers, et Chastise Pauldron réduit la vitesse d'attaque de ceux qui le frappent. Il est associé à l'emblème de tank, au talent Concussive Blast et au sort Revitalize.",
        items: ["Thunder Belt", "Dominance Ice", "Chastise Pauldron"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Revitalize",
      },
      {
        name: "Roam Flicker",
        context:
          "Les mêmes objets avec Flicker à la place de Revitalize : presque aussi joué en roam, pour un taux de victoire mesuré un peu plus bas, et c'est la version la plus jouée en EXP lane.",
        items: ["Thunder Belt", "Dominance Ice", "Chastise Pauldron"],
        emblem: "Emblème de tank",
        talent: "Concussive Blast",
        spell: "Flicker",
      },
    ],
  },
  {
    slug: "leomord",
    summary:
      "Combattant de jungle qui fond sur ses cibles à cheval : son ultime appelle Barbiel et lui donne une nouvelle série de compétences et des attaques de zone en mouvement.",
    analysis:
      "Leomord change de jeu une fois en selle. Ses attaques de base et ses compétences remplissent une jauge ; pleine, sa prochaine attaque de base inflige un coup critique et le soigne. Ses attaques de base ne peuvent pas être critiques autrement, et ses chances de coup critique deviennent des dégâts critiques. Sa compétence 1 se canalise en ralentissant les ennemis devant lui, puis il porte un coup d'estoc dont les dégâts montent avec la durée de canalisation, plus forts sur les creeps, sauf la Tortue et le Seigneur, et qui ralentit ; il peut le déclencher plus tôt en relançant la compétence. Sa compétence 2 le fait charger dans une direction en blessant et ralentissant les ennemis sur son passage. L'ultime appelle Barbiel, qui accourt vers lui en repoussant et blessant les ennemis sur son chemin ; s'il le rejoint, Leomord monte en selle pour dix secondes : une nouvelle série de compétences, des attaques de base en mouvement qui touchent une zone, de la vitesse, des résistances, et une jauge qui se remplit bien plus vite.\n\n" +
      "Son taux de victoire mesuré est autour de la moyenne : un peu au-dessus en Épique, en Honneur et en Gloire mythique, un peu en dessous en Légende et en Mythique. Il est peu joué et peu banni, sans grand écart selon la durée de partie. Le patch 2.1.88 a réduit les dégâts de sa compétence 1 sur les creeps, et donc sa vitesse de nettoyage de jungle en début de partie, ainsi que les résistances que lui donne son ultime en milieu et fin de partie. Les mesures le placent en difficulté face à Valir, Melissa, Karrie, Zhuxin et Hanzo, et à l'aise face à Lolita, Saber, Belerick, Roger et Eudora ; son meilleur partenaire mesuré est, nettement, Joy, puis Floryn.",
    skills: [
      {
        type: "Passive",
        name: "The Oath Keeper",
        description:
          "Ses attaques et compétences remplissent une jauge ; pleine, sa prochaine attaque de base inflige un coup critique et le soigne. Ses chances de coup critique deviennent des dégâts critiques ; à cheval, la jauge se remplit bien plus vite.",
      },
      {
        type: "Skill 1",
        name: "Momentum",
        description:
          "Se canalise en ralentissant les ennemis devant lui, puis un coup d'estoc dont les dégâts montent avec la canalisation, plus forts sur les creeps, et qui ralentit. Relancée : frappe aussitôt.",
      },
      {
        type: "Skill 2",
        name: "Decimation Assault",
        description: "Charge dans une direction en blessant et ralentissant les ennemis sur son passage.",
      },
      {
        type: "Ultimate",
        name: "Phantom Steed",
        description:
          "Barbiel accourt vers lui en repoussant et blessant les ennemis sur son chemin ; s'il le rejoint, Leomord monte en selle dix secondes : nouvelles compétences, attaques de base de zone en mouvement, vitesse et résistances.",
      },
    ],
    strengths: [
      "Une nouvelle série de compétences et des attaques de zone en mouvement à cheval",
      "Une attaque critique qui le soigne",
      "Nettement plus fort aux côtés de Joy selon les mesures",
      "À l'aise face à Lolita, Saber et Belerick selon les mesures",
    ],
    weaknesses: [
      "Un ultime qui ne le met en selle que si Barbiel le rejoint",
      "Un nettoyage de jungle ralenti par le patch 2.1.88",
      "Un peu sous la moyenne en Légende et en Mythique",
      "En difficulté face à Valir, Melissa et Karrie selon les mesures",
    ],
    strongAgainst: ["lolita", "saber", "belerick", "roger", "eudora"],
    weakAgainst: ["valir", "melissa", "karrie", "zhuxin", "hanzo"],
    builds: [
      {
        name: "Jungle",
        context:
          "Le build le plus joué en jungle, et de très loin : War Axe accumule de l'attaque physique en combat jusqu'à des dégâts bruts, Brute Force Breastplate apporte PV, défense et vitesse en infligeant des dégâts, et Endless Battle ajoute des dégâts bruts et un soin à l'attaque de base qui suit une compétence. Il est associé à l'emblème d'assassin, au talent Killing Spree et au sort Retribution.",
        items: ["War Axe", "Brute Force Breastplate", "Endless Battle"],
        emblem: "Emblème d'assassin",
        talent: "Killing Spree",
        spell: "Retribution",
      },
    ],
  },
  {
    slug: "lapu-lapu",
    summary:
      "Combattant d'EXP lane aux deux lames qui harcèle au boomerang et se protège d'un bouclier à chaque jauge de bravoure pleine ; son ultime le fait passer en posture d'épée géante.",
    analysis:
      "Lapu-Lapu se renforce en frappant : chaque coup lui donne de la bénédiction de bravoure, moitié moins sur ce qui n'est pas un héros. Une fois la jauge pleine, sa prochaine attaque de base ou sa compétence 1 est renforcée et lui donne un bouclier : l'attaque de base renforcée le fait bondir sur la cible, la compétence 1 renforcée ralentit. Sa compétence 1 lance deux boomerangs qui blessent les ennemis à l'aller et au retour, le second coup sur une même cible étant moins fort. Sa compétence 2 le fait bondir dans une direction en blessant les ennemis sur son passage. L'ultime le fait sauter sur la zone visée en réunissant ses deux lames : il blesse et ralentit les ennemis à l'atterrissage, puis passe dix secondes en posture d'épée géante, avec des résistances, toutes ses compétences renforcées, des attaques de base plus fortes et une jauge de bravoure qui se remplit bien plus vite. L'ultime ne peut pas être interrompu.\n\n" +
      "Son taux de victoire mesuré est sous la moyenne à chaque rang, en baisse en Légende et en Mythique sur les trente derniers jours. Il est peu joué et peu banni. Il est fort dans les parties courtes, au-dessus de la moyenne avant la douzième minute, puis baisse nettement à mesure qu'elles s'allongent. Le patch 2.1.40a a allongé la recharge de son ultime, pour garder la puissance de sa posture tout en la rendant moins fréquente. Les mesures le placent en difficulté face à Esmeralda, Claude, Harith, Zhuxin et Lunox, et à l'aise face à Silvanna, Popol and Kupa, Hanabi, Vale et Argus ; ses meilleurs partenaires mesurés sont Thamuz et Sun.",
    skills: [
      {
        type: "Passive",
        name: "Homeland Defender",
        description:
          "Chaque coup remplit sa jauge de bravoure ; pleine, sa prochaine attaque de base ou sa compétence 1 est renforcée et lui donne un bouclier. L'attaque de base renforcée le fait bondir sur la cible, la compétence 1 renforcée ralentit.",
      },
      {
        type: "Skill 1",
        name: "Justice Blades",
        description:
          "Deux boomerangs qui blessent les ennemis à l'aller et au retour ; le second coup sur une même cible est moins fort.",
      },
      {
        type: "Skill 2",
        name: "Jungle Warrior",
        description: "Un bond dans la direction visée qui blesse les ennemis sur son passage.",
      },
      {
        type: "Ultimate",
        name: "Bravest Fighter",
        description:
          "Un saut sur la zone visée qui blesse et ralentit à l'atterrissage, puis dix secondes en posture d'épée géante : résistances, compétences renforcées, attaques de base plus fortes. Ne peut pas être interrompu.",
      },
    ],
    strengths: [
      "Un bouclier à chaque jauge de bravoure pleine",
      "Une posture d'ultime qui renforce toutes ses compétences",
      "Un ultime qui ne peut pas être interrompu",
      "À l'aise face à Silvanna selon les mesures",
    ],
    weaknesses: [
      "Taux de victoire mesuré sous la moyenne à chaque rang",
      "Rendement mesuré en baisse après la douzième minute",
      "Un ultime à la recharge allongée au patch 2.1.40a",
      "En difficulté face à Esmeralda, Claude et Harith selon les mesures",
    ],
    strongAgainst: ["silvanna", "popol-and-kupa", "hanabi", "vale", "argus"],
    weakAgainst: ["esmeralda", "claude", "harith", "zhuxin", "lunox"],
    builds: [
      {
        name: "EXP lane",
        context:
          "Le build le plus joué en EXP lane : War Axe accumule de l'attaque physique en combat jusqu'à des dégâts bruts, Hunter Strike l'accélère après plusieurs coups sur une même cible, et Queen's Wings apporte PV, vol de vie des sorts et réduction de dégâts quand ses PV tombent bas. Il est associé à l'emblème de combattant, au talent Brave Smite et au sort Flicker.",
        items: ["War Axe", "Hunter Strike", "Queen's Wings"],
        emblem: "Emblème de combattant",
        talent: "Brave Smite",
        spell: "Flicker",
      },
      {
        name: "EXP lane résistant",
        context:
          "Oracle à la place de Hunter Strike, pour renforcer les boucliers et soins reçus, dont ceux de son passif : moins joué, pour un taux de victoire mesuré plus élevé.",
        items: ["War Axe", "Queen's Wings", "Oracle"],
        emblem: "Emblème de combattant",
        talent: "Brave Smite",
        spell: "Flicker",
      },
    ],
  },
];
