// Réussis ton examen Max : relais vers Chariow (2e moyen de payer, après Fapshi).
// La clé Chariow (boutique « LigneZen » en FCFA) reste dans les secrets Supabase.
// POST JSON :
//   { action: "etat" }                                  public : le produit est-il prêt ?
//   { action: "initier", paiement, tel, retour }        réservé au serveur du site
//   { action: "verifier", vente }                       réservé au serveur du site
// Le serveur prouve son identité avec la clé de service Supabase (en-tête x-cle-service).
import { createClient } from "jsr:@supabase/supabase-js@2";

const API = "https://api.chariow.com/v1";
const PRIX = 2500;
// Chariow affiche un prix promo de 2499 FCFA : un écart de quelques francs vaut le prix plein.
const MINIMUM = 2490;
const bonPrix = (v: unknown) => Number(v) >= MINIMUM && Number(v) <= PRIX;
// Sans accents ni majuscules, pour tolérer une petite différence de saisie.
const estLePass = (nom: unknown) => /reussi.*examen/.test(String(nom ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase());
const RETOUR = "https://examens.asp-editions-africa.com/";

const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });

// deno-lint-ignore no-explicit-any
async function chariow(path: string, init: RequestInit = {}): Promise<any> {
  const cle = Deno.env.get("LZ_CHARIOW_APIKEY");
  if (!cle) throw new Error("chariow_non_configure");
  const r = await fetch(API + path, { ...init, headers: { Authorization: "Bearer " + cle, "Content-Type": "application/json", Accept: "application/json" }, signal: AbortSignal.timeout(15000) });
  const b = await r.json().catch(() => ({}));
  if (!r.ok) { console.error("chariow", path, r.status, JSON.stringify(b).slice(0, 500)); throw new Error("chariow_" + r.status); }
  return b;
}

let produit: { id: string; vu: number } | null = null;
async function trouverProduit(): Promise<string | null> {
  if (produit && Date.now() - produit.vu < 10 * 60_000) return produit.id;
  const r = await chariow("/products?per_page=100");
  // deno-lint-ignore no-explicit-any
  const p = (r?.data ?? []).find((x: any) => estLePass(x?.name) && x?.status === "published" && bonPrix(x?.pricing?.current_price?.value));
  if (!p) console.warn("produit introuvable", JSON.stringify((r?.data ?? []).map((x: any) => [x?.name, x?.status, x?.type, x?.pricing])).slice(0, 3000));
  produit = p ? { id: String(p.id), vu: Date.now() } : null;
  return produit?.id ?? null;
}

async function estLeServeur(req: Request) {
  const cle = req.headers.get("x-cle-service") ?? "";
  if (cle.length < 30) return false;
  if (cle === Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) return true;
  // Autre format de clé de service : seule une vraie clé de service peut lister les comptes.
  const c = createClient(Deno.env.get("SUPABASE_URL")!, cle, { auth: { persistSession: false } });
  const { error } = await c.auth.admin.listUsers({ page: 1, perPage: 1 });
  return !error;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ erreur: "methode" }, 405);
  const corps = await req.json().catch(() => null);
  if (!corps) return json({ erreur: "json" }, 400);
  try {
    if (corps.action === "etat") return json({ produit_pret: (await trouverProduit()) !== null });
    if (!(await estLeServeur(req))) return json({ erreur: "interdit" }, 401);

    if (corps.action === "initier") {
      const tel = String(corps.tel ?? "").replace(/\D/g, "").replace(/^237(?=\d{9}$)/, "");
      const retour = String(corps.retour ?? "");
      const paiement = String(corps.paiement ?? "");
      if (!/^6\d{8}$/.test(tel) || !/^[0-9a-f-]{36}$/.test(paiement) || !retour.startsWith(RETOUR)) return json({ erreur: "donnees" }, 400);
      const id = await trouverProduit();
      if (!id) return json({ erreur: "produit_absent" }, 503);
      const r = await chariow("/checkout", { method: "POST", body: JSON.stringify({
        product_id: id, email: `eleve-${tel}@examens.asp-editions-africa.com`, first_name: "Eleve", last_name: "Examens",
        phone: { number: tel, country_code: "CM" }, redirect_url: retour, custom_metadata: { paiement_id: paiement, app: "examens" },
      }) });
      const vente = r?.data?.purchase?.id, lien = r?.data?.payment?.checkout_url;
      if (!vente || !lien) { console.error("chariow checkout", JSON.stringify(r).slice(0, 500)); return json({ erreur: "sans_lien" }, 502); }
      return json({ vente, lien });
    }

    if (corps.action === "verifier") {
      const vente = String(corps.vente ?? "");
      if (!/^[A-Za-z0-9_-]{6,60}$/.test(vente)) return json({ erreur: "donnees" }, 400);
      const r = await chariow("/sales/" + encodeURIComponent(vente));
      const v = r?.data ?? r;
      return json({
        statut: String(v?.status ?? "").toLowerCase(),
        montant: bonPrix(v?.amount?.value) ? PRIX : (v?.amount?.value ?? null),
        bon_produit: estLePass(v?.product?.name),
      });
    }
    return json({ erreur: "action" }, 400);
  } catch (e) {
    console.error("ex-chariow", (e as Error).message);
    return json({ erreur: "chariow" }, 502);
  }
});
