# Requirements: flux3-klein-stills

Generated statically from the bundled workflows. Node packs are resolved against ComfyUI core (commit b5a4321, read 2026-10-30) and ComfyUI-Manager `extension-node-map.json` (read 2026-10-30). Run `scripts/preflight.py` against your server before you submit.

## VRAM
~12 GB for int8/fp8 Klein; 9B bf16 ~24 GB (estimate, unverified)

## Node types

### workflows/flux3_klein_distilled_t2i.api.json
| class_type | node pack |
|---|---|
| CLIPLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CLIPTextEncode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| EmptyFlux2LatentImage | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| KSampler | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SaveImage | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| UNETLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAEDecode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAELoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |

### workflows/flux3_klein_t2i.api.json
| class_type | node pack |
|---|---|
| CLIPLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CLIPTextEncode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| ComfySwitchNode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CreateBoundingBoxes | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| EmptyFlux2LatentImage | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| Flux3LayoutPrompt | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| KSampler | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| PreviewAny | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| PrimitiveStringMultiline | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| ResolutionSelector | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SaveImage | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| TextGenerate | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| UNETLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAEDecode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAELoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |

### workflows/flux3_klein_t2i_template.api.json
| class_type | node pack |
|---|---|
| CLIPLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CLIPTextEncode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| ComfySwitchNode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| EmptyFlux2LatentImage | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| KSampler | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| PreviewAny | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| PrimitiveStringMultiline | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| ResolutionSelector | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SaveImage | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| TextGenerate | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| UNETLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAEDecode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAELoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |

### workflows/flux2_klein_9b_t2i.api.json
| class_type | node pack |
|---|---|
| CFGGuider | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CLIPLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CLIPTextEncode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| ConditioningZeroOut | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| EmptyFlux2LatentImage | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| Flux2Scheduler | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| KSamplerSelect | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| RandomNoise | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SamplerCustomAdvanced | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SaveImage | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| UNETLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAEDecode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAELoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |

### workflows/flux2_klein_t2i_lean.api.json
| class_type | node pack |
|---|---|
| CFGGuider | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CLIPLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CLIPTextEncode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| ConditioningZeroOut | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| EmptyFlux2LatentImage | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| Flux2Scheduler | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| KSamplerSelect | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| RandomNoise | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SamplerCustomAdvanced | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SaveImage | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| UNETLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAEDecode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAELoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |

### workflows/ming_image_02_design_t2i.api.json
| class_type | node pack |
|---|---|
| BasicGuider | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| BasicScheduler | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CLIPLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CLIPTextEncode | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| EmptyLatentImage | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| KSamplerSelect | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| ModelAttentionBackend | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| ModelSamplingFlux | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| PrimitiveInt | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| PrimitiveStringMultiline | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| RandomNoise | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SamplerCustomAdvanced | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SaveImageAdvanced | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| UNETLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAEDecode | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAELoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |

### workflows/minimax_h3_image_t2i.api.json
| class_type | node pack |
|---|---|
| CLIPLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| ConditioningZeroOut | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| KSampler | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| MiniMaxH3ImageConditioning | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| PrimitiveStringMultiline | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SaveImage | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| UNETLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAEDecode | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAELoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |

## Model files and weight licenses
Licenses are from public knowledge of the model family. Confirm each one on its model card before commercial use.

### workflows/flux3_klein_distilled_t2i.api.json
| file | license |
|---|---|
| flux2-vae.safetensors | FLUX.2 VAE: Apache-2.0 (unverified) |
| flux3-image-klein-int8-convrot.safetensors | FLUX Kommunity License (free commercial use below $5M annual revenue) |
| qwen3vl_4b_int8_convrot.safetensors | Qwen3-VL text encoder: Apache-2.0 (unverified) |

### workflows/flux3_klein_t2i.api.json
| file | license |
|---|---|
| flux2-vae.safetensors | FLUX.2 VAE: Apache-2.0 (unverified) |
| flux3-image-klein-base-int8-convrot.safetensors | FLUX Kommunity License (free commercial use below $5M annual revenue) |
| qwen3.5_9b_flux3_prompt_upsampler_w4a8.safetensors | Ships in the FLUX 3 Klein repo: FLUX Kommunity License terms (unverified) |
| qwen3vl_4b_int8_convrot.safetensors | Qwen3-VL text encoder: Apache-2.0 (unverified) |

### workflows/flux3_klein_t2i_template.api.json
| file | license |
|---|---|
| flux2-vae.safetensors | FLUX.2 VAE: Apache-2.0 (unverified) |
| flux3_image_klein_base_int8_convrot.safetensors | FLUX Kommunity License (free commercial use below $5M annual revenue) |
| qwen3.5_9b_flux3_prompt_upsampler_w4a8.safetensors | Ships in the FLUX 3 Klein repo: FLUX Kommunity License terms (unverified) |
| qwen3vl_4b_int8_convrot.safetensors | Qwen3-VL text encoder: Apache-2.0 (unverified) |

### workflows/flux2_klein_9b_t2i.api.json
| file | license |
|---|---|
| flux-2-klein-9b-nvfp4.safetensors | FLUX.2 [klein] 9B: FLUX Non-Commercial License (unverified for this file) |
| flux2-vae.safetensors | FLUX.2 VAE: Apache-2.0 (unverified) |
| qwen_3_8b_fp8mixed.safetensors | Qwen text/VL encoder: Apache-2.0 (unverified) |

### workflows/flux2_klein_t2i_lean.api.json
| file | license |
|---|---|
| flux-2-klein-4b-fp8.safetensors | FLUX.2 [klein] 4B: Apache-2.0 (unverified for this file) |
| flux2-vae.safetensors | FLUX.2 VAE: Apache-2.0 (unverified) |
| qwen_3_4b_fp8_mixed.safetensors | Qwen text/VL encoder: Apache-2.0 (unverified) |

### workflows/ming_image_02_design_t2i.api.json
| file | license |
|---|---|
| ming_image_0.2_design_int8_convrot.safetensors | MIT |
| ming_image_0.2_ling_mini_2.0_int8_convrot.safetensors | MIT |
| ming_image_vae_bf16.safetensors | MIT |

### workflows/minimax_h3_image_t2i.api.json
| file | license |
|---|---|
| minimax_h3_image_pruned_int8_convrot.safetensors | MiniMax-H3-Image Community License (not licensed in US, EU, UK, KR) |
| minimax_h3_image_vae_fp16.safetensors | MiniMax-H3-Image Community License (not licensed in US, EU, UK, KR) |
| qwen3vl_32b_minimax_h3_int8_convrot.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
