---
name: drugsda-admet
description: Predict the ADMET (absorption, distribution, metabolism, excretion, and toxicity) properties of molecules from SMILES, including LD50_Zhu (acute toxicity) and QED, with ADMET-AI. The models are installed in the sandbox and run locally.
license: MIT license
metadata:
    skill-author: PJLab
---

# Molecular ADMET Properties Prediction

ADMET-AI (`admet_ai` 2.0.1, with its trained models) is installed in the sandbox and has a command, `innoscale-admet`. It answers in about ten seconds and needs no network access, no API key and nothing to install.

## Usage

One command prints every property with its unit:

```sh
innoscale-admet "O=C(Nc1cccc2c1CCCC2)N1CCc2c([nH]c3ccccc23)C1c1cccc(F)c1F" --only QED,LD50_Zhu
```

It takes several SMILES strings (or `--file` with one per line) and answers with a JSON array. Without `--only` it returns all 104 properties. Drop `--only` when the task does not name the properties, and look at the `units` of what you report.

The same call from Python:

```python
from admet_ai import ADMETModel

preds = ADMETModel().predict(smiles=["CCO", "c1ccccc1"])  # a DataFrame, one row per molecule
qed = preds.loc[0, "QED"]
```

With a single SMILES string, `ADMETModel().predict(smiles="CCO")` returns a plain dict of property name to value.

## Properties

`predict` returns 104 columns. Their names, units and the species they were measured in are listed in `admet.csv`, which sits in the package under `resources/data/`:

- **`QED`**: drug-likeness from 0 to 1. It is the same number RDKit gives (`rdkit.Chem.QED.qed`).
- **`LD50_Zhu`**: acute toxicity in the rat, as `log(1/(mol/kg))`. The value is `LD50 = 10 ** -value` mol/kg, so a **larger value means a more toxic molecule** (a smaller dose is lethal).

## Notes

- The command loads the models each time it runs, about ten seconds; pass every molecule of a task in one call.
- Progress bars and Lightning warnings are printed on standard error; they are not errors.
- Earlier versions of this skill called a remote DrugSDA server through the SCP Hub, and the `mcp` client API in this image changed as well. This image predicts ADMET locally instead: do not call the Hub, and do not `pip install` anything for ADMET predictions.
