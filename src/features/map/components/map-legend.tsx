import { GROUP_COLOURS, GROUP_LABELS, type StatusGroup } from "../pins";

/** Says what the colours mean in words, so colour is never the only signal. */
export function MapLegend() {
  return (
    <ul aria-label="Map key" className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {(Object.keys(GROUP_LABELS) as StatusGroup[]).map((group) => (
        <li key={group} className="flex items-center gap-2">
          <span
            aria-hidden
            className="size-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.35)]"
            style={{ backgroundColor: GROUP_COLOURS[group] }}
          />
          {GROUP_LABELS[group]}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span aria-hidden className="grid size-5 place-items-center rounded-full bg-[#0f2e3a] text-[10px] font-bold text-white">
          3
        </span>
        Several reports close together (click to zoom in)
      </li>
    </ul>
  );
}
