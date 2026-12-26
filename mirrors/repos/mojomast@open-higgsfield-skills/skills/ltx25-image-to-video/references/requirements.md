# Requirements: ltx25-image-to-video

Generated statically from the bundled workflows. Node packs are resolved against ComfyUI core (commit b5a4321, read 2026-10-30) and ComfyUI-Manager `extension-node-map.json` (read 2026-10-30). Run `scripts/preflight.py` against your server before you submit.

## VRAM
16-24 GB (GGUF/int8, 121 frames 640-1280 px); 24 GB+ for the two-pass upsample at 1280 (estimate, unverified). Google Colab: L4 24 GB or A100.

## Node types

### workflows/ltx25_i2v_two_pass.api.json
| class_type | node pack |
|---|---|
| CLIPLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CLIPTextEncode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CreateVideo | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| EmptyLTXVLatentVideo | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| KSamplerSelect | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVAudioVAEDecode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVConcatAVLatent | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVConditioning | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVDualCFGGuider | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVEmptyLatentAudio | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVImgToVideoInplace | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVLatentUpsampler | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVPreprocess | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVSeparateAVLatent | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LatentUpscaleModelLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LoadImage | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| ManualSigmas | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| RandomNoise | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SamplerCustomAdvanced | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SaveVideo | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| UnetLoaderGGUF | https://github.com/city96/ComfyUI-GGUF |
| VAEDecodeTiled | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAELoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |

### workflows/ltx25_start_frame_i2v.api.json
| class_type | node pack |
|---|---|
| CLIPLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CLIPTextEncode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CreateVideo | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| EmptyLTXVLatentVideo | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| KSamplerSelect | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVAddGuide | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVAudioVAEDecode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVConcatAVLatent | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVConditioning | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVCropGuides | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVDualCFGGuider | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVEmptyLatentAudio | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVImgToVideoInplace | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVLatentUpsampler | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVPreprocess | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVSeparateAVLatent | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LatentUpscaleModelLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LoadImage | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| ManualSigmas | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| RandomNoise | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| ResizeImageMaskNode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SamplerCustomAdvanced | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SaveVideo | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| StringConcatenate | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| UNETLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAEDecodeTiled | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAELoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |

### workflows/ltx25_t2v.api.json
| class_type | node pack |
|---|---|
| CLIPLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CLIPTextEncode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| CreateVideo | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| EmptyLTXVLatentVideo | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| KSamplerSelect | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVAudioVAEDecode | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVConcatAVLatent | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVConditioning | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVDualCFGGuider | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVEmptyLatentAudio | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVLatentUpsampler | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LTXVSeparateAVLatent | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| LatentUpscaleModelLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| ManualSigmas | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| RandomNoise | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SamplerCustomAdvanced | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| SaveVideo | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| StringConcatenate | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| UNETLoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAEDecodeTiled | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |
| VAELoader | ComfyUI core (comfyanonymous/ComfyUI @b5a4321) |

### workflows/ltx25_dfr_i2v.api.json
| class_type | node pack |
|---|---|
| CFGGuider | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CLIPLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CLIPTextEncode | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| ComfyMathExpression | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| CreateVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| EmptyLTXVLatentVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| GetImageSize | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| KSamplerSelect | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LTXVAddGeneratedKeyframes | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LTXVAddLatentGuide | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LTXVAudioVAEDecode | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LTXVConcatAVLatent | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LTXVConditioning | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LTXVCropGuides | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LTXVEmptyLatentAudio | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LTXVImgToVideoInplace | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LTXVLatentUpsampler | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LTXVPreprocess | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LTXVSeparateAVLatent | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LTXVSeparateGeneratedKeyframes | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LatentUpscaleModelLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LoadImage | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| LoraLoaderModelOnly | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| ManualSigmas | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| PrimitiveBoolean | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| PrimitiveFloat | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| PrimitiveInt | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| PrimitiveStringMultiline | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| RandomNoise | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| ResizeImageMaskNode | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SamplerCustomAdvanced | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| SaveVideo | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| UNETLoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAEDecodeTiled | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |
| VAELoader | ComfyUI core (Comfy-Org/ComfyUI @42fcf290e) |

## Model files and weight licenses
Licenses are from public knowledge of the model family. Confirm each one on its model card before commercial use.

### workflows/ltx25_i2v_two_pass.api.json
| file | license |
|---|---|
| gemma4-12b-with-proj-ltx-2.5-bf16.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |
| ltx-2.5-22b-distilled-UD-Q4_K_XL.gguf | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |
| ltx-2.5-audio-vae-bf16.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |
| ltx-2.5-latent-spatial-upscaler-x2-bf16-1.0.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |
| ltx-2.5-video-vae-conv-bf16.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |

### workflows/ltx25_start_frame_i2v.api.json
| file | license |
|---|---|
| gemma4-12b-with-proj-ltx-2.5-bf16.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |
| ltx-2.5-22b-distilled-transformer-bf16.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |
| ltx-2.5-audio-vae-bf16.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |
| ltx-2.5-latent-spatial-upscaler-x2-bf16-1.0.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |
| ltx-2.5-video-vae-bf16.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |

### workflows/ltx25_t2v.api.json
| file | license |
|---|---|
| gemma4-12b-with-proj-ltx-2.5-bf16.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |
| ltx-2.5-22b-distilled-transformer-bf16.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |
| ltx-2.5-audio-vae-bf16.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |
| ltx-2.5-latent-spatial-upscaler-x2-bf16-1.0.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |
| ltx-2.5-video-vae-bf16.safetensors | Lightricks LTX-2 license (NOT an OSI-approved open-source license; open weights with use restrictions - read it; copy at RahmelJackson/frameforge-studio workflows/native/LTX-LICENSE.txt) |

### workflows/ltx25_dfr_i2v.api.json
| file | license |
|---|---|
| gemma4-12b-with-proj-ltx-2.5-bf16.safetensors | Lightricks LTX-2 Community License (NOT OSI-approved; free commercial use below $10M annual revenue) |
| ltx-2.5-22b-distilled-transformer-comfy-int8-convrot.safetensors | Lightricks LTX-2 Community License (NOT OSI-approved; free commercial use below $10M annual revenue) |
| ltx-2.5-22b-ic-lora-pixel-spatial-upscaler-x2-1.0.safetensors | Lightricks LTX-2 Community License (NOT OSI-approved; free commercial use below $10M annual revenue) |
| ltx-2.5-audio-vae-bf16.safetensors | Lightricks LTX-2 Community License (NOT OSI-approved; free commercial use below $10M annual revenue) |
| ltx-2.5-latent-spatial-upscaler-x2-bf16-1.0.safetensors | Lightricks LTX-2 Community License (NOT OSI-approved; free commercial use below $10M annual revenue) |
| ltx-2.5-video-vae-bf16.safetensors | Lightricks LTX-2 Community License (NOT OSI-approved; free commercial use below $10M annual revenue) |
