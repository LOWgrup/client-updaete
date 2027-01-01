#!/usr/bin/env python3
"""Compare LOW CLIENT benchmark JSONL samples with an optional reference sample file."""
import argparse, json, statistics, pathlib

def load(path):
    values=[]
    for line in pathlib.Path(path).read_text(encoding="utf-8").splitlines():
        try:
            item=json.loads(line)
            fps=float(item["fps"])
            if fps > 0: values.append(fps)
        except (ValueError, KeyError, TypeError):
            continue
    if not values: raise SystemExit(f"No valid FPS samples in {path}")
    ordered=sorted(values)
    p1=ordered[max(0, round((len(ordered)-1)*0.01))]
    return {"samples":len(values),"avg":statistics.mean(values),"median":statistics.median(values),"p1":p1,"min":min(values),"max":max(values)}

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("low", help="LOW benchmark JSONL file")
    ap.add_argument("--reference", help="optional reference JSONL file, e.g. Sunrise")
    args=ap.parse_args()
    low=load(args.low)
    print("LOW CLIENT")
    for k,v in low.items(): print(f"  {k}: {v:.1f}" if isinstance(v,float) else f"  {k}: {v}")
    if args.reference:
        ref=load(args.reference)
        print("REFERENCE")
        for k,v in ref.items(): print(f"  {k}: {v:.1f}" if isinstance(v,float) else f"  {k}: {v}")
        print(f"Average difference: {low['avg']-ref['avg']:+.1f} FPS ({(low['avg']/ref['avg']-1)*100:+.1f}%)")

if __name__ == "__main__":
    main()
