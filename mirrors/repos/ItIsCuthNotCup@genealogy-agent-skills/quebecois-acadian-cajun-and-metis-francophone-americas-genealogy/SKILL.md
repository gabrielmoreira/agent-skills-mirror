---
name: quebecois-acadian-cajun-and-metis-francophone-americas-genealogy
description: >-
  Evidence-first genealogy protocol for Québécois (Canadien), Acadian, Cajun,
  Franco-American (New England/Midwest), Franco-Ontarian, Louisiana Creole
  (Gens de couleur libres), and Red River / Western Métis lineages across North
  America. Covers Quebec/Acadian dit-names, female maiden-name persistence in
  Catholic registers, New England/Midwest literal English translations/calques
  and phonetic Anglicizations (Boisvert->Greenwood, Courtemanche->Shortsleeve,
  Beauchamp->Fairfield, Ouellet->Willett, Gauthier->Gokey, Hébert->Abare),
  the 1755 Grand Dérangement deportation corridors, 1767 Belle-Île-en-Mer and
  Nantes/Châtellerault rolls, the 1785 7-Ship Spanish Convoy to Louisiana,
  Filles du Roi (1663-1673) & BAnQ notarial contrats de mariage, Gens de
  couleur libres (f.m.c./f.w.c.), LAC Métis Scrip (RG 15), extreme founder
  endogamy / pedigree collapse warnings, and strict anti-myth & living-privacy
  firewalls. Bundles a 100% stdlib Python 3.10+ CLI with 4 verified live
  HTTP-200 APIs and 3 deterministic forensic/routing subcommands.
---

# Québécois, Acadian, Cajun, Franco-American, Creole & Métis Genealogy

## Overview

Francophone North American genealogy spans four centuries across **New France (*Canada* & *Acadie*), the Maritime Provinces, Spanish/French Louisiana (*Acadiana* & *Nouvelle-Orléans*), New England mill towns, the Old Northwest/Midwest (*Détroit*, *Pays des Illinois*), Ontario, and the Red River / Western Métis Homeland**. It boasts some of the deepest continuous vital records in the Americas — **provided** researchers avoid five classic failure modes:

1. **Quebec/Acadian *dit*-Name Splits:** Early settlers and *Carignan-Salières* soldiers carried secondary aliases (`Roy dit Desjardins`, `Gauthier dit Landreville`, `Antoine Courtemanche dit Jolicoeur`). Descendants frequently dropped one half, turning one family into two apparently unrelated surnames (or merging unrelated lines sharing a common *dit* such as *Deslauriers* or *Saint-Onge*).
2. **New England & Midwest Calques & Phonetic Shifts:** US clerks and bilingual mill-town families regularly translated French surnames literally into English (`Boisvert` → `Greenwood`, `Courtemanche` → `Shortsleeve`, `Beauchamp` → `Fairfield`, `Lacroix` → `Cross`) or spelled them phonetically (`Ouellet` → `Willett`, `Gauthier` → `Gokey`, `Hébert` → `Abare`).
3. **1755–1785 *Grand Dérangement* Scatter:** A single Acadian sibling set deported in 1755 could be scattered across Massachusetts, Maryland, England (POW ports), Brittany/Poitou in France, Quebec, and the **1785 7-Ship Spanish Convoy** to Louisiana.
4. **Extreme Founder Endogamy & Pedigree Collapse:** Virtually the entire historic Québécois population descends from ~3,000–4,000 17th-century founders (and Acadians from ~60–100 core families). Autosomal DNA cM totals routinely appear **1–3 generations closer** than true genealogical degree, and Catholic *dispenses de consanguinité* are mandatory archival goldmines.
5. **1860 St. Boniface Cathedral Fire & Cross-Border Métis Mobility:** Red River Métis research requires bridging pre-1860 gaps through *Saint-François-Xavier* (1834+), Red River/1870 Manitoba censuses, HBCA servant contracts, and **LAC Métis Scrip (`RG 15`)** alongside US **NARA `RG 75`** (*Pembina* / *Turtle Mountain*).

> **Companion Skills:** Pair with [`french-belgian-francophone-genealogy`](../french-belgian-francophone-genealogy/SKILL.md) (for Metropolitan France *INSEE*, *GeoAPI*, Republican Calendar, and *Archives départementales* mechanics), [`canadian-australian-nz-commonwealth-genealogy`](../canadian-australian-nz-commonwealth-genealogy/SKILL.md), [`caribbean-west-indian-and-creole-genealogy`](../caribbean-west-indian-and-creole-genealogy/SKILL.md) (for Saint-Domingue 1791–1809 refugees), [`dna-genetic-genealogy-methodology`](../dna-genetic-genealogy-methodology/SKILL.md), [`genealogy-gps-research`](../genealogy-gps-research/SKILL.md), and [`evidence-citation-and-gps-proof-writer`](../evidence-citation-and-gps-proof-writer/SKILL.md).

---

## Dependencies

- `uv` (to run `scripts/acadian_quebec_cajun_cli.py`, 100% Python 3.10+ stdlib-only, `dependencies = []`, guarded by cross-process `fcntl` `1 req/s` rate limiting via `/tmp/acadian_quebec_cajun_ratelimit.lock`).

---

## Quick Start (`uv run`)

```bash
# 1. Live NARA Catalog v3 (St. Albans M1464/M1461 border crossings, New England mills, Louisiana/Midwest)
uv run scripts/acadian_quebec_cajun_cli.py nara-franco-american \
  --query "St. Albans" --scope st-albans-border --limit 5 --output /tmp/nara_st_albans.json

uv run scripts/acadian_quebec_cajun_cli.py nara-franco-american \
  --query "Acadian" --scope louisiana-cajun-creole --limit 5 --output /tmp/nara_acadian.json

# 2. Live Internet Archive (Tanguay, Arsenault, Acadian Exiles, Filles du Roi, Dictionnaire National)
uv run scripts/acadian_quebec_cajun_cli.py ia-acadian-quebec \
  --query "Tanguay" --scope tanguay-quebec-filles-du-roi --limit 5 --output /tmp/ia_tanguay.json

# 3. Live Wikidata MediaWiki API (New France seigneuries, Acadian parishes, Acadiana & Red River + P625)
uv run scripts/acadian_quebec_cajun_cli.py wikidata-new-france \
  --query "Grand-Pré" --language fr --limit 3 --output /tmp/wd_grand_pre.json

# 4. Live Europeana Search API v2 (La Rochelle, Nantes, Saint-Malo, Belle-Île-en-Mer & Acadian exiles)
uv run scripts/acadian_quebec_cajun_cli.py europeana-acadian-france \
  --query "Acadiens" --scope belle-ile-en-mer-brittany --limit 5 --output /tmp/eur_acadiens.json

# 5. Deterministic bidirectional dit-name & Franco-American calque/phonetic resolver
uv run scripts/acadian_quebec_cajun_cli.py resolve-dit-and-anglicization \
  --name "Greenwood" --output /tmp/dit_greenwood.json

uv run scripts/acadian_quebec_cajun_cli.py resolve-dit-and-anglicization \
  --name "Shortsleeve" --output /tmp/dit_shortsleeve.json

uv run scripts/acadian_quebec_cajun_cli.py resolve-dit-and-anglicization \
  --name "Roy dit Desjardins" --output /tmp/dit_roy.json

# 6. Deterministic 1755-1785 Grand Dérangement & 1785 7-Ship Spanish Convoy tracker
uv run scripts/acadian_quebec_cajun_cli.py route-grand-derangement \
  --origin grand-pre-minas --output /tmp/gd_grand_pre.json

# 7. Deep 7-corridor archival router (Quebec, Acadia, Cajun, Franco-American, Creole, Métis, Franco-Ontarian)
uv run scripts/acadian_quebec_cajun_cli.py route-francophone-americas \
  --corridor red-river-western-metis --output /tmp/route_metis.json
```

---

## Live APIs vs. Documented Archives (`VERIFIED` vs `DOCUMENTED`)

Every resource below is strictly tagged `VERIFIED` (queried live with HTTP 200 by this skill's CLI) or `DOCUMENTED` (authoritative archival portals consulted interactively in a browser, via subscription/institutional databases, or in-person/FOIA requests — never fabricated as live CLI output).

| Source / CLI Subcommand | Coverage & Record Classes | Status | Practical Access & Verification Notes |
|---|---|---|---|
| `nara-franco-american` (`catalog.archives.gov/proxy/v3/records/search`) | **US National Archives Catalog v3** — St. Albans Canadian Border Crossings (`M1464/M1461/M1463`, `RG 85`), New England District Court naturalizations (`RG 21`), Louisiana/Missouri/Michigan French private land claims (`RG 49`), New Orleans arrivals (`RG 36/85`), Pembina/Turtle Mountain Métis (`RG 75`) | `VERIFIED` | Live HTTP 200 JSON API (no key). `st-albans-border` auto-scopes `RG 85`; strips Boolean punctuation for WAF safety and rejects HTML SPA fallbacks. |
| `ia-acadian-quebec` (`archive.org/advancedsearch.php`) | **Internet Archive** — Mgr. Cyprien Tanguay's *Dictionnaire généalogique des familles canadiennes* (`1871–1890`), Bona Arsenault, *Filles du Roi*, *Dictionnaire national*, Acadian exile compilations & Franco-American directories | `VERIFIED` | Live HTTP 200 JSON API (no key). Excludes `usfederalcourts` by default and sorts by downloads; returns `_djvu.txt` OCR links. Treat Tanguay/Arsenault as finding aids only! |
| `wikidata-new-france` (`wikidata.org/w/api.php`) | **Wikidata MediaWiki API** — Historic Quebec *seigneuries*, Acadian parishes (*Grand-Pré*, *Beaubassin*, *Port-Royal*, *Pisiquid*, *Cobequid*), Louisiana *Acadiana* parishes, & Red River settlements (`fr/en`) + `P625` coordinates | `VERIFIED` | Live HTTP 200 JSON API (no key; uses `wbsearchentities`/`wbgetentities`, not SPARQL) with curated historical crosswalk notes. |
| `europeana-acadian-france` (`api.europeana.eu/record/v2/search.json`) | **Europeana Search API v2** — French Atlantic departure ports (*La Rochelle*, *Nantes*, *Saint-Malo*, *Belle-Île-en-Mer*, *Rochefort*, *Châtellerault*), Acadian exile collections (*BnF/Gallica*), & New France maps | `VERIFIED` | Live HTTP 200 JSON API (`wskey=api2demo` default or `EUROPEANA_API_KEY`). |
| ***PRDH-IGD*** (*U. de Montréal*, `prdh-igd.com`) | Complete reconstituted St. Lawrence Valley Catholic population (`1621–1849`): linked family sheets, baptisms, marriages, burials, & immigrant profiles | `DOCUMENTED` | Authoritative subscription database; verify Mgr. Tanguay's 19th-century errors here before accepting any early Quebec link. |
| ***BAnQ* Pistard / Numérique & Notaires** (`numerique.banq.qc.ca`) | **FREE** digitized Quebec *greffes* civil registers (pre-1920), **notarial *greffes*** (*contrats de mariage*, *inventaires après décès*, *donations*), seigneurial *aveux*, & Montreal/Quebec/Trois-Rivières court records | `DOCUMENTED` | Interactive Quebec national archive portal. Pull *contrats de mariage* whenever parish marriage acts omit parents or *dit* origins! |
| ***Drouin Collection* & *Généalogie Québec / LAFRANCE*** | Digitized Quebec Catholic & Protestant parish registers (`1621–1967`), Ontario/Acadia/Franco-American French parishes, & `1926–1997` Quebec vital indexes | `DOCUMENTED` | Commercial/institutional portals (*Généalogie Québec*, Ancestry, FamilySearch). Check original register scans, never transcribed indexes alone. |
| ***Fichier Origine*** (`fichierorigine.com`) | Peer-reviewed **France-to-Quebec** dossier database linking 17th–18th c. New France immigrants directly to verified French parish baptismal acts & *Filles du Roi* contracts | `DOCUMENTED` | Free public research database maintained by the *Fédération québécoise des sociétés de généalogie*. |
| ***Centre d'études acadiennes Anselme-Chiasson*** (*Moncton*) & Stephen A. White *DGFA* | Gold-standard Acadian archival holdings and *Dictionnaire généalogique des familles acadiennes* (`1636–1714+` & ongoing post-1714 files) | `DOCUMENTED` | Authoritative Acadian center (Université de Moncton). Always prefer Stephen A. White's *DGFA* over Bona Arsenault. |
| ***Diocese of Baton Rouge* & Rev. Donald J. Hébert** | *Diocese of Baton Rouge Catholic Church Records* (holding original **1707–1748 Grand-Pré registers!**) + Hébert's *Southwest Louisiana Records* (*Attakapas/Opelousas*) & *South Louisiana Records* (*Lafourche/Terrebonne*) | `DOCUMENTED` | Published multi-volume canonical abstracts & diocesan archives (Baton Rouge, New Orleans, Lafayette, Houma-Thibodaux). |
| ***LAC Métis Scrip (`RG 15`) & *St. Boniface Historical Society*** (`SHSB`) | **Library and Archives Canada `RG 15`** (Manitoba & North-West Half-Breed Scrip affidavits) + *Société historique de Saint-Boniface* (1870 Manitoba census, post-1860 registers, *St-François-Xavier* 1834+) + *HBCA* (Winnipeg) | `DOCUMENTED` | Free digitized *LAC* Scrip index/PDFs & *SHSB* / *Archives of Manitoba* portals. Essential to bridge the 1860 St. Boniface Cathedral fire! |
| **French *Archives départementales*** (*Charente-Maritime, Loire-Atlantique, Ille-et-Vilaine, Morbihan, Vienne*) | *La Rochelle/Rochefort* passenger & notarial *minutes*; *1767 Belle-Île-en-Mer* declarations (`Morbihan`); *1758–1772 Saint-Malo* rolls (`Ille-et-Vilaine`); *1772–1775 Châtellerault* (`Vienne`) & *Nantes* (`Loire-Atlantique`) Acadian rolls | `DOCUMENTED` | Free interactive French departmental archive viewers (each department runs its own web viewer). |

---

## Deep Methodology by Lineage & Problem Class

### 1. Quebec & Acadian *Dit*-Names + Female Maiden-Name Persistence (`resolve-dit-and-anglicization`)
- **Why *dit*-Names Matter:** A *nom dit* ("called" / "alias") arose from military *noms de guerre* (1665 *Carignan-Salières* Regiment: `Antoine Roy dit Desjardins`, `Sanschagrin`, `Jolicoeur`, `Lafrance`), French provincial origins (`Saint-Onge`, `Poitevin`, `L'Irlande` — Jean-Baptiste Riel dit L'Irlande!), seigneurial land parcels (`Rivard` branched into 10+ aliases: *Lanouette*, *Loranger*, *Préville*, *Bellefeuille*, *Lacoursière*), or branch disambiguation (`Pierre Morin dit Boucher` in Acadia).
- **Mandatory Search Rule:** Always search **both halves independently** (`Roy` AND `Desjardins`; `Vachon` AND `Pomerleau`; `Boisvert` AND `Denevers`). Conversely, **never merge two families** solely because they share a popular military or geographic *dit* (`Deslauriers` was used by Montreal *Legault* AND Acadian *Babineau*; `Saint-Onge` by *Payant*, *Garreau*, and *Martineau*).
- **Quebec Catholic Female Maiden-Name Persistence Rule:** Unlike US/English common-law coverture, Quebec civil and Catholic parish registers recorded married women under their **birth/maiden surname** at marriage, on every child's baptism, and even on their burial act — written *"Marie Josephte Roy dite Desjardins, épouse de [or veuve de] Jean-Baptiste Gagnon"*. When a Franco-American woman's Quebec origins vanish, check **French-American Catholic parish baptisms of her children** in New England/Michigan — those registers routinely preserve her Quebec maiden surname and *dit*!

### 2. New England & Midwest Calques & Phonetic Anglicizations
Across 1840–1940 migrations into Maine, New Hampshire, Vermont, Massachusetts, Rhode Island, New York, Michigan, Wisconsin, Illinois, and Missouri, French-Canadian and Acadian surnames underwent **literal English translation (calques)** and **phonetic respelling**:

| French Original | Literal Calque / Phonetic Shift | Region & Forensic Trap |
|---|---|---|
| `Boisvert` (*Denevers dit Boisvert*) | `Greenwood` | Triple shift: *De Nevers* → *Boisvert* ("green wood") → *Greenwood* (NH/VT/MA/MI) |
| `Courtemanche` (*dit Jolicoeur*) | `Shortsleeve` / `Shortsleeves` | Literal: *courte manche* = "short sleeve" (VT/NY/MA) |
| `Beauchamp` | `Fairfield` / `Beecham` | Literal: *beau champ* = "fair field" (VT/NY/MA) |
| `Lacroix` | `Cross` / `Lacross` | Literal: *la croix* = "the cross" |
| `LeBlanc` | `White` | Literal: *le blanc* = "white" (ME/NB/NS/MA) |
| `Boulanger` (*Lefebvre dit Boulanger*) | `Baker` | Literal: *boulanger* = "baker" |
| `Roy` | `King` | Literal: *roi/roy* = "king" (MI/VT/NH/MA) |
| `Lévêque` / `Lévesque` | `Bishop` / `Leveck` | Literal: *l'évêque* = "the bishop" |
| `Desjardins` (*Roy dit Desjardins*) | `Gardiner` / `Gardner` | Literal: *des jardins* = "of the gardens" |
| `Ouellet` / `Ouellette` | `Willett` / `Willette` | Phonetic (ME/MA/NY) |
| `Gauthier` | `Gokey` / `Gochie` | Phonetic: "Go-ky" (VT/NY/MI) |
| `Hébert` | `Abare` / `Abear` / `Hebert` | Silent H + `-ert` → "Ay-bear" → *Abare/Abear* (NY/VT/NH); LA keeps *Hebert* |
| `Thibodeau` | `Thibodeaux` / `Tebedo` | Louisiana silent `-x` (*Thibodeaux*) vs. New England phonetic (*Tebedo*) |
| `Boudrot` / `Boudreau` | `Boudreaux` / `Budrow` | Acadian *Boudrot* → LA *Boudreaux* → New England *Budrow* |
| `Pelletier` / `Péloquin` | `Pelkey` / `Peltier` | Both *Pelletier* and *Péloquin* converged on *Pelkey* in VT/NY/ME! |
| `Dion` (*Guyon*) | `Young` / `Dyon` | *Guyon* → *Dion* → phonetic *Young* (New England!) |
| `Bourg` / `Bourque` | `Burke` | Acadian *Bourg/Bourque* → *Burke* (MA/NS — often mistaken for Irish *Burke*!) |

Run `resolve-dit-and-anglicization` (covering **88 *dit*-clusters** and **76 calques/phonetic shifts**) whenever a surname stalls on either side of the US–Canada border.

### 3. The 1755 *Grand Dérangement* → France → 1785 7-Ship Spanish Convoy (`route-grand-derangement`)
1. **Locate the Pre-1755 Acadian Basin:** Identify whether the family lived in **Grand-Pré (*Les Mines*)**, **Pisiquid**, **Cobequid**, **Beaubassin (*Chignecto*)**, **Port-Royal (*Annapolis*)**, **Île Saint-Jean (PEI)**, or **Île Royale (Cape Breton)**. Note that **Grand-Pré (1707–1748)**, **Port-Royal (1702–1755)**, and **Beaubassin (1712–1748)** registers survived, whereas **Pisiquid** and **Cobequid** parish books were lost.
2. **Track the Deportation & Exile Corridors (1755–1784):**
   - **US Colonies (MA, CT, NY, PA, MD, VA, SC, GA):** Virginia rejected ~1,140 Acadians in May 1756 and shipped them as POWs to **England** (Liverpool, Bristol, Southampton, Falmouth) until 1763, when France repatriated survivors to Brittany/Normandy. Maryland exiles chartered ships in 1766–1769 directly to **St. Gabriel / Cabanocey**, Louisiana; MA/CT exiles marched overland after 1763 to **Quebec** (*L'Assomption*, *St-Jacques-de-l'Achigan*, *Nicolet*) and **Clare (St. Mary's Bay), NS**.
   - **1758 Second Wave (*Île Saint-Jean* / *Île Royale*):** Deported directly to **Saint-Malo**, **Cherbourg**, **Brest**, **La Rochelle**, and **Rochefort** (with tragic Dec 1758 sinkings of *Violet*, *Duke William*, and *Ruby*). Pair the **1752 Sieur de la Roque census** with **Saint-Malo rolls** (`AD Ille-et-Vilaine`).
   - **Essential French Bridge Censuses:** Pull the **1767 *Declarations of Belle-Île-en-Mer*** (`AD Morbihan`, 78 families swearing multi-generation Acadian pedigrees!) and the **1772–1775 *Châtellerault / Nantes* rolls** (`AD Vienne` & `AD Loire-Atlantique`).
3. **1785 7-Ship Spanish Convoy to Louisiana (~1,596 Acadians):**
   - **1. *Le Bon Papa*** (dep. Nantes 10 May 1785, arr. New Orleans 29 Jul 1785; Capt. Pelletier; ~156 Acadians → St. Gabriel / Manchac / Bayou des Écores)
   - **2. *La Bergère*** (dep. Nantes/Paimboeuf 14 May 1785, arr. 15 Aug 1785; Capt. Loisel; ~267 Acadians → Bayou Lafourche)
   - **3. *Le Beaumont*** (dep. Nantes/Paimboeuf 11 Jun 1785, arr. 19 Aug 1785; Capt. Courant; ~178 Acadians → Baton Rouge / Manchac / Terre-aux-Boeufs)
   - **4. *Le Saint-Rémi*** (dep. Nantes/Paimboeuf 27 Jun 1785, arr. 9 Sep 1785; Capt. Baudin; ~320 Acadians → Bayou Lafourche / Baton Rouge / Attakapas)
   - **5. *L'Amitié*** (dep. Nantes/Paimboeuf 20 Aug 1785, arr. 7 Nov 1785; Capt. Beltremieux; ~291 Acadians → Bayou Lafourche)
   - **6. *La Ville d'Archangel*** (dep. **Saint-Malo** 12 Aug 1785 — the only convoy ship sailing from Saint-Malo rather than Nantes/Paimboeuf!, arr. 3 Dec 1785; Capt. Besnard; ~307 Acadians → Bayou des Écores / Bayou Lafourche / St. Martinville)
   - **7. *La Caroline*** (dep. Nantes 17 Oct 1785, arr. 17 Dec 1785; Capt. Nicolas; ~77 Acadians → Bayou Lafourche / Baton Rouge / Terre-aux-Boeufs)

### 4. Quebec *Filles du Roi* (1663–1673) & Notarial *Contrats de Mariage*
- **The *Filles du Roi* (~768–770 women):** Royal wards sponsored by Louis XIV (1663–1673) whose origins are verified via Paris/provincial parish registers, Hôpital Général / Salpêtrière records, and **notarial *contrats de mariage*** in Quebec (*BAnQ* Pistard). Even when a church marriage act is damaged or terse, the companion **notarial marriage contract** (drawn up days before the wedding) nearly always records **both parents' names, father's occupation, French parish/diocese of origin, dowry (*dot*), and witnesses**.
- **Verify Origins via *Fichier Origine* & Yves Landry:** Cross-check every claimed French origin against *Fichier Origine* (`DOCUMENTED`) and *PRDH-IGD* (`DOCUMENTED`) before trusting 19th-century *Tanguay* compilations.

### 5. Louisiana Creole & *Gens de couleur libres* (`f.m.c.` / `f.w.c.`)
- **Terminology Precision:** In historic Louisiana, *Créole* denoted anyone born in Louisiana of colonial French, Spanish, African, or Indigenous descent — encompassing **both** White Creoles and Creoles of Color (*Gens de couleur libres*, marked `f.m.c.` / `f.w.c.` or `h.c.l.` / `f.c.l.`). Never use "Creole" as a synonym for "Cajun."
- **Archival Stack:** Inspect separate *Colored / Pardos y Morenos / Esclavos y Libres* Catholic sacramental registers (New Orleans St. Louis Cathedral, Pointe Coupée, Opelousas, Natchitoches/Isle Brevelle Cane River), Spanish colonial *coartación* / manumission acts (`New Orleans Notarial Archives`), Gwendolyn Midlo Hall's *Afro-Louisiana Database*, and the **1809 Saint-Domingue refugee wave** (~10,000 arrivals via Santiago de Cuba / Baracoa).

### 6. Red River & Western Métis (`red-river-western-metis`)
- **Bridging the 1860 St. Boniface Cathedral Fire:** Early 1818–1860 St-Boniface parish registers burned in 1860. Reconstruct pre-1860 families via **St-François-Xavier (1834+)**, **Red River Censuses (1827–1849)**, the **1870 Manitoba Census**, **HBCA** servant contracts (*Archives of Manitoba*), and **LAC Métis Scrip (`RG 15`, Series D-II-8-a/b/c)** — where sworn affidavits explicitly name both parents, spouse, children, birthplaces, and dates.
- **49th Parallel Crossing:** Red River families moved fluidly between **St-Boniface / Batoche / Lac Ste. Anne** and **Pembina / Turtle Mountain (ND) / Montana**. Search both **LAC `RG 15`** (`DOCUMENTED`) and **NARA `RG 75`** via `nara-franco-american --scope metis-borderlands` (`VERIFIED`).

---

## Mandatory Firewalls (Endogamy, Anti-Myth & Living Privacy)

1. **EXTREME FOUNDER ENDOGAMY & PEDIGREE COLLAPSE FIREWALL:**
   - Because historic Québécois (~3,000–4,000 founders) and Acadian (~60–100 founders) populations expanded in near-isolation with frequent 2nd–4th cousin marriages, **pedigree collapse is universal**. Autosomal shared-cM totals routinely overestimate closeness by 1–3 generations (`dna-genetic-genealogy-methodology`). Never assign a recent common ancestor from raw cM without **multi-line paper triangulation** and checking Catholic *dispenses de consanguinité*.
2. **"ROYAL BASTARD" / *CARIGNAN* NOBILITY / *FILLES DU ROI* PRINCESSES FIREWALL:**
   - Reject unverified claims of French aristocratic or royal illegitimate descent (`de`/`du`/`des` prefixes denote geographic origin, not nobility). Most *Filles du Roi* were vetted Parisian/provincial orphans and working women, not disgraced court nobility; *Carignan-Salières* soldiers were overwhelmingly rural French recruits. Require primary proof in *Fichier Origine* / *PRDH-IGD* / *BAnQ*.
3. ***"EVANGELINE"* LITERARY MYTH FIREWALL:**
   - Henry Wadsworth Longfellow's 1847 poem *Evangeline* is fiction, not genealogy. Reconstruct Acadian deportees exclusively from 1752/1755–1763 censuses, colonial/English/French rolls, Stephen A. White's *DGFA*, and Baton Rouge/Hébert sacramental records.
4. **"MÉTIS CARD" & COMMERCIAL DNA ETHNICITY FIREWALL:**
   - Commercial `"Indigenous Americas %"` estimates or unverified *"17th-century Algonquin princess"* family lore **never** prove Métis Nation citizenship or Indigenous ancestry. Require primary documentation connecting the lineage to Red River / Historic Métis Homeland parishes, HBCA contracts, or **LAC `RG 15` Scrip**.
5. **TANGUAY / ARSENAULT FINDING-AID RULE:**
   - Cyprien Tanguay's *Dictionnaire généalogique* (`ia-acadian-quebec`) and Bona Arsenault's *Histoire et généalogie des Acadiens* contain documented transcription and linkage errors. Always treat them as **hypothesis indexes** and confirm against primary parish/notarial images (*PRDH-IGD*, *Drouin*, *BAnQ*, *CEA Moncton / DGFA*).
6. **STRICT LIVING-PRIVACY FIREWALL:**
   - Never publish birthdates, unredacted vital acts, or personal contact data for living individuals or records within statutory privacy closures (Quebec 100-year birth / 70-year death rules; Canadian Census 92-year closure; US state vital cutoffs). Never bypass login, subscription, or CAPTCHA walls.

---

## Rate Limiting & Attribution

- Cross-process file-locked `1 req/s` polite HTTP ceiling (`/tmp/acadian_quebec_cajun_ratelimit.lock`) with explicit `User-Agent`.
- Developed under the Apache License, Version 2.0 (`LICENSE` and `NOTICE`).
