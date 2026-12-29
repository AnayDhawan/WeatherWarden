"use client";
// The home page FAQ: a heading on the left and a list of topics on the right. Each topic is a real button that opens its answer;
// one answer is open at a time, and Escape on an open question closes it. A closed answer is hidden, so it is out of the tab order and away from screen readers too.
import { useState } from "react";
import CopySlot from "../kit/CopySlot";
import { FAQ_TOPICS } from "./faqTopics";
import Reveal from "./Reveal";
import "./home.css";

export default function HomeFaq() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section className="ww-home-section ww-faq" aria-labelledby="home-faq" data-testid="home-faq">
      <Reveal className="ww-faq__head">
        <h2 id="home-faq" className="ww-home-head">
          FAQ
        </h2>
        <CopySlot id="home.faq-lede" className="ww-home-lede" />
      </Reveal>
      <ul className="ww-faq__list">
        {FAQ_TOPICS.map((t, i) => {
          const isOpen = open === t.id;
          return (
            <li key={t.id} className="ww-faq__item" data-open={isOpen ? "1" : undefined}>
              <h3>
                <button type="button" id={`faq-q-${t.id}`} className="ww-faq__q" aria-expanded={isOpen} aria-controls={`faq-a-${t.id}`} onClick={() => setOpen(isOpen ? null : t.id)} onKeyDown={(e) => e.key === "Escape" && isOpen && setOpen(null)}>
                  <span className="ww-faq__n" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="ww-faq__label">{t.label}</span>
                  <span className="ww-faq__icon" aria-hidden="true" />
                </button>
              </h3>
              <div id={`faq-a-${t.id}`} role="region" aria-labelledby={`faq-q-${t.id}`} className="ww-faq__a" hidden={!isOpen}>
                <CopySlot id={`home.faq-${t.id}`} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
