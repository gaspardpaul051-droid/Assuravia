/* Espace conseillers Assuravia : leads, statuts, commentaires, rappels, administration.
   Données : Supabase (règles d'accès dans espace/schema.sql). Configuration : /espace/config.js (généré au build). */
(function () {
  "use strict";
  var app = document.getElementById("app");
  var C = window.ESPACE || {};

  // Colonnes du tableau des leads, dans l'ordre de priorité (comme un tableau Notion)
  var STATUTS = [
    { cle: "nouveau", nom: "Nouveau lead", couleur: "bleu" },
    { cle: "messagerie", nom: "Messagerie", couleur: "orange" },
    { cle: "rdv", nom: "RDV fixé", couleur: "violet" },
    { cle: "offre", nom: "Offre envoyée", couleur: "cyan" },
    { cle: "signe", nom: "Signé", couleur: "vert" },
    { cle: "faux_numero", nom: "Faux numéro", couleur: "rouge" },
    { cle: "rien_a_faire", nom: "Rien à faire", couleur: "gris" }
  ];
  // Anciens statuts : plus proposés, mais les leads qui les ont encore restent visibles (colonne « À reclasser »)
  var ANCIENS = [
    { cle: "en_cours", nom: "En cours (ancien)", couleur: "gris" },
    { cle: "a_rappeler", nom: "À rappeler (ancien)", couleur: "gris" },
    { cle: "injoignable", nom: "Injoignable (ancien)", couleur: "gris" },
    { cle: "pas_interesse", nom: "Pas intéressé (ancien)", couleur: "gris" },
    { cle: "doublon", nom: "Doublon (ancien)", couleur: "gris" }
  ];
  var estActuel = function (cle) { return STATUTS.some(function (s) { return s.cle === cle; }); };
  var statut = function (cle) { return STATUTS.concat(ANCIENS).filter(function (s) { return s.cle === cle; })[0] || { cle: cle, nom: cle || "Sans statut", couleur: "gris" }; };

  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var date = function (iso, heure) {
    if (!iso) return "";
    var d = new Date(iso);
    var j = d.toLocaleDateString("fr-CH", { day: "2-digit", month: "2-digit", year: "numeric" });
    return heure === false ? j : j + " " + d.toLocaleTimeString("fr-CH", { hour: "2-digit", minute: "2-digit" });
  };
  var depuis = function (iso) {
    var m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (m < 1) return "à l'instant";
    if (m < 60) return "il y a " + m + " min";
    var h = Math.round(m / 60);
    if (h < 24) return "il y a " + h + " h";
    var j = Math.round(h / 24);
    return "il y a " + j + " j";
  };
  var NOMS_CHAMPS = { statut_envoi: "Envoi de la demande", 
    date_naissance: "Date de naissance", annee_naissance: "Année de naissance", sexe: "Sexe", canton: "Canton", franchise: "Franchise",
    adultes: "Adultes", enfants: "Enfants", pour_qui: "Pour qui", formule: "Formule", formule_choisie: "Formule choisie",
    logement: "Logement", pieces: "Pièces", logement_rue: "Rue", logement_numero: "N°", logement_npa: "NPA", logement_localite: "Localité",
    activite: "Secteur d'activité", domicile_rue: "Rue", domicile_numero: "N°", domicile_npa: "NPA", domicile_localite: "Localité", entreprise_rue: "Rue (entreprise)", entreprise_numero: "N° (entreprise)", entreprise_npa: "NPA (entreprise)", entreprise_localite: "Localité (entreprise)", batiment_rue: "Rue du bâtiment", batiment_numero: "N° du bâtiment", batiment_npa: "NPA du bâtiment", batiment_localite: "Localité du bâtiment",
    inventaire: "Valeur de l'inventaire", somme_assuree: "Somme assurée", somme_corrigee: "Somme corrigée", somme_ok: "Somme confirmée",
    option_rc: "Option RC", option_pj: "Option protection juridique", option_cyber: "Option cyber", capital: "Capital",
    dentaire: "Dentaire", voyage: "Voyage", alternatives: "Médecines alternatives", division: "Hospitalisation",
    fam_base: "Base", fam_hop: "Hospitalisation", fam_alt: "Médecines alternatives", fam_dent: "Dentaire", fam_voyage: "Voyage", fam_capital: "Capital",
    economiser_impots: "Économiser des impôts", suite_souhaitee: "Suite souhaitée", message: "Message", description: "Description",
    complement: "Complément", statut: "Situation", revoir_batiment: "Revoir le bâtiment", date_debut: "Début souhaité", npa: "NPA", localite: "Localité"
  };
  // Téléphone lisible : +41 78 576 87 98, +33 6 12 34 56 78, sinon groupes de 2 chiffres
  function telLisible(v) {
    var s = String(v || "").replace(/[^\d+]/g, "");
    if (!s) return v || "";
    if (s.indexOf("00") === 0) s = "+" + s.slice(2);
    if (/^0\d{9}$/.test(s)) s = "+41" + s.slice(1);
    var m;
    if ((m = s.match(/^\+41(\d{2})(\d{3})(\d{2})(\d{2})$/))) return "+41 " + m[1] + " " + m[2] + " " + m[3] + " " + m[4];
    if ((m = s.match(/^\+33(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/))) return "+33 " + m.slice(1).join(" ");
    if (/^\+\d{6,}$/.test(s)) {
      var c = s.slice(1), deux = " 20 27 30 31 32 33 34 36 39 40 41 43 44 45 46 47 48 49 51 52 53 54 55 56 57 58 60 61 62 63 64 65 66 81 82 84 86 90 91 92 93 94 95 98 ";
      var lg = /^[17]/.test(c) ? 1 : deux.indexOf(" " + c.slice(0, 2) + " ") >= 0 ? 2 : 3;
      m = [s, c.slice(0, lg), c.slice(lg)];
      var reste = m[2], groupes = [];
      if (reste.length % 2) { groupes.push(reste.slice(0, 3)); reste = reste.slice(3); }
      while (reste.length) { groupes.push(reste.slice(0, 2)); reste = reste.slice(2); }
      return "+" + m[1] + " " + groupes.join(" ");
    }
    return v;
  }
  function nomChamp(k) { return NOMS_CHAMPS[k] || libelle(k); }
  var VALEURS = { hop_commune: "Chambre commune", hop_flex: "Hospitalisation flexible", hop_demi: "Demi-privée", hop_privee: "Privée", hop_monde: "Privée, monde entier", base_plus: "Base plus", alt_therap: "Médecines alternatives (thérapeutes)", alt_medecin: "Médecines alternatives (médecins)", dent_essentiel: "Dentaire essentiel", dent_confort: "Dentaire confort", appartement: "Appartement", maison: "Maison", h: "Homme", f: "Femme" };
  function valeurChamp(v) {
    v = String(v == null ? "" : v);
    if (/^[a-z_]+(,\s*[a-z_]+)*$/.test(v) && v.split(/,\s*/).every(function (x) { return VALEURS[x]; })) return v.split(/,\s*/).map(function (x) { return VALEURS[x]; }).join(", ");
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v.split("-").reverse().join(".");
    if (/^(on|true|oui)$/i.test(v)) return "Oui";
    if (/^(off|false|non)$/i.test(v)) return "Non";
    return v.replace(/_/g, " ");
  }
  function formatPrime(p) { return /^\d+([.,]\d+)?$/.test(String(p).trim()) ? "CHF " + p : p; }
  var libelle = function (k) {
    var s = k.replace(/_/g, " ").replace(/\s+/g, " ").trim();
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  var produitNom = function (l) {
    var noms = (window.ESPACE && window.ESPACE.produits) || {};
    var k = l.produit || l.formulaire || "";
    return noms[k] || noms[(l.formulaire || "").replace(/^simulation-/, "")] || libelle(k || "Demande");
  };
  var pourInput = function (iso) { if (!iso) return ""; var d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

  if (!C.url || !C.anon || !window.supabase) {
    app.innerHTML = '<div class="ecran-centre"><div class="carte-connexion"><h1>Espace conseillers</h1><p>L\'espace n\'est pas encore configuré. Ajoutez SUPABASE_URL et SUPABASE_ANON_KEY dans les variables d\'environnement Netlify, puis relancez une publication.</p></div></div>';
    return;
  }

  // Lien d'invitation ou de réinitialisation : on demandera de choisir un mot de passe
  var typeLien = (location.hash.match(/type=([a-z_]+)/) || [])[1] || "";
  var sb = window.supabase.createClient(C.url, C.anon, { auth: { persistSession: true, detectSessionInUrl: true } });

  var etat = { moi: null, profil: null, conseillers: [], leads: [], activite: [], regles: [], brouillons: [], selection: {}, vue: "leads", filtre: "tous", recherche: "", conseillerFiltre: "", leadOuvert: null, commentaires: [], message: "" };
  var estAdmin = function () { return etat.profil && etat.profil.role === "admin"; };
  // Lead mis de côté par une règle (colonne leads.reserve) : rangé sous « Admin », sans conseiller
  var estReserve = function (l) { return !!(l && l.reserve && !l.conseiller_id); };
  var conseillerDuLead = function (l) { return estReserve(l) ? "Admin · mis de côté" : nomConseiller(l.conseiller_id); };
  var nomConseiller = function (id) { var c = etat.conseillers.filter(function (x) { return x.id === id; })[0]; return c ? c.nom : "Non attribué"; };

  function toast(texte, erreur) {
    var t = document.createElement("div");
    t.className = "toast" + (erreur ? " toast--erreur" : "");
    t.textContent = texte;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add("toast--sortie"); }, 2600);
    setTimeout(function () { t.remove(); }, 3100);
  }

  // ---------- Connexion ----------
  function ecranConnexion(msg) {
    app.innerHTML =
      '<div class="ecran-centre"><form class="carte-connexion" data-connexion>' +
      '<div class="marque"><img src="/marque/embleme.svg" alt="" width="40" height="40"><div><strong>Assuravia</strong><span>Espace conseillers</span></div></div>' +
      '<h1>Connexion</h1>' + (msg ? '<p class="info">' + esc(msg) + "</p>" : "") +
      '<label>E-mail<input type="email" name="email" required autocomplete="username"></label>' +
      '<label>Mot de passe<input type="password" name="mdp" required autocomplete="current-password"></label>' +
      '<button class="btn btn--plein" type="submit">Se connecter</button>' +
      '<button class="lien" type="button" data-oubli>Mot de passe oublié ?</button>' +
      '<p class="erreur" data-erreur hidden></p></form></div>';
    var f = app.querySelector("[data-connexion]");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var b = f.querySelector("button[type=submit]"); b.disabled = true; b.textContent = "Connexion…";
      sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.mdp.value }).then(function (r) {
        if (r.error) { b.disabled = false; b.textContent = "Se connecter"; var er = f.querySelector("[data-erreur]"); er.hidden = false; er.textContent = "E-mail ou mot de passe incorrect."; return; }
        demarrer();
      });
    });
    f.querySelector("[data-oubli]").addEventListener("click", function () {
      var email = f.email.value.trim();
      if (!email) { f.email.focus(); toast("Indiquez d'abord votre e-mail.", true); return; }
      sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/espace/" }).then(function () { toast("Si ce compte existe, un e-mail vient d'être envoyé."); });
    });
  }

  function ecranMotDePasse(raison) {
    var titre = raison === "premiere" ? "Choisissez votre mot de passe personnel" : "Choisissez votre mot de passe";
    var texte = raison === "premiere" ? "Votre compte a été créé avec un mot de passe provisoire. Choisissez maintenant le vôtre (au moins 10 caractères) : vous seul le connaîtrez." : "Au moins 10 caractères.";
    app.innerHTML =
      '<div class="ecran-centre"><form class="carte-connexion" data-mdp>' +
      '<div class="marque"><img src="/marque/embleme.svg" alt="" width="40" height="40"><div><strong>Assuravia</strong><span>Espace conseillers</span></div></div>' +
      "<h1>" + titre + '</h1><p class="info">' + texte + "</p>" +
      '<label>Nouveau mot de passe<input type="password" name="mdp" required minlength="10" autocomplete="new-password"></label>' +
      '<label>Confirmer<input type="password" name="mdp2" required minlength="10" autocomplete="new-password"></label>' +
      '<button class="btn btn--plein" type="submit">Enregistrer</button>' + (raison === "changer" ? '<button class="lien" type="button" data-annuler>Annuler</button>' : "") + '<p class="erreur" data-erreur hidden></p></form></div>';
    var f = app.querySelector("[data-mdp]");
    var annuler = f.querySelector("[data-annuler]"); if (annuler) annuler.onclick = function () { demarrer(); };
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var er = f.querySelector("[data-erreur]");
      if (f.mdp.value !== f.mdp2.value) { er.hidden = false; er.textContent = "Les deux mots de passe sont différents."; return; }
      if (f.mdp.value.length < 10) { er.hidden = false; er.textContent = "Au moins 10 caractères."; return; }
      sb.auth.updateUser({ password: f.mdp.value, data: { doit_changer: false } }).then(function (r) {
        if (r.error) { er.hidden = false; er.textContent = /different|same/i.test(r.error.message) ? "Choisissez un mot de passe différent du mot de passe provisoire." : r.error.message; return; }
        history.replaceState(null, "", location.pathname);
        typeLien = "";
        toast("Mot de passe enregistré.");
        demarrer();
      });
    });
  }

  // ---------- Données ----------
  // Soldes des conseillers à la pièce (fonction SQL soldes(), espace/maj-4-conseillers-piece.sql)
  function chargerSoldes() {
    return sb.rpc("soldes").then(function (r) {
      etat.soldes = {}; etat.soldesErreur = !!r.error;
      (r.data || []).forEach(function (x) { etat.soldes[x.conseiller_id] = x; });
    }, function () { etat.soldes = {}; etat.soldesErreur = true; });
  }
  var chf = function (n) { var v = Math.round(Number(n || 0) * 100) / 100; return "CHF " + (v % 1 ? v.toFixed(2) : String(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "'"); };
  var VALEUR_BASE = 50; // valeur d'un lead par défaut (CHF) ; l'admin la change lead par lead (super leads)
  var valeurLead = function (l) { var v = Number(l.valeur); return isNaN(v) || l.valeur == null ? VALEUR_BASE : v; };
  function encartSolde(qui) {
    var p = qui || etat.profil;
    if (!p || p.type !== "piece") return "";
    var s = (etat.soldes || {})[p.id], solde = s ? Number(s.solde) : Number(p.credit || 0);
    var etatSolde = solde <= 0 ? "vide" : solde < VALEUR_BASE * 3 ? "bas" : "ok";
    var icone = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v4h-4a2 2 0 0 0 0 4h4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><circle cx="17" cy="15" r=".6"/></svg>';
    return '<div class="solde solde--' + etatSolde + '" title="Chaque lead reçu est déduit du solde"><span class="solde__icone">' + icone + '</span><span class="solde__texte"><span class="solde__label">' + (qui ? "Solde de " + esc(p.nom) : "Mon solde") + '</span><strong class="solde__montant">' + chf(solde) + "</strong></span></div>";
  }
  function majEncart() {
    var vieux = app.querySelector(".moi .solde"), html = encartSolde();
    if (vieux) vieux.outerHTML = html || "";
    else if (html && app.querySelector(".moi")) app.querySelector(".moi").insertAdjacentHTML("afterbegin", html);
  }
  function chargerConseillers() {
    return sb.from("conseillers").select("*").order("nom").then(function (r) { etat.conseillers = r.data || []; });
  }
  function chargerActivite() {
    return sb.from("commentaires").select("lead_id,auteur_id,texte,automatique,cree_le").order("cree_le", { ascending: false }).limit(5000).then(function (r) { etat.activite = r.data || []; });
  }
  function chargerLeads() {
    var q = sb.from("leads").select("*").order("cree_le", { ascending: false }).limit(1000);
    if (!estAdmin()) q = q.eq("conseiller_id", etat.moi.id);
    return q.then(function (r) { if (r.error) toast("Chargement impossible : " + r.error.message, true); etat.leads = r.data || []; });
  }

  function demarrer() {
    sb.auth.getUser().then(function (r) {
      if (!r.data || !r.data.user) { ecranConnexion(); return; }
      etat.moi = r.data.user;
      if (typeLien === "invite" || typeLien === "recovery") { ecranMotDePasse(); return; }
      if (etat.moi.user_metadata && etat.moi.user_metadata.doit_changer) { ecranMotDePasse("premiere"); return; }
      sb.from("conseillers").select("*").eq("id", etat.moi.id).single().then(function (p) {
        etat.profil = p.data;
        if (!etat.profil) { app.innerHTML = '<div class="ecran-centre"><div class="carte-connexion"><h1>Compte sans fiche</h1><p>Votre compte n\'est pas encore activé comme conseiller. Contactez l\'administrateur.</p><button class="btn" data-sortir>Se déconnecter</button></div></div>'; app.querySelector("[data-sortir]").onclick = sortir; return; }
        var direct = location.hash.match(/lead=(\d+)/);
        if (direct) { etat.leadOuvert = Number(direct[1]); history.replaceState(null, "", location.pathname); }
        Promise.all([chargerConseillers(), chargerLeads(), chargerActivite(), chargerSoldes(), estAdmin() ? chargerRegles() : null, estAdmin() ? chargerReserve() : null]).then(rendre);
      });
    });
  }
  function sortir() { sb.auth.signOut().then(function () { etat = { moi: null, profil: null, conseillers: [], leads: [], activite: [], regles: [], brouillons: [], selection: {}, vue: "leads", filtre: "tous", recherche: "", conseillerFiltre: "", leadOuvert: null, commentaires: [] }; ecranConnexion("Vous êtes déconnecté."); }); }

  // ---------- Mise en page ----------
  function rendre() {
    var onglets = [["leads", estAdmin() ? "Tous les leads" : "Mes leads"]];
    if (estAdmin()) onglets.push(["mesleads", "Mes leads"], ["conseillers", "Conseillers et répartition"], ["stats", "Statistiques"], ["trafic", "Trafic"]);
    else onglets.push(["perf", "Mes statistiques"]);
    app.innerHTML =
      '<header class="barre"><div class="marque"><img src="/marque/embleme.svg" alt="" width="34" height="34"><div><strong>Assuravia</strong><span>Espace conseillers</span></div></div>' +
      '<nav class="onglets">' + onglets.map(function (o) { return '<button class="onglet' + (etat.vue === o[0] ? " onglet--actif" : "") + '" data-vue="' + o[0] + '">' + o[1] + "</button>"; }).join("") + "</nav>" +
      '<div class="moi">' + encartSolde() + '<span class="avatar">' + esc((etat.profil.nom || "?").charAt(0).toUpperCase()) + '</span><span class="moi__nom">' + esc(etat.profil.nom) + (estAdmin() ? ' <small>Admin</small>' : "") + '</span><button class="btn btn--petit" data-mon-mdp title="Changer mon mot de passe">Mot de passe</button><button class="btn btn--petit" data-sortir>Déconnexion</button></div></header>' +
      '<main class="contenu" data-contenu></main><aside class="fiche" data-fiche hidden></aside><div class="voile" data-voile hidden></div>';
    app.querySelectorAll("[data-vue]").forEach(function (b) { b.onclick = function () { etat.vue = b.getAttribute("data-vue"); rendre(); }; });
    app.querySelector("[data-sortir]").onclick = sortir;
    app.querySelector("[data-mon-mdp]").onclick = function () { ecranMotDePasse("changer"); };
    app.querySelector("[data-voile]").onclick = fermerFiche;
    if (etat.vue === "conseillers") vueConseillers(); else if (etat.vue === "stats") vueStats(); else if (etat.vue === "trafic" && estAdmin()) vueTrafic(); else if (etat.vue === "perf") vuePerf(); else vueLeads();
    if (etat.leadOuvert) ouvrirFiche(etat.leadOuvert, true);
  }

  // ---------- Liste des leads ----------
  // Plus de rappel prévu : le suivi passe par le statut « RDV fixé »
  function aRappeler() { return false; }
  // Onglet « Mes leads » de l'admin : seulement les leads qui lui sont attribués
  function mesSeuls() { return etat.vue === "mesleads"; }
  function leadsBase() { return mesSeuls() ? etat.leads.filter(function (l) { return l.conseiller_id === etat.moi.id; }) : etat.leads; }
  function leadsFiltres() {
    var q = etat.recherche.toLowerCase();
    return leadsBase().filter(function (l) {
      if (!mesSeuls() && etat.conseillerFiltre === "reserve") { if (!estReserve(l)) return false; }
      else if (!mesSeuls() && etat.conseillerFiltre === "aucun") { if (l.conseiller_id || estReserve(l)) return false; }
      else if (!mesSeuls() && etat.conseillerFiltre && l.conseiller_id !== etat.conseillerFiltre) return false;
      if (!q) return true;
      return [l.prenom, l.nom, l.email, l.telephone, telLisible(l.telephone), l.produit, l.formulaire, l.canton].join(" ").toLowerCase().indexOf(q) >= 0;
    });
  }
  // Nombre de messageries laissées : passages au statut « Messagerie » et « +1 messagerie » (commentaires automatiques)
  function nbMessageries(l) {
    return etat.activite.filter(function (c) { return c.lead_id === l.id && c.automatique && (/→ Messagerie$/.test(c.texte) || /^Messagerie n°/.test(c.texte)); }).length;
  }
  function ajouterMessagerie(l) {
    var n = nbMessageries(l) + 1;
    var c = { lead_id: l.id, auteur_id: etat.moi.id, texte: "Messagerie n°" + n, automatique: true };
    etat.activite.unshift(Object.assign({ cree_le: new Date().toISOString() }, c));
    toast(nomLead(l) + " : messagerie ×" + n);
    return sb.from("commentaires").insert(c).then(function (r) { if (r.error) toast("Non enregistré : " + r.error.message, true); });
  }
  // Ordre dans chaque colonne : les plus récents en haut
  function priorite(a, b) { return new Date(b.cree_le) - new Date(a.cree_le); }
  function carteLead(l) {
    var n = Number(String(l.prime || "").replace(/['\s]/g, "").replace(",", "."));
    var prime = !l.prime || n === 0 ? "" : isNaN(n) ? String(l.prime) : "CHF " + (n % 1 ? n.toFixed(2) : String(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "'");
    var conseiller = estAdmin() && !mesSeuls() ? conseillerDuLead(l) : "";
    return '<div role="button" tabindex="0" draggable="true" class="carte-lead' + (l.statut === "nouveau" ? " carte-lead--nouveau" : "") + (aRappeler(l) ? " carte-lead--rappel" : "") + (etat.selection[l.id] ? " carte-lead--choisie" : "") + '" data-lead="' + l.id + '">' +
      '<div class="carte-lead__haut">' + (estAdmin() ? '<span class="carte-lead__coche" title="Sélectionner"><input type="checkbox" aria-label="Sélectionner ' + esc(nomLead(l)) + '" data-coche="' + l.id + '"' + (etat.selection[l.id] ? " checked" : "") + "></span>" : "") +
      '<strong class="carte-lead__nom" title="' + esc(nomLead(l)) + '">' + esc(nomLead(l)) + "</strong>" + (nbMessageries(l) && l.statut !== "messagerie" ? '<span class="carte-lead__messagerie" title="Messageries laissées">×' + nbMessageries(l) + "</span>" : "") + "</div>" +
      '<div class="carte-lead__tel">' + esc(l.telephone ? telLisible(l.telephone) : (l.email || "Sans coordonnées")) + "</div>" +
      '<div class="carte-lead__produit" title="' + esc(produitNom(l)) + '">' + esc(produitNom(l)) + "</div>" +
      (prime ? '<div class="carte-lead__prime">Prime estimée : ' + esc(prime) + "</div>" : "") +
      (estReserve(l) ? '<div class="carte-lead__reserve" title="' + esc(l.reserve_raison || "") + '">Mis de côté' + (l.reserve_raison ? " · " + esc(l.reserve_raison) : "") + "</div>" : "") +
      (valeurLead(l) > VALEUR_BASE ? '<div class="carte-lead__super">★ Super lead · ' + chf(valeurLead(l)) + "</div>" : "") +
      (!estActuel(l.statut) ? '<div class="carte-lead__ancien">' + esc(statut(l.statut).nom) + "</div>" : "") +
      (l.statut === "messagerie" ? '<button type="button" class="carte-lead__plus" data-plus-messagerie="' + l.id + '">Messagerie ×' + nbMessageries(l) + " · +1</button>" : "") +
      '<div class="carte-lead__pied"><span class="carte-lead__depuis">' + depuis(l.cree_le) + "</span>" + (conseiller ? '<span class="carte-lead__conseiller" title="' + esc(conseiller) + '">' + esc(conseiller) + "</span>" : "") + "</div>" +
      "</div>";
  }
  function changerStatut(l, cle) {
    var avant = statut(l.statut).nom;
    return sb.from("leads").update({ statut: cle }).eq("id", l.id).select().single().then(function (r) {
      if (r.error) { toast("Erreur : " + r.error.message, true); return; }
      Object.assign(l, r.data);
      var c = { lead_id: l.id, auteur_id: etat.moi.id, texte: "Statut : " + avant + " → " + statut(cle).nom, automatique: true };
      etat.activite.unshift(Object.assign({ cree_le: new Date().toISOString() }, c));
      sb.from("commentaires").insert(c).then(function () {});
      if (cle === "signe") { confettis(); toast("Bravo, contrat signé !"); } else toast(nomLead(l) + " : " + statut(cle).nom);
    });
  }
  function vueLeads() {
    var zone = app.querySelector("[data-contenu]");
    zone.classList.add("contenu--large");
    var base = leadsBase();
    etat.filtre = "tous";
    zone.innerHTML =
      '<div class="tete"><div class="tete__titre"><div><h1>' + (estAdmin() && !mesSeuls() ? "Tous les leads" : "Mes leads") + '</h1><p class="sous">' + base.length + " lead" + (base.length > 1 ? "s" : "") + '</p></div>' + (estAdmin() && !mesSeuls() && etat.conseillerFiltre ? encartSolde(etat.conseillers.filter(function (c) { return c.id === etat.conseillerFiltre; })[0] || {}) : "") + '</div>' +
      '<div class="tete__actions"><input class="recherche" type="search" placeholder="Rechercher un nom, un e-mail, un téléphone…" value="' + esc(etat.recherche) + '" data-recherche>' +
      (estAdmin() && !mesSeuls() ? '<select class="select" data-conseiller-filtre><option value="">Tous les conseillers</option><option value="reserve"' + (etat.conseillerFiltre === "reserve" ? " selected" : "") + ">Admin · leads mis de côté</option><option value=\"aucun\"" + (etat.conseillerFiltre === "aucun" ? " selected" : "") + ">Non attribués</option>" + etat.conseillers.map(function (c) { return '<option value="' + c.id + '"' + (etat.conseillerFiltre === c.id ? " selected" : "") + ">" + esc(c.nom) + "</option>"; }).join("") + "</select>" : "") +
      '<button class="btn" data-rafraichir>Actualiser</button></div></div>' +
      (estAdmin() ? '<div class="selection-outils"><label class="tout"><input type="checkbox" data-tout> Tout sélectionner (liste affichée)</label></div>' +
        '<div class="barre-attribuer" data-barre-attribuer hidden><strong data-nb></strong><select class="select" data-vers><option value="">Attribuer à…</option>' + etat.conseillers.map(function (c) { return '<option value="' + c.id + '">' + esc(c.nom) + (c.actif ? "" : " (inactif)") + "</option>"; }).join("") + '<option value="aucun">Personne (retirer)</option></select><button class="btn btn--plein" data-appliquer>Attribuer</button><button class="btn" data-relancer-lot>Relancer par e-mail</button><button class="btn btn--danger" data-supprimer-lot>Supprimer</button><button class="lien" data-vider>Annuler la sélection</button></div>' : "") +
      '<div class="tableau-leads" data-liste></div>';
    var dessiner = function () {
      var liste = leadsFiltres();
      // Une colonne par statut, dans l'ordre ; les anciens statuts vont dans « À reclasser »
      // Un lead qui aurait encore un ancien statut s'affiche dans « Nouveau lead »
      var colonnes = STATUTS.map(function (s) { return { s: s, leads: liste.filter(function (l) { return l.statut === s.cle || (s.cle === "nouveau" && !estActuel(l.statut)); }) }; });
      zone.querySelector("[data-liste]").innerHTML = colonnes.map(function (col) {
        var leads = col.leads.slice().sort(priorite);
        return '<section class="colonne colonne--' + col.s.couleur + (leads.length ? "" : " colonne--vide") + '" data-colonne="' + col.s.cle + '"' + (col.s.ancien ? ' data-ancienne' : "") + '>' +
          '<header class="colonne__tete"><span class="badge badge--' + col.s.couleur + '">' + col.s.nom + '</span><span class="colonne__nb">' + leads.length + "</span></header>" +
          '<div class="colonne__cartes">' + (leads.length ? leads.map(carteLead).join("") : '<p class="colonne__vide">Aucun lead</p>') + "</div></section>";
      }).join("") + (liste.length ? "" : '<div class="vide"><p><strong>Aucun lead ici.</strong></p><p>Les nouvelles demandes du site apparaissent automatiquement.</p></div>');
      zone.querySelectorAll("[data-lead]").forEach(function (b) {
        // Pendant le glisser, les colonnes vides réapparaissent pour pouvoir y déposer le lead
        b.addEventListener("dragstart", function (e) { e.dataTransfer.setData("text/plain", b.getAttribute("data-lead")); b.classList.add("carte-lead--glisse"); zone.querySelector("[data-liste]").classList.add("tableau-leads--glisse"); });
        b.addEventListener("dragend", function () { b.classList.remove("carte-lead--glisse"); zone.querySelector("[data-liste]").classList.remove("tableau-leads--glisse"); });
      });
      zone.querySelectorAll("[data-colonne]").forEach(function (col) {
        if (col.hasAttribute("data-ancienne")) return;
        col.addEventListener("dragover", function (e) { e.preventDefault(); col.classList.add("colonne--survol"); });
        col.addEventListener("dragleave", function (e) { if (!col.contains(e.relatedTarget)) col.classList.remove("colonne--survol"); });
        col.addEventListener("drop", function (e) {
          e.preventDefault(); col.classList.remove("colonne--survol");
          var id = Number(e.dataTransfer.getData("text/plain")), cle = col.getAttribute("data-colonne");
          var l = etat.leads.filter(function (x) { return x.id === id; })[0];
          if (!l || l.statut === cle) return;
          changerStatut(l, cle).then(dessiner);
        });
      });
      zone.querySelectorAll("[data-lead]").forEach(function (b) {
        b.onclick = function (e) {
          var plus = e.target.closest("[data-plus-messagerie]");
          if (plus) { var lp = etat.leads.filter(function (x) { return x.id === Number(plus.getAttribute("data-plus-messagerie")); })[0]; if (lp) ajouterMessagerie(lp).then(dessiner); return; }
          if (e.target.closest(".ligne__coche, .carte-lead__coche")) return; ouvrirFiche(Number(b.getAttribute("data-lead"))); };
        b.onkeydown = function (e) { if (e.key === "Enter") ouvrirFiche(Number(b.getAttribute("data-lead"))); };
        b.onkeydown = function (e) { if (e.key === "Enter") ouvrirFiche(Number(b.getAttribute("data-lead"))); };
      });
      zone.querySelectorAll("[data-coche]").forEach(function (c) {
        c.onchange = function () { var id = c.getAttribute("data-coche"); if (c.checked) etat.selection[id] = true; else delete etat.selection[id]; c.closest(".carte-lead").classList.toggle("carte-lead--choisie", c.checked); barre(); };
      });
      var tout = zone.querySelector("[data-tout]");
      if (tout) { tout.checked = liste.length > 0 && liste.every(function (l) { return etat.selection[l.id]; }); tout.onchange = function () { liste.forEach(function (l) { if (tout.checked) etat.selection[l.id] = true; else delete etat.selection[l.id]; }); dessiner(); }; }
      barre();
    };
    var barre = function () {
      var b = zone.querySelector("[data-barre-attribuer]"); if (!b) return;
      var ids = Object.keys(etat.selection);
      b.hidden = !ids.length;
      b.querySelector("[data-nb]").textContent = ids.length + " lead" + (ids.length > 1 ? "s" : "") + " sélectionné" + (ids.length > 1 ? "s" : "");
    };
    dessiner();
    zone.querySelector("[data-recherche]").addEventListener("input", function (e) { etat.recherche = e.target.value; dessiner(); });
    var cf = zone.querySelector("[data-conseiller-filtre]"); if (cf) cf.onchange = function () { etat.conseillerFiltre = cf.value; vueLeads(); };
    var appl = zone.querySelector("[data-appliquer]");
    if (appl) {
      zone.querySelector("[data-vider]").onclick = function () { etat.selection = {}; dessiner(); };
      appl.onclick = function () {
        var vers = zone.querySelector("[data-vers]").value;
        if (!vers) { toast("Choisissez un conseiller.", true); return; }
        var ids = Object.keys(etat.selection).map(Number);
        var cible = vers === "aucun" ? null : vers;
        appl.disabled = true;
        sb.from("leads").update(Object.assign({ conseiller_id: cible }, cible && etat.leads.some(function (x) { return "reserve" in x; }) ? { reserve: false } : {})).in("id", ids).then(function (r) {
          appl.disabled = false;
          if (r.error) { toast("Erreur : " + r.error.message, true); return; }
          sb.from("commentaires").insert(ids.map(function (id) { return { lead_id: id, auteur_id: etat.moi.id, texte: "Attribué à " + nomConseiller(cible), automatique: true }; })).then(function () {});
          if (cible) notifier(ids, cible);
          etat.selection = {};
          Promise.all([chargerLeads(), chargerSoldes()]).then(function () { vueLeads(); toast(ids.length + " lead" + (ids.length > 1 ? "s" : "") + " attribué" + (ids.length > 1 ? "s" : "") + " à " + nomConseiller(cible) + "."); });
        });
      };
    }
    var rel = zone.querySelector("[data-relancer-lot]");
    if (rel) rel.onclick = function () { relancerLeads(Object.keys(etat.selection).map(Number)); };
    var suppr = zone.querySelector("[data-supprimer-lot]");
    if (suppr) suppr.onclick = function () {
      var ids = Object.keys(etat.selection).map(Number);
      if (!ids.length) return;
      supprimerLeads(ids, function () { etat.selection = {}; vueLeads(); });
    };
    zone.querySelector("[data-rafraichir]").onclick = function () { Promise.all([chargerLeads(), chargerActivite(), chargerSoldes()]).then(function () { vueLeads(); majEncart(); toast("Liste à jour."); }); };
  }

  // Relance immédiate (admin) : e-mail au conseiller de chaque lead encore « Nouveau »
  function relancerLeads(ids) {
    var nouveaux = ids.filter(function (id) { var l = etat.leads.filter(function (x) { return x.id === id; })[0]; return l && l.statut === "nouveau" && l.conseiller_id; });
    if (!nouveaux.length) { toast("Aucun lead « Nouveau » attribué dans la sélection.", true); return; }
    sb.auth.getSession().then(function (s) {
      return fetch("/.netlify/functions/espace-admin", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (s.data.session ? s.data.session.access_token : "") }, body: JSON.stringify({ action: "relancer", ids: nouveaux }) });
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j.erreur) { toast(j.erreur, true); return; }
      var msg = j.envoyes ? "Relance envoyée à " + j.envoyes + " conseiller" + (j.envoyes > 1 ? "s" : "") + " (" + j.leads + " lead" + (j.leads > 1 ? "s" : "") + ")." : "Aucune relance envoyée.";
      if (j.sansEmail && j.sansEmail.length) msg += " Sans adresse e-mail : " + j.sansEmail.join(", ") + ".";
      toast(msg, !j.envoyes);
      chargerActivite().then(function () { if (etat.vue === "leads" || etat.vue === "mesleads") vueLeads(); });
    }).catch(function () { toast("Serveur injoignable.", true); });
  }

  // Suppression définitive (admin) : leads et leurs commentaires
  function supprimerLeads(ids, ensuite) {
    var n = ids.length, txt = n > 1 ? n + " leads" : "ce lead";
    if (!window.confirm("Supprimer définitivement " + txt + " ? Les commentaires associés seront aussi supprimés. Cette action est irréversible.")) return;
    sb.from("leads").delete().in("id", ids).select("id").then(function (r) {
      if (r.error) { toast("Suppression impossible : " + r.error.message, true); return; }
      var faits = (r.data || []).map(function (x) { return x.id; });
      if (!faits.length) { toast("Aucun lead supprimé : droit administrateur requis.", true); return; }
      etat.leads = etat.leads.filter(function (l) { return faits.indexOf(l.id) < 0; });
      etat.activite = etat.activite.filter(function (c) { return faits.indexOf(c.lead_id) < 0; });
      toast(faits.length + " lead" + (faits.length > 1 ? "s" : "") + " supprimé" + (faits.length > 1 ? "s" : "") + ".");
      if (ensuite) ensuite();
    });
  }

  // ---------- Fiche d'un lead ----------
  function fermerFiche() {
    etat.leadOuvert = null;
    var f = app.querySelector("[data-fiche]"); if (f) f.hidden = true;
    var v = app.querySelector("[data-voile]"); if (v) v.hidden = true;
  }
  function ouvrirFiche(id, silencieux) {
    var l = etat.leads.filter(function (x) { return x.id === id; })[0];
    if (!l) return;
    etat.leadOuvert = id;
    var fiche = app.querySelector("[data-fiche]");
    fiche.hidden = false; app.querySelector("[data-voile]").hidden = false;
    var tel = (l.telephone || "").replace(/[^\d+]/g, "");
    var wa = tel.replace(/^\+/, "").replace(/^0/, "41");
    var infos = Object.keys(l.donnees || {}).filter(function (k) { return ["prenom", "nom", "email", "telephone", "telephone_complet", "indicatif", "form-name"].indexOf(k) < 0; });
    var s0 = statut(l.statut);
    var d = l.donnees || {};
    var TECH = ["prenom", "nom", "email", "telephone", "telephone_complet", "indicatif", "form-name", "page", "produit", "prime_totale", "prime_mensuelle_estimee", "prime_estimee", "prime_principale", "etape_atteinte", "gclid", "gad_campaignid", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "canton"];
    var reponses = Object.keys(d).filter(function (k) { return TECH.indexOf(k) < 0 && !(/^somme/.test(k) && String(d[k]).trim() === "0"); });
    var origine = [["Page", l.page], ["Formulaire", l.formulaire], ["Source", d.utm_source], ["Campagne", d.utm_campaign], ["Mot-clé", d.utm_term], ["Google Ads", d.gclid || d.gad_campaignid ? (ADS_CAMPAGNES[d.gad_campaignid] || "Oui (clic publicitaire)") : ""]].filter(function (x) { return x[1]; });
    var tuile = function (ic, label, val, lien) { return '<div class="tuile"><span class="tuile__ic">' + ic + '</span><span class="tuile__txt"><small>' + label + "</small>" + (lien ? '<a href="' + esc(lien) + '">' + esc(val) + "</a>" : "<b>" + esc(val) + "</b>") + "</span></div>"; };
    var IC = {
      tel: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
      mail: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>',
      lieu: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>',
      prime: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/></svg>'
    };
    fiche.innerHTML =
      '<div class="fiche__tete"><div class="fiche__identite">' + avatar(nomLead(l), "grand") + '<div><p class="fiche__produit">' + esc(produitNom(l)) + '</p><h2>' + esc(nomLead(l)) + '</h2><p class="fiche__meta">Reçu ' + depuis(l.cree_le) + " · " + date(l.cree_le) + (estAdmin() ? " · Conseiller : <b>" + esc(nomConseiller(l.conseiller_id)) + "</b>" : "") + '</p><div class="fiche__puces"><span class="badge badge--' + s0.couleur + '" data-badge-tete>' + s0.nom + "</span>" + (l.prime ? '<span class="fiche__puce">' + esc(formatPrime(l.prime)) + "</span>" : "") + (l.canton ? '<span class="fiche__puce">' + esc(l.canton) + "</span>" : "") + '</div></div></div><button class="fermer" data-fermer aria-label="Fermer"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="fiche__actions">' +
      (tel ? '<a class="btn btn--plein btn--gros" href="tel:' + esc(tel) + '">Appeler</a>' : "") +
      (wa ? '<a class="btn btn--wa btn--gros" href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a>' : "") +
      (l.email ? '<a class="btn btn--gros" href="mailto:' + esc(l.email) + '">E-mail</a>' : "") + "</div>" +
      '<div class="fiche__corps"><div class="fiche__col"><section class="fiche__bloc fiche__bloc--statut"><div class="statut-ligne"><label class="statut-champ"><span>Statut du lead</span><span class="statut-select statut-select--' + s0.couleur + '"><select data-statut-select>' + (estActuel(l.statut) ? STATUTS : [statut(l.statut)].concat(STATUTS)).map(function (s) { return '<option value="' + s.cle + '"' + (l.statut === s.cle ? " selected" : "") + ">" + s.nom + "</option>"; }).join("") + '</select></span></label>' +
      "</div>" +
      '<p class="messageries">Messageries laissées : <strong data-nb-messageries>' + nbMessageries(l) + '</strong> <button type="button" class="btn btn--petit" data-plus-messagerie-fiche>+1 messagerie</button></p>' +
      (estAdmin() && l.statut === "nouveau" && l.conseiller_id ? '<button type="button" class="lien" data-relancer-lead>Relancer le conseiller par e-mail</button> ' : "") +
      (estAdmin() ? '<button type="button" class="lien lien--danger" data-supprimer-lead>Supprimer ce lead</button>' : "") +
      (estAdmin() ? '<div class="valeur-lead"><span>Valeur du lead</span><div class="valeur-lead__choix">' + [50, 100, 150, 200].map(function (v) { return '<button type="button" class="mini' + (valeurLead(l) === v ? " mini--actif" : "") + '" data-valeur="' + v + '">' + chf(v) + "</button>"; }).join("") + '<input class="select" type="number" min="0" step="10" value="' + valeurLead(l) + '" data-valeur-libre aria-label="Autre valeur (CHF)"></div></div>' : "") +
      (estAdmin() ? '<label class="statut-champ statut-champ--plein"><span>Conseiller</span><select class="select" data-attribuer><option value="">Non attribué</option>' + etat.conseillers.map(function (c) { return '<option value="' + c.id + '"' + (l.conseiller_id === c.id ? " selected" : "") + ">" + esc(c.nom) + "</option>"; }).join("") + "</select></label>" : "") +
      "</section>" +
      '<section class="fiche__bloc"><h3>Informations du client</h3><div class="tuiles">' +
        (l.telephone ? tuile(IC.tel, "Téléphone", telLisible(l.telephone), "tel:" + tel) : "") +
        (l.email ? tuile(IC.mail, "E-mail", l.email, "mailto:" + l.email) : "") +
        (l.canton ? tuile(IC.lieu, "Canton / NPA", l.canton) : "") +
        (l.prime ? tuile(IC.prime, "Prime estimée", formatPrime(l.prime)) : "") +
      "</div>" +
      (reponses.length ? '<h4 class="sous-titre">Sa demande</h4><dl class="details">' + reponses.map(function (k) { return '<div class="details__ligne"><dt>' + esc(nomChamp(k)) + "</dt><dd>" + esc(valeurChamp(d[k])) + "</dd></div>"; }).join("") + "</dl>" : "") +
      (origine.length ? '<h4 class="sous-titre">Provenance</h4><dl class="details details--doux">' + origine.map(function (x) { return '<div class="details__ligne"><dt>' + x[0] + "</dt><dd>" + esc(x[1]) + "</dd></div>"; }).join("") + "</dl>" : "") +
      "</section></div>" +
      '<div class="fiche__col fiche__col--com"><section class="fiche__bloc fiche__bloc--com"><h3>Suivi et commentaires <span class="compteur" data-compteur></span></h3>' +
      '<ol class="fil-suivi" data-commentaires><li class="chargement">Chargement…</li></ol>' +
      '<form class="commentaire-form" data-commenter>' +
      '<textarea name="texte" rows="3" placeholder="Où en êtes-vous avec ce client ? Ex. Rappelé, RDV jeudi 14 h chez lui." required></textarea>' +
      '<div class="commentaire-form__pied"><small>Entrée : publier · Maj + Entrée : nouvelle ligne</small><button class="btn btn--plein" type="submit">Publier</button></div></form>' +
      '</section></div></div>';
    fiche.querySelector("[data-fermer]").onclick = fermerFiche;
    var maj = function (champs, note) {
      return sb.from("leads").update(champs).eq("id", l.id).select().single().then(function (r) {
        if (r.error) { toast("Enregistrement impossible : " + r.error.message, true); return; }
        Object.assign(l, r.data);
        if (note) {
          var c = { lead_id: l.id, auteur_id: etat.moi.id, texte: note, automatique: true };
          etat.activite.unshift(Object.assign({ cree_le: new Date().toISOString() }, c));
          sb.from("commentaires").insert(c).then(chargerCommentaires);
        }
        toast("Enregistré.");
        if (etat.vue === "leads" || etat.vue === "mesleads") vueLeads();
      });
    };
    var choixStatut = fiche.querySelector("[data-statut-select]");
    choixStatut.onchange = function () {
      var cle = choixStatut.value; if (cle === l.statut) return;
      var avant = statut(l.statut).nom;
      choixStatut.parentNode.className = "statut-select statut-select--" + statut(cle).couleur;
      maj({ statut: cle }, "Statut : " + avant + " → " + statut(cle).nom).then(function () {
        if (cle === "signe") { confettis(); toast("Bravo, contrat signé !"); }
        ouvrirFiche(l.id, true);
      });
    };
    var rl = fiche.querySelector("[data-relancer-lead]"); if (rl) rl.onclick = function () { relancerLeads([l.id]); };
    // Valeur du lead (admin) : CHF 50 de base, plus pour un super lead ; déduite du solde d'un conseiller à la pièce
    var poserValeur = function (v) {
      v = Math.max(0, Math.round(Number(v) || 0));
      if (v === valeurLead(l)) return;
      maj({ valeur: v }, "Valeur du lead : " + chf(valeurLead(l)) + " → " + chf(v)).then(function () { return chargerSoldes(); }).then(function () { ouvrirFiche(l.id, true); if (etat.vue === "leads" || etat.vue === "mesleads") vueLeads(); });
    };
    fiche.querySelectorAll("[data-valeur]").forEach(function (b) { b.onclick = function () { poserValeur(b.getAttribute("data-valeur")); }; });
    var vl = fiche.querySelector("[data-valeur-libre]"); if (vl) vl.onchange = function () { poserValeur(vl.value); };
    var pm = fiche.querySelector("[data-plus-messagerie-fiche]");
    if (pm) pm.onclick = function () {
      // Encore une messagerie : compteur +1 ; si le lead n'est pas déjà en « Messagerie », il y passe (ce qui compte aussi pour 1)
      var suite = l.statut === "messagerie" ? ajouterMessagerie(l) : maj({ statut: "messagerie" }, "Statut : " + statut(l.statut).nom + " → Messagerie");
      Promise.resolve(suite).then(function () { ouvrirFiche(l.id, true); if (etat.vue === "leads" || etat.vue === "mesleads") vueLeads(); });
    };
    var sl = fiche.querySelector("[data-supprimer-lead]");
    if (sl) sl.onclick = function () { supprimerLeads([l.id], function () { delete etat.selection[l.id]; fermerFiche(); rendre(); }); };
    var at = fiche.querySelector("[data-attribuer]"); if (at) at.onchange = function () { maj(Object.assign({ conseiller_id: at.value || null }, at.value && "reserve" in l ? { reserve: false } : {}), "Attribué à " + nomConseiller(at.value || null)); if (at.value) notifier([l.id], at.value); };
    var form = fiche.querySelector("[data-commenter]");
    var zoneTexte = form.texte;
    var ajuster = function () { zoneTexte.style.height = "auto"; zoneTexte.style.height = Math.min(zoneTexte.scrollHeight + 2, 260) + "px"; };
    zoneTexte.addEventListener("input", ajuster);
    zoneTexte.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.onsubmit(e); } });
    form.querySelectorAll("[data-suggestion]").forEach(function (b) {
      b.onclick = function () { zoneTexte.value = (zoneTexte.value ? zoneTexte.value.replace(/\s*$/, "") + ". " : "") + b.textContent; zoneTexte.focus(); ajuster(); };
    });
    form.onsubmit = function (e) {
      e.preventDefault();
      var texte = zoneTexte.value.trim(); if (!texte) return;
      var bouton = form.querySelector("button[type=submit]"); bouton.disabled = true;
      sb.from("commentaires").insert({ lead_id: l.id, auteur_id: etat.moi.id, texte: texte }).then(function (r) {
        bouton.disabled = false;
        if (r.error) { toast("Commentaire non enregistré : " + r.error.message, true); return; }
        etat.activite.unshift({ lead_id: l.id, auteur_id: etat.moi.id, texte: texte, automatique: false, cree_le: new Date().toISOString() });
        zoneTexte.value = ""; ajuster(); chargerCommentaires();
        if (etat.vue === "leads" || etat.vue === "mesleads") vueLeads();
      });
    };
    function chargerCommentaires() {
      sb.from("commentaires").select("*").eq("lead_id", l.id).order("cree_le", { ascending: true }).then(function (r) {
        var ol = fiche.querySelector("[data-commentaires]"); if (!ol) return;
        var liste = r.data || [];
        var cpt = fiche.querySelector("[data-compteur]"); if (cpt) cpt.textContent = liste.filter(function (c) { return !c.automatique; }).length || "";
        ol.innerHTML = liste.length ? liste.map(function (c) {
          var auteur = c.auteur_id ? nomConseiller(c.auteur_id) : "Assuravia";
          if (c.automatique) return '<li class="auto"><span class="auto__point"></span><span>' + esc(c.texte) + ' <em>· ' + esc(auteur) + ", " + depuis(c.cree_le) + "</em></span></li>";
          return '<li class="bulle' + (c.auteur_id === etat.moi.id ? " bulle--moi" : "") + '">' + avatar(auteur, "petit") + '<div class="bulle__corps"><p class="fil-suivi__tete"><strong>' + esc(auteur) + "</strong> <span>" + depuis(c.cree_le) + " · " + date(c.cree_le) + "</span></p><p class=\"bulle__texte\">" + esc(c.texte).replace(/\n/g, "<br>") + "</p></div></li>";
        }).join("") : '<li class="vide-mini">Aucun commentaire pour l\'instant. Notez ici chaque échange avec le client.</li>';
        ol.scrollTop = ol.scrollHeight;
      });
    }
    chargerCommentaires();
    if (!silencieux) fiche.scrollTop = 0;
  }

  // ---------- Suivi du mois : une case par conseiller (objectif, reçu, rythme, leads possibles, plafond par jour) ----------
  function suiviConseiller(c) {
    var now = new Date(), debutMois = new Date(now.getFullYear(), now.getMonth(), 1), finMois = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    var debutJour = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var siens = etat.leads.filter(function (l) { return l.conseiller_id === c.id; });
    var duMois = siens.filter(function (l) { return new Date(l.cree_le) >= debutMois; });
    var recu = duMois.reduce(function (t, l) { return t + valeurLead(l); }, 0);
    var aujourdhui = siens.filter(function (l) { return new Date(l.cree_le) >= debutJour; }).length;
    var piece = c.type === "piece", so = (etat.soldes || {})[c.id] || {};
    var solde = so.solde !== undefined ? Number(so.solde) : Number(c.credit || 0);
    var fixe = c.objectif_mois != null && c.objectif_mois !== "" ? Number(c.objectif_mois) : null;
    // Sans objectif fixé, un conseiller à la pièce vise ce qu'il peut encore payer ce mois : reçu + solde
    var objectif = fixe !== null ? fixe : piece ? recu + Math.max(0, solde) : null;
    var frac = (now - debutMois) / (finMois - debutMois);
    var restants = piece ? Math.max(0, Math.floor(solde / VALEUR_BASE)) : objectif !== null ? Math.max(0, Math.floor((objectif - recu) / VALEUR_BASE)) : null;
    var rythme = "aucun", texte = "Pas d'objectif";
    if (objectif) {
      var attendu = objectif * frac;
      if (recu >= objectif) { rythme = "atteint"; texte = "Objectif atteint"; }
      else if (attendu < VALEUR_BASE) { rythme = "heure"; texte = "À l'heure"; }
      else if (recu > attendu * 1.2) { rythme = "avance"; texte = "En avance"; }
      else if (recu < attendu * 0.8) { rythme = "retard"; texte = "En retard"; }
      else { rythme = "heure"; texte = "À l'heure"; }
    }
    return { piece: piece, solde: solde, fixe: fixe, objectif: objectif, recu: recu, nb: duMois.length, aujourdhui: aujourdhui, frac: frac, restants: restants, rythme: rythme, texte: texte };
  }
  function blocSuivi() {
    var mois = new Date().toLocaleDateString("fr-CH", { month: "long", year: "numeric" });
    return '<h2 class="titre-section">Suivi du mois <small>' + esc(mois) + "</small></h2>" +
      '<p class="sous sous--section">La barre montre les leads reçus ce mois face à l\'objectif ; le trait vertical, où le conseiller devrait en être aujourd\'hui. Le plafond par jour limite les leads attribués automatiquement (vide : pas de plafond). Types de leads : le conseiller ne reçoit que ces produits (aucun type : il reçoit tout).</p>' +
      (etat.suiviErreur || (etat.conseillers.length && !("types_leads" in etat.conseillers[0])) ? '<p class="alerte">Pour enregistrer l\'objectif du mois, le plafond par jour et les types de leads, lancez une fois le script espace/maj-6-suivi-du-mois.sql dans Supabase (SQL Editor).</p>' : "") +
      '<div class="suivis">' + etat.conseillers.map(function (c) {
        var x = suiviConseiller(c), pct = x.objectif ? Math.min(100, x.recu / x.objectif * 100) : 0;
        return '<article class="suivi suivi--' + x.rythme + (c.actif ? "" : " suivi--inactif") + '" data-suivi="' + c.id + '">' +
          '<header class="suivi__tete"><strong>' + esc(c.nom) + '</strong><span class="suivi__formule">' + (x.piece ? "À la pièce" : "Au budget") + (c.actif ? "" : " · inactif") + "</span></header>" +
          '<p class="suivi__budget"><span>' + (x.piece ? "Solde" : "Budget") + "</span><strong>" + (x.piece ? chf(x.solde) : x.fixe !== null ? chf(x.fixe) + " / mois" : "Non défini") + "</strong></p>" +
          '<div class="suivi__rythme"><div class="suivi__barre" role="img" aria-label="' + esc(x.texte) + '"><span class="suivi__rempli" style="width:' + pct.toFixed(1) + '%"></span>' + (x.objectif ? '<span class="suivi__repere" style="left:' + (x.frac * 100).toFixed(1) + '%"></span>' : "") + '</div><span class="suivi__etat">' + esc(x.texte) + "</span></div>" +
          '<dl class="suivi__chiffres">' +
            "<div><dt>Reçu ce mois</dt><dd>" + x.nb + " lead" + (x.nb > 1 ? "s" : "") + " · " + chf(x.recu) + "</dd></div>" +
            "<div><dt>Leads encore possibles</dt><dd>" + (x.restants === null ? "Sans limite" : x.restants) + "</dd></div>" +
            '<div><dt><label for="obj-' + c.id + '">Objectif du mois</label></dt><dd><input class="select champ-chf" id="obj-' + c.id + '" type="number" step="50" min="0" data-objectif value="' + (x.fixe !== null ? x.fixe : "") + '" placeholder="' + (x.piece ? "Auto · " + Math.round(x.objectif || 0) : "CHF") + '"></dd></div>' +
            '<div><dt><label for="plaf-' + c.id + '">Plafond par jour</label></dt><dd><input class="select champ-chf" id="plaf-' + c.id + '" type="number" step="1" min="0" data-plafond value="' + (c.plafond_jour || "") + '" placeholder="Aucun"><small>Aujourd\'hui : ' + x.aujourdhui + (c.plafond_jour ? " / " + c.plafond_jour : "") + "</small></dd></div>" +
          "</dl>" +
          '<div class="suivi__types"><p class="suivi__types-titre">Types de leads</p><div class="suivi__puces" data-types></div>' +
          '<select class="select" data-type-ajout aria-label="Ajouter un type de lead pour ' + esc(c.nom) + '"></select></div>' +
          '<button class="btn btn--petit btn--plein suivi__enregistrer" data-suivi-enregistrer>Enregistrer</button>' +
          "</article>";
      }).join("") + "</div>";
  }
  function brancherSuivi(zone) {
    var PRODUITS = C.produits || {};
    var nomType = function (k) { return PRODUITS[k] || k; };
    zone.querySelectorAll("[data-suivi]").forEach(function (art) {
      var id = art.getAttribute("data-suivi");
      var c = etat.conseillers.filter(function (x) { return x.id === id; })[0] || {};
      // Types de leads : liste modifiable en puces ; vide = le conseiller reçoit tous les types
      var types = Array.isArray(c.types_leads) ? c.types_leads.slice() : [];
      var puces = art.querySelector("[data-types]"), choix = art.querySelector("[data-type-ajout]");
      var dessiner = function () {
        puces.innerHTML = types.length ? types.map(function (k) { return '<span class="puce">' + esc(nomType(k)) + '<button type="button" class="puce__x" data-retirer="' + esc(k) + '" aria-label="Retirer ' + esc(nomType(k)) + '">×</button></span>'; }).join("") : '<span class="suivi__tous">Tous les types</span>';
        choix.innerHTML = '<option value="">+ Ajouter un type de lead</option>' + Object.keys(PRODUITS).filter(function (k) { return types.indexOf(k) < 0; }).sort(function (a, b) { return nomType(a).localeCompare(nomType(b)); }).map(function (k) { return '<option value="' + esc(k) + '">' + esc(nomType(k)) + "</option>"; }).join("");
        puces.querySelectorAll("[data-retirer]").forEach(function (b) { b.onclick = function () { types = types.filter(function (k) { return k !== b.getAttribute("data-retirer"); }); dessiner(); }; });
      };
      choix.onchange = function () { if (choix.value) { types.push(choix.value); dessiner(); } };
      dessiner();
      art.querySelector("[data-suivi-enregistrer]").onclick = function () {
        var o = art.querySelector("[data-objectif]").value, p = art.querySelector("[data-plafond]").value;
        var champs = { objectif_mois: o === "" ? null : Number(o), plafond_jour: p === "" || Number(p) <= 0 ? null : Math.round(Number(p)), types_leads: types.length ? types : null };
        sb.from("conseillers").update(champs).eq("id", id).then(function (r) {
          if (r.error) { etat.suiviErreur = /objectif_mois|plafond_jour|types_leads/.test(r.error.message); toast(etat.suiviErreur ? "Lancez d'abord le script espace/maj-6-suivi-du-mois.sql dans Supabase (SQL Editor)." : "Erreur : " + r.error.message, true); return; }
          etat.suiviErreur = false;
          chargerConseillers().then(function () { vueConseillers(); toast("Suivi du mois enregistré."); });
        });
      };
    });
  }

  // ---------- Conseillers et répartition (admin) ----------
  function vueConseillers() {
    var zone = app.querySelector("[data-contenu]");
    zone.classList.add("contenu--large");
    var mois = Date.now() - 30 * 86400000;
    zone.innerHTML =
      '<div class="tete"><div><h1>Conseillers et répartition</h1><p class="sous">Un lead qui relève d\'une règle par page ou formulaire (plus bas) va aux conseillers de cette règle. Les autres vont aux conseillers à la pièce dont le solde couvre un lead (CHF 50), en commençant par le plus gros solde. Personne de disponible : le lead reste à attribuer.</p></div></div>' +
      '' + (C.mail ? "" : '<p class="alerte">Notifications par e-mail : l\'envoi n\'est pas encore configuré. Ajoutez la variable RESEND_API_KEY dans Netlify (voir espace/LISEZMOI.md), puis republiez. Les choix faits ici seront appliqués dès que ce sera fait.</p>') +
      blocSuivi() +
      '<h2 class="titre-section">Conseillers</h2><p class="sous sous--section">Au budget : les leads ne sont pas décomptés. À la pièce : chaque lead attribué est déduit du solde à sa valeur (CHF 50 par défaut, plus pour un super lead). Un lead réattribué ou supprimé est remboursé. « Ajouter » augmente le crédit.</p>' +
      (etat.soldesErreur ? '<p class="alerte">Pour activer les formules et les soldes, lancez une fois le script espace/maj-4-conseillers-piece.sql dans Supabase (SQL Editor).</p>' : "") +
      '<div class="tableau tableau--conseillers"><table><thead><tr><th>Conseiller</th><th>Rôle</th><th>Formule</th><th>Solde</th><th>Ajouter</th><th>Actif</th><th>Notif.</th><th></th></tr></thead><tbody>' +
      etat.conseillers.map(function (c) {
        var so = (etat.soldes || {})[c.id] || {}, piece = c.type === "piece", solde = so.solde !== undefined ? Number(so.solde) : Number(c.credit || 0);
        return '<tr data-c="' + c.id + '"><td><strong>' + esc(c.nom) + "</strong><small>" + esc(c.email || "") + "</small></td>" +
          '<td><select class="select" data-role><option value="conseiller"' + (c.role === "conseiller" ? " selected" : "") + '>Conseiller</option><option value="admin"' + (c.role === "admin" ? " selected" : "") + ">Admin</option></select></td>" +
          '<td><select class="select" data-type><option value="budget"' + (piece ? "" : " selected") + '>Au budget</option><option value="piece"' + (piece ? " selected" : "") + ">À la pièce</option></select></td>" +
          "<td>" + (piece ? '<strong class="' + (solde <= 0 ? "solde-negatif" : "") + '">' + chf(solde) + "</strong><small>" + (so.leads_factures || 0) + " lead" + ((so.leads_factures || 0) > 1 ? "s" : "") + " · crédit " + chf(c.credit) + "</small>" : '<span class="zero">–</span>') + "</td>" +
          '<td><input class="select champ-chf" type="number" step="10" placeholder="CHF" data-ajout aria-label="Ajouter du crédit (CHF)"' + (piece ? "" : " disabled") + "></td>" +
          '<td><label class="interrupteur"><input type="checkbox" data-actif' + (c.actif ? " checked" : "") + "><span></span></label></td>" +
          '<td><label class="interrupteur" title="Recevoir un e-mail à chaque lead attribué"><input type="checkbox" data-notif' + (c.notif_email ? " checked" : "") + (c.email ? "" : " disabled") + "><span></span></label></td>" +
          '<td class="actions-cellule"><button class="btn btn--petit btn--plein" data-enregistrer>Enregistrer</button><button class="lien" data-reinit>Mot de passe</button>' + (c.id !== etat.moi.id ? '<button class="lien lien--rouge" data-supprimer>Supprimer</button>' : "") + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<div data-regles></div>' +
      '<div data-reserve></div>' +
      '<form class="carte inviter" data-inviter><h2>Ajouter un conseiller</h2><p class="sous">Vous créez son accès avec un mot de passe provisoire à lui transmettre. À sa première connexion, il doit choisir son propre mot de passe.</p>' +
      '<div class="grille4 grille3"><label>Nom<input class="select" name="nom" required placeholder="Jean Dupont"></label><label>E-mail<input class="select" type="email" name="email" required placeholder="jean@exemple.ch"></label><label>Mot de passe provisoire<input class="select" name="provisoire" required minlength="10" value="' + motProvisoire() + '"></label></div>' +
      '<div class="inviter__actions"><button class="btn btn--plein" type="submit">Créer l\'accès</button><button class="lien" type="button" data-par-email>ou l\'inviter par e-mail (lien pour choisir son mot de passe)</button></div></form>';
    zone.querySelectorAll("tr[data-c]").forEach(function (tr) {
      var id = tr.getAttribute("data-c");
      tr.querySelector("[data-enregistrer]").onclick = function () {
        var c = etat.conseillers.filter(function (x) { return x.id === id; })[0];
        var champs = { actif: tr.querySelector("[data-actif]").checked, role: tr.querySelector("[data-role]").value, notif_email: tr.querySelector("[data-notif]").checked };
        var type = tr.querySelector("[data-type]").value, ajout = Number(tr.querySelector("[data-ajout]").value) || 0;
        if (!etat.soldesErreur) { champs.type = type; champs.credit = Math.round((Number(c.credit || 0) + ajout) * 100) / 100; }
        sb.from("conseillers").update(champs).eq("id", id).then(function (r) {
          if (r.error) { toast(/notif_email/.test(r.error.message) ? "Lancez d'abord le script espace/maj-2-notifications.sql dans Supabase (SQL Editor)." : /type|credit/.test(r.error.message) ? "Lancez d'abord le script espace/maj-4-conseillers-piece.sql dans Supabase (SQL Editor)." : "Erreur : " + r.error.message, true); return; }
          Promise.all([chargerConseillers(), chargerSoldes()]).then(function () { vueConseillers(); toast(ajout ? chf(ajout) + " ajoutés au crédit de " + c.nom + "." : "Conseiller enregistré."); });
        });
      };
      tr.querySelector("[data-notif]").onchange = function () { tr.querySelector("[data-enregistrer]").click(); };
      tr.querySelector("[data-type]").onchange = function () { tr.querySelector("[data-ajout]").disabled = this.value !== "piece"; };
      var sup = tr.querySelector("[data-supprimer]");
      if (sup) sup.onclick = function () { supprimerConseiller(id); };
      tr.querySelector("[data-reinit]").onclick = function () {
        var c = etat.conseillers.filter(function (x) { return x.id === id; })[0];
        var mdp = prompt("Nouveau mot de passe provisoire pour " + c.nom + " (au moins 10 caractères). Il devra le changer à sa prochaine connexion.", motProvisoire());
        if (!mdp) return;
        if (mdp.length < 10) { toast("Au moins 10 caractères.", true); return; }
        appelAdmin({ action: "provisoire", id: id, email: c.email, mot_de_passe: mdp }).then(function (ok) { if (ok) afficherAcces(c.nom, c.email, mdp); });
      };
    });
    brancherSuivi(zone);
    vueRegles(zone.querySelector("[data-regles]"));
    vueReserve(zone.querySelector("[data-reserve]"));
    var f = zone.querySelector("[data-inviter]");
    f.onsubmit = function (e) {
      e.preventDefault();
      var b = f.querySelector("button[type=submit]"); b.disabled = true;
      var email = f.email.value.trim(), mdp = f.provisoire.value.trim(), nom = f.nom.value.trim();
      appelAdmin({ action: "creer", nom: nom, email: email, poids: 1, mot_de_passe: mdp }).then(function (ok) {
        b.disabled = false;
        if (ok) { chargerConseillers().then(function () { vueConseillers(); afficherAcces(nom, email, mdp); }); }
      });
    };
    f.querySelector("[data-par-email]").onclick = function () {
      if (!f.nom.value.trim() || !f.email.checkValidity() || !f.email.value) { f.reportValidity(); return; }
      appelAdmin({ action: "inviter", nom: f.nom.value.trim(), email: f.email.value.trim(), poids: 1 }).then(function (ok) {
        if (ok) { toast("Invitation envoyée à " + f.email.value.trim() + "."); chargerConseillers().then(vueConseillers); }
      });
    };
  }

  // ---------- Répartition par page ou formulaire (admin) ----------
  function chargerReserve() {
    return sb.from("regles_reserve").select("*").order("id").then(function (r) { etat.reserveErreur = !!r.error; etat.reserve = r.data || []; });
  }
  function chargerRegles() {
    return sb.from("regles").select("*").then(function (r) { etat.reglesErreur = !!r.error; etat.regles = r.data || []; });
  }
  var FORMS = C.formulaires || {};
  function nomSource(s) {
    if (s.indexOf("produit:") === 0) { var k = s.slice(8); return "Type de lead : " + ((C.produits || {})[k] || k); }
    if (s.charAt(0) === "/") return s === "/lp/" ? "Pages publicitaires (/lp/)" : "Page " + s;
    return FORMS[s] ? FORMS[s].nom : s;
  }
  function detailSource(s) {
    if (s.indexOf("produit:") === 0) return "Tous les leads de ce type, quels que soient la page et le formulaire";
    if (s.charAt(0) === "/") return "Tous les formulaires des adresses qui commencent par " + s;
    var pages = FORMS[s] ? FORMS[s].pages : [];
    if (pages.length > 3) return "Formulaire « " + s + " », présent sur " + pages.length + " pages";
    return "Formulaire « " + s + " »" + (pages.length ? " · " + pages.join(", ") : "");
  }
  // ---------- Leads mis de côté (admin) : critères qui rangent un lead sous « Admin », sans conseiller ----------
  function vueReserve(boite) {
    var regles = etat.reserve || [];
    var PRODUITS = C.produits || {};
    var choixProduit = function (v) { return '<select class="select" data-produit><option value="">Tous les leads</option>' + Object.keys(PRODUITS).sort(function (a, b) { return PRODUITS[a].localeCompare(PRODUITS[b]); }).map(function (k) { return '<option value="' + esc(k) + '"' + (v === k ? " selected" : "") + ">" + esc(PRODUITS[k]) + "</option>"; }).join("") + "</select>"; };
    var champ = function (v, attr, ph) { return '<input class="select champ-montant" type="number" min="0" step="100" placeholder="' + ph + '" value="' + (v === null || v === undefined ? "" : Number(v)) + '" ' + attr + ">"; };
    boite.innerHTML =
      '<h2 class="titre-section">Leads mis de côté (Admin)</h2><p class="sous sous--section">Un lead du type choisi qui atteint tous les critères d\'une règle active n\'est attribué à personne : il est rangé sous « Admin » (filtre « Admin · leads mis de côté » de Tous les leads) et vous l\'attribuez vous-même. Laissez un critère vide pour l\'ignorer. Les règles par page et les conseillers à la pièce ne s\'appliquent pas à ces leads.</p>' +
      (etat.reserveErreur ? '<p class="alerte">Pour activer cette fonction, lancez une fois le script espace/maj-5-mise-de-cote.sql dans Supabase (SQL Editor).</p>' : "") +
      '<div class="tableau tableau--conseillers"><table><thead><tr><th>Nom de la règle</th><th>Type de lead</th><th>Prime estimée au moins (CHF)</th><th>Chiffre d\'affaires au moins (CHF)</th><th>Active</th><th></th></tr></thead><tbody>' +
      regles.map(function (r) {
        return '<tr data-r="' + r.id + '"><td><input class="select" data-nom value="' + esc(r.nom) + '" placeholder="Ex. Gros clients"></td><td>' + choixProduit(r.produit || "") + "</td><td>" + champ(r.prime_min, "data-prime", "–") + "</td><td>" + champ(r.ca_min, "data-ca", "–") + '</td><td><label class="interrupteur"><input type="checkbox" data-actif' + (r.actif ? " checked" : "") + '><span></span></label></td><td class="actions-cellule"><button class="btn btn--petit btn--plein" data-enreg>Enregistrer</button><button class="lien lien--rouge" data-suppr>Supprimer</button></td></tr>';
      }).join("") +
      '<tr data-nouvelle-regle><td><input class="select" data-nom placeholder="Nouvelle règle, ex. Grosses RC pro"></td><td>' + choixProduit("") + "</td><td>" + champ(null, "data-prime", "Ex. 2000") + "</td><td>" + champ(null, "data-ca", "Ex. 1000000") + '</td><td></td><td class="actions-cellule"><button class="btn btn--petit" data-creer>Ajouter la règle</button></td></tr>' +
      "</tbody></table></div>";
    var lire = function (tr) {
      var n = function (sel) { var v = tr.querySelector(sel).value; return v === "" ? null : Math.max(0, Number(v)); };
      return { nom: tr.querySelector("[data-nom]").value.trim(), produit: tr.querySelector("[data-produit]").value || null, prime_min: n("[data-prime]"), ca_min: n("[data-ca]") };
    };
    var fini = function (msg) { return function (r) { if (r.error) { toast(/produit/.test(r.error.message) ? "Relancez le script espace/maj-5-mise-de-cote.sql dans Supabase (SQL Editor) : il ajoute le type de lead." : "Erreur : " + r.error.message, true); return; } chargerReserve().then(function () { vueReserve(boite); toast(msg); }); }; };
    boite.querySelectorAll("tr[data-r]").forEach(function (tr) {
      var id = Number(tr.getAttribute("data-r"));
      tr.querySelector("[data-enreg]").onclick = function () {
        var v = lire(tr); v.actif = tr.querySelector("[data-actif]").checked;
        if (v.prime_min === null && v.ca_min === null) { toast("Indiquez au moins un critère.", true); return; }
        sb.from("regles_reserve").update(v).eq("id", id).then(fini("Règle enregistrée."));
      };
      tr.querySelector("[data-actif]").onchange = function () { tr.querySelector("[data-enreg]").click(); };
      tr.querySelector("[data-suppr]").onclick = function () { if (confirm("Supprimer cette règle de mise de côté ?")) sb.from("regles_reserve").delete().eq("id", id).then(fini("Règle supprimée.")); };
    });
    var tn = boite.querySelector("tr[data-nouvelle-regle]");
    tn.querySelector("[data-creer]").onclick = function () {
      var v = lire(tn);
      if (v.prime_min === null && v.ca_min === null) { toast("Indiquez au moins un critère : prime estimée ou chiffre d'affaires.", true); return; }
      if (!v.nom) v.nom = "Mise de côté";
      sb.from("regles_reserve").insert(v).then(fini("Règle ajoutée : les prochains leads concernés seront mis de côté."));
    };
  }
  function ligneRegle(c, v) {
    return '<div class="regle__part"><span>' + esc(c.nom) + '</span><span class="regle__saisie"><input class="select" type="number" min="0" max="100" value="' + v + '" data-c="' + c.id + '" aria-label="Pourcentage pour ' + esc(c.nom) + '"><em>%</em><button type="button" class="lien lien--rouge" data-retirer="' + c.id + '" title="Retirer">Retirer</button></span></div>';
  }
  function vueRegles(boite) {
    etat.brouillons = etat.brouillons || [];
    var actifs = etat.conseillers.filter(function (c) { return c.actif; });
    var sources = [];
    etat.regles.forEach(function (r) { if (sources.indexOf(r.source) < 0) sources.push(r.source); });
    etat.brouillons.forEach(function (s) { if (sources.indexOf(s) < 0) sources.push(s); });
    var rang = function (x) { return x.indexOf("produit:") === 0 ? 0 : x.charAt(0) === "/" ? 1 : 2; };
    sources.sort(function (a, b) { return rang(a) - rang(b) || nomSource(a).localeCompare(nomSource(b)); });
    var PRODS = C.produits || {};
    var optionsProduits = Object.keys(PRODS).filter(function (k) { return sources.indexOf("produit:" + k) < 0; }).sort(function (a, b) { return PRODS[a].localeCompare(PRODS[b]); })
      .map(function (k) { return '<option value="produit:' + esc(k) + '">' + esc(PRODS[k]) + "</option>"; }).join("");
    var poids = function (s, id) { var r = etat.regles.filter(function (x) { return x.source === s && x.conseiller_id === id; })[0]; return r ? r.poids : 0; };
    var optionsForms = Object.keys(FORMS).filter(function (k) { return sources.indexOf(k) < 0; }).sort(function (a, b) { return FORMS[a].nom.localeCompare(FORMS[b].nom); })
      .map(function (k) { return '<option value="' + esc(k) + '">' + esc(FORMS[k].nom) + " — " + esc(FORMS[k].pages.length > 3 ? FORMS[k].pages.length + " pages" : FORMS[k].pages[0] || k) + "</option>"; }).join("");
    var optionsPages = ["/lp/"].concat(C.pages || []).filter(function (k) { return sources.indexOf(k) < 0; })
      .map(function (k) { return '<option value="' + esc(k) + '">' + esc(nomSource(k)) + "</option>"; }).join("");
    boite.innerHTML =
      '<h2 class="titre-section">Répartition par type de lead, page ou formulaire</h2><p class="sous sous--section">Pour une source choisie (utile pour les conseillers au budget), ces parts décident qui reçoit le lead. Un conseiller à la pièce sans solde suffisant est sauté. Une règle de type de lead (ex. Assurance bâtiment) passe avant une règle de page, qui passe avant une règle de formulaire. Ajoutez les conseillers voulus avec leur pourcentage, par exemple 70 % et 30 %.</p>' +
      (etat.reglesErreur ? '<div class="alerte">Pour activer cette fonction, exécutez une fois le fichier <strong>espace/maj-1-repartition-par-source.sql</strong> dans Supabase › SQL Editor.</div>' : "") +
      '<div class="regles">' + (sources.length ? sources.map(function (s) {
        // Seuls les conseillers qui ont une part apparaissent ; on en ajoute avec « Ajouter un conseiller »
        var avec = actifs.filter(function (c) { return (Number(poids(s, c.id)) || 0) > 0; });
        return '<div class="regle" data-source="' + esc(s) + '"><div class="regle__tete"><div><strong>' + esc(nomSource(s)) + "</strong><small>" + esc(detailSource(s)) + '</small></div><button class="lien" data-suppr>Supprimer la règle</button></div>' +
          '<div class="regle__parts" data-parts>' + avec.map(function (c) { return ligneRegle(c, Number(poids(s, c.id)) || 0); }).join("") + "</div>" +
          '<div class="regle__ajout"><select class="select" data-ajout-c><option value="">Ajouter un conseiller…</option>' + actifs.map(function (c) { return '<option value="' + c.id + '">' + esc(c.nom) + "</option>"; }).join("") + '</select><input class="select" type="number" min="1" max="100" placeholder="%" data-ajout-pct aria-label="Pourcentage"><button class="btn btn--petit" data-ajout-ok>Ajouter</button></div>' +
          '<div class="regle__pied"><span class="regle__info" data-info></span><button class="btn btn--petit btn--plein" data-enreg>Enregistrer</button></div></div>';
      }).join("") : '<p class="vide-mini">Aucune règle : tous les leads vont aux conseillers à la pièce qui ont du solde.</p>') + "</div>" +
      '<div class="ajout-regle"><select class="select" data-nouvelle><option value="">Ajouter une règle pour…</option><optgroup label="Un type de lead">' + optionsProduits + '</optgroup><optgroup label="Un formulaire">' + optionsForms + '</optgroup><optgroup label="Une page (et ses sous-pages)">' + optionsPages + '</optgroup></select><button class="btn" data-ajouter>Ajouter</button></div>';
    boite.querySelectorAll(".regle").forEach(function (bloc) {
      var s = bloc.getAttribute("data-source");
      var retires = {};
      var zoneParts = bloc.querySelector("[data-parts]");
      var recalcul = function () {
        var tot = 0, n = 0;
        zoneParts.querySelectorAll("input[data-c]").forEach(function (i) { tot += Math.max(0, parseInt(i.value, 10) || 0); n++; });
        bloc.querySelector("[data-info]").textContent = !n ? "Aucun conseiller : ces leads vont aux conseillers à la pièce." : "Total : " + tot + " %" + (tot !== 100 ? " (les parts seront réparties en proportion)" : "");
        // Un conseiller déjà présent n'est plus proposé dans « Ajouter »
        var presents = {}; zoneParts.querySelectorAll("input[data-c]").forEach(function (i) { presents[i.getAttribute("data-c")] = true; });
        bloc.querySelectorAll("[data-ajout-c] option[value]").forEach(function (o) { if (o.value) o.hidden = !!presents[o.value]; });
      };
      var brancher = function () {
        zoneParts.querySelectorAll("input[data-c]").forEach(function (i) { i.oninput = recalcul; });
        zoneParts.querySelectorAll("[data-retirer]").forEach(function (b) { b.onclick = function () { var id = b.getAttribute("data-retirer"); retires[id] = true; b.closest(".regle__part").remove(); recalcul(); }; });
      };
      brancher(); recalcul();
      bloc.querySelector("[data-ajout-ok]").onclick = function () {
        var sel = bloc.querySelector("[data-ajout-c]"), pct = bloc.querySelector("[data-ajout-pct]");
        var c = etat.conseillers.filter(function (x) { return x.id === sel.value; })[0];
        var v = Math.max(0, parseInt(pct.value, 10) || 0);
        if (!c) { toast("Choisissez un conseiller.", true); return; }
        if (!v) { toast("Indiquez un pourcentage.", true); return; }
        delete retires[c.id];
        zoneParts.insertAdjacentHTML("beforeend", ligneRegle(c, v));
        sel.value = ""; pct.value = ""; brancher(); recalcul();
      };
      bloc.querySelector("[data-enreg]").onclick = function () {
        var lignes = [];
        zoneParts.querySelectorAll("input[data-c]").forEach(function (i) { lignes.push({ source: s, conseiller_id: i.getAttribute("data-c"), poids: Math.max(0, parseInt(i.value, 10) || 0) }); });
        Object.keys(retires).forEach(function (id) { lignes.push({ source: s, conseiller_id: id, poids: 0 }); });
        if (!lignes.length) { toast("Ajoutez au moins un conseiller.", true); return; }
        sb.from("regles").upsert(lignes, { onConflict: "source,conseiller_id" }).then(function (r) {
          if (r.error) { toast("Erreur : " + r.error.message, true); return; }
          etat.brouillons = etat.brouillons.filter(function (x) { return x !== s; });
          chargerRegles().then(function () { vueRegles(boite); toast("Règle enregistrée pour « " + nomSource(s) + " »."); });
        });
      };
      bloc.querySelector("[data-suppr]").onclick = function () {
        if (!confirm("Supprimer la règle « " + nomSource(s) + " » ? Ces leads iront aux conseillers à la pièce qui ont du solde.")) return;
        etat.brouillons = etat.brouillons.filter(function (x) { return x !== s; });
        sb.from("regles").delete().eq("source", s).then(function (r) {
          if (r.error) { toast("Erreur : " + r.error.message, true); return; }
          chargerRegles().then(function () { vueRegles(boite); toast("Règle supprimée."); });
        });
      };
    });
    boite.querySelector("[data-ajouter]").onclick = function () {
      var v = boite.querySelector("[data-nouvelle]").value;
      if (!v) { toast("Choisissez d'abord un type de lead, un formulaire ou une page.", true); return; }
      etat.brouillons.push(v); vueRegles(boite);
      var nouveau = boite.querySelector('.regle[data-source="' + v.replace(/"/g, '\\"') + '"]');
      if (nouveau) { nouveau.classList.add("regle--nouvelle"); nouveau.scrollIntoView({ behavior: "smooth", block: "center" }); }
    };
  }

  function supprimerConseiller(id) {
    var c = etat.conseillers.filter(function (x) { return x.id === id; })[0];
    var nb = etat.leads.filter(function (l) { return l.conseiller_id === id; }).length;
    var d = document.createElement("div");
    d.className = "modale";
    d.innerHTML = '<div class="modale__boite"><h2>Supprimer ' + esc(c.nom) + " ?</h2><p class=\"sous\">Son accès à l'espace sera supprimé définitivement. Ses commentaires restent dans l'historique des leads.</p>" +
      (nb ? '<label>Ses ' + nb + " lead" + (nb > 1 ? "s" : "") + ' vont à<select class="select" data-vers><option value="">Personne (non attribués)</option>' + etat.conseillers.filter(function (x) { return x.id !== id; }).map(function (x) { return '<option value="' + x.id + '">' + esc(x.nom) + "</option>"; }).join("") + "</select></label>" : "") +
      '<div class="modale__actions"><button class="btn btn--danger" data-confirmer>Supprimer définitivement</button><button class="btn" data-annuler>Annuler</button></div></div>';
    document.body.appendChild(d);
    d.querySelector("[data-annuler]").onclick = function () { d.remove(); };
    d.querySelector("[data-confirmer]").onclick = function () {
      var b = this; b.disabled = true;
      var vers = d.querySelector("[data-vers]") ? d.querySelector("[data-vers]").value : "";
      appelAdmin({ action: "supprimer", id: id, vers: vers }).then(function (ok) {
        b.disabled = false;
        if (!ok) return;
        d.remove();
        Promise.all([chargerConseillers(), chargerLeads(), chargerRegles()]).then(function () { vueConseillers(); toast(c.nom + " a été supprimé."); });
      });
    };
  }
  function motProvisoire() {
    var a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
    var v = new Uint32Array(12); (window.crypto || window.msCrypto).getRandomValues(v);
    for (var i = 0; i < 12; i++) s += a.charAt(v[i] % a.length);
    return s;
  }
  function afficherAcces(nom, email, mdp) {
    var texte = "Bonjour " + nom + ",\n\nVoici votre accès à l'espace conseillers Assuravia :\n" + location.origin + "/espace/\nE-mail : " + email + "\nMot de passe provisoire : " + mdp + "\n\nÀ votre première connexion, vous choisirez votre propre mot de passe.";
    var d = document.createElement("div");
    d.className = "modale";
    d.innerHTML = '<div class="modale__boite"><h2>Accès créé pour ' + esc(nom) + '</h2><p class="sous">Transmettez-lui ces informations (WhatsApp, SMS ou e-mail). Le mot de passe provisoire ne sera plus affiché ensuite.</p><pre class="acces">' + esc(texte) + '</pre><div class="modale__actions"><button class="btn btn--plein" data-copier>Copier le message</button><button class="btn" data-fermer-modale>Fermer</button></div></div>';
    document.body.appendChild(d);
    d.querySelector("[data-copier]").onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(texte) : Promise.reject()).then(function () { toast("Message copié."); }, function () { toast("Copie impossible : sélectionnez le texte.", true); }); };
    d.querySelector("[data-fermer-modale]").onclick = function () { d.remove(); };
  }
  // Prévenir par e-mail le conseiller à qui on vient d'attribuer des leads (s'il l'a activé), sans message d'erreur
  function notifier(ids, conseillerId) {
    if (conseillerId === etat.moi.id) return;
    sb.auth.getSession().then(function (s) {
      fetch("/.netlify/functions/espace-admin", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (s.data.session ? s.data.session.access_token : "") }, body: JSON.stringify({ action: "notifier", ids: ids, conseiller_id: conseillerId }) }).catch(function () {});
    });
  }
  function appelAdmin(corps) {
    return sb.auth.getSession().then(function (s) {
      return fetch("/.netlify/functions/espace-admin", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (s.data.session ? s.data.session.access_token : "") }, body: JSON.stringify(corps) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) { toast(j.erreur || "Erreur", true); return false; } return true; }); })
        .catch(function () { toast("Serveur injoignable.", true); return false; });
    });
  }


  // ---------- Petits éléments visuels ----------
  function nomLead(l) { return [l.prenom, l.nom].filter(Boolean).join(" ") || "Sans nom"; }
  function initiales(n) { return (n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(function (m) { return m.charAt(0).toUpperCase(); }).join("") || "?"; }
  function teinte(n) { var h = 0; for (var i = 0; i < (n || "").length; i++) h = (h * 31 + n.charCodeAt(i)) % 360; return h; }
  function avatar(n, taille) { return '<span class="pastille' + (taille ? " pastille--" + taille : "") + '" style="--h:' + teinte(n) + '" aria-hidden="true">' + esc(initiales(n)) + "</span>"; }
  function dernierMot(l) {
    var c = etat.activite.filter(function (x) { return x.lead_id === l.id && !x.automatique; });
    if (!c.length) return '<span class="ligne__dernier ligne__dernier--vide">' + (l.statut === "nouveau" ? "À appeler en premier" : "Aucun commentaire") + "</span>";
    return '<span class="ligne__dernier"><span class="ligne__bulle">' + c.length + "</span>" + esc(c[0].texte.length > 90 ? c[0].texte.slice(0, 88) + "…" : c[0].texte) + "</span>";
  }
  function confettis() {
    var couleurs = ["#E2BE52", "#1565A8", "#1E8E5A", "#C2413A", "#6D4BC3", "#0E8A9E"], boite = document.createElement("div");
    boite.className = "confettis";
    for (var i = 0; i < 90; i++) {
      var c = document.createElement("i");
      c.style.left = Math.random() * 100 + "vw"; c.style.background = couleurs[i % couleurs.length];
      c.style.animationDelay = Math.random() * 0.4 + "s"; c.style.animationDuration = 1.6 + Math.random() * 1.4 + "s";
      c.style.transform = "rotate(" + Math.random() * 360 + "deg)";
      boite.appendChild(c);
    }
    document.body.appendChild(boite); setTimeout(function () { boite.remove(); }, 3400);
  }

  // ---------- Points, niveaux et badges ----------
  var RANG = { nouveau: 0, messagerie: 1, faux_numero: 1, rien_a_faire: 1, en_cours: 1, injoignable: 1, doublon: 1, a_rappeler: 1, pas_interesse: 1, rdv: 2, offre: 3, signe: 4 };
  var NIVEAUX = [[0, "Débutant"], [60, "En route"], [180, "Confirmé"], [400, "Expert"], [800, "Champion"], [1500, "Légende"]];
  function bilan(id, depuisDate) {
    var leads = etat.leads.filter(function (l) { return l.conseiller_id === id && (!depuisDate || new Date(l.cree_le) >= depuisDate); });
    var mesCom = etat.activite.filter(function (c) { return c.auteur_id === id && (!depuisDate || new Date(c.cree_le) >= depuisDate); });
    var b = { recus: leads.length, contactes: 0, rdv: 0, offres: 0, signes: 0, commentaires: mesCom.filter(function (c) { return !c.automatique; }).length, points: 0 };
    leads.forEach(function (l) {
      var r = RANG[l.statut] || 0;
      if (r >= 1) b.contactes++; if (r >= 2) b.rdv++; if (r >= 3) b.offres++; if (r >= 4) b.signes++;
    });
    b.points = b.contactes * 3 + b.rdv * 10 + b.offres * 8 + b.signes * 40 + Math.min(b.commentaires, b.recus * 3) * 1;
    // Réactivité : délai entre l'arrivée du lead et la première action du conseiller
    var delais = [];
    leads.forEach(function (l) {
      var a = mesCom.filter(function (c) { return c.lead_id === l.id; });
      if (a.length) delais.push((new Date(a[a.length - 1].cree_le) - new Date(l.cree_le)) / 60000);
    });
    delais.sort(function (x, y) { return x - y; });
    b.reaction = delais.length ? delais[Math.floor(delais.length / 2)] : null;
    // Série : jours consécutifs avec au moins une action
    var jours = {}; mesCom.forEach(function (c) { jours[new Date(c.cree_le).toDateString()] = true; });
    var serie = 0, d = new Date(); if (!jours[d.toDateString()]) d.setDate(d.getDate() - 1);
    while (jours[d.toDateString()]) { serie++; d.setDate(d.getDate() - 1); }
    b.serie = serie;
    return b;
  }
  function niveau(points) {
    var i = 0; while (i + 1 < NIVEAUX.length && points >= NIVEAUX[i + 1][0]) i++;
    var suivant = NIVEAUX[i + 1];
    return { num: i + 1, nom: NIVEAUX[i][1], suivant: suivant ? suivant[0] : null, base: NIVEAUX[i][0], pct: suivant ? Math.round((points - NIVEAUX[i][0]) / (suivant[0] - NIVEAUX[i][0]) * 100) : 100 };
  }
  function dureeLisible(min) {
    if (min === null) return "–";
    if (min < 60) return Math.max(1, Math.round(min)) + " min";
    if (min < 1440) return Math.round(min / 60) + " h";
    return Math.round(min / 1440) + " j";
  }
  function badges(b, tout) {
    var ouverts = etat.leads.filter(function (l) { return l.conseiller_id === etat.moi.id && l.statut === "nouveau" && Date.now() - new Date(l.cree_le) > 86400000; }).length;
    return [
      ["Premier contrat", "Signer un premier contrat", tout.signes, 1, "trophee"],
      ["Closer", "Signer 10 contrats", tout.signes, 10, "couronne"],
      ["Agenda plein", "Obtenir 10 rendez-vous", tout.rdv, 10, "agenda"],
      ["Éclair", "Réagir en moins d'1 h (médiane, 5 leads min.)", b.reaction !== null && tout.recus >= 5 && b.reaction <= 60 ? 1 : 0, 1, "eclair"],
      ["Régulier", "5 jours d'affilée avec une action", b.serie, 5, "flamme"],
      ["Bavard", "Écrire 50 commentaires", tout.commentaires, 50, "bulle"],
      ["Zéro oubli", "Aucun nouveau lead en attente depuis plus de 24 h", tout.recus && !ouverts ? 1 : 0, 1, "cible"]
    ].map(function (x) { return { nom: x[0], desc: x[1], fait: Math.min(x[2], x[3]), but: x[3], ok: x[2] >= x[3], icone: x[4] }; });
  }
  var ICONES = {
    trophee: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    couronne: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8z"/>',
    agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    eclair: '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
    flamme: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-4 5-4 7-1-1-2-2-2-4-2 2-3 5-3 9 0 4 3 7 7 7z"/>',
    bulle: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    cible: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'
  };
  function icone(n) { return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONES[n] + "</svg>"; }

  // ---------- Mes statistiques (conseiller) ----------
  function vuePerf() {
    var zone = app.querySelector("[data-contenu]");
    var moi = etat.moi.id;
    var periode = etat.periodePerf || "mois";
    var debut = null;
    if (periode === "mois") { debut = new Date(); debut.setDate(1); debut.setHours(0, 0, 0, 0); }
    else if (periode === "30") debut = new Date(Date.now() - 30 * 86400000);
    var b = bilan(moi, debut);
    var pc = function (n, d) { return d ? Math.round(n / d * 100) + " %" : "–"; };
    var mesLeads = etat.leads.filter(function (l) { return l.conseiller_id === moi && (!debut || new Date(l.cree_le) >= debut); });
    var aTraiter = etat.leads.filter(function (l) { return l.conseiller_id === moi && l.statut === "nouveau"; }).length;
    var rappels = etat.leads.filter(function (l) { return l.conseiller_id === moi && aRappeler(l); }).length;
    var kpi = function (label, valeur, detail, mod) { return '<div class="kpi' + (mod ? " kpi--" + mod : "") + '"><span>' + label + "</span><strong>" + valeur + "</strong>" + (detail ? "<small>" + detail + "</small>" : "") + "</div>"; };
    var parStatut = STATUTS.map(function (s) { return [s, mesLeads.filter(function (l) { return l.statut === s.cle; }).length]; }).filter(function (x) { return x[1]; });
    var maxS = Math.max.apply(null, parStatut.map(function (x) { return x[1]; }).concat([1]));
    zone.innerHTML =
      '<div class="tete"><div><h1>Mes statistiques</h1><p class="sous">Vos résultats sur les leads qui vous sont attribués.</p></div>' +
      '<div class="periodes">' + [["mois", "Ce mois"], ["30", "30 jours"], ["tout", "Depuis le début"]].map(function (x) { return '<button class="puce' + (periode === x[0] ? " puce--active" : "") + '" data-periode="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div></div>" +
      (aTraiter || rappels ? '<div class="a-faire">' + (aTraiter ? "<b>" + aTraiter + "</b> nouveau" + (aTraiter > 1 ? "x" : "") + " lead" + (aTraiter > 1 ? "s" : "") + " à appeler" : "") + (aTraiter && rappels ? " · " : "") + (rappels ? "<b>" + rappels + "</b> rappel" + (rappels > 1 ? "s" : "") + " aujourd'hui" : "") + ' <button class="btn btn--petit btn--plein" data-voir-leads>Voir mes leads</button></div>' : "") +
      '<div class="kpis kpis--4">' +
        kpi("Leads reçus", b.recus) +
        kpi("RDV fixés", b.rdv, pc(b.rdv, b.recus) + " des leads, offres et signés compris") +
        kpi("Contrats signés", b.signes, b.offres + " offre" + (b.offres > 1 ? "s" : "") + " envoyée" + (b.offres > 1 ? "s" : "")) +
        kpi("Taux de conversion", pc(b.signes, b.recus), "leads → signés", "vert") +
      "</div>" +
      '<div class="kpis kpis--4">' +
        kpi("Leads contactés", b.contactes, pc(b.contactes, b.recus) + " des leads") +
        kpi("RDV → signés", pc(b.signes, b.rdv), "taux de signature après RDV") +
        kpi("Faux numéros", mesLeads.filter(function (l) { return l.statut === "faux_numero"; }).length, "") +
        kpi("Temps de réaction", dureeLisible(b.reaction), "délai médian avant 1re action") +
      "</div>" +
      '<div class="carte"><h2>Mes leads par statut</h2>' + (parStatut.length ? '<div class="barres">' + parStatut.map(function (x) {
        return '<div class="barre-ligne"><span><span class="badge badge--' + x[0].couleur + '">' + x[0].nom + '</span></span><span class="barre-fond"><span style="width:' + Math.round(x[1] / maxS * 100) + '%"></span></span><strong>' + x[1] + "</strong></div>";
      }).join("") + "</div>" : '<p class="sous">Aucun lead sur cette période.</p>') + "</div>";
    zone.querySelectorAll("[data-periode]").forEach(function (bt) { bt.onclick = function () { etat.periodePerf = bt.getAttribute("data-periode"); vuePerf(); }; });
    var v = zone.querySelector("[data-voir-leads]"); if (v) v.onclick = function () { etat.vue = "leads"; etat.filtre = "tous"; rendre(); };
  }

  // ---------- Statistiques (admin) ----------
  function vueStats() {
    var zone = app.querySelector("[data-contenu]");
    var mois = Date.now() - 30 * 86400000;
    var recents = etat.leads.filter(function (l) { return new Date(l.cree_le) >= mois; });
    var signes = etat.leads.filter(function (l) { return l.statut === "signe"; }).length;
    var traites = etat.leads.filter(function (l) { return l.statut !== "nouveau"; }).length;
    var parProduit = {};
    etat.leads.forEach(function (l) { var k = produitNom(l); parProduit[k] = (parProduit[k] || 0) + 1; });
    var max = Math.max.apply(null, Object.keys(parProduit).map(function (k) { return parProduit[k]; }).concat([1]));
    var debutMois = new Date(); debutMois.setDate(1); debutMois.setHours(0, 0, 0, 0);
    var classement = etat.conseillers.filter(function (c) { return c.actif; }).map(function (c) { var b = bilan(c.id, debutMois); b.c = c; return b; }).sort(function (x, y) { return y.signes - x.signes || y.rdv - x.rdv; });
    var podium = '<div class="carte"><h2>Classement du mois</h2><ol class="classement">' + classement.map(function (b, i) {
      return '<li class="classement__ligne' + (i < 3 && b.signes ? " classement__ligne--" + (i + 1) : "") + '"><span class="classement__rang">' + (i + 1) + "</span>" + avatar(b.c.nom, "petit") + "<strong>" + esc(b.c.nom) + '</strong><span class="classement__det">' + b.recus + " reçus · " + b.rdv + " RDV · " + b.signes + " signés · réaction " + dureeLisible(b.reaction) + '</span><b class="classement__pts">' + (b.recus ? Math.round(b.signes / b.recus * 100) : 0) + " % conv.</b></li>";
    }).join("") + "</ol></div>";
    zone.innerHTML =
      '<div class="tete"><div><h1>Statistiques</h1><p class="sous">Sur les ' + etat.leads.length + " derniers leads.</p></div></div>" +
      '<div class="kpis"><div><span>Leads (30 jours)</span><strong>' + recents.length + '</strong></div><div><span>Traités</span><strong>' + (etat.leads.length ? Math.round(traites / etat.leads.length * 100) : 0) + ' %</strong></div><div><span>Signés</span><strong>' + signes + '</strong></div><div><span>Taux de signature</span><strong>' + (etat.leads.length ? Math.round(signes / etat.leads.length * 100) : 0) + " %</strong></div></div>" + podium +
      '<div class="tableau"><table><thead><tr><th>Conseiller</th>' + STATUTS.map(function (s) { return "<th>" + s.nom + "</th>"; }).join("") + "<th>À reclasser</th><th>Total</th></tr></thead><tbody>" +
      etat.conseillers.concat([{ id: null, nom: "Non attribués" }]).map(function (c) {
        var siens = etat.leads.filter(function (l) { return (l.conseiller_id || null) === c.id; });
        if (!siens.length && c.id === null) return "";
        return "<tr><td><strong>" + esc(c.nom) + "</strong></td>" + STATUTS.map(function (s) { var n = siens.filter(function (l) { return l.statut === s.cle; }).length; return "<td>" + (n || '<span class="zero">0</span>') + "</td>"; }).join("") + "<td>" + (siens.filter(function (l) { return !estActuel(l.statut); }).length || '<span class="zero">0</span>') + "</td><td><strong>" + siens.length + "</strong></td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<div class="carte"><h2>Leads par produit</h2><div class="barres">' + Object.keys(parProduit).sort(function (a, b) { return parProduit[b] - parProduit[a]; }).map(function (k) {
        return '<div class="barre-ligne"><span>' + esc(k) + '</span><span class="barre-fond"><span style="width:' + Math.round(parProduit[k] / max * 100) + '%"></span></span><strong>' + parProduit[k] + "</strong></div>";
      }).join("") + "</div></div>";
  }


  // ---------- Trafic (administrateur uniquement) : visites sans cookies, par canal, comparées aux leads ----------
  // Identifiants des campagnes Google Ads (paramètre gad_campaignid ajouté automatiquement par Google)
  var ADS_CAMPAGNES = { "24357605177": "LP Assura (complémentaire santé)", "24365028139": "Demand Gen 3e pilier", "24370959241": "Search ménage", "24377322461": "RC pro", "24411727148": "Bâtiment" };
  function canalVisite(v) {
    var p = (v.provenance || "").toLowerCase(), src = (v.source || "").toLowerCase();
    if (v.campagne_id && ADS_CAMPAGNES[v.campagne_id]) return "Pub · " + ADS_CAMPAGNES[v.campagne_id];
    if (v.gclid || v.campagne_id || src === "google" && v.campagne) return "Pub · Google Ads (autre)";
    if (src) return "Lien suivi · " + src + (v.campagne ? " / " + v.campagne : "");
    if (/google\./.test(p)) return "Google (recherche naturelle)";
    if (/bing\.|duckduckgo|yahoo|ecosia|qwant|search\.ch/.test(p)) return "Autres moteurs";
    if (/facebook|instagram|linkedin|whatsapp|t\.co$|twitter|x\.com/.test(p)) return "Réseaux sociaux";
    if (!p) return "Accès direct";
    return "Autres sites · " + p.replace(/^www\./, "");
  }
  function canalLead(l) {
    var d = l.donnees || {};
    return canalVisite({ campagne_id: d.gad_campaignid, gclid: !!d.gclid, source: d.utm_source, campagne: d.utm_campaign, provenance: "?" });
  }
  function vueTrafic() {
    var zone = app.querySelector("[data-contenu]");
    var periode = etat.periodeTrafic || "7";
    var debut = new Date(); debut.setHours(0, 0, 0, 0);
    if (periode === "mois") debut.setDate(1); else debut = new Date(debut.getTime() - (Number(periode) - 1) * 86400000);
    zone.innerHTML = '<div class="tete"><div><h1>Trafic</h1><p class="sous">Visites comptées sans cookies, que le visiteur ait accepté ou non. Visible par l\'administrateur uniquement.</p></div>' +
      '<div class="periodes">' + [["1", "Aujourd\'hui"], ["7", "7 jours"], ["30", "30 jours"], ["mois", "Ce mois"]].map(function (x) { return '<button class="puce' + (periode === x[0] ? " puce--active" : "") + '" data-periode="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div></div><p class=\"sous\">Chargement…</p>";
    zone.querySelectorAll("[data-periode]").forEach(function (bt) { bt.onclick = function () { etat.periodeTrafic = bt.getAttribute("data-periode"); vueTrafic(); }; });
    var lignes = [];
    var page = function (de) {
      return sb.from("visites").select("cree_le,page,source,campagne,campagne_id,gclid,provenance,mobile").gte("cree_le", debut.toISOString()).order("cree_le", { ascending: false }).range(de, de + 999).then(function (r) {
        if (r.error) throw r.error;
        lignes = lignes.concat(r.data || []);
        if ((r.data || []).length === 1000 && lignes.length < 50000) return page(de + 1000);
      });
    };
    page(0).then(function () {
      if (etat.vue !== "trafic") return;
      var leads = etat.leads.filter(function (l) { return new Date(l.cree_le) >= debut; });
      var canaux = {};
      var ajoute = function (k, champ) { canaux[k] = canaux[k] || { visites: 0, leads: 0, mobile: 0 }; canaux[k][champ]++; };
      lignes.forEach(function (v) { ajoute(canalVisite(v), "visites"); if (v.mobile) canaux[canalVisite(v)].mobile++; });
      leads.forEach(function (l) { ajoute(canalLead(l), "leads"); });
      var cles = Object.keys(canaux).sort(function (a, b) { return canaux[b].visites - canaux[a].visites || canaux[b].leads - canaux[a].leads; });
      var pages = {};
      lignes.forEach(function (v) { pages[v.page] = (pages[v.page] || 0) + 1; });
      var topPages = Object.keys(pages).sort(function (a, b) { return pages[b] - pages[a]; }).slice(0, 12);
      var maxP = topPages.length ? pages[topPages[0]] : 1;
      var pub = lignes.filter(function (v) { return v.gclid || v.campagne_id; }).length;
      var taux = function (l, v) { return v ? (Math.round(l / v * 1000) / 10).toString().replace(".", ",") + " %" : "–"; };
      zone.querySelector(".sous + .sous, .tete + .sous") && zone.querySelector(".tete + .sous").remove();
      zone.insertAdjacentHTML("beforeend",
        '<div class="kpis"><div><span>Visites</span><strong>' + lignes.length + '</strong></div><div><span>Dont pubs Google</span><strong>' + pub + '</strong></div><div><span>Leads</span><strong>' + leads.length + '</strong></div><div><span>Taux visite → lead</span><strong>' + taux(leads.length, lignes.length) + "</strong></div></div>" +
        '<div class="tableau"><table><thead><tr><th>Canal</th><th>Visites</th><th>Sur mobile</th><th>Leads</th><th>Taux</th></tr></thead><tbody>' +
        (cles.length ? cles.map(function (k) { var c = canaux[k]; return "<tr><td><strong>" + esc(k) + "</strong></td><td>" + c.visites + "</td><td>" + (c.visites ? Math.round(c.mobile / c.visites * 100) + " %" : "–") + "</td><td>" + (c.leads || '<span class="zero">0</span>') + "</td><td>" + taux(c.leads, c.visites) + "</td></tr>"; }).join("") : '<tr><td colspan="5">Aucune visite sur cette période.</td></tr>') +
        "</tbody></table></div>" +
        '<div class="carte"><h2>Pages d\'arrivée</h2><div class="barres">' + topPages.map(function (k) { return '<div class="barre-ligne"><span>' + esc(k) + '</span><span class="barre-fond"><span style="width:' + Math.round(pages[k] / maxP * 100) + '%"></span></span><strong>' + pages[k] + "</strong></div>"; }).join("") + "</div></div>" +
        '<p class="sous">Pour comparer avec Google Ads : les clics affichés par Google sont en général plus nombreux que les visites, car une partie des clics (surtout Demand Gen, sur mobile) sont faits par erreur et quittés avant le chargement de la page.</p>');
    }).catch(function (e) {
      zone.querySelector(".tete + .sous").outerHTML = '<p class="alerte">Le compteur n\'est pas encore activé : lancez le script espace/maj-3-visites.sql dans Supabase (SQL Editor). ' + esc(e.message || "") + "</p>";
    });
  }

  // ---------- Démarrage ----------
  sb.auth.onAuthStateChange(function (evenement) {
    if (evenement === "PASSWORD_RECOVERY") { typeLien = "recovery"; ecranMotDePasse(); }
  });
  demarrer();
  // Nouveaux leads : actualisation discrète toutes les 2 minutes
  setInterval(function () {
    if (!etat.profil || etat.vue !== "leads" || etat.leadOuvert) return;
    var avant = etat.leads.length;
    Promise.all([chargerLeads(), chargerSoldes()]).then(function () { vueLeads(); majEncart(); if (etat.leads.length > avant) toast((etat.leads.length - avant) + " nouveau(x) lead(s)."); });
  }, 120000);
})();
