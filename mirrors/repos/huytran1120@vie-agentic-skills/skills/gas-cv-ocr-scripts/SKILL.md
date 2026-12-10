---
name: gas-cv-ocr-scripts
description: Use for /gas-cv-ocr-scripts. Use when choosing an OCR model for a writing system such as Latin, CJK, Arabic or other RTL, or handwriting.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# OCR by script

`gas-cv-ocr` picks the engine. This skill picks the language model. A Latin model on Arabic will return confident nonsense.

## PaddleOCR 3

`lang` selects the recognition model. Use the language code the installed docs list (`en`, `ch`, and the others that version ships). Do not pass `use_angle_cls` together with `use_textline_orientation` (`gas-cv-ocr`).

Arabic and Hebrew are right to left. Do not reverse the string a second time if the recognizer already returns logical order. Check one word you can read.

CJK: traditional and simplified Chinese are different models when the docs say so. Japanese and Korean are not the Chinese model.

## Handwriting

Printed-text models fail on handwriting. Use a handwriting checkpoint if the engine has one, or treat it as a different project. Do not lower the score threshold until handwriting "works". That accepts garbage (`gas-cv-calibration`).

## Score

Character error rate on a transcription in that script (`gas-cv-ocr`). A Latin val set does not score an Arabic model.

## Checklist

- [ ] `lang` or checkpoint matches the script
- [ ] RTL checked on one real word
- [ ] Handwriting is a separate model or an explicit failure
- [ ] CER on that script
