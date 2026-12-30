import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import PixelPanel from "../_ww/kit/PixelPanel";
import StateBadge from "../_ww/kit/StateBadge";
import { LIMITS, REPO_FILE_URL, SECTIONS } from "../_ww/methodology/sections";
import Toc from "../_ww/methodology/Toc";
import "../_ww/methodology/methodology.css";

export const metadata = {
  title: "Methodology | WeatherWarden",
};

/** How the numbers are made: one section per topic, a written body and a method card each, then the limits. */
export default function MethodologyPage() {
  const toc = [...SECTIONS.map((s) => ({ id: s.id, title: s.title })), { id: LIMITS.id, title: LIMITS.title }];
  return (
    <>
      <PageHeader
        title="Methodology"
        breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "methodology" }]} />}
        lede={
          <p data-testid="method-lede">
            How WeatherWarden turns station readings, forecast models and satellite data into the numbers on a page, and what each method can and cannot tell you.
          </p>
        }
      />
      <div className="ww-method">
        <Toc items={toc} />
        <div className="ww-method__body">
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id} className="ww-method__section" aria-labelledby={`${s.id}-h`}>
              <h2 id={`${s.id}-h`}>
                {s.title}{" "}
                <a className="ww-method__anchor" href={`#${s.id}`} aria-label={`link to ${s.title}`}>
                  #
                </a>
              </h2>
              {s.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
              <PixelPanel title="method" className="ww-methodcard">
                <ul className="ww-methodcard__list" data-testid={`methods-${s.id}`}>
                  {s.methods.map((m) => (
                    <li key={m.id}>
                      <p className="ww-methodcard__id">
                        <span className="ww-methodcard__name">{m.name}</span> <code className="ww-methodcard__code">{m.id}</code> <StateBadge state={m.state} />
                      </p>
                      <p className="ww-cardnote">{m.what}</p>
                      {m.note ? (
                        <p className="ww-cardnote">
                          <a className="ww-methodcard__notelink" href={REPO_FILE_URL + m.note} title={m.note}>
                            method note
                          </a>
                        </p>
                      ) : m.text ? (
                        <p className="ww-cardnote">{m.text}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </PixelPanel>
            </section>
          ))}
          <section id={LIMITS.id} className="ww-method__section" aria-labelledby={`${LIMITS.id}-h`}>
            <h2 id={`${LIMITS.id}-h`}>
              {LIMITS.title}{" "}
              <a className="ww-method__anchor" href={`#${LIMITS.id}`} aria-label={`link to ${LIMITS.title}`}>
                #
              </a>
            </h2>
            <PixelPanel title="limits" className="ww-honesty">
              <ul data-testid="limits-list">
                {LIMITS.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </PixelPanel>
          </section>
        </div>
      </div>
    </>
  );
}
