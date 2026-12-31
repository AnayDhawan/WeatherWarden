"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { isActiveRoute, type NavGroup } from "@/lib/routes";

/**
 * The header menus. Each group is a button that opens a list of links (a disclosure: the links are ordinary links in the page, not an ARIA menu).
 * Click or Enter or Space opens and closes it. On a mouse the menu also opens on hover and closes when the pointer leaves, unless it was clicked open.
 * Escape closes it and puts focus back on the button; so does a click anywhere else or tabbing out. A closed menu is `hidden`, so its links
 * are not in the Tab order.
 */
export default function NavMenu({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname() ?? "/";
  // the open menu is remembered with the page it was opened on, so going to another page closes it
  const [menu, setMenu] = useState<{ id: string | null; path: string }>({ id: null, path: pathname });
  const open = menu.path === pathname ? menu.id : null;
  const setOpen = (id: string | null) => setMenu({ id, path: pathname });
  const hoverOpened = useRef(false);
  const nav = useRef<HTMLElement>(null);
  const base = useId();

  // a click or tap outside the nav closes it
  useEffect(() => {
    if (open === null) return;
    const away = (e: PointerEvent) => {
      if (nav.current && !nav.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
    // setOpen only wraps setMenu for the current page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pathname]);

  const buttonFor = (id: string) => nav.current?.querySelector<HTMLButtonElement>(`button[data-menu="${id}"]`);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || open === null) return;
    e.stopPropagation();
    const id = open;
    setOpen(null);
    buttonFor(id)?.focus();
  };

  const canHover = () => typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches === true;

  return (
    <nav
      ref={nav}
      aria-label="Main"
      onKeyDown={onKeyDown}
      onBlur={(e) => {
        // focus left the nav altogether
        if (open !== null && !e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(null);
      }}
    >
      <ul className="ww-nav">
        {groups.map((g) => {
          const id = `${base}-${g.label}`;
          const isOpen = open === g.label;
          const here = g.items.some((i) => isActiveRoute(pathname, i.href));
          return (
            <li
              key={g.label}
              className="ww-nav__item"
              onMouseEnter={() => {
                if (!canHover() || open === g.label) return;
                hoverOpened.current = true;
                setOpen(g.label);
              }}
              onMouseLeave={() => {
                if (hoverOpened.current && open === g.label) setOpen(null);
              }}
            >
              <button
                type="button"
                className="ww-nav__btn"
                data-menu={g.label}
                data-here={here ? "1" : undefined}
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => {
                  // a click on a menu the hover opened keeps it open (the visitor meant to use it)
                  if (isOpen && !hoverOpened.current) setOpen(null);
                  else setOpen(g.label);
                  hoverOpened.current = false;
                }}
              >
                {g.label}
              </button>
              <ul id={id} className="ww-nav__panel" data-align={g.align} data-wide={g.items.length > 8 ? "1" : undefined} hidden={!isOpen}>
                {g.items.map((i, n) => (
                  <li key={i.href + i.label} data-first={n === 0 ? "1" : undefined}>
                    <Link
                      href={i.href}
                      aria-current={pathname === i.href ? "page" : undefined}
                      aria-label={i.availability === "none" ? `${i.label} no live data` : undefined}
                      data-testid={i.href === "/settings" ? "settings-link" : undefined}
                      onClick={() => setOpen(null)}
                    >
                      <span>{i.label}</span>
                      {i.availability === "none" ? <span className="ww-nav__status"> no live data</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
