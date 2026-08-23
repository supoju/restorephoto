"""Print a human-readable summary of corrected-grid metrics."""
import json
from pathlib import Path

p = Path("/home/projects/face-photo-restorer/docs/benchmark/private-pilot-corrected-metrics.json")
m = json.loads(p.read_text())

print(f"verdict: {m['sensitivity_verdict']}")
print(f"per-input unique pixel hashes: {m['per_input_pixel_hash_set_count']}")
for inp in m["inputs"]:
    name = inp["input_path"].split("/")[-1]
    print(f"\n--- {name} ---")
    print(f"  variants: {inp['variant_count']} | unique pixel hashes: {inp['unique_decoded_pixel_hashes']}")
    for v in inp["variants"]:
        ref_psnr = v["ref_psnr_db"]
        ref_l1 = v["ref_l1"]
        psnr_str = f"{ref_psnr:.2f}" if ref_psnr is not None and ref_psnr != float('inf') else (
            "inf" if ref_psnr == float('inf') else "NA")
        l1_str = f"{ref_l1:.4f}" if ref_l1 is not None else "NA"
        print(f"    f={v['params_fidelity']} up={v['params_upscale_factor']} "
              f"size={v['dimensions']} seed={v['response_seed']} "
              f"ref_psnr={psnr_str} ref_l1={l1_str}")
    mat = inp["pixel_diff_matrix"]
    max_l1 = 0
    max_linf = 0
    for i in range(len(mat)):
        for j in range(len(mat)):
            if i != j:
                d = mat[i][j]
                if d.get("l1_diff") is not None and d["l1_diff"] > max_l1:
                    max_l1 = d["l1_diff"]
                if d.get("linf_diff") is not None and d["linf_diff"] > max_linf:
                    max_linf = d["linf_diff"]
    print(f"  off-diag max l1 = {max_l1:.4f} | max linf = {max_linf}")
    # Cross-variant: same up, diff fidelity
    for up in (1.0, 2.0):
        for f1 in (0.3, 0.5):
            for f2 in (0.3, 0.5, 0.8):
                if f1 >= f2:
                    continue
                i = next((k for k, v in enumerate(inp["variants"])
                          if v["params_fidelity"] == f1 and v["params_upscale_factor"] == up), None)
                j = next((k for k, v in enumerate(inp["variants"])
                          if v["params_fidelity"] == f2 and v["params_upscale_factor"] == up), None)
                if i is not None and j is not None:
                    d = mat[i][j]
                    if d.get("shape_match"):
                        print(f"    up={up} f {f1}->{f2}: l1={d['l1_diff']:.4f} linf={d['linf_diff']}")