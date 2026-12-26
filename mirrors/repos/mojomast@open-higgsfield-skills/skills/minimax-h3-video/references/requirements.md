# Requirements: minimax-h3-video

Generated from the bundled workflows against ComfyUI 0.50.0 (commit 42fcf290e, read 2026-12-25). Run `scripts/preflight.py` against your server before you submit.

## VRAM
The int8 pruned transformer is 21 GB and the text encoder is larger. Published claims range from 12 GB cards with offloading to about 43 GB resident; plan for 40 GB+ or accept heavy offloading (not measured here).

## Node types

### workflows/h3_fast_i2v.api.json
| class_type | node pack |
|---|---|
| BasicGuider | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| BasicScheduler | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| BlockSparseAttention | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CLIPLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CreateVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| KSamplerSelect | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LoadImage | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| MiniMaxH3ImageToVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| MiniMaxH3SigmaShift | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| ModelAttentionBackend | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| RandomNoise | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SamplerCustomAdvanced | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SaveVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| UNETLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAEDecode | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAEDecodeAudio | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAELoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |

### workflows/h3_flf2v.api.json
| class_type | node pack |
|---|---|
| BasicGuider | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| BasicScheduler | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CLIPLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CreateVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| KSamplerSelect | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LoadImage | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| MiniMaxH3ImageToVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| PrimitiveInt | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| RandomNoise | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SamplerCustomAdvanced | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SaveVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| UNETLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAEDecode | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAEDecodeAudio | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAELoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |

### workflows/h3_i2v.api.json
| class_type | node pack |
|---|---|
| BasicGuider | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| BasicScheduler | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CLIPLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CreateVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| KSamplerSelect | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LoadImage | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| MiniMaxH3ImageToVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| PrimitiveInt | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| RandomNoise | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SamplerCustomAdvanced | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SaveVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| UNETLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAEDecode | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAEDecodeAudio | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAELoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |

### workflows/h3_reference_to_video.api.json
| class_type | node pack |
|---|---|
| BasicGuider | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| BasicScheduler | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CLIPLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CreateVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| KSamplerSelect | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LoadImage | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| MiniMaxH3ReferenceToVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| PrimitiveInt | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| PrimitiveStringMultiline | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| RandomNoise | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SamplerCustomAdvanced | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SaveVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| UNETLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAEDecode | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAEDecodeAudio | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAELoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |

## Model files and weight licenses
Read each licence on its model card before use.

### workflows/h3_fast_i2v.api.json
| file | license |
|---|---|
| fastvideo_fasth3_8step_v2_pruned_int8_convrot.safetensors | MiniMax H3 derivative: H3 licence terms apply (not licensed in US, EU, UK, KR) |
| minimax_h3_audio_vae_fp32.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
| minimax_h3_video_vae_int8_convrot.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
| qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |

### workflows/h3_flf2v.api.json
| file | license |
|---|---|
| minimax_h3_audio_vae_fp32.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
| minimax_h3_fl2va_pruned_int8_convrot.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
| minimax_h3_video_vae_int8_convrot.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
| qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |

### workflows/h3_i2v.api.json
| file | license |
|---|---|
| minimax_h3_audio_vae_fp32.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
| minimax_h3_fl2va_pruned_int8_convrot.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
| minimax_h3_video_vae_int8_convrot.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
| qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |

### workflows/h3_reference_to_video.api.json
| file | license |
|---|---|
| minimax_h3_audio_vae_fp32.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
| minimax_h3_ref2va_pruned_int8_convrot.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
| minimax_h3_video_vae_int8_convrot.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
| qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors | MiniMax H3 Community License (not licensed in US, EU, UK, KR) |
