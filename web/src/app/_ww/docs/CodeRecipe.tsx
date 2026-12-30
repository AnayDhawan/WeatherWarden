import type { Recipe } from "@/lib/ww/recipes";

export default function CodeRecipe({ recipe }: { recipe: Recipe }) {
  return (
    <section aria-labelledby={recipe.id}>
      <h2 id={recipe.id}>{recipe.title}</h2>
      {/* focusable so the sideways scroll works from the keyboard */}
      <pre tabIndex={0} aria-label={`${recipe.title} code`} style={{ overflowX: "auto" }}>
        <code className={`language-${recipe.language}`}>{recipe.code}</code>
      </pre>
    </section>
  );
}
