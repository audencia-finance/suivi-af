// Génère les modèles Word « CV » et « LM » (Corporate et Market) du Desk.
// Usage : node generer.js <dossier de sortie>
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle, LevelFormat, TabStopType,
} = require('docx');

const OUT = process.argv[2] || '.';
const MARINE = '0F2647', OR = 'B8963E', GRIS = '6B7690';
const POLICE = 'Garamond';

const t = (texte, o = {}) => new TextRun({ text: texte, font: POLICE, ...o });
const aRemplir = (texte) => t(texte, { color: GRIS, italics: true });

// Une ligne de texte où les [passages entre crochets] sont en gris : à remplacer
function riche(texte, o = {}) {
  return texte.split(/(\[[^\]]+\])/).filter(Boolean)
    .map((bout) => (bout.startsWith('[') ? t(bout, { ...o, color: GRIS }) : t(bout, o)));
}

const numerotation = {
  config: [{
    reference: 'puces',
    levels: [{ level: 0, format: LevelFormat.BULLET, text: '–', alignment: AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 340, hanging: 220 } }, run: { color: MARINE } } }],
  }],
};

// ------------------------------------------------------------------ CV
const LARGEUR = 11906 - 2 * 850;   // A4, marges 1,5 cm
function titreSection(texte) {
  return new Paragraph({
    keepNext: true,
    spacing: { before: 180, after: 70 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: OR, space: 2 } },
    children: [t(texte.toUpperCase(), { bold: true, size: 21, color: MARINE, characterSpacing: 30 })],
  });
}
function entree(org, lieuDates, role) {
  const p = [new Paragraph({
    keepNext: true,
    spacing: { before: 90, after: 0 },
    tabStops: [{ type: TabStopType.RIGHT, position: LARGEUR }],
    children: [...riche(org, { bold: true, size: 21 }), t('\t'), ...riche(lieuDates, { size: 20 })],
  })];
  if (role) p.push(new Paragraph({ keepNext: true, spacing: { after: 20 }, children: riche(role, { italics: true, size: 20 }) }));
  return p;
}
const puce = (texte) => new Paragraph({ numbering: { reference: 'puces', level: 0 }, spacing: { after: 10 }, children: riche(texte, { size: 20 }) });
const ligne = (label, texte) => new Paragraph({ spacing: { after: 30 }, children: [t(label + ' : ', { bold: true, size: 20 }), ...riche(texte, { size: 20 })] });

function cv(v) {
  const corps = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 }, children: [t('[PRÉNOM NOM]', { bold: true, size: 34, color: MARINE, characterSpacing: 40 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 }, children: riche(v.accroche, { size: 21, color: OR, bold: true }) }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: riche('[06 12 34 56 78]  |  [prenom.nom@audencia.com]  |  [linkedin.com/in/prenom-nom]  |  [Nantes / Paris]', { size: 19 }) }),

    titreSection('Formation'),
    ...entree('Audencia Business School – [Programme Grande École]', '[Nantes]  [2024 – 2027]', '[Master in Management, spécialisation ' + v.specialisation + ']'),
    puce(v.cours),
    puce('[Classement, mention, bourse ou échange (ex. semestre à l\'étranger, université)]'),
    ...entree('[Classe préparatoire ECG / Licence – Établissement]', '[Ville]  [2022 – 2024]'),
    puce('[Concours, rang d\'admission ou mention, en une ligne]'),

    titreSection('Expériences professionnelles'),
    ...entree(v.exp1.org, '[Ville]  [mm/aaaa – mm/aaaa]', v.exp1.role),
    ...v.exp1.puces.map(puce),
    ...entree(v.exp2.org, '[Ville]  [mm/aaaa – mm/aaaa]', v.exp2.role),
    ...v.exp2.puces.map(puce),

    titreSection('Engagement associatif'),
    ...entree('Audencia Finance', '[Nantes]  [2025 – aujourd\'hui]', '[Poste – Pôle ' + v.pole + ' / sous-pôle]'),
    ...v.asso.map(puce),

    titreSection('Compétences et langues'),
    ligne('Techniques', v.techniques),
    ligne('Logiciels', v.logiciels),
    ligne('Certifications', v.certifs),
    ligne('Langues', '[Français (langue maternelle), anglais (courant – TOEIC 9xx / IELTS x.x), espagnol (intermédiaire)]'),

    titreSection('Centres d\'intérêt'),
    new Paragraph({ spacing: { after: 0 }, children: riche(v.interets, { size: 20 }) }),
  ];
  return new Document({
    creator: 'Audencia Finance – Le Desk',
    title: `Modèle de CV ${v.nom}`,
    styles: { default: { document: { run: { font: POLICE, size: 20 } } } },
    numbering: numerotation,
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 720, bottom: 720, left: 850, right: 850 } } }, children: corps }],
  });
}

const CV = {
  corporate: {
    nom: 'Corporate finance',
    accroche: '[Recherche un stage de 6 mois en M&A / Transaction Services à partir de janvier 2027]',
    specialisation: '[Corporate Finance / Finance d\'entreprise]',
    pole: 'Corporate finance',
    cours: 'Cours pertinents : [évaluation d\'entreprise, fusions-acquisitions, LBO, analyse financière, comptabilité approfondie]',
    exp1: {
      org: '[Banque d\'affaires / boutique M&A]', role: '[Stagiaire Analyste M&A – équipe sell-side mid-cap]',
      puces: [
        '[Participation à 2 mandats de cession (secteurs x, y ; valeur d\'entreprise 50 – 150 M€)]',
        '[Modélisation financière : business plan, DCF, comparables boursiers et transactions]',
        '[Rédaction de l\'information memorandum et des teasers ; préparation de la data room]',
      ],
    },
    exp2: {
      org: '[Cabinet d\'audit / direction financière]', role: '[Stagiaire audit financier / contrôle de gestion]',
      puces: [
        '[Revue des comptes de 4 clients (CA 20 – 300 M€) : tests de détail, revue analytique]',
        '[Un résultat chiffré : délai réduit, écart identifié, process automatisé…]',
      ],
    },
    asso: [
      '[Rédaction d\'une étude de cas M&A / LBO présentée à 40 étudiants]',
      '[Organisation d\'un événement avec des professionnels de la banque d\'affaires (x participants)]',
    ],
    techniques: '[Modélisation financière (3 états financiers, DCF, LBO), multiples, analyse de bilans]',
    logiciels: '[Excel avancé (raccourcis clavier, macros simples), PowerPoint, Capital IQ / FactSet, Bloomberg]',
    certifs: '[AMF, Financial Modeling (ex. Wall Street Prep, CFI), CFA niveau I en préparation]',
    interets: '[Deux ou trois centres d\'intérêt précis et vrais : sport pratiqué en compétition, voyage marquant, engagement… Ils servent de sujet de discussion en entretien.]',
  },
  market: {
    nom: 'Marchés financiers',
    accroche: '[Recherche un stage de 6 mois en Sales & Trading / Structuration à partir de janvier 2027]',
    specialisation: '[Marchés financiers / Finance de marché]',
    pole: 'Marchés financiers',
    cours: 'Cours pertinents : [produits dérivés, calcul stochastique, gestion de portefeuille, économétrie, programmation]',
    exp1: {
      org: '[Banque (BFI) / société de gestion]', role: '[Stagiaire Assistant Trader / Sales – desk taux, actions ou change]',
      puces: [
        '[Suivi quotidien des positions et du P&L du desk ; production du market update du matin]',
        '[Développement d\'un outil de pricing / de reporting en Python ou VBA (gain : x h par semaine)]',
        '[Analyse de produits structurés et de stratégies d\'options pour des clients institutionnels]',
      ],
    },
    exp2: {
      org: '[Middle office / risques / gestion d\'actifs]', role: '[Stagiaire analyste risques de marché]',
      puces: [
        '[Calcul et suivi de la VaR et des sensibilités (grecques) d\'un portefeuille de x M€]',
        '[Un résultat chiffré : automatisation, anomalie détectée, rapport livré…]',
      ],
    },
    asso: [
      '[Rédaction de notes de marché hebdomadaires (macro, taux, actions) diffusées à x membres]',
      '[Participation à un concours de trading ou de gestion de portefeuille : classement]',
    ],
    techniques: '[Pricing d\'options (Black-Scholes, grecques), produits de taux, analyse macroéconomique]',
    logiciels: '[Python (pandas, NumPy), VBA, Excel avancé, Bloomberg, Refinitiv Eikon]',
    certifs: '[AMF, Bloomberg Market Concepts, CFA niveau I en préparation]',
    interets: '[Deux ou trois centres d\'intérêt précis et vrais : échecs, poker, sport en compétition, suivi de l\'actualité des marchés… Ils servent de sujet de discussion en entretien.]',
  },
};

// ------------------------------------------------------------------ Lettre de motivation
const p = (texte, o = {}) => new Paragraph({ spacing: { after: 160, line: 288 }, alignment: AlignmentType.JUSTIFIED, children: riche(texte, { size: 23, ...o }) });
const simple = (texte, o = {}) => new Paragraph({ spacing: { after: 0 }, children: riche(texte, { size: 23, ...o }) });
function lm(v) {
  const corps = [
    simple('[Prénom Nom]', { bold: true, color: MARINE }),
    simple('[Adresse]'),
    simple('[06 12 34 56 78]  |  [prenom.nom@audencia.com]'),
    new Paragraph({ spacing: { after: 240 }, children: riche('[linkedin.com/in/prenom-nom]', { size: 23 }) }),
    new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0 }, children: riche('[Nom de l\'entreprise]', { size: 23, bold: true }) }),
    new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0 }, children: riche('[À l\'attention de Prénom Nom, fonction]', { size: 23 }) }),
    new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 240 }, children: riche('[Ville], le [date]', { size: 23 }) }),
    new Paragraph({ spacing: { after: 240 }, children: [t('Objet : ', { bold: true, size: 23 }), ...riche(v.objet, { size: 23, bold: true })] }),
    p('[Madame, Monsieur,]'),
    p(v.accroche),
    p(v.vous),
    p(v.moi),
    p(v.nous),
    p('Je serais ravi[e] d\'échanger avec vous lors d\'un entretien afin de vous présenter plus en détail ma motivation. Je vous prie d\'agréer, [Madame, Monsieur], l\'expression de mes salutations distinguées.'),
    new Paragraph({ spacing: { before: 240 }, alignment: AlignmentType.RIGHT, children: riche('[Prénom Nom]', { size: 23, bold: true }) }),
  ];
  return new Document({
    creator: 'Audencia Finance – Le Desk',
    title: `Modèle de lettre de motivation ${v.nom}`,
    styles: { default: { document: { run: { font: POLICE, size: 23 } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1300, left: 1300, right: 1300 } } }, children: corps }],
  });
}

const LM = {
  corporate: {
    nom: 'Corporate finance',
    objet: '[Candidature pour un stage de 6 mois en fusions-acquisitions à partir de janvier 2027]',
    accroche: '[Accroche – 2 ou 3 lignes : une opération récente de la banque qui vous a marqué (secteur, taille, rôle de conseil) et ce qu\'elle dit de son positionnement. Évitez les généralités sur « le prestige de la banque d\'affaires ».]',
    vous: '[Vous – pourquoi cette maison et pas une autre : son segment (large cap, mid-cap, boutique sectorielle), ses équipes, sa culture, une rencontre (forum, afterwork, ancien d\'Audencia). Montrez que vous connaissez la différence entre M&A, ECM, DCM, Leveraged Finance ou Transaction Services.]',
    moi: '[Moi – deux preuves concrètes, chiffrées, tirées de votre CV : une expérience où vous avez modélisé, valorisé ou analysé (stage, étude de cas Audencia Finance, concours) et ce qu\'elle vous a appris. Mettez en avant la rigueur, la résistance à la charge de travail et l\'esprit d\'équipe.]',
    nous: '[Nous – ce que vous apporterez à l\'équipe dès le premier jour : maîtrise d\'Excel et de PowerPoint, capacité à produire des supports clients soignés, disponibilité. Rappelez les dates exactes de stage.]',
  },
  market: {
    nom: 'Marchés financiers',
    objet: '[Candidature pour un stage de 6 mois en Sales & Trading (desk x) à partir de janvier 2027]',
    accroche: '[Accroche – 2 ou 3 lignes : un mouvement de marché récent (décision de banque centrale, choc de volatilité, courbe des taux) et la façon dont le desk visé a pu le vivre. Montrez que vous suivez les marchés au quotidien.]',
    vous: '[Vous – pourquoi cette banque et ce desk : classe d\'actifs (taux, actions, change, crédit, matières premières), métier (sales, trading, structuration, quant), place de la banque sur ce marché. Citez une rencontre ou un échange avec un professionnel si possible.]',
    moi: '[Moi – deux preuves concrètes : un outil codé en Python ou VBA, une note de marché pour Audencia Finance, un concours de trading, un stage en salle de marché. Mettez en avant la réactivité, la résistance au stress, le goût des chiffres et la capacité à prendre des décisions vite.]',
    nous: '[Nous – ce que vous apporterez au desk : automatisation de tâches, suivi des positions, préparation du market update, curiosité pour les produits. Rappelez les dates exactes de stage.]',
  },
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const fichiers = [
    ['AF-CV-Corporate.docx', cv(CV.corporate)], ['AF-CV-Market.docx', cv(CV.market)],
    ['AF-LM-Corporate.docx', lm(LM.corporate)], ['AF-LM-Market.docx', lm(LM.market)],
  ];
  for (const [nom, doc] of fichiers) {
    fs.writeFileSync(path.join(OUT, nom), await Packer.toBuffer(doc));
    console.log('écrit', nom);
  }
})();
