// Tout ce que dit le haut-parleur (en bulles, jamais en voix). Une ligne = une réplique.
// {nom} : un joueur · {n} : un nombre
export const BLAGUES = {
  bonsoir: ['Bonsoir. Vérifiez que vous avez dit au revoir à vos proches. Ah, ils sont là. Pratique.', 'Bienvenue au Quai 13. Les portes sont fermées. Les assurances aussi.'],
  regle: ['Un seul repartira debout. Les autres, à l’horizontale.', 'Des jeux d’enfants. Aucun n’est remboursé par la Sécu.'],
  soleil: ['Celui qui bouge ne bougera plus jamais. C’est plus reposant.', 'Papy, avec tes tremblements, bon courage.'],
  soleilPris: ['{nom} a bougé. Dernière fois.', '{nom}, même ton arthrose t’a trahi.', 'Adieu, {nom}. Joli réflexe. Trop joli.'],
  jacques: ['Obéissez à Jacques. Il a enterré tous les autres.', 'Jacques parle, vous bougez. Comme un mariage, en plus court.'],
  chaises: ['Une caisse de moins que de fesses. Le reste finit dedans.', 'Assis, vous vivez. Debout, on prend vos mesures.'],
  chaisesPris: ['{nom} reste debout. Plus pour longtemps.', 'Une caisse pour {nom} ? Oui, mais avec un couvercle.', '{nom} cherche une place. On en a une, à l’ombre.'],
  corde: ['Tirez comme si c’était l’héritage.', 'Ne regardez pas en bas. Vous aurez tout le temps pendant la chute.'],
  cordeFin: ['La chute est gratuite. L’atterrissage, moins.', 'Ils sont tombés d’accord. Tous ensemble.'],
  biscuit: ['Un biscuit, une aiguille, aucun droit à l’erreur. Bon appétit.', 'Papy, avec tes mains, on gagnera du temps.'],
  biscuitCasse: ['Crac. {nom} a fait des miettes.', '{nom} casse tout. La famille confirme.', '{nom}, ça se mangeait plus tard.'],
  biscuitPan: ['Service après-vente terminé.', 'Mort pour un goûter. C’est ballot.'],
  saut: ['Comme à la récré. Avec plus de hauteur.', 'Les genoux qui craquent, c’est normal. Le reste, moins.'],
  sautPris: ['{nom} a sauté. Mais trop tard.', '{nom} s’est pris les pieds. Et le vide.', 'Adieu {nom}. Les genoux ont voté contre.'],
  dalles: ['Du verre, du vide, de la chance. Surtout du vide.', 'Le vitrier a fait au moins cher.'],
  dallesRuse: ['On commence par la fin. Et pour certains, c’est vraiment la fin.', 'Vous vouliez passer derniers ? Bravo. Vous êtes premiers.'],
  dallesPris: ['{nom} a trouvé la mauvaise. Merci pour l’info.', '{nom} est passé à travers. Comme ses études.', 'Crac. {nom} avait repris du dessert.'],
  billes: ['En duel, et sans pitié. Bref, un repas de famille.', 'Mentez, trichez, pleurez. Tout est permis entre proches.'],
  billesFin: ['Plus de billes. Déjà qu’il en manquait.', 'Ruiné. Comme après un divorce.'],
  marelle: ['Premier arrivé au Ciel. Pour une fois, c’est une bonne nouvelle.', 'Le Ciel n’a que deux places. Pour les autres, on a des sacs.'],
  pfc: ['Contre une poupée. Même là, certains vont perdre.', 'Trois signes, une poupée, beaucoup de sacs.'],
  pfcPris: ['{nom} s’est fait battre par un jouet.', '{nom} a joué. La poupée aussi. Mieux.'],
  conteneurs: ['Serrez-vous. Les morts, eux, prennent moins de place.', 'On va voir qui vous aimez vraiment.'],
  conteneursPris: ['Personne n’a voulu de {nom}. Comme à la cantine.', '{nom} dehors. La famille a voté sans le dire.'],
  cachette: ['Cachez-vous bien. Moi, je cache bien les corps.', 'Si vous toussez, je saurai où viser.'],
  cachettePris: ['{nom}, on voyait dépasser ton ventre.', '{nom} est déjà dans la caisse. Ça nous arrange.'],
  patate: ['Une bombe, une famille. Il y en a un de trop dans les deux.', 'Donnez-la à celui que vous aimez le moins. On note tout.'],
  patatePris: ['{nom} est partout, maintenant. Surtout sur le mur.', '{nom} s’est éclaté ce soir. Au moins un.', 'On enterrera {nom} dans une boîte à chaussures.'],
  ballon: ['Soufflez. Pour certains, ce sera le dernier.', 'Trop petit, tu meurs. Trop gros, tu meurs. Bon anniversaire.'],
  ballonPris: ['{nom} s’est dégonflé.', '{nom} manquait de souffle. Ça ne va pas s’arranger.'],
  paille: ['Pas besoin d’être malin. Ça vous arrange.', 'Que de la chance. Comme pour choisir sa famille.'],
  paillePris: ['{nom} en a une petite. Tout le monde l’a vu.', 'Trop courte, {nom}. On te l’avait déjà dit.'],
  lampes: ['Un exercice de mémoire. Papy, courage.', 'Retenez bien. L’oubli, ce sera pour les autres.'],
  lampesPris: ['{nom} a oublié. On l’oubliera aussi.', '{nom} avait une ampoule de moins.'],
  dehors: ['Il restait de la place dans le conteneur.', 'On prévient la famille ? Ah non, elle rigole.', 'Un cadeau de moins à acheter l’an prochain.'],
  revient: ['Recousus au fil de pêche. Ça tiendra bien une épreuve.', 'Même la mort n’a pas voulu d’eux.', 'Rassurez-vous : ils remourront.'],
  demi: ['Les moins morts de la famille. Quel honneur.', 'Cette fois, on ne recoud plus personne.'],
  duelFinal: ['Un duel, un survivant. J’ai déjà gravé les deux prénoms, par prudence.', 'Il n’en restera qu’un. L’autre restera aussi, mais allongé.'],
  ticket: ['Tous ces morts pour un ticket de sortie. Ça valait le coup.', 'Félicitations ! Tu peux partir. Le parking est payant.', 'En sortant, pense aux autres. Ils ont laissé leurs manteaux.'],
  aucun: ['Tout le monde debout ? J’avais creusé pour rien.', 'Aucun mort. Quelle soirée ratée.'],
  gagnant: ['{nom} sort du Quai 13 ! Tu peux rentrer chez toi. Il y a beaucoup de place, maintenant.', '{nom} a gagné ! Profite. Tu mangeras seul à Noël prochain.'],
  attente: ['Prenez votre temps. Les vers ne sont pas pressés.', 'J’entends vos cœurs. Il y en a un qui saute des battements.'],
  salon: ['Quelqu’un connaît la sortie ?', 'J’ai signé quoi, exactement ?', 'Ça sent le poisson. Ou le cousin.', 'Je cours vite. Enfin, plus vite que toi.', 'Le survêtement, c’est obligatoire ?', 'Il me fixe, le monsieur en rouge.', 'Qui hérite, si je gagne pas ?'],
}
const sac = new Map()
/** Tire une réplique sans répéter tant que toutes ne sont pas passées. */
export function vanne(k, vars = {}) {
  const L = Array.isArray(k) ? k : BLAGUES[k]; if (!L) return typeof k === 'string' && !/^[\wé.]+$/.test(k) ? fill(k, vars) : ''
  const id = Array.isArray(k) ? L[0] : k; let r = sac.get(id); if (!r?.length) sac.set(id, r = [...L].sort(() => Math.random() - .5))
  return fill(r.pop(), vars)
}
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '')
