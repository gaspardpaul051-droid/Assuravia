// Outils communs : lecture d'une demande Netlify et répartition des leads.

// Champs techniques que l'on ne garde pas dans la fiche
const IGNORES = new Set(["form-name", "bot-field", "envoi_direct", "ip", "user_agent", "referrer", "consentement"]);

export function propre(v) {
  if (v === undefined || v === null) return "";
  return String(v).trim();
}

// Transforme une demande Netlify Forms en ligne « leads »
export function extraireLead(payload) {
  const d = payload.data || {};
  const donnees = {};
  Object.keys(d).forEach((k) => {
    if (IGNORES.has(k)) return;
    const v = Array.isArray(d[k]) ? d[k].join(", ") : propre(d[k]);
    if (v) donnees[k] = v;
  });
  const tel = propre(d.telephone_complet) || [propre(d.indicatif), propre(d.telephone)].filter(Boolean).join(" ");
  const prime = propre(d.prime_totale) || propre(d.prime_mensuelle_estimee) || propre(d.prime_estimee) || propre(d.prime_principale);
  return {
    formulaire: propre(payload.form_name || d["form-name"]),
    produit: propre(d.produit),
    page: propre(d.page),
    prenom: propre(d.prenom),
    nom: propre(d.nom),
    email: propre(d.email).toLowerCase(),
    telephone: tel.replace(/\s+/g, ""),
    canton: propre(d.canton) || [propre(d.logement_npa || d.domicile_npa || d.entreprise_npa || d.batiment_npa), propre(d.logement_localite || d.domicile_localite || d.entreprise_localite || d.batiment_localite)].filter(Boolean).join(" ") || "",
    prime,
    donnees,
  };
}

// Même personne : même e-mail ou même téléphone
export function memeContact(a, b) {
  return (a.email && b.email && a.email === b.email) || (a.telephone && b.telephone && a.telephone === b.telephone);
}

// Répartition pondérée : on donne le lead au conseiller le plus en retard sur sa part.
// part visée = poids / somme des poids ; retard = part visée × (total + 1) − leads déjà reçus.
export function choisirConseiller(conseillers, attribues) {
  const actifs = conseillers.filter((c) => Number(c.poids) > 0);
  if (!actifs.length) return null;
  const compte = {};
  attribues.forEach((l) => { compte[l.conseiller_id] = (compte[l.conseiller_id] || 0) + 1; });
  const ids = new Set(actifs.map((c) => c.id));
  const total = attribues.filter((l) => ids.has(l.conseiller_id)).length;
  const somme = actifs.reduce((s, c) => s + Number(c.poids), 0);
  let meilleur = null, retardMax = -Infinity;
  actifs.forEach((c) => {
    const retard = (Number(c.poids) / somme) * (total + 1) - (compte[c.id] || 0);
    if (retard > retardMax + 1e-9) { retardMax = retard; meilleur = c; }
  });
  return meilleur;
}


// Règle de répartition applicable à un lead : un type de lead (« produit:assurance-batiment ») passe en premier,
// puis une page précise (ou début d'adresse, ex. « /lp/ »), puis le formulaire.
// Renvoie la source retenue, ou null (répartition générale).
export function sourceDuLead(regles, lead) {
  const sources = [...new Set(regles.filter((r) => Number(r.poids) > 0).map((r) => r.source))];
  if (lead.produit && sources.includes("produit:" + lead.produit)) return "produit:" + lead.produit;
  const page = lead.page || "";
  const pages = sources.filter((s) => s.startsWith("/") && page.startsWith(s)).sort((a, b) => b.length - a.length);
  if (pages.length) return pages[0];
  return sources.includes(lead.formulaire) ? lead.formulaire : null;
}


// Montant lisible dans un texte : « CHF 100'000 à 500'000 » -> 100000, « Plus de CHF 1 million » -> 1000000,
// « Jusqu'à CHF 100'000 » -> 0 (borne basse de la tranche), « 1'250.50 » -> 1250.5. Null si aucun nombre.
export function montant(texte) {
  if (texte === null || texte === undefined || texte === "") return null;
  if (typeof texte === "number") return texte;
  const t = String(texte).toLowerCase().replace(/[’'\s]/g, "");
  if (/^jusqu/.test(t)) return 0;
  const m = t.match(/(\d+(?:[.,]\d+)?)(million|mio)?/);
  if (!m) return null;
  return Number(m[1].replace(",", ".")) * (m[2] ? 1e6 : 1);
}

// Règle de mise de côté qui s'applique au lead (tous les critères remplis de la règle doivent être atteints), ou null
export function regleReserve(regles, lead) {
  const prime = montant(lead.prime);
  const ca = montant((lead.donnees || {}).chiffre_affaires);
  return (regles || []).find((r) => {
    if (r.actif === false) return false;
    if (r.produit && r.produit !== lead.produit) return false;
    const crit = [];
    if (r.prime_min !== null && r.prime_min !== undefined && r.prime_min !== "") crit.push(prime !== null && prime >= Number(r.prime_min));
    if (r.ca_min !== null && r.ca_min !== undefined && r.ca_min !== "") crit.push(ca !== null && ca >= Number(r.ca_min));
    return crit.length > 0 && crit.every(Boolean);
  }) || null;
}
