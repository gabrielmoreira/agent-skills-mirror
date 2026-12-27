---
name: admet_druglikeness_report
description: "ADMET & Drug-Likeness Report - Generate a comprehensive ADMET and drug-likeness report for a molecule: basic properties, hydrogen bonds, hydrophobicity, topology, and ADMET predictions. Use this skill for medicinal chemistry tasks involving molecular properties, hydrogen bonds, hydrophobicity, topology and ADMET prediction. Everything runs locally with RDKit and ADMET-AI."
---

# ADMET & Drug-Likeness Report

**Discipline**: Medicinal Chemistry | **Tools Used**: 5 | **Libraries**: RDKit, ADMET-AI

## Description

Generate a comprehensive ADMET and drug-likeness report: molecular properties, H-bond analysis, hydrophobicity, topology, and ADMET prediction. RDKit supplies the four descriptor groups and ADMET-AI supplies the predictions; both are installed in the sandbox.

## Tools Used

- **Basic molecular info** - RDKit `rdMolDescriptors`, `Descriptors`
- **H-bonds** - RDKit `Lipinski`
- **Hydrophobicity** - RDKit `Crippen`, `rdMolDescriptors`
- **Topology** - RDKit `rdMolDescriptors`, `rdMolDescriptors.CalcNumAtomStereoCenters`
- **ADMET prediction** - ADMET-AI `ADMETModel` (see the `drugsda-admet` skill for the property list and units)

## Workflow

1. Calculate basic molecular info
2. Analyze H-bonds
3. Compute hydrophobicity
4. Calculate topology descriptors
5. Predict ADMET

## Usage Example

```python
import json
from rdkit import Chem
from rdkit.Chem import Crippen, Descriptors, Lipinski, rdMolDescriptors
from admet_ai import ADMETModel

smiles = "c1ccc(CC(=O)O)cc1"
mol = Chem.MolFromSmiles(smiles)
if mol is None:
    raise SystemExit(f"Not a valid SMILES: {smiles}")

report = {
    "smiles": smiles,
    "basic_info": {
        "formula": rdMolDescriptors.CalcMolFormula(mol),
        "molecular_weight": Descriptors.MolWt(mol),
        "logP": Crippen.MolLogP(mol),
        "TPSA": rdMolDescriptors.CalcTPSA(mol),
        "H_bond_donors": Lipinski.NumHDonors(mol),
        "H_bond_acceptors": Lipinski.NumHAcceptors(mol),
        "rotatable_bonds": Lipinski.NumRotatableBonds(mol),
    },
    "h_bonds": {
        "donors": Lipinski.NumHDonors(mol),
        "acceptors": Lipinski.NumHAcceptors(mol),
        "lipinski_hbond_rule_ok": Lipinski.NumHDonors(mol) <= 5 and Lipinski.NumHAcceptors(mol) <= 10,
    },
    "hydrophobicity": {
        "logP": Crippen.MolLogP(mol),
        "molar_refractivity": Crippen.MolMR(mol),
        "fraction_csp3": rdMolDescriptors.CalcFractionCSP3(mol),
    },
    "topology": {
        "heavy_atoms": mol.GetNumHeavyAtoms(),
        "rings": mol.GetRingInfo().NumRings(),
        "aromatic_rings": rdMolDescriptors.CalcNumAromaticRings(mol),
        "rotatable_bonds": Lipinski.NumRotatableBonds(mol),
        "stereo_centers": rdMolDescriptors.CalcNumAtomStereoCenters(mol),
    },
    "admet": {},
}

# The same model answers for several molecules in one call; create it once.
preds = ADMETModel().predict(smiles=[smiles])
row = preds.iloc[0]
for name in ("QED", "LD50_Zhu", "ClinTox", "hERG", "BBB_Martins", "Bioavailability_Ma", "CYP2D6_Veith"):
    if name in row:
        report["admet"][name] = float(row[name])

print(json.dumps(report, indent=2))
```

## Test Case

### Input
```json
{
    "smiles": "c1ccc(CC(=O)O)cc1"
}
```

### Expected Steps
1. Calculate basic molecular info
2. Analyze H-bonds
3. Compute hydrophobicity
4. Calculate topology descriptors
5. Predict ADMET

## Notes

- The units of every ADMET property are listed in `admet.csv` under `resources/data/` inside the `admet_ai` package. `LD50_Zhu` is in `log(1/(mol/kg))` (rat), so a larger value means more toxic.
- Earlier versions of this skill called remote DrugSDA servers through the SCP Hub. This image predicts locally instead: do not call them, and do not `pip install` anything.
