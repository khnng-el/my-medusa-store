"""Run existing PL09 harness with a fresh evidence namespace; no application source change."""
import importlib.util
from pathlib import Path
ROOT=Path('/Users/ngockhanh/Documents/my-medusa-store')
OUT=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('pl09_owned_harness',ROOT/'apps/ai-service/scripts/langfuse_local.py')
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
module.EVIDENCE=OUT
module.STATE_POINTER=OUT/'langfuse-owned-path.txt'
module.main()
