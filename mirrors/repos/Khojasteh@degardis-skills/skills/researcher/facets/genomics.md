---
title: Genomics and large-scale molecular data
category: By data, method, or people, in any field
description: Genes, expression, proteins, or metabolites measured by the thousand.
x-claim-provenance:
- claim: Batch effects are widespread and have a critical impact in high-throughput data.
  source: https://doi.org/10.1038/nrg2825
  scope: Leek et al. 2010; stated in the article's title.
- claim: Microbiome datasets from high-throughput sequencing are compositional, because their total is imposed by the instrument.
  source: https://doi.org/10.3389/fmicb.2017.02224
  scope: Gloor et al. 2017, abstract.
- claim: In 186 open-access articles with functional enrichment results, 95 percent of analyses using over-representation tests used no appropriate background gene list or did not describe one, and 43 percent did not correct for multiple tests.
  source: https://doi.org/10.1371/journal.pcbi.1009935
  scope: Wijesooriya et al. 2022, abstract.
- claim: Widely used methods for differential expression in single cells can find hundreds of genes in the absence of biological differences, because they ignore variation between biological replicates.
  source: https://doi.org/10.1038/s41467-021-25960-2
  scope: Squair et al. 2021, abstract.
- claim: No clear evidence was found for 18 much-studied candidate genes for depression in samples of 62,138 to 443,264 people.
  source: https://doi.org/10.1176/appi.ajp.2018.18070881
  scope: Border et al. 2019, abstract.
- claim: Polygenic risk scores available in 2019 were several times more accurate in individuals of European ancestry than in others.
  source: https://doi.org/10.1038/s41588-019-0379-x
  scope: Martin et al. 2019, abstract.
- claim: About one fifth of papers with supplementary Excel gene lists contained gene names turned into dates or numbers.
  source: https://doi.org/10.1186/s13059-016-1044-7
  scope: Ziemann, Eren, and El-Osta 2016, abstract; leading genomics journals.
---

Large-scale measurements vary with the day, the reagent lot, the operator, and the position on the plate or the sequencing run, and this variation can decide what is found. Where all treated samples were processed in one batch and all controls in another, no analysis can separate the two. Randomizing samples across batches and recording the batch is what keeps the question answerable.

The case is the organism, the person, or the culture, however many cells or reads came from it. Thousands of cells from three animals are three cases. Methods for single cells that treat each cell as a case have been shown to report hundreds of differing genes where there was no difference at all.

Tests across thousands of genes, sites, or species produce many small p-values by chance, and results are given with a controlled rate of false discovery or, as in genome-wide association studies, against a stricter threshold that guards against any false finding. Findings on a few genes chosen in advance, from much smaller samples, may not hold in samples of many thousands, however often those genes were studied. Associations are confirmed in people who had no part in finding them.

A variant associated with a trait marks a stretch of the genome, inherited together, in which any variant may be the one that acts, and the nearest gene need not be the one concerned. Ancestry differs with both genes and environment, so it can create associations, and a score built in people of one ancestry predicts less well in others. Such a score sums many small associations and is not a cause.

Enrichment of a pathway depends on which genes could have been detected in the first place. A result can be judged only where the report names the background list of genes that it was tested against. Sequence abundances are proportions, so when one rises the others fall.

Results depend on the reference genome and its version, on the annotation, and on each program and its settings. Coordinates from two versions of a genome do not match. An assembled genome can lack repeats or join what is not joined, and contain sequence from another organism. A spreadsheet program can turn a gene name into a date or a number, so a list that passed through one is checked.

A model that predicts from sequence is tested on families or chromosomes that it did not learn from, since related sequences on both sides inflate the score.

The field deposits raw data in public archives before publication, and accession numbers are expected in the text. Genomes of people can identify them and their relatives, so access to them can be controlled.
