# Example Workflows

Four end-to-end worked examples: building a bibliography for a paper, converting a
list of DOIs, cleaning an existing BibTeX file, and finding and citing seminal papers.

## Example Workflows

### Example 1: Building a Bibliography for a Paper

```bash
# Step 1: Find key papers on your topic
curl -s --get "https://api.crossref.org/works" \
  --data-urlencode "query.bibliographic=transformer neural networks" \
  --data-urlencode "filter=from-pub-date:2017" --data-urlencode "rows=50" \
  --data-urlencode "select=DOI,title,issued" -o transformers_crossref.json
jq -r '.message.items[].DOI' transformers_crossref.json > transformer_dois.txt   # screen, then keep

python3 .skills/citation-management/scripts/search_pubmed.py "deep learning medical imaging" \
  --date-start 2020 \
  --limit 50 \
  --output medical_dl_pm.json

# Step 2: Extract metadata from search results
python3 .skills/citation-management/scripts/extract_metadata.py \
  --input transformer_dois.txt \
  --output transformers.bib

python3 .skills/citation-management/scripts/extract_metadata.py \
  --input medical_dl_pm.json \
  --output medical.bib

# Step 3: Add specific papers you already know
python3 .skills/citation-management/scripts/doi_to_bibtex.py 10.1038/s41586-021-03819-2 >> specific.bib
python3 .skills/citation-management/scripts/doi_to_bibtex.py 10.1126/science.aam9317 >> specific.bib

# Step 4: Combine all BibTeX files
cat transformers.bib medical.bib specific.bib > combined.bib

# Step 5: Format and deduplicate
python3 .skills/citation-management/scripts/format_bibtex.py combined.bib \
  --deduplicate \
  --sort year \
  --descending \
  --output formatted.bib

# Step 6: Validate
python3 .skills/citation-management/scripts/validate_citations.py formatted.bib \
  --report validation.json

# Step 7: Review any issues
cat validation.json | grep -A 3 '"errors"'

# Step 8: Use in LaTeX
# \bibliography{final_references}
```

### Example 2: Converting a List of DOIs

```bash
# You have a text file with DOIs (one per line)
# dois.txt contains:
# 10.1038/s41586-021-03819-2
# 10.1126/science.aam9317
# 10.1016/j.cell.2023.01.001

# Convert all to BibTeX
python3 .skills/citation-management/scripts/doi_to_bibtex.py --input dois.txt --output references.bib

# Validate the result
python3 .skills/citation-management/scripts/validate_citations.py references.bib --verbose
```

### Example 3: Cleaning an Existing BibTeX File

```bash
# You have a messy BibTeX file from various sources
# Clean it up systematically

# Step 1: Format and standardize
python3 .skills/citation-management/scripts/format_bibtex.py messy_references.bib \
  --output step1_formatted.bib

# Step 2: Remove duplicates
python3 .skills/citation-management/scripts/format_bibtex.py step1_formatted.bib \
  --deduplicate \
  --output step2_deduplicated.bib

# Step 3: Check what is still wrong before sorting
python3 .skills/citation-management/scripts/validate_citations.py step2_deduplicated.bib \
  --report step3_validation.json

# Step 4: Sort by year
python3 .skills/citation-management/scripts/format_bibtex.py step2_deduplicated.bib \
  --sort year \
  --descending \
  --output clean_references.bib

# Step 5: Final validation report
python3 .skills/citation-management/scripts/validate_citations.py clean_references.bib \
  --report final_validation.json \
  --verbose

# Review report
cat final_validation.json
```

### Example 4: Finding and Citing Seminal Papers

```bash
# Find highly cited papers on a topic
curl -s --get "https://api.crossref.org/works" \
  --data-urlencode "query.bibliographic=AlphaFold protein structure prediction" \
  --data-urlencode "filter=from-pub-date:2020,until-pub-date:2024,type:journal-article" \
  --data-urlencode "rows=100" --data-urlencode "select=DOI,title,is-referenced-by-count" \
  -o alphafold_crossref.json

# Sort the retrieved sample by citations. This is not a global most-cited ranking: on 2026-10-05 this
# sample missed the AlphaFold 2 Nature paper itself, so confirm seminal papers by title lookup
jq -r '.message.items | sort_by(."is-referenced-by-count") | reverse | .[:20][].DOI' \
  alphafold_crossref.json > alphafold_dois.txt

# Convert to BibTeX
python3 .skills/citation-management/scripts/extract_metadata.py \
  --input alphafold_dois.txt \
  --output alphafold_refs.bib

# Verify the selected records and their metadata before citing them
```
