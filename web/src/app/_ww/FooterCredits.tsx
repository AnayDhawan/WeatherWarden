import { SOURCES } from "@/lib/data/registry/sources";
import AttributionLine from "./AttributionLine";

/** One credit line per source that provides data, straight from the registry (planned and blocked sources give nothing yet). */
export default function FooterCredits() {
  return (
    <div className="ww-footer__credits" data-testid="footer-credits">
      <p className="ww-footer__head">data credits</p>
      <ul className="ww-footer__creditlist">
        {SOURCES.filter((s) => (s.status ?? "active") === "active").map((s) => (
          <li key={s.id} data-source={s.id}>
            <AttributionLine text={s.attribution} />
          </li>
        ))}
      </ul>
    </div>
  );
}
