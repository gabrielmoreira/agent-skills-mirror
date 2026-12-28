---
name: latin-american-caribbean-and-hispanic-genealogy
description: >-
  Evidence-first genealogy and family-reunification workflow for Latin
  American, Hispanic, Luso-Brazilian, and Caribbean lineages: leveraging the
  dual-surname (apellido paterno + materno) system and Catholic Informaciones
  Matrimoniales / 4-grandparent baptisms; Mexico (Registro Civil 1859+, 1930
  Census, US-Mexico Border Crossings 1895–1964, Bracero 1942–64); Puerto Rico,
  Cuba (incl. Operation Pedro Pan & Freedom Flights) & Dominican Republic;
  Brazil (Cartórios 1889+/1874, Inteiro Teor & CNJ Provimento 149/2023 Arts.
  113–119, 32-digit CNJ Matrícula decoder, CNJ Resolution 65/2008 Mod 97-10
  case-number calculator, archaic Portuguese orthography/wildcard engine,
  Hemeroteca Digital, Inventários/Escrituras, Projeto Resgate, Portugal & state
  immigrant archives, and Luso-Hispanic paleography); Argentina (CEMLA 4M+
  arrivals w/ CAPTCHA note, 1869/1895 censuses, and Dictatorship Desaparecidos
  reunification via Abuelas de Plaza de Mayo / CONADI / BNDG); Uruguay, Chile,
  Andes & Central America — plus a strict anti-myth firewall against fake
  commercial "Sephardic/Converso surname lists."
---

# Latin American, Caribbean & Hispanic Genealogy

## Overview
Hispanic and Luso-Brazilian records possess two built-in superpowers that researchers unfamiliar with the system routinely waste:
1. **Dual Surnames (*Apellido Paterno + Apellido Materno*):** In Spanish-speaking countries, children inherit **both** the father's first surname and the mother's first surname (e.g., *Carlos Mendoza García* → father's surname `Mendoza`, mother's maiden surname `García`). In Portuguese/Brazilian tradition, the order is typically **reversed** (`Mother's surname + Father's surname`, e.g., *João Silva Santos* → paternal `Santos` last!). **Women traditionally retain their maiden surnames for life** (sometimes appending `de [Husband]`).
2. **Four-Grandparent Catholic Parish Books & *Informaciones Matrimoniales*:** Spanish and Portuguese colonial/19th-century baptisms (*bautismos*) and marriage investigations (*informaciones matrimoniales* / *dispensas*) routinely name **both parents AND all four grandparents (`abuelos paternos` and `abuelos maternos`)**, plus origin towns and blood-kinship diagrams — jumping **two full generations in a single record**!

## Dependencies
- `uv` (to run the bundled stdlib-only Python 3.10+ CLI `scripts/hispanic_latam_cli.py`)
- Pair with `family-reunification-and-tracing-bridge`, `indigenous-native-american-and-first-nations-genealogy`, `african-american-and-african-diaspora-genealogy`, `surname-reverse-engineering`, and `immigrant-name-change-forensics`.

## Quick Start
```bash
# 1. Parse Hispanic/Brazilian dual surnames & generate US-record anglicization/truncation traps
uv run scripts/hispanic_latam_cli.py parse-dual-surname \
  --full-name "María Guadalupe de la Cruz Hernández" --tradition spanish --output /tmp/dual_name.json

# 2. Route research across Mexico, PR/Cuba/DR, Brazil, Argentina/Uruguay/Chile, Andes/Central America, or Sephardic/Converso audit
uv run scripts/hispanic_latam_cli.py route-country \
  --region brazil --country "Brazil" --output /tmp/route_br.json

# 3. Decode a 32-digit Brazilian CNJ Civil Registration Matrícula (Provimento CNJ 149/2023 Art. 473)
#    PRIVACY: NEVER run or publish a living person's matrícula in public files!
uv run scripts/hispanic_latam_cli.py decode-br-matricula \
  --matricula "000000 01 55 1935 1 00012 034 0000567 00" --output /tmp/br_mat.json

# 4. Build OR validate a Brazilian CNJ Resolution 65/2008 unified lawsuit/probate case number (Mod 97-10)
uv run scripts/hispanic_latam_cli.py cnj-processo \
  --seq 3741 --year 2019 --branch 8 --court 26 --unit 100 --output /tmp/cnj_build.json
uv run scripts/hispanic_latam_cli.py cnj-processo \
  --number "0003741-14.2019.2.00.0000" --output /tmp/cnj_check.json

# 5. Generate archaic Portuguese/Brazilian paleographic variants, ?/* wildcards, and accent-free regex
uv run scripts/hispanic_latam_cli.py br-orthography \
  --name "Moraes" --double --output /tmp/br_moraes.json
```

---

## Country & Regional Archive Playbooks

| Region / Country | Primary Archives & High-Yield Record Classes | Critical Traps & Breakthroughs |
| --- | --- | --- |
| **Mexico & US–Mexico Borderlands** | **Mexican *Registro Civil* (from 1859, nationwide ~1867+; heavily digitized free on FamilySearch!)** — civil births/marriages/deaths name parents, ages, towns, and often **grandparents**!; **1930 Mexican National Census** (only surviving nationwide nominal census!); **Catholic *Bautismos* & *Informaciones Matrimoniales*** (back to 1500s–1600s); **NARA US–Mexico Border Crossings (1895–1964)** (`M1711`, `A3379` — name exact Mexican *municipio*, nearest relative left behind, & physical description!); ***Bracero* Program Records (1942–1964)**. | **US Clerk Dual-Surname Trap:** US census takers and Social Security clerks routinely dropped the *apellido materno* OR filed a Hispanic immigrant under their **maternal** surname (because it came last!). Always search US records under **both** surnames! Watch **1910–1920 Mexican Revolution** border displacement & missing municipal books. |
| **Puerto Rico, Cuba & Dominican Republic** | **Puerto Rico:** Civil Registration from **1885** (FamilySearch), **1910–1950 US Federal Censuses**, *Registro Central de Esclavos* (1872), Spanish parish books. **Cuba:** Civil Registration from **1885**, Catholic parish books (*libros de blancos / pardos y morenos*), **1959+ *Operation Pedro Pan*** (~14,000 unaccompanied Cuban children sent to the US 1960–62) & **1965–73 *Freedom Flights*** (USCIS A-Files, Miami Refugee Center files). **Dominican Republic:** Civil registry (1801/1844+), Catholic registers, plus **Sosúa** (1940 Jewish Holocaust refugee colony). | In **Cuba**, post-1959 emigration split families across Miami, Spain, and Cuba; bridge via **USCIS A-Files**, **Pedro Pan Archives** (Barry Univ. / Univ. of Miami Cuban Heritage Collection), and Spanish consular/citizenship recovery files (*Ley de Memoria Democrática*). |
| **Brazil (Luso-Brazilian & Immigrant Corridors)** | ***Cartórios de Registro Civil*** (nationwide **1 Jan 1889**, select cities **1874** — heavily digitized on FamilySearch!), **Hemeroteca Digital Brasileira** (`memoria.bn.gov.br/hdb/uf.aspx`), **Museu da Imigração SP** (`acervodigital.museudaimigracao.org.br`, `VERIFIED`), **Arquivo Nacional SIAN** (`sian.an.gov.br`), state immigrant portals (SC, PR, ES, MG, BA), **Projeto Resgate** (`resgate.bn.gov.br`), Catholic parish books (1600s–1900s), probate *inventários* & notarial *escrituras*. | **Portuguese Surname Order:** In Brazil, the **paternal surname is typically LAST** (opposite of Spanish!). Always request ***Inteiro Teor*** (never *Breve Relato*) and check **Brazilian & Argentine arrival lists** whenever a European/Japanese/Levantine sibling vanishes! See Deep Brazil Playbook below. |
| **Argentina, Uruguay & Chile** | **Argentina:** **CEMLA** (`https://cemla.com/buscador/`, `VERIFIED` — **4M+ arrivals 1800–1960**; **CAPTCHA-gated**, search interactively in browser!), **1869 & 1895 Argentine National Censuses** (FamilySearch), Provincial *Registro Civil* (1886+), Catholic parish books, **Dictatorship *Desaparecidos* Reunification (1976–1983):** **Abuelas de Plaza de Mayo** (`abuelas.org.ar`), **CONADI**, and **Banco Nacional de Datos Genéticos (BNDG)**! **Uruguay & Chile:** *Registro Civil* (Uruguay 1879+, Chile 1885+ — heavily digitized on FamilySearch!) & Catholic parish books. | **Argentina Dictatorship Reunification (`DOCUMENTED`):** An estimated ~500 infants born to political prisoners (*desaparecidos*) were illegally appropriated during 1976–1983; **Abuelas de Plaza de Mayo** & **CONADI** have restored the true identities of 130+ grandchildren via free, confidential genetic & documentary verification. Never ambush a suspected *nieto/a* directly — route straight to CONADI/Abuelas! |
| **Andes & Central America** (Colombia, Peru, Ecuador, Venezuela, Guatemala, El Salvador, Honduras, Nicaragua, Costa Rica, Panama) | **FamilySearch Catholic Parish Registers** (1500s–1900s — *bautismos*, *matrimonios*, *defunciones*, *dispensas matrimoniales* with multi-generation pedigree charts!), National/Municipal *Registro Civil* (dates vary: Colombia 1853/1938, Peru 1852, Costa Rica 1888, El Salvador 1880s), **Archivo General de Indias (PARES, Spain)** (*Pasajeros a Indias* 1509–1790!). | Watch **civil wars & armed conflicts** (El Salvador, Guatemala, Colombia, Peru) that destroyed municipal registries — Catholic diocesan copies and **ICRC / UNHCR** tracing often survive where town halls burned! |

---

## Deep Brazil Playbook (*Cartórios*, *Hemeroteca*, Probate, Land & Immigration)

### 1. Civil Registration Timeline & Legal Access (`CNJ Provimento 149/2023 Arts. 113–119`)
- **Start Dates:** Nationwide civil registration began **1 January 1889** (*Decreto 10.044/1888*); select cities hold earlier books under the **1874 regulation**. Earlier events sit in Catholic parish registers (*batismos, casamentos, óbitos*). Watch for **delayed civil registrations (*registros tardios*)** filed decades after birth — check both the filing date and who declared the event!
- ***Inteiro Teor* vs. *Breve Relato*:** Always request ***Inteiro Teor*** (a full book transcription including declarant, witnesses, grandparents, and later marginal annotations — *averbações*). Standard *Breve Relato* extracts omit critical genealogical clues.
- **Who Can Request (`Provimento CNJ 149/2023 Arts. 113–119`, checked Dec 2026):**
  - **Any *Breve Relato*** or **any Death Certificate (*Óbito*, including *Inteiro Teor*)**: **anyone** may request without a special petition.
  - ***Inteiro Teor* Birth or Marriage Certificate**: requires a signed request (e.g., via `gov.br`) stating reason, relationship, and whether the subject is deceased.
  - ***Inteiro Teor* containing sensitive notes for a deceased ancestor**: **lineal descendants** (child, grandchild, great-grandchild) can request **without a court order**! Third parties require judicial authorization.
- **Locating Cartórios & Absorbed Books:** Order online via `https://www.registrocivil.org.br`, look up the 6-digit CNS code via `https://transparencia.registrocivil.org.br/cartorios`, and check **CNJ *Justiça Aberta*** (`https://www.cnj.jus.br/corregedoriacnj/justica-aberta/`) whenever digits `7–8` of a 32-digit *matrícula* are NOT `01` (meaning the original cartório's archive was absorbed by another registry!). Use `decode-br-matricula` to extract the exact book (*livro*), page (*folha*), and entry (*termo*). **NEVER publish a living person's *matrícula*!**

### 2. Newspapers (*Hemeroteca Digital*), Official Gazettes & *Editais de Casamento*
- **Hemeroteca Digital Brasileira (`https://memoria.bn.gov.br/hdb/uf.aspx`, free, CAPTCHA-gated):**
  - Start with **search by state (*busca por local*)**, all periods, all papers, quoted phrase — it returns hit counts per newspaper *before* asking for a CAPTCHA, and *"Lista de ocorrências"* produces an instant chronological timeline.
  - **Progressive Restoration Warning (Dec 2026):** The National Library is actively restoring collections back online; a zero result today may surface hits next month.
  - **High-Yield Newspaper Tricks:** Check **thank-you/mass/funeral notices** (often give exact death date, nickname, and married surname), **pages 2–3** (banns, juror/voter lists, estate/debt notices, house-tax neighbor rolls), and **"Faleceu ontem" Trap** (counts back from the *correspondent's letter date* at the top of the column, NOT the newspaper publication date — which can be weeks later!). If a public official vanishes from local death books, check **capital newspapers** (including foreign dispatches — officials on medical leave frequently died in Europe, with overseas death notices naming parents).
- ***Diário Oficial da União* (`https://pesquisa.in.gov.br/imprensa/core/start.action`) & State Gazettes:**
  - **Marriage Banns (*Editais de Casamento*) Trick:** Search by the **father's full name followed by `"e de"`** to surface **siblings the family forgot** — even for 20th-century books still under privacy closure! Remember an *edital* announces an *intended* marriage (corroborate via the bride's married surname).
  - Also harvest civil-service appointments, *salário-família* (lists spouse & children!), pensions, 1930s+ voter rolls, and **1946–1952 *Boletim Eleitoral*** (lists voters removed upon death, with exact death dates!).

### 3. Probate (*Inventários*), Notarial Deeds (*Escrituras*), Land & Colonial / Immigration Portals
- **Probate Inventories (*Inventários Post-Mortem*) & Testaments:** Search **BOTH name columns** of inventory indexes — ancestors frequently appear as estate administrator (*inventariante*), son-in-law (*genro*), or creditor rather than the deceased. For legacy court docket numbers, compute the modern 20-digit CNJ lookup key with `cnj-processo` (Branch `8` = State Courts) to verify status before requesting physical court files!
- **Notarial Deeds (*Escrituras*) & Land:** Always read the title and ownership-provenance clause — `"em herança de seu pai, o falecido..."` proves parentage even when parish baptisms are silent. Check women's signatures (*`a rogo de`* signers are frequently close relatives!). Remember book numbers can differ between index, spine, and catalog — verify by **page (*folha*) and notary (*tabelião*)**. For rural roots, check the **1854 *Registro Paroquial de Terras*** (*Decreto 1.318* — names estate and adjoining neighbors!), ***Sesmarias***, the **1920 Rural Census** (*Recenseamento de 1920* — rural proprietors by municipality), and **São Paulo *Maços de População* (1765–1866)** (`web.arquivoestado.sp.gov.br/web/digitalizado/textual/macos_populacao`).
- **Colonial, Portugal & State Immigrant Portals (`DOCUMENTED`):**
  - **Colonial & Portugal:** **Projeto Resgate** (`https://resgate.bn.gov.br` — Lisbon AHU colonial papers by captaincy), **Arquivo Nacional *Movimentação de Portugueses no Brasil* (1808–1842, 64,000 records)**, **Tombo.pt** (`https://tombo.pt` — parish book finder), **Digitarq** (`https://digitarq.arquivos.pt`), and **Nós, Portugueses** (`https://nosportugueses.pt/pt/paroquiais`).
  - **Brazil State & National Immigrant Portals:** **Arquivo Nacional SIAN** (1875–1987; note Rio port 1875–1910 DB experiences intermittent maintenance), **Museu da Imigração SP** (Hospedaria do Brás 1887+ & Santos lists), **Santa Catarina** (`acervo.arquivopublico.sc.gov.br` 1820–1933 + Joinville 1851–1902 PDF), **Paraná** (`administracao.pr.gov.br/ArquivoPublico/Pagina/Registro-de-Imigrantes`), **Espírito Santo** (`imigrantes.es.gov.br`), **Minas Gerais** (`siaapm.cultura.mg.gov.br/modules/imigrantes/index.php`), **Bahia** (FamilySearch `1928179`, 1855–1964), **Instituto Martius-Staden** (German immigration, registration required), and free Ministry of Justice ***Certidão Positiva/Negativa de Naturalização*** (`gov.br/pt-br/servicos/obter-certidao-positiva-de-naturalizacao`).
  - **Digitized Rare Books & Global Indexes:** **British Library Endangered Archives** (`https://eap.bl.uk` — Brazilian cartórios & parishes; human check), **USP Brasiliana** (`digital.bbm.usp.br`), **Memória Estatística do Brasil** (`archive.org/details/memoriaestatisticadobrasil`), **Projeto Compartilhar** (`projetocompartilhar.org` — SP/MG inventories), and **Colégio Brasileiro de Genealogia** (`https://cbg.org.br/links-uteis`).
- **Afro-Brazilian Slavery Research:** Never accept the *"Rui Barbosa burned all slavery records"* myth — see the full Brazilian Slavery Anti-Myth Firewall and surviving record classes in `african-american-and-african-diaspora-genealogy`!

---

## Luso-Hispanic Paleography, Consanguinity & Pitfall Cheat-Sheet

| Manuscript Term / Symbol | True Meaning & Critical Trap |
| --- | --- |
| **`7br.º` / `8br.º` / `9br.º` / `Xbr.º`** | **September / October / November / December** (Latin *Septem/Octo/Novem/Decem* — **NEVER July–October!**) |
| **`digo`** | **Inline clerk self-correction** — discard the crossed/mistaken word immediately before `digo` and keep what follows! |
| **`a rogo de`** | Signed *"at the request of"* an illiterate party — the signer is frequently a brother, son-in-law, or household member. |
| **`carneiro`** (in death acts) | **Burial vault / niche** — almost NEVER a surname! |
| **`exposto` / `engeitado`** | Foundling child left at a doorstep or foundling wheel (*roda dos expostos*). |
| **`filho natural`** vs. **`leg.º / leg.ª`** | Parents unmarried at birth (*natural*) vs. married (*legítimo/a*). |
| **`forro` / `liberto` / `coartado`** | Freedperson (*forro/liberto*) or enslaved person paying installments toward self-manumission (*coartado*). |
| **`pardo` / `crioulo` / `preto` / `cabra`** | Clerk's racial/color classification, not self-identification — always transcribe verbatim in quotes. |
| **Canon-Law Consanguinity (*Dispensas*)** | **`Segundo grau igual`** = **1st cousins**; **`Terceiro grau igual`** = **2nd cousins**; **`Segundo e terceiro`** = **unequal generational remove** (one spouse is a generation further from the shared ancestor). **Always draw the kinship diagram before concluding** — swapping degrees turns a sibling into a child! |

### Two High-Impact Data-Corruption Traps
1. **The Grandparent-Swap Trap on Sibling Certificates:** When two siblings' civil certificates name **different grandfathers**, do NOT overwrite the tree immediately! Compare surnames: if the "other" grandfather bears the **grandmother's maiden surname**, the clerk wrote the **maternal great-grandfather** in the grandfather slot. Pull the ***Inteiro Teor*** of both siblings before editing.
2. **Table-OCR & Number-OCR Trap:** Automated OCR reads historical tables **column-by-column** (scrambling rows across people) and regularly confuses Portuguese **`"sessenta"` (60)** with **`"setenta"` (70)**. Never trust OCR alone on a table or load-bearing date — read the original scan directly (and verify the year from neighboring entries on the same page, because priests misdated entries too!).

---

## Mandatory Anti-Myth Firewall: Fake "Sephardic / Converso Surname Lists"

> **CRITICAL EVIDENCE FIREWALL:**
> Viral internet lists claiming *"if your surname is Garcia, Rodriguez, Martinez, Morales, Perez, or Gomez, you are Sephardic Jewish"* are **HISTORICALLY FALSE AND GENEALOGICALLY WORTHLESS**.
> - **Reality:** When Iberian Jews converted (*conversos*) in 1391–1497, they overwhelmingly took the **exact same common Christian patronymic, noble, or geographic surnames** already borne by millions of Old Christians (e.g., *Fernández, López, Pérez, Morales, Medina, Mendoza*).
> - **What Actually Proves Converso / Crypto-Jewish Descent:** Continuous generation-by-generation documentary linkage (civil + parish + notarial) back to a documented **Inquisition trial (*Archivo General de la Nación — Ramo Inquisición*, *PARES*, *Torre do Tombo* Lisbon)**, a ***Limpieza de Sangre* investigation**, a **colonial Monterrey/New Mexico/Northeastern Brazil documented *converso* pioneer**, or a verified **Western Sephardi synagogue register** (Amsterdam, Curaçao, Livorno, Bayonne). Never declare Sephardic ancestry from a surname list alone!

## Traps & Myths Firewall (General)
1. **Dropping or Swapping the Maternal Surname in US Records:** Always test both *apellido paterno* and *apellido materno* separately in US censuses, SSNs, and draft cards.
2. **Ignoring *Dispensas Matrimoniales*:** Because cousins frequently married in rural parishes, Catholic **marriage dispensations** contain full drawn 4-to-5-generation family trees proving exact parentage when parish baptisms are torn or missing!
3. **Attaching an Overseas Record on Name Match Alone:** Never link a Brazilian/Latin American immigrant to a Portuguese, Italian, or Spanish birth record by name similarity alone — require matching **village/parish, parents, or spouse**.
4. **Treating CEMLA or Hemeroteca Digital as Scrapable:** `cemla.com/buscador/` and `memoria.bn.gov.br` use CAPTCHAs — search interactively in a browser and never automate around them.

## Attribution & License Note
Brazilian statutory rules, CNJ *matrícula* / Resolution 65/2008 workflows, archival portal catalog, and Luso-Brazilian paleography heuristics were inspired by the open-source MIT-licensed [`genealogia-brasil`](https://github.com/jotage0410/genealogia-brasil) handbook and adapted independently under the Apache-2.0 license.
