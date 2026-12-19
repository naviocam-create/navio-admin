import { panel } from "./payout-ui";

export default function SummaryCards({ items, lang, t }) {
  return (
    <dl className="grid grid-cols-1 gap-3 min-[440px]:grid-cols-2 min-[1080px]:grid-cols-4">
      {items.map(({ label, note, value, Icon, tone, action }) => (
        <div key={label} className={panel + " min-w-0 p-4"}>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-xs font-medium text-slate-600">{t(label)}</dt>
            <span className={tone + " shrink-0 rounded-lg p-2"}><Icon size={15} aria-hidden="true" /></span>
          </div>
          <dd className="mt-2">
            <span className="block break-words text-xl font-bold tabular-nums text-slate-950">
              {typeof value === "number" ? value.toLocaleString(lang) : value ?? "—"}
            </span>
            <span className="mt-0.5 block text-xs text-slate-600">{t(note)}</span>
            {action && <div className="mt-3">{action}</div>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
