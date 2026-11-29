# OSS & Model Ecosystem

PyPI, conda-forge, NVIDIA NGC containers, Docker Hub, Hugging Face model weights, GitHub.

## Hedge-fund posture
- **Mirror and scan, never pull directly**: Artifactory/Nexus-style proxy repos, vulnerability & licence scanning, pinned versions.
- **Base images curated by the platform team**: CUDA + cuDNN + NCCL + PyTorch combos tested on the fleet's driver version.
- **Model weights**: licence review (some open weights restrict commercial use), integrity checks (hash/signatures), and safe formats (`safetensors` over pickle).
- **Egress-restricted clusters**: training nodes shouldn't reach the internet; supply-chain attacks via `pip install` are a real risk.

> [!TIP]
> Mention **`safetensors`** and pickle risks when discussing loading third-party models; it's a quick credibility signal on security awareness.
