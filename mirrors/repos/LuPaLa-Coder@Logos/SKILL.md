---
name: logos
version: "1.1"
last_updated: "2026-05-14"
owner: "paolo"
description: Gestisce una todo list locale con priorità, categorie e scadenze. Usala quando l'utente parla di task, to-do, promemoria o pianificazione. Supporta add, list, edit, exec (completa), delete, stats e context.
allowed-tools:
  - Bash(python3 .github/skills/logos/scripts/add.py:*)
  - Bash(python3 .github/skills/logos/scripts/list.py:*)
  - Bash(python3 .github/skills/logos/scripts/edit.py:*)
  - Bash(python3 .github/skills/logos/scripts/exec.py:*)
  - Bash(python3 .github/skills/logos/scripts/delete.py:*)
  - Bash(python3 .github/skills/logos/scripts/stats.py:*)
  - Bash(python3 .github/skills/logos/scripts/context.py:*)
# Nota: i path negli allowed-tools sono relativi alla directory di installazione della skill
#       (tipicamente .github/skills/logos/ nella root del repository attivo).
---

# Todo List Management

## Prerequisiti

- Python 3.8+ installato
- Script in `scripts/` eseguibili (`chmod +x` se necessario)
- Il DB viene creato automaticamente al primo uso in `~/.logos/logos.db` (o path configurato)
- Variabile d'ambiente `LOGOS_DB_PATH` per override del path del DB (opzionale)

Quando l'utente richiede un'azione sui todo, segui questi passi:

## 1. Esegui il comando via shell
In base alla richiesta dell'utente, esegui il corrispondente script Python dalla cartella `scripts/` della skill.
Per il comando `context`, segui questa logica:
- Per visualizzare i todo attivi (opzionalmente filtrati per categoria), esegui:
  `python3 .github/skills/logos/scripts/context.py [categoria]`
- Lo script restituisce una lista formattata dei task in sospeso.

## 2. Analizza l'output e rispondi
Dopo aver eseguito `context.py`, la tua risposta deve seguire questa struttura:
- **Non** stampare semplicemente l'output grezzo.
- **Leggi** attentamente l'output.
- **Se contiene "SCADE OGGI" o "SCADUTO"**: apri la risposta con un avviso chiaro, ad es. "⚠️ Attenzione: hai X task urgenti!".
- **Poi** fornisci un riepilogo organizzato, raggruppando per categoria o priorità.
- **Chiudi** con una domanda, ad es. "Vuoi dettagli su uno di questi?" o "Ti aiuto a pianificare il prossimo passo?".

## Script disponibili
- `python3 .github/skills/logos/scripts/add.py "testo" -p [alta|media|bassa] -c [categoria] -d [YYYY-MM-DD]`
- `python3 .github/skills/logos/scripts/list.py [--pending|--done] [--category X] [--priority Y] [--sort created_at|priority|due_date]`
- `python3 .github/skills/logos/scripts/edit.py <id> [-t "testo"] [-p priorità] [-c categoria] [-d data] [--clear-due]`
- `python3 .github/skills/logos/scripts/exec.py <id>` (completa un task)
- `python3 .github/skills/logos/scripts/delete.py <id>`
- `python3 .github/skills/logos/scripts/stats.py`
- `python3 .github/skills/logos/scripts/context.py [categoria]` (legge i task in sospeso e li passa all'agente per l'analisi)

## Guardrail operativi

- **delete**: operazione irreversibile. Prima di eseguire, mostrare un riepilogo delle voci che verranno eliminate e chiedere conferma esplicita (`Confermi eliminazione di N voci? [sì/no]`). In assenza di conferma, non procedere.
- **exec**: esegue script esterni. Validare che il percorso sia dentro la cartella `scripts/` della skill. Non eseguire mai path assoluti, variabili non espanse o comandi di sistema.
- **complete**: mostrare anteprima delle voci che verranno marcate come completate prima di procedere.
- Nessuna operazione su DB è auto-eseguita in background: ogni azione richiede invocazione esplicita dall'utente.

## Sicurezza & Privacy

- Il database è unico e persistente su tutta la macchina. Non inserire credenziali, password, token, chiavi API o PII (nomi, CF, indirizzi) nei task.
- Per isolare i task per progetto, usare la variabile d'ambiente `LOGOS_NAMESPACE=<nome-progetto>` oppure il campo context con prefisso identificativo (es. `[myproject] titolo task`).
- `LOGOS_NAMESPACE`: se impostata, il DB viene salvato in `~/.logos/<namespace>.db` invece del DB globale. Permette isolamento completo tra progetti.
- `LOGOS_REDACT=1`: abilita la redazione automatica di pattern sensibili (password, token, chiavi API, stringhe base64 lunghe) nell'output del comando `context`. Disabilitato per default.
- Non esiste undo automatico: le operazioni di delete sono irreversibili. Fare backup manuale se necessario.

## Storage
I dati sono salvati in SQLite in `~/.logos/logos.db` (creato automaticamente al primo uso).
Override via `LOGOS_DB_PATH` (path completo) o `LOGOS_NAMESPACE=<nome>` → `~/.logos/<nome>.db`.

## Versioning & Test

- Versione corrente: **1.1**
- Smoke test consigliato dopo aggiornamento:
  ```bash
  python3 scripts/add.py "test smoke" -p bassa -c dev
  python3 scripts/list.py --pending
  python3 scripts/delete.py <id-restituito>
  ```
- Test di integrazione (`scripts/tests/`) se presenti nella cartella skill.
- Per verificare la compatibilità del DB dopo migrazioni, esegui `python3 scripts/db.py check` se disponibile.
